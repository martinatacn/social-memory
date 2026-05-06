# Implementation Plan: Birthday & Greetings Assistant

**Branch**: `001-birthday-greetings-assistant` | **Date**: 2026-05-06 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-birthday-greetings-assistant/spec.md`

## Summary

Build a single-user, **local-first** personal assistant that remembers birthdays, wedding
anniversaries, and child birthdays for the user's contacts, and proposes greetings to be
sent via the user's own WhatsApp account after explicit per-occurrence approval. The
assistant runs as a long-lived background **Node.js process** on the user's device, holds
a programmatic WhatsApp session via **Baileys** (operating against WhatsApp's ToS — risk
explicitly accepted in spec Clarification Q1), persists all data in an **encrypted SQLite
database (SQLCipher)**, and exposes its conversational surface through the user's
WhatsApp **self-chat** (the user messages themselves; the assistant reads and replies in
that chat). Inference (weddings → anniversaries; child births → child birthdays) and
greeting drafting are performed **fully on-device** using a curated multilingual lexicon
+ chrono-style date parsing + a templated draft library — keeping the local-first
guarantee in FR-018 intact (no LLM calls leak personal data off the device).

## Technical Context

**Language/Version**: TypeScript 5.5+ on Node.js 20 LTS
**Primary Dependencies**:
- `@whiskeysockets/baileys` — unofficial WhatsApp Web protocol library (no Puppeteer; native sockets)
- `better-sqlite3` with **SQLCipher** build (or `@journeyapps/sqlcipher`) — encrypted local SQL storage
- `argon2` — passphrase → key derivation
- `keytar` — OS keychain integration (macOS Keychain / Windows Credential Vault / libsecret) for caching the SQLCipher key
- `luxon` — time-zone-aware date math, recurrence handling, leap-day logic
- `chrono-node` (with multi-locale extensions) — natural-language date extraction across EN/DE/FR/IT/ES
- `pino` — local-only structured logging

**Storage**: Encrypted SQLite (SQLCipher) at `~/.config/birthday-assistant/db.sqlite` (or platform-equivalent path); WhatsApp session credentials stored in OS keychain.
**Testing**: Vitest with c8 coverage; `@whiskeysockets/baileys` is mocked for unit tests; one end-to-end test runs against a sandbox WhatsApp account in CI (gated behind a secret).
**Target Platform**: macOS, Linux, Windows desktop. Single-binary distribution via `pkg` or a thin platform installer; runs as a login-item / systemd user service / Windows scheduled task.
**Project Type**: Single-project CLI / background daemon (no frontend, no backend service).
**Performance Goals**:
- Reminder dispatch: p95 < 30 s after the configured fire time while the assistant is running (well under the user-facing 5-min budget in SC-002).
- Greeting draft generation (template-based): p95 < 50 ms.
- Message dispatch after user approval: p95 < 2 s under normal WhatsApp conditions.
- Catch-up sweep on launch: p95 < 1 s for up to 1,000 stored events.
**Constraints**:
- All personal data stays on-device (FR-018, FR-020). No third-party APIs other than WhatsApp itself.
- Encryption at rest using a key derived from a user-controlled credential (FR-020).
- 90-day rolling retention for sent-message logs (FR-021).
- Inference operates only in the user's primary language (FR-028).
- No greeting is dispatched without explicit per-occurrence approval (FR-008, SC-006).
**Scale/Scope**: Single user; up to ~1,000 contacts and ~3,000 events per user (sized for personal use). One concurrent WhatsApp session per install.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Code Quality (NON-NEGOTIABLE)

- ESLint + Prettier + `tsc --strict` configured and enforced in CI.
- Per-PR review required; the project ships with a `CODEOWNERS` file (single owner in v1, but the gate is real).
- Static-analysis warnings: zero on changed lines.
- **Status: PASS**.

### II. Testing Standards (NON-NEGOTIABLE)

- Vitest configured with coverage thresholds: line ≥ 80 %, branch ≥ 70 % (enforced as CI gate).
- Test layout: `tests/unit/`, `tests/integration/`, `tests/contract/`.
- WhatsApp adapter is behind an interface (`WhatsAppPort`) with a `FakeWhatsAppPort` test double — integration tests run without a real account.
- Inference is data-driven: corpus tests under `tests/contract/inference/{en,de,fr,it,es}/` validate SC-005 against curated reference sets per language.
- **Status: PASS**.

### III. User Experience Consistency

- Single conversational surface (WhatsApp self-chat) keeps interaction model uniform across all features.
- Every interactive flow (add contact, add event, infer-and-confirm, remind, approve, edit, send, error-after-retries) has explicit success/empty/loading/error responses defined in `contracts/user-commands.md`.
- All user-facing strings live in `src/i18n/{en,de,fr,it,es}.ts`; no hard-coded English strings in code.
- Accessibility is **deliberately delegated to WhatsApp** for v1. The product has no UI
  rendering layer of its own (no widgets, no focus management, no DOM); every interaction
  lives in a WhatsApp chat thread, whose accessibility (screen-reader semantics, font
  scaling, keyboard nav on desktop clients) is provided by Meta's WhatsApp clients on
  each platform. This is a deliberate, scope-driven exception to Principle III's
  "mandatory keyboard nav / focus indicators / screen-reader semantics" clause: those
  clauses presume a UI rendering layer we explicitly do not build.
- **Status: PASS**.

### IV. Performance Requirements

- Performance budgets declared above and enforced via Vitest microbenchmarks for draft generation, inference, and catch-up sweeps.
- WhatsApp dispatch p95 measured against the FakeWhatsAppPort with realistic latency injection.
- No optimization without profiling — `clinic.js` is the chosen profiler when budgets regress.
- **Status: PASS**.

### Initial Gate Verdict

All four principles **PASS** with no unjustified deviations. One trade-off is logged in
**Complexity Tracking** below: operating outside WhatsApp's official API. This is a
spec-level decision (Clarification Q1) rather than a constitutional violation, and the
spec already documents user acceptance.

## Project Structure

### Documentation (this feature)

```text
specs/001-birthday-greetings-assistant/
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 output (technology decisions + open questions resolved)
├── data-model.md        # Phase 1 output (entities, schema, state transitions)
├── quickstart.md        # Phase 1 output (developer onboarding + manual smoke test)
├── contracts/           # Phase 1 output
│   ├── user-commands.md # Natural-language interaction contract (what the user can say)
│   └── storage-schema.sql  # Canonical SQLite schema (SQLCipher-compatible)
├── checklists/
│   └── requirements.md  # Existing spec quality checklist
└── tasks.md             # Phase 2 output (NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── index.ts                       # Daemon entry point; bootstraps adapters and scheduler
├── config/
│   ├── paths.ts                   # XDG-style platform paths
│   └── settings.ts                # Persistent user preferences (lead time, language, tone)
├── i18n/
│   ├── index.ts
│   ├── en.ts | de.ts | fr.ts | it.ts | es.ts   # All user-facing strings + draft templates
├── models/
│   ├── contact.ts                 # Contact entity + validation (E.164 phone normalization)
│   ├── event.ts                   # Event entity (category, origin date, recurrence)
│   ├── event-occurrence.ts        # Event occurrences with status enum (data-model.md collapses spec's "Reminder" into this)
│   ├── greeting-draft.ts          # Draft + dispatch state machine
│   └── preferences.ts             # User preferences shape
├── services/
│   ├── contact-service.ts         # CRUD with phone-as-unique-key dedup
│   ├── event-service.ts           # CRUD + recurrence resolution + leap-day rule
│   ├── inference-service.ts       # Lexicon + chrono-node date extraction; per-language strategies
│   ├── draft-service.ts           # Template selection, variant rotation, override-language path
│   ├── scheduler-service.ts       # Catches up on launch (24-h grace), runs reminder loop
│   ├── dispatch-service.ts        # Approval → WhatsApp send with backoff retry (1-h budget)
│   └── conversation-service.ts    # Routes user messages from self-chat to the right command
├── lib/
│   ├── whatsapp/
│   │   ├── port.ts                # WhatsAppPort interface
│   │   ├── baileys-adapter.ts     # Real adapter (Baileys)
│   │   └── fake-adapter.ts        # In-memory fake for tests
│   ├── storage/
│   │   ├── port.ts                # StoragePort interface
│   │   ├── sqlite-adapter.ts      # SQLCipher-backed adapter
│   │   └── migrations/
│   │       └── 001_initial.sql
│   ├── crypto/
│   │   ├── kdf.ts                 # argon2 passphrase → key
│   │   └── keychain.ts            # OS keychain wrapper (keytar)
│   ├── time/
│   │   ├── recurrence.ts          # Annual recurrence + leap-day handling (Luxon)
│   │   └── timezones.ts           # User TZ resolution
│   └── nlu/
│       ├── triggers/{en,de,fr,it,es}.ts  # Curated wedding/birth lexicons
│       └── name-extractor.ts      # Heuristic name extraction near trigger
└── cli/
    └── doctor.ts                  # `birthday-assistant doctor` for diagnostics

tests/
├── contract/
│   ├── inference/{en,de,fr,it,es}/  # Reference corpora for SC-005
│   ├── user-commands.test.ts        # Verifies contract in contracts/user-commands.md
│   └── storage-schema.test.ts       # Verifies live schema matches contracts/storage-schema.sql
├── integration/
│   ├── reminder-flow.test.ts        # End-to-end with FakeWhatsAppPort: add → remind → approve → send
│   ├── inference-flow.test.ts       # Mention → confirm → store → reminder
│   ├── catch-up.test.ts             # 24-h grace window behavior
│   ├── retry-backoff.test.ts        # Failed send retry policy
│   └── encryption.test.ts           # Wrong passphrase fails to open DB
└── unit/
    ├── services/                    # Per-service tests
    ├── lib/                         # Per-lib tests (recurrence, kdf, name-extractor, ...)
    └── models/                      # Validation tests
```

**Structure Decision**: Single-project layout (Option 1 from the template). The product
is a self-contained background daemon with no separate frontend, backend, or mobile
component. The directory split above mirrors the four constitutional principles by giving
each cross-cutting concern (testing, i18n, encryption, performance budgets) a dedicated
home, and keeps every external dependency behind a `lib/*/port.ts` interface so unit
tests stay deterministic.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Operating against WhatsApp's official API (Baileys, personal-account automation) | Required by spec Clarification Q1 (Option C). Without it, recipient opt-in / WhatsApp Business templates would gut the "feels like a personal message" UX, which is core to the product's value. | Official WhatsApp Cloud API rejected in Q1: forces template approval per language, charges per conversation, and breaks the "indistinguishable from a personal message" requirement that makes the assistant useful. |
| Pattern + lexicon NLU instead of an LLM-backed extractor | FR-018 forbids transmitting personal data off-device for any reason except WhatsApp dispatch. A cloud LLM would violate this. A bundled local LLM would inflate install size by GB and miss the daemon-class footprint we need on user laptops. | Local LLM rejected: install bloat (GB-scale weights), startup latency, and inconsistent quality across the 5 supported languages. Lexicons + chrono-node are deterministic, unit-testable, and trivially auditable for SC-005's accuracy and false-positive bounds. |
| Message-dispatch performance budget set to p95 < 2 s (vs. constitutional default "primary interaction complete < 1 s") | Round-trip time is dominated by WhatsApp's own protocol and recipient connectivity, both outside our control. Tightening below 2 s would force false negatives in the bench gate without any code change being able to fix them. | Default 1 s budget rejected because it would gate merges on WhatsApp's network latency — over which we have no causal lever. The 2 s budget still keeps the user-perceived "approve → see confirmation" loop within UX expectations and remains tighter than typical async messaging budgets. |
