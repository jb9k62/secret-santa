import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readParticipantsFile } from '../../src/io/fileReader.ts';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(__dirname, '..', 'fixtures');

describe('readParticipantsFile', () => {
  test('reads and parses valid JSON file', async () => {
    const result = await readParticipantsFile(
      join(fixturesDir, 'valid-participants.json')
    );
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.value.length, 3);
      assert.strictEqual(result.value[0].name, 'Alice Smith');
      assert.strictEqual(result.value[0].email, 'alice@example.com');
    }
  });

  test('returns error for non-existent file', async () => {
    const result = await readParticipantsFile('/nonexistent/file.json');
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.match(result.error.message, /not found/i);
    }
  });

  test('returns error for invalid JSON', async () => {
    const result = await readParticipantsFile(
      join(fixturesDir, 'invalid-json.json')
    );
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.match(result.error.message, /invalid json/i);
    }
  });

  test('returns error for invalid participant data', async () => {
    const result = await readParticipantsFile(
      join(fixturesDir, 'invalid-participants.json')
    );
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.match(result.error.message, /validation failed/i);
    }
  });
});
