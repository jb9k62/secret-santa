import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  createEmailContent,
  createMockSender,
  sendAllAssignments,
} from '../../src/io/emailSender.ts';
import type { Assignment } from '../../src/types.ts';

describe('createEmailContent', () => {
  const assignment: Assignment = {
    gifter: { name: 'Alice', email: 'alice@example.com' },
    recipient: { name: 'Bob', email: 'bob@example.com' },
  };

  test('creates subject line', () => {
    const content = createEmailContent(assignment);
    assert.ok(content.subject.includes('Secret Santa'));
  });

  test('includes gifter name in text', () => {
    const content = createEmailContent(assignment);
    assert.ok(content.text.includes('Alice'));
  });

  test('includes recipient name in text', () => {
    const content = createEmailContent(assignment);
    assert.ok(content.text.includes('Bob'));
  });

  test('includes gifter name in HTML', () => {
    const content = createEmailContent(assignment);
    assert.ok(content.html.includes('Alice'));
  });

  test('includes recipient name in HTML', () => {
    const content = createEmailContent(assignment);
    assert.ok(content.html.includes('Bob'));
  });

  test('HTML is properly formatted', () => {
    const content = createEmailContent(assignment);
    assert.ok(content.html.includes('<h2>'));
    assert.ok(content.html.includes('<h3'));
  });
});

describe('createMockSender', () => {
  test('tracks sent emails', async () => {
    const sender = createMockSender();
    const assignment: Assignment = {
      gifter: { name: 'Alice', email: 'alice@example.com' },
      recipient: { name: 'Bob', email: 'bob@example.com' },
    };

    await sender.send(assignment);

    assert.strictEqual(sender.sentEmails.length, 1);
    assert.strictEqual(sender.sentEmails[0].gifter.email, 'alice@example.com');
  });

  test('returns success result', async () => {
    const sender = createMockSender();
    const assignment: Assignment = {
      gifter: { name: 'Alice', email: 'alice@example.com' },
      recipient: { name: 'Bob', email: 'bob@example.com' },
    };

    const result = await sender.send(assignment);

    assert.strictEqual(result.ok, true);
  });
});

describe('sendAllAssignments', () => {
  test('sends all assignments', async () => {
    const sender = createMockSender();
    const assignments: Assignment[] = [
      {
        gifter: { name: 'Alice', email: 'alice@example.com' },
        recipient: { name: 'Bob', email: 'bob@example.com' },
      },
      {
        gifter: { name: 'Bob', email: 'bob@example.com' },
        recipient: { name: 'Carol', email: 'carol@example.com' },
      },
      {
        gifter: { name: 'Carol', email: 'carol@example.com' },
        recipient: { name: 'Alice', email: 'alice@example.com' },
      },
    ];

    const results = await sendAllAssignments(assignments, sender);

    assert.strictEqual(results.sent, 3);
    assert.strictEqual(results.failed.length, 0);
    assert.strictEqual(sender.sentEmails.length, 3);
  });

  test('tracks failures', async () => {
    // Create a sender that always fails
    const failingSender = {
      async send() {
        return { ok: false as const, error: new Error('Network error') };
      },
    };

    const assignments: Assignment[] = [
      {
        gifter: { name: 'Alice', email: 'alice@example.com' },
        recipient: { name: 'Bob', email: 'bob@example.com' },
      },
    ];

    const results = await sendAllAssignments(assignments, failingSender);

    assert.strictEqual(results.sent, 0);
    assert.strictEqual(results.failed.length, 1);
    assert.strictEqual(results.failed[0].email, 'alice@example.com');
    assert.ok(results.failed[0].error.includes('Network error'));
  });

  test('continues after failure', async () => {
    let callCount = 0;
    const partialFailingSender = {
      async send() {
        callCount++;
        if (callCount === 1) {
          return { ok: false as const, error: new Error('First fails') };
        }
        return { ok: true as const, value: undefined };
      },
    };

    const assignments: Assignment[] = [
      {
        gifter: { name: 'Alice', email: 'alice@example.com' },
        recipient: { name: 'Bob', email: 'bob@example.com' },
      },
      {
        gifter: { name: 'Bob', email: 'bob@example.com' },
        recipient: { name: 'Alice', email: 'alice@example.com' },
      },
    ];

    const results = await sendAllAssignments(assignments, partialFailingSender);

    assert.strictEqual(results.sent, 1);
    assert.strictEqual(results.failed.length, 1);
  });
});
