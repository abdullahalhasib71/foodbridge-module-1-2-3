import { Router } from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import { auth, role } from '../middleware/auth.js';
import { HttpError, ah, validate } from '../utils/http.js';
import { notify } from '../services/notify.js';

const router = Router();
router.use(auth(), role('admin'));

router.get(
  '/users',
  validate(z.object({ status: z.enum(['pending', 'verified', 'suspended']).optional() }), 'query'),
  ah(async (req, res) => {
    const filter = req.data.status ? { status: req.data.status } : {};
    const items = await User.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json({ items });
  }),
);

router.patch(
  '/users/:id',
  validate(z.object({ status: z.enum(['verified', 'suspended', 'pending']) })),
  ah(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, 'User not found.');
    if (user.role === 'admin') throw new HttpError(400, 'Administrator accounts cannot be changed here.');
    user.status = req.data.status;
    await user.save();
    if (user.status === 'verified') {
      await notify([user._id], { title: 'Your account is verified', body: 'You can now claim and deliver food on FoodBridge.', link: '/dashboard' });
    }
    res.json({ user });
  }),
);

export default router;
