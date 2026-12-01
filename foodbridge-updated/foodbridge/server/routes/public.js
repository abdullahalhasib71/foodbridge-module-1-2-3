import { Router } from 'express';
import Donation from '../models/Donation.js';
import User from '../models/User.js';
import { HttpError, ah } from '../utils/http.js';
import { objectId } from '../utils/schemas.js';

const router = Router();

// Public page behind the QR code on a volunteer's digital ID card.
router.get(
  '/volunteers/:id',
  ah(async (req, res) => {
    if (!objectId.safeParse(req.params.id).success) throw new HttpError(404, 'No volunteer found for this code.');
    const u = await User.findById(req.params.id);
    if (!u || !['volunteer', 'partner'].includes(u.role)) throw new HttpError(404, 'No volunteer found for this code.');
    const task = await Donation.findOne({
      $or: [{ volunteer: u._id }, { claimedBy: u._id }],
      status: { $in: ['claimed', 'assigned', 'picked_up'] },
    })
      .sort({ updatedAt: -1 })
      .select('title status address.area address.district servings');
    res.json({
      id: u._id,
      name: u.name,
      role: u.role,
      orgName: u.orgName,
      status: u.status,
      district: u.address?.district,
      completed: u.completed,
      memberSince: u.createdAt,
      activeTask: task ? { title: task.title, status: task.status, area: task.address?.area, district: task.address?.district, servings: task.servings } : null,
    });
  }),
);

export default router;
