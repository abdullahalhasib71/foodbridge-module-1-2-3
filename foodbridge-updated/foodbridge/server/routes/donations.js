import { Router } from 'express';
import { z } from 'zod';
import Donation from '../models/Donation.js';
import Hotspot from '../models/Hotspot.js';
import User from '../models/User.js';
import { CATEGORIES } from '../models/shared.js';
import { auth, role, verified } from '../middleware/auth.js';
import { HttpError, ah, sameId, validate } from '../utils/http.js';
import { toPoint } from '../utils/geo.js';
import { address, latLng, objectId, phone } from '../utils/schemas.js';
import { expireStale, transition } from '../services/lifecycle.js';
import { collectorOf, createDonation, isCollector, newPickupCode, present } from '../services/donations.js';
import { notify } from '../services/notify.js';

const router = Router();

const PUBLIC_PEOPLE = 'name orgName role phone';
const populate = (q) =>
  q.populate('donor', PUBLIC_PEOPLE).populate('claimedBy', PUBLIC_PEOPLE).populate('volunteer', PUBLIC_PEOPLE).populate('hotspot', 'name type');

export const foodSchema = z.object({
  title: z.string().trim().min(3, 'Describe the food in a few words').max(100),
  category: z.enum(CATEGORIES),
  servings: z.number().int().min(1, 'At least 1 serving').max(5000),
  foodType: z.enum(['veg', 'nonveg', 'mixed']).default('mixed'),
  notes: z.string().trim().max(500).optional(),
  imageUrl: z.string().url().optional(),
  cookedAt: z.coerce
    .date()
    .refine((d) => d <= new Date(Date.now() + 3_600_000), 'Cooking time cannot be in the future')
    .optional(),
  safeHours: z.number().min(0.5).max(72).optional(),
  checklist: z.array(z.string()).default([]),
  onBehalf: z.object({ name: z.string().trim().min(2).max(80), phone }).optional(),
});

const createSchema = foodSchema.extend({ address, location: latLng });

const listSchema = z.object({
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radius: z.coerce.number().min(1).max(50).default(10),
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(['available', 'claimed']).default('available'),
});

// Browse open donations. Volunteers use status=claimed to find food that still needs someone to carry it.
router.get(
  '/',
  auth(false),
  validate(listSchema, 'query'),
  ah(async (req, res) => {
    await expireStale(Donation);
    const { lat, lng, radius, category, status } = req.data;
    const filter = { status };
    if (status === 'claimed') filter.volunteer = null;
    if (category) filter.category = category;
    if (lat != null && lng != null) {
      filter.location = { $near: { $geometry: toPoint({ lat, lng }), $maxDistance: radius * 1000 } };
    }
    let query = populate(Donation.find(filter)).limit(100);
    if (!filter.location) query = query.sort({ safeUntil: 1 });
    const items = await query;
    res.json({ items: items.map((d) => present(d, req.user)) });
  }),
);

router.get(
  '/mine',
  auth(),
  ah(async (req, res) => {
    await expireStale(Donation);
    const u = req.user._id;
    const filter = {
      donor: { donor: u },
      operator: { donor: u },
      partner: { claimedBy: u },
      volunteer: { volunteer: u },
      admin: {},
    }[req.user.role];
    const items = await populate(Donation.find(filter).select('+pickupCode').sort({ createdAt: -1 }).limit(100));
    res.json({ items: items.map((d) => present(d, req.user)) });
  }),
);

router.post(
  '/',
  auth(),
  role('donor', 'operator', 'admin'),
  verified,
  validate(createSchema),
  ah(async (req, res) => {
    const { donation, matched } = await createDonation(req.data, req.user);
    res.status(201).json({ donation: present(donation, req.user), matched });
  }),
);

router.get(
  '/:id',
  auth(false),
  ah(async (req, res) => {
    if (!objectId.safeParse(req.params.id).success) throw new HttpError(404, 'Donation not found.');
    await expireStale(Donation);
    const d = await populate(Donation.findById(req.params.id).select('+pickupCode'));
    if (!d) throw new HttpError(404, 'Donation not found.');
    res.json({ donation: present(d, req.user) });
  }),
);

// ---- Lifecycle actions --------------------------------------------------

const load = async (id) => {
  if (!objectId.safeParse(id).success) throw new HttpError(404, 'Donation not found.');
  const d = await Donation.findById(id).select('+pickupCode');
  if (!d) throw new HttpError(404, 'Donation not found.');
  return d;
};

const reply = async (res, id, user) => {
  const d = await populate(Donation.findById(id).select('+pickupCode'));
  res.json({ donation: present(d, user) });
};

const hotspotBody = z.object({ hotspotId: objectId.optional(), note: z.string().trim().max(200).optional() });

// An organization claims food. The conditional update makes the claim atomic,
// so two organizations can never claim the same donation.
router.post(
  '/:id/claim',
  auth(),
  role('partner'),
  verified,
  validate(hotspotBody),
  ah(async (req, res) => {
    await expireStale(Donation);
    const d = await load(req.params.id);
    const updated = await Donation.findOneAndUpdate(
      { _id: d._id, status: 'available' },
      {
        $set: { status: 'claimed', claimedBy: req.user._id, hotspot: req.data.hotspotId ?? null, pickupCode: newPickupCode() },
        $push: { history: { status: 'claimed', by: req.user._id, at: new Date() } },
      },
      { new: true },
    );
    if (!updated) throw new HttpError(409, 'Someone else already claimed this donation, or it is no longer available.');
    await User.updateOne({ _id: req.user._id }, { $inc: { accepted: 1 } });
    await notify([d.donor], {
      title: `${req.user.orgName ?? req.user.name} claimed your food`,
      body: `They will collect "${d.title}". Ask for the 6-digit pickup code at handover.`,
      link: `/donations/${d._id}`,
    });
    await reply(res, d._id, req.user);
  }),
);

// A volunteer offers to carry food, either straight from "available" or after an organization claimed it.
router.post(
  '/:id/accept',
  auth(),
  role('volunteer'),
  verified,
  ah(async (req, res) => {
    await expireStale(Donation);
    const d = await load(req.params.id);
    if (!['available', 'claimed'].includes(d.status) || d.volunteer) {
      throw new HttpError(409, 'This donation already has a volunteer or is no longer open.');
    }
    const updated = await Donation.findOneAndUpdate(
      { _id: d._id, status: d.status, volunteer: null },
      {
        $set: { status: 'assigned', volunteer: req.user._id, pickupCode: d.pickupCode || newPickupCode() },
        $push: { history: { status: 'assigned', by: req.user._id, at: new Date() } },
      },
      { new: true },
    );
    if (!updated) throw new HttpError(409, 'Another volunteer just took this task.');
    await User.updateOne({ _id: req.user._id }, { $inc: { accepted: 1 } });
    await notify([d.donor, d.claimedBy], {
      title: `${req.user.name} will carry "${d.title}"`,
      body: 'The volunteer will show a 6-digit pickup code at handover.',
      link: `/donations/${d._id}`,
    });
    await reply(res, d._id, req.user);
  }),
);

router.post(
  '/:id/release',
  auth(),
  ah(async (req, res) => {
    const d = await load(req.params.id);
    if (!isCollector(d, req.user)) throw new HttpError(403, 'Only the organization or volunteer collecting this food can release it.');
    if (!['claimed', 'assigned'].includes(d.status)) throw new HttpError(409, 'This donation can no longer be released.');

    if (sameId(d.volunteer, req.user)) {
      d.volunteer = null;
      transition(d, d.claimedBy ? 'claimed' : 'available', req.user._id, 'Volunteer released the task');
    } else {
      d.claimedBy = null;
      d.hotspot = null;
      if (d.volunteer) d.history.push({ status: d.status, by: req.user._id, note: 'Organization released its claim' });
      else transition(d, 'available', req.user._id, 'Organization released its claim');
    }
    if (d.status === 'available') d.pickupCode = undefined;
    await d.save();
    await notify([d.donor], { title: `"${d.title}" was released`, body: 'It is open again for others nearby.', link: `/donations/${d._id}` });
    await reply(res, d._id, req.user);
  }),
);

// The donor confirms handover by typing the code shown on the collector's screen.
router.post(
  '/:id/pickup',
  auth(),
  validate(z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code') })),
  ah(async (req, res) => {
    await expireStale(Donation);
    const d = await load(req.params.id);
    if (!sameId(d.donor, req.user) && req.user.role !== 'admin') throw new HttpError(403, 'Only the donor can confirm pickup.');
    if (!['claimed', 'assigned'].includes(d.status)) throw new HttpError(409, 'There is no pending pickup for this donation.');
    if (req.data.code !== d.pickupCode) {
      throw new HttpError(400, 'That code does not match. Ask the collector to show the code on their screen.');
    }
    transition(d, 'picked_up', req.user._id);
    d.pickedUpAt = new Date();
    await d.save();
    await notify([d.claimedBy, d.volunteer], { title: 'Pickup confirmed', body: `"${d.title}" is on its way.`, link: `/donations/${d._id}` });
    await reply(res, d._id, req.user);
  }),
);

router.post(
  '/:id/deliver',
  auth(),
  validate(hotspotBody),
  ah(async (req, res) => {
    const d = await load(req.params.id);
    if (!sameId(collectorOf(d), req.user)) throw new HttpError(403, 'Only the person carrying this food can mark it delivered.');
    if (req.data.hotspotId) d.hotspot = req.data.hotspotId;
    transition(d, 'delivered', req.user._id, req.data.note);
    d.deliveredAt = new Date();
    await d.save();
    if (d.hotspot) await Hotspot.updateOne({ _id: d.hotspot }, { $set: { lastServedAt: d.deliveredAt } });
    await User.updateMany({ _id: { $in: [d.claimedBy, d.volunteer].filter(Boolean) } }, { $inc: { completed: 1 } });
    await notify([d.donor, d.claimedBy], {
      title: `Delivered: ${d.servings} servings`,
      body: `"${d.title}" reached people who needed it. Thank you.`,
      link: `/donations/${d._id}`,
    });
    await reply(res, d._id, req.user);
  }),
);

router.post(
  '/:id/cancel',
  auth(),
  ah(async (req, res) => {
    const d = await load(req.params.id);
    if (!sameId(d.donor, req.user) && req.user.role !== 'admin') throw new HttpError(403, 'Only the donor can cancel this donation.');
    transition(d, 'cancelled', req.user._id);
    await d.save();
    await notify([d.claimedBy, d.volunteer], { title: `"${d.title}" was cancelled`, body: 'The donor cancelled this donation.', link: `/donations/${d._id}` });
    await reply(res, d._id, req.user);
  }),
);

export default router;
