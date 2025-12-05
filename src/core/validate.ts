/**
 * Validation functions for participant data
 * Pure functions - no side effects
 */

import type { Participant, Result, ValidationError } from '../types.ts';
import { ok, err } from '../types.ts';

/** Simple email regex - not exhaustive but catches common issues */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates a single participant
 */
function validateParticipant(
  data: unknown,
  index: number
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (typeof data !== 'object' || data === null) {
    errors.push({
      field: 'participant',
      message: 'Must be an object',
      index,
    });
    return errors;
  }

  const participant = data as Record<string, unknown>;

  // Validate name
  if (typeof participant.name !== 'string') {
    errors.push({
      field: 'name',
      message: 'Name must be a string',
      index,
    });
  } else if (participant.name.trim().length === 0) {
    errors.push({
      field: 'name',
      message: 'Name cannot be empty',
      index,
    });
  }

  // Validate email
  if (typeof participant.email !== 'string') {
    errors.push({
      field: 'email',
      message: 'Email must be a string',
      index,
    });
  } else if (participant.email.trim().length === 0) {
    errors.push({
      field: 'email',
      message: 'Email cannot be empty',
      index,
    });
  } else if (!EMAIL_REGEX.test(participant.email)) {
    errors.push({
      field: 'email',
      message: 'Invalid email format',
      index,
    });
  }

  return errors;
}

/**
 * Validates an array of participant data
 * Returns either validated participants or validation errors
 */
export function validateParticipants(
  data: unknown
): Result<Participant[], ValidationError[]> {
  const errors: ValidationError[] = [];

  // Check if data is an array
  if (!Array.isArray(data)) {
    return err([
      {
        field: 'participants',
        message: 'Participants must be an array',
      },
    ]);
  }

  // Validate each participant
  data.forEach((item, index) => {
    errors.push(...validateParticipant(item, index));
  });

  // If any validation errors, return them
  if (errors.length > 0) {
    return err(errors);
  }

  // Check for duplicate emails
  const participants = data as Participant[];
  const emails = participants.map((p) => p.email.toLowerCase());
  const duplicates = emails.filter((email, i) => emails.indexOf(email) !== i);

  if (duplicates.length > 0) {
    return err([
      {
        field: 'email',
        message: `Duplicate emails found: ${[...new Set(duplicates)].join(', ')}`,
      },
    ]);
  }

  // Check minimum count
  if (participants.length < 2) {
    return err([
      {
        field: 'participants',
        message: 'Need at least 2 participants',
      },
    ]);
  }

  return ok(participants);
}

/**
 * Formats validation errors into a human-readable string
 */
export function formatValidationErrors(errors: ValidationError[]): string {
  return errors
    .map((e) => {
      const location = e.index !== undefined ? ` (participant ${e.index + 1})` : '';
      return `- ${e.field}${location}: ${e.message}`;
    })
    .join('\n');
}
