import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDB } from './db.js';
import { ah } from './utils/http.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import donationRoutes from './routes/donations.js';
import eventRoutes from './routes/events.js';
import hotspotRoutes from './routes/hotspots.js';
import notificationRoutes from './routes/notifications.js';
import statsRoutes from './routes/stats.js';
import expenseRoutes from './routes/expenses.js';
import adminRoutes from './routes/admin.js';
import publicRoutes from './routes/public.js';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', ah(async (req, res) => {
  if (req.query.db) await connectDB();
  res.json({ ok: true, ...(req.query.db ? { db: 'connected' } : {}) });
}));

app.use('/api', ah(async (_req, _res, next) => {
  await connectDB();
  next();
}));

const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Wait 15 minutes and try again.' } });

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/hotspots', hotspotRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/public', publicRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'This API route does not exist.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  let status = err.status ?? 500;
  let message = err.message;
  let details = err.details;
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? err.keyValue ?? {})[0];
    [status, message] = [409, field ? `This ${field} is already registered.` : 'This record already exists.'];
    if (field && !details) details = { [field]: [message] };
  }
  else if (err.name === 'ValidationError') status = 400;
  else if (err.name === 'CastError') [status, message] = [404, 'Not found.'];
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server. Try again in a moment.';
  }
  res.status(status).json({ error: message, details });
});

export default app;
