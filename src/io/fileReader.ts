/**
 * File reading and parsing for participant data
 * IO effects isolated here
 */

import { readFile } from 'node:fs/promises';
import type { Participant, Result } from '../types.ts';
import { ok, err } from '../types.ts';
import { validateParticipants, formatValidationErrors } from '../core/validate.ts';

/**
 * Reads and parses a JSON file containing participant data
 *
 * @param filePath - Path to the JSON file
 * @returns Result with validated participants or error
 */
export async function readParticipantsFile(
  filePath: string
): Promise<Result<Participant[], Error>> {
  // Read file
  let content: string;
  try {
    content = await readFile(filePath, 'utf-8');
  } catch (error) {
    const e = error as NodeJS.ErrnoException;
    if (e.code === 'ENOENT') {
      return err(new Error(`File not found: ${filePath}`));
    }
    if (e.code === 'EACCES') {
      return err(new Error(`Permission denied: ${filePath}`));
    }
    return err(new Error(`Failed to read file: ${e.message}`));
  }

  // Parse JSON
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    return err(new Error('Invalid JSON format'));
  }

  // Validate data
  const validationResult = validateParticipants(data);
  if (!validationResult.ok) {
    return err(new Error(`Validation failed:\n${formatValidationErrors(validationResult.error)}`));
  }

  return ok(validationResult.value);
}
