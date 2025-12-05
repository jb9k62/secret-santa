/**
 * Core types for Secret Santa application
 * Functional Pipeline Architecture
 */

/** A participant in the Secret Santa exchange */
export type Participant = {
  name: string;
  email: string;
};

/** An assignment pairing a gifter with their recipient */
export type Assignment = {
  gifter: Participant;
  recipient: Participant;
};

/** Result type for operations that can fail */
export type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

/** Helper to create a success result */
export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

/** Helper to create a failure result */
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Validation error with field and message */
export type ValidationError = {
  field: string;
  message: string;
  index?: number;
};

/** Configuration for Mailgun email service */
export type MailgunConfig = {
  apiKey: string;
  domain: string;
  from: string;
  region?: 'us' | 'eu';
};

/** CLI options */
export type CliOptions = {
  filePath: string;
  dryRun: boolean;
};

/** Email sender interface for dependency injection */
export type EmailSender = {
  send(assignment: Assignment): Promise<Result<void, Error>>;
};
