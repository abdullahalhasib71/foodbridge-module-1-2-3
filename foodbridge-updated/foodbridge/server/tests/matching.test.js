import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreCandidate } from '../services/matching.js';

const base = { radiusKm: 3, role: 'partner', capacity: 100, completed: 10, accepted: 10 };

test('closer candidates score higher', () => {
  assert.ok(scoreCandidate({ ...base, distanceKm: 0.5 }, 100) > scoreCandidate({ ...base, distanceKm: 2.5 }, 100));
});

test('large donations favour organizations with matching capacity', () => {
  const bigOrg = scoreCandidate({ ...base, distanceKm: 1, capacity: 300 }, 300);
  const smallOrg = scoreCandidate({ ...base, distanceKm: 1, capacity: 30 }, 300);
  assert.ok(bigOrg > smallOrg);
});

test('unreliable candidates rank below reliable ones', () => {
  const reliable = scoreCandidate({ ...base, distanceKm: 1 }, 100);
  const flaky = scoreCandidate({ ...base, distanceKm: 1, completed: 2 }, 100);
  assert.ok(reliable > flaky);
});

test('score stays within 0 and 1', () => {
  const best = scoreCandidate({ ...base, distanceKm: 0 }, 100);
  const worst = scoreCandidate({ ...base, distanceKm: 10, completed: 0, capacity: 1 }, 5000);
  assert.ok(best <= 1 && best > 0.99);
  assert.ok(worst >= 0);
});
