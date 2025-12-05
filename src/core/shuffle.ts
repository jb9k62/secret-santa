/**
 * Fisher-Yates shuffle implementation with optional seeded RNG
 * Pure function - no side effects
 */

/** Simple seeded random number generator (Mulberry32) */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle algorithm
 * Returns a new shuffled array without mutating the original
 *
 * @param array - Array to shuffle
 * @param seed - Optional seed for deterministic shuffling (useful for tests)
 * @returns New shuffled array
 */
export function shuffle<T>(array: readonly T[], seed?: number): T[] {
  const result = [...array];
  const random = seed !== undefined ? seededRandom(seed) : Math.random;

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}
