/**
 * Email sending functionality with Mailgun integration
 * IO effects isolated here
 */

import Mailgun from 'mailgun.js';
import FormData from 'form-data';
import type { Assignment, EmailSender, MailgunConfig, Result } from '../types.ts';
import { ok, err } from '../types.ts';

/**
 * Creates the email content for a Secret Santa assignment
 */
export function createEmailContent(assignment: Assignment): {
  subject: string;
  text: string;
  html: string;
} {
  const { gifter, recipient } = assignment;

  return {
    subject: `Your Secret Santa Assignment`,
    text: `Hi ${gifter.name}!\n\nYou have been assigned to give a gift to: ${recipient.name}\n\nHappy gift giving!\n\n- Secret Santa Bot`,
    html: `
      <h2>Hi ${gifter.name}!</h2>
      <p>You have been assigned to give a gift to:</p>
      <h3 style="color: #c41e3a;">${recipient.name}</h3>
      <p>Happy gift giving!</p>
      <p><em>- Secret Santa Bot</em></p>
    `.trim(),
  };
}

/**
 * Validates Mailgun domain configuration
 * Useful for debugging auth issues
 */
export async function validateMailgunConfig(config: MailgunConfig): Promise<Result<{ domain: string; state: string }, Error>> {
  const mailgun = new Mailgun(FormData);
  const url = config.region === 'eu' ? 'https://api.eu.mailgun.net' : undefined;

  const mg = mailgun.client({
    username: 'api',
    key: config.apiKey,
    url,
  });

  try {
    const domain = await mg.domains.get(config.domain);
    return ok({ domain: domain.name, state: domain.state });
  } catch (error) {
    const e = error as Error & { status?: number; details?: string };
    return err(new Error(`Domain validation failed: ${e.message} (status: ${e.status})`));
  }
}

/**
 * Creates a Mailgun-based email sender
 */
export function createMailgunSender(config: MailgunConfig, debug = false): EmailSender {
  const mailgun = new Mailgun(FormData);

  const url = config.region === 'eu' ? 'https://api.eu.mailgun.net' : undefined;

  if (debug) {
    console.log('\n[DEBUG] Mailgun config:');
    console.log(`  Domain: ${config.domain}`);
    console.log(`  From: ${config.from}`);
    console.log(`  Region: ${config.region || 'us (default)'}`);
    console.log(`  API URL: ${url || 'https://api.mailgun.net (default)'}`);
    console.log(`  API Key: ${config.apiKey.slice(0, 8)}...${config.apiKey.slice(-4)}`);
  }

  const mg = mailgun.client({
    username: 'api',
    key: config.apiKey,
    url,
  });

  return {
    async send(assignment: Assignment): Promise<Result<void, Error>> {
      const content = createEmailContent(assignment);

      try {
        const response = await mg.messages.create(config.domain, {
          from: config.from,
          to: [assignment.gifter.email],
          subject: content.subject,
          text: content.text,
          html: content.html,
        });
        if (debug) {
          console.log(`[DEBUG] Send success: ${JSON.stringify(response)}`);
        }
        return ok(undefined);
      } catch (error) {
        const e = error as Error & { status?: number; details?: string; type?: string };
        if (debug) {
          console.log(`[DEBUG] Send error:`, {
            message: e.message,
            status: e.status,
            details: e.details,
            type: e.type,
            fullError: JSON.stringify(e, Object.getOwnPropertyNames(e), 2),
          });
        }
        return err(new Error(`Failed to send email to ${assignment.gifter.email}: ${e.message}`));
      }
    },
  };
}

/**
 * Creates a mock email sender for dry-run mode
 * Logs emails to console instead of sending
 */
export function createMockSender(): EmailSender & { sentEmails: Assignment[] } {
  const sentEmails: Assignment[] = [];

  return {
    sentEmails,
    async send(assignment: Assignment): Promise<Result<void, Error>> {
      sentEmails.push(assignment);
      console.log(`  [DRY RUN] Would send to: ${assignment.gifter.email}`);
      console.log(`            Recipient: ${assignment.recipient.name}`);
      return ok(undefined);
    },
  };
}

/**
 * Sends all assignments using the provided sender
 */
export async function sendAllAssignments(
  assignments: Assignment[],
  sender: EmailSender
): Promise<{ sent: number; failed: Array<{ email: string; error: string }> }> {
  const results = { sent: 0, failed: [] as Array<{ email: string; error: string }> };

  for (const assignment of assignments) {
    const result = await sender.send(assignment);
    if (result.ok) {
      results.sent++;
    } else {
      results.failed.push({
        email: assignment.gifter.email,
        error: result.error.message,
      });
    }
  }

  return results;
}
