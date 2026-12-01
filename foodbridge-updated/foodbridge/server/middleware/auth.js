import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { HttpError, ah } from '../utils/http.js';

const secret = () => {
  if (!process.env.JWT_SECRET) throw new HttpError(500, 'JWT_SECRET is not set on the server.');
  return process.env.JWT_SECRET;
};

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, secret(), { expiresIn: '7d' });

// auth() requires a signed-in user; auth(false) attaches one only if a token is present.
export const auth = (required = true) =>
  ah(async (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      if (required) throw new HttpError(401, 'Sign in to continue.');
      return next();
    }
    let payload;
    try {
      payload = jwt.verify(token, secret());
    } catch {
      throw new HttpError(401, 'Your session has expired. Sign in again.');
    }
    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, 'Your account no longer exists. Sign in again.');
    if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended. Contact an administrator.');
    req.user = user;
    next();
  });

export const role = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'Your account type cannot do this.'));

export const verified = (req, _res, next) =>
  req.user?.status === 'verified'
    ? next()
    : next(new HttpError(403, 'Your account is waiting for verification by an administrator.'));
