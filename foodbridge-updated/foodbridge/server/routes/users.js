import { Router } from 'express';
import { z } from 'zod';
import { auth } from '../middleware/auth.js';
import { HttpError, ah, validate } from '../utils/http.js';
import User from '../models/User.js';
import { toPoint } from '../utils/geo.js';
import { address, latLng, optionalEmail } from '../utils/schemas.js';

const router = Router();

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: optionalEmail,
  orgName: z.string().trim().max(120).optional(),
  capacity: z.number().int().min(1).max(5000).optional(),
  address: address.optional(),
  location: latLng.optional(),
});

router.patch(
  '/me',
  auth(),
  validate(profileSchema),
  ah(async (req, res) => {
    const { location, ...rest } = req.data;
    if (req.user.role === 'partner' && rest.orgName !== undefined && rest.orgName.length < 2) {
      throw new HttpError(400, 'Please check the highlighted fields.', { orgName: ['Enter your organization’s name'] });
    }
    if (rest.email && (await User.exists({ email: rest.email, _id: { $ne: req.user._id } }))) {
      throw new HttpError(409, 'An account with this email already exists.', {
        email: ['An account with this email already exists.'],
      });
    }
    Object.assign(req.user, rest);
    if (location) req.user.location = toPoint(location);
    await req.user.save();
    res.json({ user: req.user });
  }),
);

export default router;
