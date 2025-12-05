#!/usr/bin/env node
/**
 * Secret Santa CLI
 * Functional Pipeline Architecture
 *
 * Usage:
 *   npm start -- participants.json
 *   npm start -- --dry-run participants.json
 */

import 'dotenv/config';
import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import type { MailgunConfig } from './types.ts';

interface CliOptions {
  filePath: string;
  dryRun: boolean;
  debug: boolean;
}
import { readParticipantsFile } from './io/fileReader.ts';
import { assign } from './core/assign.ts';
import {
  createMailgunSender,
  createMockSender,
  sendAllAssignments,
  validateMailgunConfig,
} from './io/emailSender.ts';

/**
 * Parse command line arguments
 */
function parseCliArgs(): CliOptions | null {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean', default: false },
      debug: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help) {
    printHelp();
    return null;
  }

  if (positionals.length === 0) {
    console.error('Error: Please provide a path to the participants file\n');
    printHelp();
    process.exit(1);
  }

  return {
    filePath: resolve(positionals[0]),
    dryRun: values['dry-run'] ?? false,
    debug: values.debug ?? false,
  };
}

/**
 * Print help message
 */
function printHelp(): void {
  console.log(`
Secret Santa Assignment CLI

Usage:
  npx secret-santa [options] <participants-file>

Options:
  --dry-run    Show assignments without sending emails
  --debug      Show detailed Mailgun configuration and errors
  -h, --help   Show this help message

Example:
  npm start -- participants.json
  npm start -- --dry-run participants.json

Participants file format (JSON):
  [
    { "name": "Alice", "email": "alice@example.com" },
    { "name": "Bob", "email": "bob@example.com" }
  ]

Environment variables (required unless --dry-run):
  MAILGUN_API_KEY    Your Mailgun API key
  MAILGUN_DOMAIN     Your Mailgun domain
  MAILGUN_FROM       Sender email address
  MAILGUN_REGION     Optional: 'us' or 'eu' (default: 'us')
`);
}

/**
 * Load Mailgun configuration from environment
 */
function loadMailgunConfig(): MailgunConfig | null {
  const apiKey = process.env.MAILGUN_API_KEY;
  const domain = process.env.MAILGUN_DOMAIN;
  const from = process.env.MAILGUN_FROM;
  const region = process.env.MAILGUN_REGION as 'us' | 'eu' | undefined;

  if (!apiKey || !domain || !from) {
    return null;
  }

  return { apiKey, domain, from, region };
}

/**
 * Main pipeline
 */
async function main(): Promise<void> {
  console.log('\n🎅 Secret Santa Assignment Tool\n');

  // 1. Parse CLI arguments
  const options = parseCliArgs();
  if (!options) return;

  // 2. Load configuration
  const config = loadMailgunConfig();
  if (!options.dryRun && !config) {
    console.error('Error: Mailgun configuration missing.');
    console.error('Set MAILGUN_API_KEY, MAILGUN_DOMAIN, and MAILGUN_FROM environment variables.');
    console.error('Or use --dry-run to test without sending emails.\n');
    process.exit(1);
  }

  // 3. Read participants file
  console.log(`Reading participants from: ${options.filePath}`);
  const participantsResult = await readParticipantsFile(options.filePath);
  if (!participantsResult.ok) {
    console.error(`\nError: ${participantsResult.error.message}\n`);
    process.exit(1);
  }
  const participants = participantsResult.value;
  console.log(`Found ${participants.length} participants\n`);

  // 4. Generate assignments
  console.log('Generating assignments...');
  const assignmentResult = assign(participants);
  if (!assignmentResult.ok) {
    console.error(`\nError: ${assignmentResult.error.message}\n`);
    process.exit(1);
  }
  const assignments = assignmentResult.value;

  // 5. Display assignments
  console.log('\nAssignments:');
  console.log('─'.repeat(40));
  assignments.forEach((a) => {
    console.log(`  ${a.gifter.name} → ${a.recipient.name}`);
  });
  console.log('─'.repeat(40));

  // 6. Validate and send emails
  if (options.debug && !options.dryRun) {
    console.log('\n[DEBUG] Validating Mailgun domain...');
    const validation = await validateMailgunConfig(config!);
    if (validation.ok) {
      console.log(`[DEBUG] Domain valid: ${validation.value.domain} (state: ${validation.value.state})`);
    } else {
      console.error(`[DEBUG] ${validation.error.message}`);
      console.error('[DEBUG] This likely means:');
      console.error('  - Wrong API key (check MAILGUN_API_KEY)');
      console.error('  - Wrong domain (check MAILGUN_DOMAIN)');
      console.error('  - Wrong region (try setting MAILGUN_REGION=eu if your domain is EU-based)');
      console.error('  - API key does not have access to this domain');
    }
  }

  console.log('\nSending emails...\n');
  const sender = options.dryRun ? createMockSender() : createMailgunSender(config!, options.debug);
  const results = await sendAllAssignments(assignments, sender);

  // 7. Report results
  if (results.failed.length > 0) {
    console.error('\nFailed to send to:');
    results.failed.forEach((f) => {
      console.error(`  - ${f.email}: ${f.error}`);
    });
  }

  console.log(`\n✅ Done! Sent ${results.sent}/${assignments.length} emails.`);

  if (options.dryRun) {
    console.log('\n(This was a dry run - no emails were actually sent)\n');
  }
}

// Run
main().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
