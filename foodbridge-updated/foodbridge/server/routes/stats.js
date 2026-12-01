import { Router } from 'express';
import Donation from '../models/Donation.js';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';
import { ah } from '../utils/http.js';
import { KG_PER_SERVING } from '../utils/geo.js';
import { expireStale } from '../services/lifecycle.js';

const router = Router();

router.get(
  '/impact',
  ah(async (_req, res) => {
    await expireStale(Donation);
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - 13);

    const [totals, byDistrict, daily, people, availableNow, byCategory] = await Promise.all([
      Donation.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, meals: { $sum: '$servings' }, donations: { $sum: 1 } } }]),
      Donation.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: '$address.district', meals: { $sum: '$servings' } } },
        { $sort: { meals: -1 } },
        { $limit: 8 },
      ]),
      Donation.aggregate([
        { $match: { status: 'delivered', deliveredAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$deliveredAt', timezone: 'Asia/Dhaka' } }, meals: { $sum: '$servings' } } },
      ]),
      User.aggregate([{ $match: { status: 'verified', role: { $in: ['partner', 'volunteer', 'donor'] } } }, { $group: { _id: '$role', n: { $sum: 1 } } }]),
      Donation.countDocuments({ status: 'available' }),
      Donation.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: '$category', meals: { $sum: '$servings' } } }, { $sort: { meals: -1 } }]),
    ]);

    // Fill every one of the last 14 days, including days with no deliveries.
    const map = Object.fromEntries(daily.map((d) => [d._id, d.meals]));
    const series = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(since.getTime() + i * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
      return { day, meals: map[day] ?? 0 };
    });

    const t = totals[0] ?? { meals: 0, donations: 0 };
    const count = Object.fromEntries(people.map((p) => [p._id, p.n]));
    res.json({
      meals: t.meals,
      donations: t.donations,
      kg: Math.round(t.meals * KG_PER_SERVING),
      kgPerServing: KG_PER_SERVING,
      donors: count.donor ?? 0,
      partners: count.partner ?? 0,
      volunteers: count.volunteer ?? 0,
      availableNow,
      byDistrict: byDistrict.map((d) => ({ district: d._id ?? 'Unknown', meals: d.meals })),
      byCategory: byCategory.map((c) => ({ category: c._id, meals: c.meals })),
      series,
    });
  }),
);

router.get(
  '/me',
  auth(),
  ah(async (req, res) => {
    const u = req.user._id;
    const field = { partner: 'claimedBy', volunteer: 'volunteer' }[req.user.role] ?? 'donor';
    const [row] = await Donation.aggregate([
      { $match: { [field]: u } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          meals: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$servings', 0] } },
          active: { $sum: { $cond: [{ $in: ['$status', ['available', 'claimed', 'assigned', 'picked_up']] }, 1, 0] } },
        },
      },
    ]);
    res.json(row ?? { total: 0, delivered: 0, meals: 0, active: 0 });
  }),
);

export default router;
