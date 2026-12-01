import { Router } from 'express';
import { z } from 'zod';
import Donation from '../models/Donation.js';
import Expense from '../models/Expense.js';
import { auth, role } from '../middleware/auth.js';
import { HttpError, ah, validate } from '../utils/http.js';
import { objectId } from '../utils/schemas.js';
import { isCollector } from '../services/donations.js';
import { notify } from '../services/notify.js';

const router = Router();

router.post(
  '/',
  auth(),
  role('volunteer', 'partner'),
  validate(
    z.object({
      donationId: objectId,
      amount: z.number().int().min(1, 'Enter the amount in taka').max(5000),
      mode: z.enum(['rickshaw', 'cng', 'bus', 'bike', 'other']),
      note: z.string().trim().max(200).optional(),
    }),
  ),
  ah(async (req, res) => {
    const d = await Donation.findById(req.data.donationId);
    if (!d || !isCollector(d, req.user)) throw new HttpError(403, 'You can only log costs for deliveries you made.');
    if (d.status !== 'delivered') throw new HttpError(409, 'Log transport costs after the food is delivered.');
    const { donationId, ...rest } = req.data;
    const expense = await Expense.create({ ...rest, donation: donationId, user: req.user._id });
    res.status(201).json({ expense });
  }),
);

router.get(
  '/mine',
  auth(),
  ah(async (req, res) => {
    const items = await Expense.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('donation', 'title');
    res.json({ items });
  }),
);

router.get(
  '/',
  auth(),
  role('admin'),
  ah(async (_req, res) => {
    const items = await Expense.find().sort({ status: -1, createdAt: -1 }).limit(200).populate('user', 'name phone').populate('donation', 'title');
    const [approved] = await Expense.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
    res.json({ items, approvedTotal: approved?.total ?? 0 });
  }),
);

router.patch(
  '/:id',
  auth(),
  role('admin'),
  validate(z.object({ status: z.enum(['approved', 'rejected']) })),
  ah(async (req, res) => {
    const e = await Expense.findByIdAndUpdate(req.params.id, { status: req.data.status }, { new: true });
    if (!e) throw new HttpError(404, 'Expense not found.');
    await notify([e.user], { title: `Transport cost ${req.data.status}`, body: `৳${e.amount} for your delivery was ${req.data.status}.`, link: '/dashboard' });
    res.json({ expense: e });
  }),
);

export default router;
