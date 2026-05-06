# SocialMemory — Agent Guidance

This file is runtime guidance for Claude Code (and other coding agents) working in this
repository. It **defers to the project constitution** on every overlap; if anything here
ever conflicts with the constitution, the constitution wins.

- **Constitution**: [`.specify/memory/constitution.md`](.specify/memory/constitution.md) — version **1.0.0**, ratified 2026-05-06
- **Active spec**: [`specs/001-birthday-greetings-assistant/`](specs/001-birthday-greetings-assistant/)

## Project at a glance

SocialMemory is a single-user, **local-first** personal assistant that remembers
birthdays, wedding anniversaries, and child birthdays for the user's contacts and
proposes greetings to be delivered via the user's own WhatsApp account after explicit
per-occurrence approval. The product lives entirely on the user's device — no backend,
no cloud sync, no telemetry — and uses WhatsApp's "Message Yourself" self-chat as its
conversational surface.

## Constitution at a glance

The four principles every change must respect ([full text](.specify/memory/constitution.md)):

1. **Code Quality (NON-NEGOTIABLE)** — lint/format/type-check clean on changed lines; no
   dead code or speculative abstractions; PR review required; rule of three before
   extracting abstractions.
2. **Testing Standards (NON-NEGOTIABLE)** — test-first (Red → Green → Refactor); ≥ 80 %
   line / ≥ 70 % branch coverage on changed code; no flaky tests; deterministic CI.
3. **User Experience Consistency** — single design system; every interactive surface
   implements explicit empty/loading/error/success states; accessibility mandatory; all
   strings externalised for i18n.
4. **Performance Requirements** — measurable budgets declared per feature; benchmarks
   gate merges on > 5 % regression; optimisations driven by profiling data, not
   intuition.

Quality gates (static analysis, tests, performance, accessibility, security) and the
Spec Kit-driven review workflow are the merge contract. Read the constitution before
proposing any change to tooling, CI, or PR process.

## Spec Kit workflow

Every change is delivered through Spec Kit:

`/speckit-specify` → `/speckit-clarify` (optional) → `/speckit-plan` → `/speckit-tasks`
→ `/speckit-implement`

Spec artifacts live under `specs/<NNN>-<short-name>/`. Always read the active spec,
plan, and contracts **before** writing or modifying code for a feature.

## Active feature

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
`specs/001-birthday-greetings-assistant/plan.md`
<!-- SPECKIT END -->

Companion artifacts for the active feature:

- [`spec.md`](specs/001-birthday-greetings-assistant/spec.md) — what we're building and why (29 functional requirements, 8 success criteria, clarifications session 2026-05-06)
- [`research.md`](specs/001-birthday-greetings-assistant/research.md) — Phase 0 technology decisions
- [`data-model.md`](specs/001-birthday-greetings-assistant/data-model.md) — entities, schema, state machines
- [`contracts/storage-schema.sql`](specs/001-birthday-greetings-assistant/contracts/storage-schema.sql) — canonical SQLite/SQLCipher schema
- [`contracts/user-commands.md`](specs/001-birthday-greetings-assistant/contracts/user-commands.md) — conversational contract for the WhatsApp self-chat surface
- [`quickstart.md`](specs/001-birthday-greetings-assistant/quickstart.md) — dev setup + manual smoke test
- [`checklists/requirements.md`](specs/001-birthday-greetings-assistant/checklists/requirements.md) — spec quality checklist

## Tech stack (active feature)

- **Language**: TypeScript 5.5+ on Node.js 20 LTS.
- **Distribution**: single self-contained binary (`pkg` or `bun build --compile`); installed as a user service (launchd / systemd / Task Scheduler).
- **WhatsApp**: `@whiskeysockets/baileys` behind a `WhatsAppPort` interface; `FakeWhatsAppPort` for tests.
- **Storage**: SQLCipher-encrypted SQLite via `better-sqlite3` (or `@journeyapps/sqlcipher`); schema canonical at `contracts/storage-schema.sql`.
- **Crypto**: argon2id passphrase → key; `keytar` for OS keychain caching.
- **Time**: Luxon (TZ-aware, leap-day rule per spec).
- **NLU / inference**: pattern + curated lexicons + `chrono-node` (no LLMs — FR-018 forbids personal data leaving the device).
- **Tests**: Vitest + c8; Pino for local-only logs.

## Hard constraints from the spec (do not violate)

- **No personal data leaves the device** other than approved greetings transiting
  WhatsApp itself (FR-018). No telemetry, no cloud LLMs, no analytics endpoints.
- **No greeting dispatches without explicit per-occurrence user approval** (FR-008,
  SC-006). 100 % of sends must be auditable to a recorded approval.
- **Inference operates only in the user's primary language** — one of `en`, `de`, `fr`,
  `it`, `es` (FR-027, FR-028).
- **Sent-message logs purge after 90 days** (FR-021); contacts and events persist until
  the user deletes them.
- **Catch-up window is 24 h; dispatch retry budget is 1 h** (FR-023, FR-024). Don't
  shorten these without a spec change.
- **WhatsApp ToS trade-off**: the chosen personal-account automation operates outside
  WhatsApp's official API. The spec accepts this risk for v1; do not add behaviors that
  *increase* exposure (e.g., bulk sending, automated cold contact).

## Repository layout (top-level)

- `src/` — production code (organised per the Project Structure section of the active plan).
- `tests/` — `unit/`, `integration/`, `contract/` (mirrors the plan's test layout).
- `specs/` — Spec Kit artifacts; one directory per feature.
- `.specify/` — Spec Kit framework: templates, scripts, memory (constitution), extensions, hooks.
- `.claude/` — Claude Code skills and configuration.

## Common commands

| What | Command |
|---|---|
| Install deps | `npm ci` |
| Build | `npm run build` |
| Lint + format | `npm run lint` |
| Type-check | `npm run typecheck` |
| Run tests | `npm run test` |
| Coverage gate (≥ 80 % line / ≥ 70 % branch) | `npm run test:coverage` |
| Contract tests | `npm run test:contract` |
| Microbenchmarks (5 % regression gate) | `npm run bench` |
| Pair with WhatsApp (smoke test) | `npm run dev:pair` |
| Diagnostics | `npx birthday-assistant doctor` |

These scripts are pending implementation; names match those used in `quickstart.md`.

## Working agreements for agents

- Read the active spec, clarifications, plan, data-model, and contracts **before**
  changing code under `src/`.
- Update contracts (`user-commands.md`, `storage-schema.sql`) **before** the
  implementation that backs them, then keep the contract test green.
- Edit existing files; create new ones only when the plan's Project Structure section
  demands them.
- Don't add new external dependencies without recording the rationale in the plan's
  Complexity Tracking and re-running the Constitution Check.
- Don't add backwards-compatibility shims for code not yet in production — there is no
  production yet.
- Default to no comments. Only annotate non-obvious *why*, never *what*. Never write
  comments that reference current tasks, fixes, or PRs.
- When something is unclear, run `/speckit-clarify` rather than guessing. The spec
  workflow exists so implementation rests on a stable foundation.
