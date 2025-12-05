# Secret Santa App - Implementation Plan

A study of two architectural approaches for a Node.js CLI application using modern 2025 Node.js features.

## Project Overview

**Goal:** Build a Secret Santa gift assignment service that:
1. Reads participants (name, email) from a JSON file
2. Assigns each person a unique gift recipient (no self-assignments)
3. Emails each participant their assigned person via Mailgun

**Tech Stack:**
- Node.js 22+ with native TypeScript type stripping (`--experimental-strip-types`)
- Native test runner (`node:test`, `node:assert`)
- Mailgun.js for email
- dotenv for configuration
- No other dependencies

---

## Phase 1: Option 3 - Functional Pipeline Architecture

**Branch:** `functional-pipeline`

### 1.1 Project Setup
- [ ] Initialize git repository
- [ ] Create `package.json` with type: module
- [ ] Create `tsconfig.json` with erasableSyntaxOnly settings
- [ ] Create `.env.example` with required Mailgun variables
- [ ] Create `.gitignore` (node_modules, .env)
- [ ] Install dependencies: `dotenv`, `mailgun.js`

### 1.2 Type Definitions (`src/types.ts`)
- [ ] Define `Participant` type: `{ name: string; email: string }`
- [ ] Define `Assignment` type: `{ gifter: Participant; recipient: Participant }`
- [ ] Define `Config` type for Mailgun settings
- [ ] Define `Result<T, E>` type for error handling

### 1.3 Core Pure Functions (`src/core/`)

#### `src/core/shuffle.ts`
- [ ] Implement Fisher-Yates shuffle algorithm
- [ ] Accept optional seed parameter for deterministic testing
- [ ] Unit tests: verify randomness distribution, seed reproducibility

#### `src/core/assign.ts`
- [ ] Implement derangement algorithm (no one gets themselves)
- [ ] Pure function: `(participants: Participant[], seed?: number) => Assignment[]`
- [ ] Validate minimum 2 participants
- [ ] Unit tests: no self-assignments, all participants assigned, bijection property

#### `src/core/validate.ts`
- [ ] Validate participant data structure
- [ ] Check for duplicate emails
- [ ] Check for empty names/emails
- [ ] Pure function returning `Result<Participant[], ValidationError[]>`
- [ ] Unit tests: all validation cases

### 1.4 IO Effects (`src/io/`)

#### `src/io/fileReader.ts`
- [ ] Read JSON file using `fs/promises`
- [ ] Parse and delegate to validator
- [ ] Return `Result` type with clear error messages
- [ ] Integration test with fixture files

#### `src/io/emailSender.ts`
- [ ] Define `EmailSender` interface for dependency injection
- [ ] Implement `MailgunEmailSender` class
- [ ] Implement `MockEmailSender` for testing/dry-run
- [ ] Method: `sendAssignment(assignment: Assignment): Promise<Result<void, Error>>`
- [ ] Integration tests with mock

### 1.5 CLI Entry Point (`src/index.ts`)
- [ ] Parse command-line arguments (file path, dry-run flag)
- [ ] Load environment variables
- [ ] Orchestrate pipeline: read → validate → assign → send
- [ ] Provide clear console output with assignment summary
- [ ] Handle errors gracefully with user-friendly messages

### 1.6 Testing Strategy
- [ ] `tests/core/shuffle.test.ts` - Pure unit tests
- [ ] `tests/core/assign.test.ts` - Pure unit tests
- [ ] `tests/core/validate.test.ts` - Pure unit tests
- [ ] `tests/io/fileReader.test.ts` - Integration with fixtures
- [ ] `tests/io/emailSender.test.ts` - Integration with mock
- [ ] `tests/e2e.test.ts` - End-to-end with dry-run mode

### 1.7 Sample Data & Documentation
- [ ] Create `participants.example.json` with sample data
- [ ] Add usage instructions to console help
- [ ] Document npm scripts in package.json

---

## Phase 2: Option 2 - Modular Architecture with Interfaces

**Branch:** `modular-di`

### 2.1 Branch Setup
- [ ] Create new branch from initial commit (clean slate)
- [ ] Same package.json, tsconfig.json, .env setup

### 2.2 Type Definitions (`src/types.ts`)
- [ ] Same core types as Option 3
- [ ] Define interfaces: `IParser`, `IAssigner`, `IEmailer`
- [ ] Define `Dependencies` type for DI container

### 2.3 Parser Module (`src/parser.ts`)
- [ ] Implement `IParser` interface
- [ ] `parse(filePath: string): Promise<Result<Participant[], Error>>`
- [ ] Inline validation (not separate module)
- [ ] Unit tests with mock file system

### 2.4 Assigner Module (`src/assigner.ts`)
- [ ] Implement `IAssigner` interface
- [ ] `assign(participants: Participant[], options?: AssignOptions): Assignment[]`
- [ ] Options include seed for testing
- [ ] Same derangement algorithm as Option 3
- [ ] Unit tests for all edge cases

### 2.5 Emailer Module (`src/emailer.ts`)
- [ ] Implement `IEmailer` interface
- [ ] Constructor accepts Mailgun config
- [ ] `send(assignment: Assignment): Promise<Result<void, Error>>`
- [ ] `sendAll(assignments: Assignment[]): Promise<Result<void, Error>[]>`
- [ ] Unit tests with mock Mailgun client

### 2.6 CLI Entry Point (`src/index.ts`)
- [ ] Wire up dependencies manually (no DI framework)
- [ ] Same CLI interface as Option 3
- [ ] Demonstrate how interfaces enable swapping implementations

### 2.7 Testing Strategy
- [ ] `tests/parser.test.ts` - Mock fs, test parsing logic
- [ ] `tests/assigner.test.ts` - Pure unit tests
- [ ] `tests/emailer.test.ts` - Mock Mailgun client
- [ ] `tests/integration.test.ts` - Full flow with all mocks

---

## Comparison Study Notes

After both implementations, document observations:

### Code Organization
- Lines of code comparison
- Number of files/modules
- Import graph complexity

### Testability
- Test setup complexity
- Mock requirements
- Test isolation quality
- Coverage achievability

### Maintainability
- Ease of adding new features (e.g., exclusion rules)
- Ease of swapping email provider
- Clarity for new developers

### Trade-offs
- Option 3: More abstraction, cleaner core, but more indirection
- Option 2: More familiar patterns, but validation mixed with parsing

---

## Git Workflow

```
main
  │
  ├── functional-pipeline (Option 3 - implement first)
  │
  └── modular-di (Option 2 - implement second)
```

Each branch will be a complete, working implementation that can be compared side-by-side.

---

## Success Criteria

- [ ] Both implementations pass all tests
- [ ] Both can send real emails via Mailgun (tested manually)
- [ ] Both have dry-run mode for safe testing
- [ ] Both handle edge cases gracefully
- [ ] Code is clean, well-typed, and demonstrates the architectural pattern
