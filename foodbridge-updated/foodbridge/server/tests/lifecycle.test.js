import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canTransition, computeSafeUntil, transition } from '../services/lifecycle.js';

test('allows the normal donation journey', () => {
  const path = ['available', 'claimed', 'assigned', 'picked_up', 'delivered'];
  for (let i = 0; i < path.length - 1; i++) assert.ok(canTransition(path[i], path[i + 1]), `${path[i]} -> ${path[i + 1]}`);
});

test('blocks skipping steps or reviving finished donations', () => {
  assert.equal(canTransition('available', 'delivered'), false);
  assert.equal(canTransition('picked_up', 'cancelled'), false);
  assert.equal(canTransition('expired', 'available'), false);
  assert.equal(canTransition('delivered', 'claimed'), false);
});

test('transition records history and rejects invalid moves', () => {
  const d = { status: 'available', history: [] };
  transition(d, 'claimed', 'u1');
  assert.equal(d.status, 'claimed');
  assert.equal(d.history.at(-1).status, 'claimed');
  assert.throws(() => transition(d, 'delivered', 'u1'), { status: 409 });
});

test('cooked food is capped at 4 hours even if the donor asks for more', () => {
  const cooked = new Date('2026-10-07T12:00:00Z');
  assert.equal(computeSafeUntil('biryani', cooked, 10).toISOString(), '2026-10-07T16:00:00.000Z');
  assert.equal(computeSafeUntil('rice_curry', cooked, 2).toISOString(), '2026-10-07T14:00:00.000Z');
  assert.equal(computeSafeUntil('packaged', cooked).toISOString(), '2026-10-10T12:00:00.000Z');
});
