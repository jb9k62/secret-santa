# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Secret Santa CLI tool that assigns gift-giving pairs and sends email notifications via Mailgun. Built with TypeScript using Node.js's native test runner and experimental strip-types feature (no build step required).

## Commands

```bash
# Run the CLI
npm start -- participants.json
npm start -- --dry-run participants.json

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

## Architecture

**Functional Pipeline Architecture** - The codebase separates pure functions from IO effects:

- `src/core/` - Pure functions with no side effects
  - `assign.ts` - Creates derangement assignments (shuffle + rotation ensures no self-assignments)
  - `shuffle.ts` - Fisher-Yates shuffle with optional seeded RNG for deterministic testing
  - `validate.ts` - Participant data validation

- `src/io/` - IO effects isolated here
  - `fileReader.ts` - File reading and JSON parsing
  - `emailSender.ts` - Mailgun integration with dependency injection via `EmailSender` interface

- `src/types.ts` - Shared types including `Result<T, E>` pattern for error handling

**Key Patterns:**
- Result type (`ok`/`err` helpers) for typed error handling instead of exceptions
- Dependency injection for email sender (enables mock sender for dry-run mode)
- Seeded random for deterministic test behavior

## Environment Variables

Required for sending emails (not needed with `--dry-run`):
- `MAILGUN_API_KEY`
- `MAILGUN_DOMAIN`
- `MAILGUN_FROM`
- `MAILGUN_REGION` (optional: 'us' or 'eu')

## Participants File Format

```json
[
  { "name": "Alice", "email": "alice@example.com" },
  { "name": "Bob", "email": "bob@example.com" }
]
```
