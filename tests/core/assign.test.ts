import { test, describe } from 'node:test';
import assert from 'node:assert';
import { assign, isValidDerangement } from '../../src/core/assign.ts';
import type { Participant } from '../../src/types.ts';

const createParticipants = (count: number): Participant[] =>
  Array.from({ length: count }, (_, i) => ({
    name: `Person ${i + 1}`,
    email: `person${i + 1}@example.com`,
  }));

describe('assign', () => {
  test('returns error for empty array', () => {
    const result = assign([]);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.match(result.error.message, /at least 2 participants/);
    }
  });

  test('returns error for single participant', () => {
    const result = assign([{ name: 'Solo', email: 'solo@example.com' }]);
    assert.strictEqual(result.ok, false);
  });

  test('creates valid assignments for 2 participants', () => {
    const participants = createParticipants(2);
    const result = assign(participants, 42);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.value.length, 2);
      assert.ok(isValidDerangement(result.value));
    }
  });

  test('creates valid assignments for many participants', () => {
    const participants = createParticipants(10);
    const result = assign(participants, 42);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.value.length, 10);
      assert.ok(isValidDerangement(result.value));
    }
  });

  test('no one is assigned to themselves', () => {
    const participants = createParticipants(20);
    const result = assign(participants, 42);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      result.value.forEach((assignment) => {
        assert.notStrictEqual(
          assignment.gifter.email,
          assignment.recipient.email,
          `${assignment.gifter.name} was assigned to themselves`
        );
      });
    }
  });

  test('everyone gives exactly one gift', () => {
    const participants = createParticipants(10);
    const result = assign(participants, 42);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      const gifterEmails = result.value.map((a) => a.gifter.email);
      const uniqueGifters = new Set(gifterEmails);
      assert.strictEqual(uniqueGifters.size, participants.length);
    }
  });

  test('everyone receives exactly one gift', () => {
    const participants = createParticipants(10);
    const result = assign(participants, 42);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      const recipientEmails = result.value.map((a) => a.recipient.email);
      const uniqueRecipients = new Set(recipientEmails);
      assert.strictEqual(uniqueRecipients.size, participants.length);
    }
  });

  test('produces deterministic output with seed', () => {
    const participants = createParticipants(10);
    const result1 = assign(participants, 42);
    const result2 = assign(participants, 42);

    assert.strictEqual(result1.ok, true);
    assert.strictEqual(result2.ok, true);
    if (result1.ok && result2.ok) {
      assert.deepStrictEqual(result1.value, result2.value);
    }
  });

  test('produces different output with different seeds', () => {
    const participants = createParticipants(10);
    const result1 = assign(participants, 42);
    const result2 = assign(participants, 123);

    assert.strictEqual(result1.ok, true);
    assert.strictEqual(result2.ok, true);
    if (result1.ok && result2.ok) {
      assert.notDeepStrictEqual(result1.value, result2.value);
    }
  });

  test('works consistently across many iterations', () => {
    const participants = createParticipants(5);

    for (let seed = 0; seed < 100; seed++) {
      const result = assign(participants, seed);
      assert.strictEqual(result.ok, true);
      if (result.ok) {
        assert.ok(
          isValidDerangement(result.value),
          `Seed ${seed} produced invalid derangement`
        );
      }
    }
  });
});

describe('isValidDerangement', () => {
  test('returns true for valid derangement', () => {
    const assignments = [
      {
        gifter: { name: 'A', email: 'a@test.com' },
        recipient: { name: 'B', email: 'b@test.com' },
      },
      {
        gifter: { name: 'B', email: 'b@test.com' },
        recipient: { name: 'A', email: 'a@test.com' },
      },
    ];
    assert.strictEqual(isValidDerangement(assignments), true);
  });

  test('returns false for self-assignment', () => {
    const assignments = [
      {
        gifter: { name: 'A', email: 'a@test.com' },
        recipient: { name: 'A', email: 'a@test.com' },
      },
      {
        gifter: { name: 'B', email: 'b@test.com' },
        recipient: { name: 'B', email: 'b@test.com' },
      },
    ];
    assert.strictEqual(isValidDerangement(assignments), false);
  });

  test('returns false for duplicate gifter', () => {
    const assignments = [
      {
        gifter: { name: 'A', email: 'a@test.com' },
        recipient: { name: 'B', email: 'b@test.com' },
      },
      {
        gifter: { name: 'A', email: 'a@test.com' },
        recipient: { name: 'C', email: 'c@test.com' },
      },
    ];
    assert.strictEqual(isValidDerangement(assignments), false);
  });

  test('returns false for duplicate recipient', () => {
    const assignments = [
      {
        gifter: { name: 'A', email: 'a@test.com' },
        recipient: { name: 'C', email: 'c@test.com' },
      },
      {
        gifter: { name: 'B', email: 'b@test.com' },
        recipient: { name: 'C', email: 'c@test.com' },
      },
    ];
    assert.strictEqual(isValidDerangement(assignments), false);
  });
});
