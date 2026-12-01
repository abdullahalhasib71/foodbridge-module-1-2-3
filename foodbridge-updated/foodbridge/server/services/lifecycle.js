import { HttpError } from '../utils/http.js';
import { SAFE_HOURS } from '../models/shared.js';

/**
 * Donation state machine.
 *
 *   available ─► claimed ─► assigned ─► picked_up ─► delivered
 *       │           │          │
 *       └──────► cancelled / expired ◄┘
 *
 * A volunteer may also take an available donation directly (available ─► assigned),
 * and claims or assignments can be released back to the previous state.
 */
export const TRANSITIONS = {
  available: ['claimed', 'assigned', 'cancelled', 'expired'],
  claimed: ['available', 'assigned', 'picked_up', 'cancelled', 'expired'],
  assigned: ['available', 'claimed', 'picked_up', 'cancelled', 'expired'],
  picked_up: ['delivered'],
  delivered: [],
  expired: [],
  cancelled: [],
};

export const ACTIVE = ['available', 'claimed', 'assigned']; // food not yet collected

const LABEL = {
  available: 'available',
  claimed: 'claimed',
  assigned: 'assigned to a volunteer',
  picked_up: 'picked up',
  delivered: 'delivered',
  expired: 'expired',
  cancelled: 'cancelled',
};

export const canTransition = (from, to) => TRANSITIONS[from]?.includes(to) ?? false;

export function transition(donation, to, by, note) {
  if (!canTransition(donation.status, to)) {
    throw new HttpError(409, `This donation is ${LABEL[donation.status]} and cannot become ${LABEL[to]}.`);
  }
  donation.status = to;
  donation.history.push({ status: to, by, note, at: new Date() });
}

/** Safe-until time, capped by the category's maximum safe window. */
export function computeSafeUntil(category, cookedAt, hours) {
  const max = SAFE_HOURS[category];
  if (!max) throw new HttpError(400, 'Unknown food category.');
  const h = Math.min(hours ?? max, max);
  return new Date(new Date(cookedAt).getTime() + h * 3_600_000);
}

/**
 * Serverless functions cannot run cron jobs, so expiry is enforced lazily:
 * every read of donations first expires anything past its safe window.
 */
export async function expireStale(Donation) {
  const now = new Date();
  await Donation.updateMany(
    { status: { $in: ACTIVE }, safeUntil: { $lt: now } },
    { $set: { status: 'expired' }, $push: { history: { status: 'expired', at: now, note: 'Safe time window ended' } } },
  );
}
