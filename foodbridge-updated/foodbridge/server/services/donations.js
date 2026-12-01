import { randomInt } from 'node:crypto';
import Donation from '../models/Donation.js';
import { CHECKLIST, COOKED } from '../models/shared.js';
import { HttpError, sameId } from '../utils/http.js';
import { toPoint } from '../utils/geo.js';
import { computeSafeUntil } from './lifecycle.js';
import { alertMatches } from './matching.js';

export const newPickupCode = () => String(randomInt(100_000, 1_000_000));

export async function createDonation(input, user, extra = {}) {
  const cookedAt = input.cookedAt ?? new Date();
  const safeUntil = computeSafeUntil(input.category, cookedAt, input.safeHours);
  if (safeUntil <= new Date()) {
    throw new HttpError(400, 'This food is already past its safe time window, so it cannot be posted.');
  }
  if (COOKED.includes(input.category) && !CHECKLIST.every((c) => input.checklist?.includes(c))) {
    throw new HttpError(400, 'Confirm every item on the food safety checklist before posting cooked food.');
  }
  if (user.role === 'operator' && !input.onBehalf) {
    throw new HttpError(400, 'Add the caller’s name and phone number when posting on someone’s behalf.');
  }

  const donation = await Donation.create({
    donor: user._id,
    onBehalf: user.role === 'operator' ? input.onBehalf : undefined,
    title: input.title,
    category: input.category,
    servings: input.servings,
    foodType: input.foodType,
    notes: input.notes,
    imageUrl: input.imageUrl,
    address: input.address,
    location: input.location.type ? input.location : toPoint(input.location),
    cookedAt,
    safeUntil,
    checklist: input.checklist,
    history: [{ status: 'available', by: user._id }],
    ...extra,
  });

  const matched = await alertMatches(donation);
  return { donation, matched };
}

/** Who is collecting the food: the volunteer if one is assigned, otherwise the claiming organization. */
export const collectorOf = (d) => d.volunteer ?? d.claimedBy;

export const isCollector = (d, user) => sameId(d.volunteer, user) || sameId(d.claimedBy, user);

/**
 * Shape a donation for a given viewer. People not involved in a donation
 * see only an approximate location (about 1 km) and no street details or phone numbers.
 */
export function present(donation, user) {
  const d = donation.toJSON();
  const involved = user && (user.role === 'admin' || sameId(donation.donor, user) || isCollector(donation, user));

  if (!involved) {
    d.location = {
      type: 'Point',
      coordinates: d.location.coordinates.map((c) => Math.round(c * 100) / 100),
    };
    if (d.address) delete d.address.details;
    for (const who of ['donor', 'claimedBy', 'volunteer']) if (d[who]?.phone) delete d[who].phone;
    if (d.onBehalf) delete d.onBehalf.phone;
  }
  if (!user || !isCollector(donation, user)) delete d.pickupCode;
  d.approximate = !involved;
  return d;
}
