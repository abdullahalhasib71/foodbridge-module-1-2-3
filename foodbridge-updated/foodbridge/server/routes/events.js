import { Router } from 'express';
import { z } from 'zod';
import Event from '../models/Event.js';
import { auth, role, verified } from '../middleware/auth.js';
import { HttpError, ah, sameId, validate } from '../utils/http.js';
import { toPoint } from '../utils/geo.js';
import { address, latLng, objectId } from '../utils/schemas.js';
import { createDonation, present } from '../services/donations.js';
import { notify } from '../services/notify.js';
import { foodSchema } from './donations.js';

const router = Router();

const eventSchema = z
  .object({
    name: z.string().trim().min(3, 'Give the event a name').max(100),
    type: z.enum(['wedding', 'milad', 'iftar', 'corporate', 'other']),
    venue: z.string().trim().min(2, 'Enter the venue').max(120),
    address,
    location: latLng,
    startsAt: z.coerce.date(),
    expectedEnd: z.coerce.date(),
    guests: z.number().int().min(1).max(20000).optional(),
  })
  .refine((v) => v.expectedEnd > v.startsAt, { path: ['expectedEnd'], message: 'End time must be after the start time' })
  .refine((v) => v.expectedEnd > new Date(), { path: ['expectedEnd'], message: 'The event must end in the future' });

const load = async (id) => {
  if (!objectId.safeParse(id).success) throw new HttpError(404, 'Event not found.');
  const e = await Event.findById(id);
  if (!e) throw new HttpError(404, 'Event not found.');
  return e;
};

const out = (e, user) => {
  const j = e.toJSON();
  j.joined = Boolean(user) && e.volunteers.some((v) => sameId(v, user));
  j.isHost = Boolean(user) && sameId(e.host, user);
  return j;
};

router.get(
  '/',
  auth(),
  ah(async (req, res) => {
    const since = new Date(Date.now() - 6 * 3_600_000);
    const events = await Event.find({
      $or: [{ status: 'upcoming', expectedEnd: { $gte: since } }, { host: req.user._id, status: { $ne: 'cancelled' } }],
    })
      .sort({ expectedEnd: 1 })
      .limit(100)
      .populate('host', 'name orgName')
      .populate('volunteers', 'name');
    res.json({ items: events.map((e) => out(e, req.user)) });
  }),
);

router.post(
  '/',
  auth(),
  role('donor', 'operator', 'admin'),
  verified,
  validate(eventSchema),
  ah(async (req, res) => {
    const event = await Event.create({ ...req.data, location: toPoint(req.data.location), host: req.user._id });
    res.status(201).json({ event: out(event, req.user) });
  }),
);

router.post(
  '/:id/join',
  auth(),
  role('volunteer'),
  verified,
  ah(async (req, res) => {
    const e = await load(req.params.id);
    if (e.status !== 'upcoming') throw new HttpError(409, 'This event is no longer open for sign-ups.');
    const joined = e.volunteers.some((v) => sameId(v, req.user));
    await Event.updateOne({ _id: e._id }, joined ? { $pull: { volunteers: req.user._id } } : { $addToSet: { volunteers: req.user._id } });
    if (!joined) {
      await notify([e.host], { title: `${req.user.name} will help at ${e.name}`, body: 'A volunteer signed up for your event.', link: '/events' });
    }
    res.json({ joined: !joined });
  }),
);

// When the event ends, the host turns it into a live donation in one step.
router.post(
  '/:id/convert',
  auth(),
  validate(foodSchema),
  ah(async (req, res) => {
    const e = await load(req.params.id);
    if (!sameId(e.host, req.user)) throw new HttpError(403, 'Only the event host can post its food.');
    if (e.status !== 'upcoming') throw new HttpError(409, 'Food from this event was already posted.');

    const { donation, matched } = await createDonation({ ...req.data, address: e.address.toObject(), location: e.location.toObject() }, req.user, { event: e._id });
    e.status = 'converted';
    e.donation = donation._id;
    await e.save();
    await notify(e.volunteers, {
      title: `Food is ready at ${e.venue}`,
      body: `${donation.servings} servings from ${e.name}. Open the task to deliver it.`,
      link: `/donations/${donation._id}`,
    });
    res.status(201).json({ donation: present(donation, req.user), matched });
  }),
);

router.delete(
  '/:id',
  auth(),
  ah(async (req, res) => {
    const e = await load(req.params.id);
    if (!sameId(e.host, req.user) && req.user.role !== 'admin') throw new HttpError(403, 'Only the host can cancel this event.');
    e.status = 'cancelled';
    await e.save();
    await notify(e.volunteers, { title: `${e.name} was cancelled`, body: 'The host cancelled this event.', link: '/events' });
    res.json({ ok: true });
  }),
);

export default router;
