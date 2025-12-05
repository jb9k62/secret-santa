import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  validateParticipants,
  formatValidationErrors,
} from '../../src/core/validate.ts';

describe('validateParticipants', () => {
  test('accepts valid participants', () => {
    const data = [
      { name: 'Alice', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.value.length, 2);
    }
  });

  test('rejects non-array input', () => {
    const result = validateParticipants('not an array');
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.strictEqual(result.error.length, 1);
      assert.match(result.error[0].message, /must be an array/i);
    }
  });

  test('rejects null input', () => {
    const result = validateParticipants(null);
    assert.strictEqual(result.ok, false);
  });

  test('rejects single participant', () => {
    const data = [{ name: 'Solo', email: 'solo@example.com' }];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.some((e) => e.message.includes('at least 2')));
    }
  });

  test('rejects empty name', () => {
    const data = [
      { name: '', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.some((e) => e.message.includes('cannot be empty')));
      assert.ok(result.error.some((e) => e.index === 0));
    }
  });

  test('rejects whitespace-only name', () => {
    const data = [
      { name: '   ', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
  });

  test('rejects missing name', () => {
    const data = [
      { email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.some((e) => e.field === 'name'));
    }
  });

  test('rejects empty email', () => {
    const data = [
      { name: 'Alice', email: '' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
  });

  test('rejects invalid email format', () => {
    const data = [
      { name: 'Alice', email: 'not-an-email' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.some((e) => e.message.includes('Invalid email')));
    }
  });

  test('rejects email without domain', () => {
    const data = [
      { name: 'Alice', email: 'alice@' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
  });

  test('rejects email without @', () => {
    const data = [
      { name: 'Alice', email: 'alice.example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
  });

  test('rejects duplicate emails', () => {
    const data = [
      { name: 'Alice', email: 'same@example.com' },
      { name: 'Bob', email: 'same@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.some((e) => e.message.includes('Duplicate')));
    }
  });

  test('duplicate check is case-insensitive', () => {
    const data = [
      { name: 'Alice', email: 'Same@Example.com' },
      { name: 'Bob', email: 'same@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
  });

  test('rejects non-object participant', () => {
    const data = ['not an object', { name: 'Bob', email: 'bob@example.com' }];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.some((e) => e.message.includes('Must be an object')));
    }
  });

  test('collects multiple errors', () => {
    const data = [
      { name: '', email: 'invalid' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.error.length >= 2);
    }
  });

  test('accepts valid emails with various TLDs', () => {
    const data = [
      { name: 'Alice', email: 'alice@example.co.uk' },
      { name: 'Bob', email: 'bob@test.io' },
      { name: 'Carol', email: 'carol@company.museum' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, true);
  });

  test('accepts emails with plus signs', () => {
    const data = [
      { name: 'Alice', email: 'alice+santa@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const result = validateParticipants(data);
    assert.strictEqual(result.ok, true);
  });
});

describe('formatValidationErrors', () => {
  test('formats single error', () => {
    const errors = [{ field: 'name', message: 'Cannot be empty' }];
    const result = formatValidationErrors(errors);
    assert.strictEqual(result, '- name: Cannot be empty');
  });

  test('formats error with index', () => {
    const errors = [{ field: 'email', message: 'Invalid format', index: 2 }];
    const result = formatValidationErrors(errors);
    assert.strictEqual(result, '- email (participant 3): Invalid format');
  });

  test('formats multiple errors', () => {
    const errors = [
      { field: 'name', message: 'Cannot be empty', index: 0 },
      { field: 'email', message: 'Invalid format', index: 1 },
    ];
    const result = formatValidationErrors(errors);
    const lines = result.split('\n');
    assert.strictEqual(lines.length, 2);
  });
});
