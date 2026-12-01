import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import { auth, signToken } from '../middleware/auth.js';
import { HttpError, ah, validate } from '../utils/http.js';
import { optionalEmail, phone } from '../utils/schemas.js';

const router = Router();

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80),
    phone,
    email: optionalEmail,
    password: z.string().min(8, 'Use at least 8 characters').max(72),
    role: z.enum(['donor', 'partner', 'volunteer']),
    orgName: z.string().trim().max(120).optional(),
  })
  .refine((v) => v.role !== 'partner' || (v.orgName && v.orgName.length >= 2), {
    path: ['orgName'],
    message: 'Enter your organization’s name',
  });

router.post(
  '/register',
  validate(registerSchema),
  ah(async (req, res) => {
    const { password, ...data } = req.data;
    if (await User.exists({ phone: data.phone })) {
      throw new HttpError(409, 'An account with this phone number already exists. Sign in instead.', {
        phone: ['An account with this phone number already exists. Sign in instead.'],
      });
    }
    if (data.email && (await User.exists({ email: data.email }))) {
      throw new HttpError(409, 'An account with this email already exists.', {
        email: ['An account with this email already exists.'],
      });
    }
    const user = await User.create({
      ...data,
      password: await bcrypt.hash(password, 10),
      // Donors can post right away; organizations and volunteers are checked by an admin first.
      status: data.role === 'donor' ? 'verified' : 'pending',
    });
    res.status(201).json({ token: signToken(user), user });
  }),
);

router.post(
  '/login',
  validate(z.object({ phone, password: z.string().min(1, 'Enter your password') })),
  ah(async (req, res) => {
    const user = await User.findOne({ phone: req.data.phone }).select('+password');
    if (!user || !(await bcrypt.compare(req.data.password, user.password))) {
      throw new HttpError(401, 'Phone number or password is incorrect.');
    }
    if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended. Contact an administrator.');
    res.json({ token: signToken(user), user });
  }),
);

router.get('/me', auth(), (req, res) => res.json({ user: req.user }));

export default router;
