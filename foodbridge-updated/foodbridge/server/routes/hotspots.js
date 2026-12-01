import { Router } from 'express';
import { z } from 'zod';
import Hotspot from '../models/Hotspot.js';
import { auth, role, verified } from '../middleware/auth.js';
import { HttpError, ah, sameId, validate } from '../utils/http.js';
import { toPoint } from '../utils/geo.js';
import { latLng, objectId } from '../utils/schemas.js';

const router = Router();

router.get(
  '/',
  ah(async (_req, res) => {
    const items = await Hotspot.find().sort({ lastServedAt: 1, people: -1 }).limit(300);
    res.json({ items });
  }),
);

router.post(
  '/',
  auth(),
  role('partner', 'volunteer', 'admin'),
  verified,
  validate(
    z.object({
      name: z.string().trim().min(3, 'Name the place').max(100),
      type: z.enum(['station', 'terminal', 'slum', 'shelter', 'street', 'other']),
      district: z.string().trim().max(40).optional(),
      people: z.number().int().min(1).max(100000),
      location: latLng,
    }),
  ),
  ah(async (req, res) => {
    const hotspot = await Hotspot.create({ ...req.data, location: toPoint(req.data.location), addedBy: req.user._id });
    res.status(201).json({ hotspot });
  }),
);

router.delete(
  '/:id',
  auth(),
  ah(async (req, res) => {
    if (!objectId.safeParse(req.params.id).success) throw new HttpError(404, 'Hotspot not found.');
    const h = await Hotspot.findById(req.params.id);
    if (!h) throw new HttpError(404, 'Hotspot not found.');
    if (!sameId(h.addedBy, req.user) && req.user.role !== 'admin') throw new HttpError(403, 'Only the person who added this place can remove it.');
    await h.deleteOne();
    res.json({ ok: true });
  }),
);

export default router;
