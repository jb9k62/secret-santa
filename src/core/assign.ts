/**
 * Secret Santa assignment algorithm
 * Creates a derangement - a permutation where no element appears in its original position
 * This ensures no one is assigned to themselves
 */

import type { Participant, Assignment, Result } from '../types.ts';
import { ok, err } from '../types.ts';
import { shuffle } from './shuffle.ts';

/**
 * Creates Secret Santa assignments ensuring no self-assignments
 * Uses a simple rotation after shuffle to guarantee derangement
 *
 * @param participants - List of participants
 * @param seed - Optional seed for deterministic assignment (useful for tests)
 * @returns Result with assignments or error if fewer than 2 participants
 */
export function assign(
  participants: readonly Participant[],
  seed?: number
): Result<Assignment[], Error> {
  if (participants.length < 2) {
    return err(new Error('Need at least 2 participants for Secret Santa'));
  }

  // Shuffle the participants
  const shuffled = shuffle(participants, seed);

  // Create assignments by pairing each person with the next in the shuffled list
  // This rotation guarantees no self-assignments
  const assignments: Assignment[] = shuffled.map((gifter, index) => ({
    gifter,
    recipient: shuffled[(index + 1) % shuffled.length],
  }));

  return ok(assignments);
}

/**
 * Validates that assignments form a valid derangement
 * Useful for testing
 */
export function isValidDerangement(assignments: Assignment[]): boolean {
  // Check no self-assignments
  const noSelfAssignments = assignments.every(
    (a) => a.gifter.email !== a.recipient.email
  );

  // Check everyone is assigned exactly once as gifter
  const gifters = new Set(assignments.map((a) => a.gifter.email));
  const allGiftersUnique = gifters.size === assignments.length;

  // Check everyone is assigned exactly once as recipient
  const recipients = new Set(assignments.map((a) => a.recipient.email));
  const allRecipientsUnique = recipients.size === assignments.length;

  // Check gifters and recipients are the same set
  const sameSet =
    [...gifters].every((g) => recipients.has(g)) &&
    [...recipients].every((r) => gifters.has(r));

  return (
    noSelfAssignments && allGiftersUnique && allRecipientsUnique && sameSet
  );
}
