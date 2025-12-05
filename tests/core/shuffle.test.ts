import { test, describe } from 'node:test';
import assert from 'node:assert';
import { shuffle } from '../../src/core/shuffle.ts';

describe('shuffle', () => {
  test('returns array of same length', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    assert.strictEqual(result.length, input.length);
  });

  test('contains all original elements', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    assert.deepStrictEqual(result.sort(), input.sort());
  });

  test('does not mutate original array', () => {
    const input = [1, 2, 3, 4, 5];
    const original = [...input];
    shuffle(input);
    assert.deepStrictEqual(input, original);
  });

  test('produces deterministic output with seed', () => {
    const input = [1, 2, 3, 4, 5];
    const result1 = shuffle(input, 42);
    const result2 = shuffle(input, 42);
    assert.deepStrictEqual(result1, result2);
  });

  test('produces different output with different seeds', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const result1 = shuffle(input, 42);
    const result2 = shuffle(input, 123);
    assert.notDeepStrictEqual(result1, result2);
  });

  test('handles empty array', () => {
    const result = shuffle([]);
    assert.deepStrictEqual(result, []);
  });

  test('handles single element array', () => {
    const result = shuffle([1]);
    assert.deepStrictEqual(result, [1]);
  });

  test('handles array with objects', () => {
    const input = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const result = shuffle(input, 42);
    assert.strictEqual(result.length, 3);
    assert.ok(result.every((item) => input.includes(item)));
  });

  test('actually shuffles (probabilistic test)', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    let differentCount = 0;

    // Run multiple shuffles and count how many differ from original
    for (let i = 0; i < 100; i++) {
      const result = shuffle(input);
      if (JSON.stringify(result) !== JSON.stringify(input)) {
        differentCount++;
      }
    }

    // At least 95% should be different (very unlikely to get same order by chance)
    assert.ok(
      differentCount >= 95,
      `Expected at least 95 different shuffles, got ${differentCount}`
    );
  });
});
