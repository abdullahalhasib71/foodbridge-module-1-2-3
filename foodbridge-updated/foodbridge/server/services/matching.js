import User from '../models/User.js';
import { notify } from './notify.js';

/**
 * Smart matching.
 *
 * Candidates are verified organizations and volunteers near the food.
 * Each candidate gets a score in [0, 1]:
 *
 *   score = 0.50 * proximity + 0.25 * capacityFit + 0.25 * reliability
 *
 *   proximity   = 1 - distance / searchRadius
 *   capacityFit = min(capacity, servings) / max(capacity, servings)
 *   reliability = completed / accepted   (0.8 for newcomers, so they still get chances)
 *
 * The search starts at 3 km and widens to 8 km and 15 km if nobody is found.
 */
export const WEIGHTS = { proximity: 0.5, capacity: 0.25, reliability: 0.25 };
export const RADII_KM = [3, 8, 15];
export const VOLUNTEER_CAPACITY = 25; // servings one volunteer can reasonably carry

export function scoreCandidate(candidate, servings) {
  const { distanceKm, radiusKm, role, capacity, completed = 0, accepted = 0 } = candidate;
  const proximity = Math.max(0, 1 - distanceKm / radiusKm);
  const cap = role === 'partner' ? capacity || 50 : VOLUNTEER_CAPACITY;
  const capacityFit = Math.min(cap, servings) / Math.max(cap, servings);
  const reliability = accepted > 0 ? Math.min(1, completed / accepted) : 0.8;
  const score =
    WEIGHTS.proximity * proximity + WEIGHTS.capacity * capacityFit + WEIGHTS.reliability * reliability;
  return Math.round(score * 10_000) / 10_000;
}

export async function findMatches(donation, { limit = 5 } = {}) {
  for (const radiusKm of RADII_KM) {
    const nearby = await User.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [...donation.location.coordinates] },
          distanceField: 'distance',
          maxDistance: radiusKm * 1000,
          spherical: true,
          query: {
            role: { $in: ['partner', 'volunteer'] },
            status: 'verified',
            _id: { $ne: donation.donor?._id ?? donation.donor },
          },
        },
      },
      { $limit: 50 },
      { $project: { name: 1, role: 1, capacity: 1, completed: 1, accepted: 1, distance: 1 } },
    ]);

    if (nearby.length) {
      const ranked = nearby
        .map((u) => ({ ...u, score: scoreCandidate({ ...u, distanceKm: u.distance / 1000, radiusKm }, donation.servings) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
      return { radiusKm, matches: ranked };
    }
  }
  return { radiusKm: RADII_KM.at(-1), matches: [] };
}

export async function alertMatches(donation) {
  const { radiusKm, matches } = await findMatches(donation);
  await notify(
    matches.map((m) => m._id),
    {
      title: `${donation.servings} servings available nearby`,
      body: `${donation.title}, ${donation.address.area}. Safe until ${donation.safeUntil.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' })}.`,
      link: `/donations/${donation._id}`,
    },
  );
  return { radiusKm, count: matches.length };
}
