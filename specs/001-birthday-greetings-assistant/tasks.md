---

description: "Task list for the Birthday & Greetings Assistant feature implementation"
---

# Tasks: Birthday & Greetings Assistant

**Input**: Design documents from `/specs/001-birthday-greetings-assistant/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED. Constitution Principle II ("Testing Standards") is NON-NEGOTIABLE
and mandates test-first development with ≥ 80 % line / ≥ 70 % branch coverage on
changed code. Every implementation task in a user-story phase has at least one
preceding test task.

**Organization**: Tasks are grouped by user story (US1, US2, US3) so each story can
be implemented, tested, and demonstrated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Task can run in parallel with other [P] tasks in the same phase (different files, no dependencies)
- **[Story]**: User story label (US1, US2, US3) — required for user-story phases only
- File paths are absolute relative to the repository root

## Path Conventions

Single-project layout (per plan.md):

- Production code: `src/...`
- Tests: `tests/{contract,integration,unit}/...`
- Microbenchmarks: `bench/...`
- Spec artifacts: `specs/001-birthday-greetings-assistant/...`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project scaffolding so every subsequent task has somewhere to land.

- [x] Create the `src/`, `tests/{unit,integration,contract}/`, and `bench/` directory tree per the Project Structure section of `specs/001-birthday-greetings-assistant/plan.md`
- [x] Initialise the Node.js + TypeScript project: `package.json`, `tsconfig.json` with `strict: true` and `noUncheckedIndexedAccess: true`, `.nvmrc` pinned to Node 20 LTS, `.gitignore` covering `dist/`, `node_modules/`, and `*.sqlite`
- [x] [P] Configure ESLint + Prettier in `eslint.config.js` and `.prettierrc.json` with the rule sets required by Constitution Principle I (no warnings on changed lines)
- [x] [P] Configure Vitest + c8 coverage in `vitest.config.ts` with hard thresholds line ≥ 80 % / branch ≥ 70 % per Constitution Principle II
- [x] [P] Configure the microbenchmark harness in `bench/vitest.bench.config.ts` and the comparison script that fails CI on > 5 % regression vs `main` per Constitution Principle IV
- [x] [P] Configure Pino logging in `src/lib/logging.ts` with redaction defaults that prevent personal data (phone numbers, message bodies) from appearing in log output
- [x] [P] Wire CI configuration in `.github/workflows/ci.yml` running lint, typecheck, test (with coverage gate), contract tests, and bench gate on every PR
- [x] [P] Create empty i18n module skeletons at `src/i18n/index.ts` plus `src/i18n/{en,de,fr,it,es}.ts` exporting an empty strongly-typed `Strings` interface — content arrives in later phases

**Checkpoint**: `npm ci && npm run lint && npm run typecheck && npm run test` succeed on an empty repo.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure shared by every user story. **No US work can begin until this phase is complete.**

### Tests for Foundational (write FIRST per Principle II — Red → Green → Refactor)

- [x] [P] Contract test asserting the live migrated SQLite schema equals `specs/001-birthday-greetings-assistant/contracts/storage-schema.sql` byte-for-byte (after normalisation), in `tests/contract/storage-schema.test.ts`
- [x] [P] Unit tests for the argon2id KDF (deterministic key derivation, salt handling, parameter sanity) in `tests/unit/lib/crypto/kdf.test.ts`
- [x] [P] Unit tests for annual recurrence with the leap-day rule (Feb 29 → Feb 28 in non-leap years) and TZ-aware "next occurrence" math in `tests/unit/lib/time/recurrence.test.ts`
- [x] [P] Integration test verifying that a wrong passphrase fails to open the encrypted database with no fallback to plaintext, in `tests/integration/encryption.test.ts`

### Foundational Implementation

- [x] [P] Define the `StoragePort` interface (CRUD shape covering all entities in `data-model.md`) in `src/lib/storage/port.ts`
- [x] [P] Define the `WhatsAppPort` interface (pair, send-text, observe-incoming) in `src/lib/whatsapp/port.ts`
- [x] [P] Implement XDG-style cross-platform paths resolver (config, data, cache directories per OS) in `src/config/paths.ts`
- [x] [P] Implement TZ resolver (defaults from device, user override) in `src/lib/time/timezones.ts`
- [x] [P] Implement annual-recurrence + leap-day helpers using Luxon in `src/lib/time/recurrence.ts`
- [x] [P] Implement argon2id key-derivation in `src/lib/crypto/kdf.ts`
- [x] [P] Implement OS keychain wrapper around `keytar` (load, save, delete) in `src/lib/crypto/keychain.ts`
- [x] [P] Implement `FakeWhatsAppPort` (in-memory queue + scriptable failures) in `src/lib/whatsapp/fake-adapter.ts`
- [x] [P] Implement `BaileysAdapter` (real WhatsApp port using `@whiskeysockets/baileys`, with self-chat filter) in `src/lib/whatsapp/baileys-adapter.ts`
- [x] Author the canonical initial migration SQL (mirrors `contracts/storage-schema.sql`) in `src/lib/storage/migrations/001_initial.sql`
- [x] Implement `SqlCipherStorageAdapter` (opens SQLCipher DB, runs ordered migrations, exposes typed CRUD per `StoragePort`) in `src/lib/storage/sqlite-adapter.ts`
- [x] Implement the `Preferences` model + accessors (singleton row, validation, write-through) in `src/models/preferences.ts` and `src/config/settings.ts`
- [x] Implement the daemon entry point in `src/index.ts`: load paths, prompt for / load passphrase, derive key, open DB, run migrations, pair `WhatsAppPort`, start (empty) scheduler — all the wiring with no story-specific logic yet

**Checkpoint**: Tests T009–T012 pass. The daemon launches, opens an encrypted DB, and idles in a paired WhatsApp session — without doing anything user-visible yet.

---

## Phase 3: User Story 1 — Remember a date and send a greeting on time (Priority: P1) 🎯 MVP

**Goal**: User registers a contact + event explicitly; receives a reminder with a draft; approves; greeting is delivered via WhatsApp.

**Independent Test**: Add `Test Friend` with a phone and a birthday tomorrow; advance the clock; verify the daemon fires a reminder with a draft, accepts `send`, and dispatches to the recipient (per `quickstart.md` §3.3).

### Tests for User Story 1 (write FIRST — Red → Green → Refactor) ⚠️

- [x] [P] [US1] Contract test for the US1 subset of `contracts/user-commands.md` (onboarding, `add`, reminder/draft replies, `send`/`edit`/`regenerate`/`skip`, the **un-deliverable-recipient prompt per FR-016**, and the **single-reminder-for-multiple-events grouping per FR-015** — independent `send`/`edit`/`regenerate`/`skip` per draft within one reminder), in `tests/contract/user-commands.test.ts`
- [x] [P] [US1] Integration test for the full happy-path reminder flow (add → schedule → fire → approve → send) using `FakeWhatsAppPort`, in `tests/integration/reminder-flow.test.ts`
- [x] [P] [US1] Microbenchmark asserting draft generation p95 < 50 ms across all 5 languages × 4 categories in `bench/draft-generation.bench.ts`

### Models for User Story 1

- [x] [P] [US1] Implement the `Contact` model with E.164 normalisation and validation per FR-001 in `src/models/contact.ts`
- [x] [P] [US1] Implement the `Event` model with category enum, origin-date validation, recurrence default, and `inferred` flag in `src/models/event.ts`
- [x] [P] [US1] Implement the `EventOccurrence` model + status state machine (`pending`/`fired`/`sent`/`sent_late`/`skipped`/`failed_after_retries`/`missed`) per data-model.md in `src/models/event-occurrence.ts`
- [x] [P] [US1] Implement the `GreetingDraft` model with status state machine and the per-contact 12-month no-repeat rule helper in `src/models/greeting-draft.ts`

### Services for User Story 1

- [x] [P] [US1] Implement `ContactService` (CRUD with phone-as-natural-key dedup per FR-026) in `src/services/contact-service.ts`
- [x] [P] [US1] Implement `EventService` (CRUD; resolves the next occurrence using `recurrence.ts`; honours leap-day rule and "past date used as origin" semantics) in `src/services/event-service.ts`
- [x] [US1] Implement `DraftService` (selects a template variant for category × language × tone, fills tokens, enforces 12-month no-repeat per contact, supports per-contact language override per FR-029) in `src/services/draft-service.ts`
- [x] [US1] Implement `SchedulerService` minimal core (single-timer `setTimeout`, persistence-driven next-fire selection, transitions occurrences `pending → fired` and writes `GreetingDraft`; **groups all occurrences sharing the same calendar day in the user's TZ into one outbound reminder per FR-015** so `ConversationService` receives a single payload listing every draft for the day) in `src/services/scheduler-service.ts` — catch-up + retry are deferred to Polish
- [x] [US1] Implement `DispatchService` happy-path (approval → `WhatsAppPort.sendText` → mark draft `sent`, occurrence `sent`; surface immediate errors as actionable replies; on `invalid_recipient` errors **mark the occurrence un-deliverable per FR-016**, persist a flag on the contact, and emit the "fix the number" prompt per `contracts/user-commands.md` §5; **no retry yet** — handled in Polish) in `src/services/dispatch-service.ts` and `src/services/contact-service.ts`
- [x] [US1] Implement `ConversationService` US1 surface (parse self-chat messages, route to onboarding / `add` / `list` / reminder-reply commands; produce all reply shapes from `contracts/user-commands.md` §1, §2, §3-list, §5) in `src/services/conversation-service.ts`

### i18n Templates for User Story 1

- [x] [P] [US1] EN strings: command replies + `birthday` / `wedding_anniversary` / `child_birthday` / `other` draft templates × 4 tones × ≥ 5 variants in `src/i18n/en.ts`
- [x] [P] [US1] DE strings + draft templates in `src/i18n/de.ts`
- [x] [P] [US1] FR strings + draft templates in `src/i18n/fr.ts`
- [x] [P] [US1] IT strings + draft templates in `src/i18n/it.ts`
- [x] [P] [US1] ES strings + draft templates in `src/i18n/es.ts`

### Wiring for User Story 1

- [x] [US1] Wire onboarding (language pick → passphrase → keychain prompt) into `ConversationService` and `src/index.ts` first-run guard, in `src/services/conversation-service.ts` and `src/index.ts`

**Checkpoint**: All US1 tests green; the manual smoke test in `quickstart.md` §3.3 passes against `FakeWhatsAppPort`. MVP is shippable.

---

## Phase 4: User Story 2 — Infer dates from natural conversation (Priority: P2)

**Goal**: User mentions a wedding or child birth in self-chat; the assistant proposes the corresponding recurring event, asks for confirmation, and stores it linked to the right (possibly new) contact.

**Independent Test**: Send "Anna and Ben are getting married on June 14, 2026"; verify the assistant proposes a `wedding_anniversary` for Anna and Ben, asks for any missing phones, and on confirmation persists the event with `inferred = 1` (per `quickstart.md` §3.4).

### Tests for User Story 2 (write FIRST) ⚠️

- [x] [P] [US2] Reference inference corpus (positive + negative cases) for EN in `tests/contract/inference/en/cases.yaml`, with a loader test asserting ≥ 90 % recall and < 5 % false-positive rate per SC-005
- [x] [P] [US2] Reference inference corpus for DE in `tests/contract/inference/de/cases.yaml`, with the same SC-005 thresholds
- [x] [P] [US2] Reference inference corpus for FR in `tests/contract/inference/fr/cases.yaml`
- [x] [P] [US2] Reference inference corpus for IT in `tests/contract/inference/it/cases.yaml`
- [x] [P] [US2] Reference inference corpus for ES in `tests/contract/inference/es/cases.yaml`
- [x] [P] [US2] Integration test for the inference flow (free-text mention → proposal → confirmation → persisted `inferred = 1` event), including the FR-011 contact-resolution branches (zero / one / many name matches), in `tests/integration/inference-flow.test.ts`
- [x] [P] [US2] Microbenchmark asserting inference scan p95 < 100 ms over a 200-token message, in `bench/inference.bench.ts`

### Lexicons + Extractors for User Story 2

- [x] [P] [US2] EN trigger lexicon (wedding + child-birth verbs / nouns / idioms) in `src/lib/nlu/triggers/en.ts`
- [x] [P] [US2] DE trigger lexicon in `src/lib/nlu/triggers/de.ts`
- [x] [P] [US2] FR trigger lexicon in `src/lib/nlu/triggers/fr.ts`
- [x] [P] [US2] IT trigger lexicon in `src/lib/nlu/triggers/it.ts`
- [x] [P] [US2] ES trigger lexicon in `src/lib/nlu/triggers/es.ts`
- [x] [P] [US2] Implement the proper-noun / name-extractor heuristic (pulls candidate names within ±10 tokens of a trigger; resolves against `ContactService` per FR-011) in `src/lib/nlu/name-extractor.ts`

### Service + Wiring for User Story 2

- [x] [US2] Implement `InferenceService` combining the per-language lexicon, `chrono-node` date extraction, and the name-extractor; emits `InferenceProposal` objects per FR-009 / FR-028; respects `Preferences.inference_enabled` per FR-019; includes the session-scoped false-positive guard (signature memoisation), in `src/services/inference-service.ts`
- [x] [US2] Extend `ConversationService` with the free-text branch: route unknown user input through `InferenceService`, render the proposal reply per `contracts/user-commands.md` §4, handle confirmation/decline, persist via `EventService` and `ContactService`, in `src/services/conversation-service.ts`

**Checkpoint**: All US2 tests green (including SC-005 thresholds across all 5 languages); inference flow runs end-to-end with `FakeWhatsAppPort`. US1 still works.

---

## Phase 5: User Story 3 — Manage and customize stored people and events (Priority: P3)

**Goal**: User can list, view, edit, and delete contacts and events; can override tone or language per contact; can change global preferences; can wipe the assistant.

**Independent Test**: With pre-seeded contacts and events, run `list`, `show <name>`, `edit <name> <field> <value>`, `delete contact <name>`, `set tone for <name> formal`, and `wipe`; verify each command produces the contract reply and persists / cascades correctly (per `quickstart.md` §3.5).

### Tests for User Story 3 (write FIRST) ⚠️

- [x] [P] [US3] Extend `tests/contract/user-commands.test.ts` with the US3 subset of `contracts/user-commands.md` (`list`, `show`, `edit`, `delete`, `prefs`, `set`, `wipe`)
- [x] [P] [US3] Integration test for management flows: edit a contact, edit an event, delete a contact (cascade through occurrences / drafts / dispatch attempts), per-contact tone/language override applied to next draft, in `tests/integration/manage-flow.test.ts`

### Implementation for User Story 3

- [x] [US3] Add `list` / `show` / `edit` / `delete` handlers (with disambiguation prompt for multiple-match names per FR-011) to `src/services/conversation-service.ts`
- [x] [US3] Add `prefs` / `set` / `set ... for <name>` handlers wired through `src/config/settings.ts` and `ContactService`, in `src/services/conversation-service.ts`
- [x] [US3] Add the `wipe` command (passphrase confirmation → drop encrypted DB → clear keychain entry → return to first-run state, FR-022) in `src/services/conversation-service.ts` and `src/lib/storage/sqlite-adapter.ts`

**Checkpoint**: All three user stories independently pass their tests; users can run the full lifecycle from onboarding through management.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Reliability, observability, retention, distribution. These cut across all stories and are best layered on after the stories are independently validated.

### Reliability tests (write FIRST) ⚠️

- [x] [P] Integration test for the catch-up sweep: events scheduled while the daemon was offline within the 24-h grace window fire on next launch; events older than 24 h transition to `missed` and surface via the belated flow, in `tests/integration/catch-up.test.ts` (FR-023)
- [x] [P] Integration test for retry with exponential backoff on transient dispatch failure: 6 retries within 1 h, then `failed_after_retries` and an actionable user reply, in `tests/integration/retry-backoff.test.ts` (FR-024)
- [x] [P] Microbenchmark asserting catch-up sweep p95 < 1 s over 1,000 stored events in `bench/catch-up-sweep.bench.ts`

### Reliability implementation

- [x] Add the catch-up sweep (on launch, scan `event_occurrence` for `pending` rows whose `scheduled_fire_at` ≤ now − 24 h → mark `missed`; ≤ now → fire as `sent_late`-eligible) and the missed-event surface in `src/services/scheduler-service.ts`
- [x] Add exponential-backoff retries (base 30 s, factor 2, capped at 1 h cumulative) to `src/services/dispatch-service.ts` with persisted `dispatch_attempt` rows; wire `GreetingDraft.status` → `failed_after_retries` on cap; surface the `retry / edit / cancel` reply
- [x] Implement the belated-greeting flow (FR-017): on launch, surface any `missed` occurrences within `belated_grace_days` (default 7) and let the user `send` / `edit` / `skip`, in `src/services/conversation-service.ts` and `src/services/scheduler-service.ts`

### Retention, diagnostics, distribution

- [x] [P] Implement the daily 90-day retention sweep for `dispatch_attempt` and `greeting_draft` rows (FR-021) in `src/services/scheduler-service.ts` (separate periodic task) — covered by a unit test in `tests/unit/services/retention.test.ts`
- [x] [P] Implement the `birthday-assistant doctor` CLI (WhatsApp session state, scheduler state, DB health, retention sweep age, **SC-004 approve-without-edit ratio computed from `greeting_draft.edited_body`**, **SC-002 fire-time-accuracy summary computed from `event_occurrence.fired_at - scheduled_fire_at`**) in `src/cli/doctor.ts`
- [x] [P] Implement the `birthday-assistant draft:preview` CLI for deterministic draft preview per quickstart in `src/cli/draft-preview.ts`
- [x] [P] Add platform autostart hooks (macOS launchd plist generator, Linux systemd user unit generator, Windows Task Scheduler XML generator) in `src/cli/autostart.ts`

### Final validation

- [x] [P] Run the full coverage gate (`npm run test:coverage`) and confirm ≥ 80 % line / ≥ 70 % branch on all changed code; document any per-PR exceptions
- [x] [P] Run the bench gate (`npm run bench`) against `main` baseline and confirm no > 5 % regressions on draft-generation, inference, or catch-up benchmarks
- [ ] T077 Execute the manual smoke test in `quickstart.md` §3 against a sandbox WhatsApp account end-to-end (US1 → US2 → US3 → catch-up → retry); record results in the PR description
- [x] [P] Cross-language inference negative-case suite: a small corpus exercising primary-language switches (e.g., German wedding mention while primary language is English MUST NOT trigger a proposal, per FR-028), in `tests/contract/inference/cross-language/cases.yaml`
- [x] [P] Production WhatsApp pairing flow exposed to end users (`birthday-assistant pair` CLI: prints QR code + status; on first run after install the daemon enters this flow before onboarding), with a contract entry added to `contracts/user-commands.md` §0 and an integration test in `tests/integration/pairing-flow.test.ts`. Implementation in `src/cli/pair.ts`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 — Setup**: No dependencies; start immediately.
- **Phase 2 — Foundational**: Depends on Phase 1; **blocks** all user-story phases.
- **Phase 3 — User Story 1 (P1, MVP)**: Depends on Phase 2.
- **Phase 4 — User Story 2 (P2)**: Depends on Phase 2; can run after or in parallel with US1 once foundational is done.
- **Phase 5 — User Story 3 (P3)**: Depends on Phase 2; mostly independent of US1/US2 but extends the same `conversation-service.ts`, so coordinate file edits.
- **Phase 6 — Polish**: Depends on the user stories that the polish item cross-cuts. T068 / T069 / T070 (catch-up, retry, belated) require US1 in place. T071 / T072 / T073 / T074 are independent. T077 requires all phases to land.

### User Story Dependencies

- **US1 (P1)**: Independent of US2 and US3. Self-contained MVP.
- **US2 (P2)**: Logically independent — relies only on US1's `EventService` / `ContactService` shapes (already defined as part of Foundational data-model.md). Implementation touches `conversation-service.ts`, which US1 also touches; sequence accordingly.
- **US3 (P3)**: Independent of US2; depends on US1's CRUD layer.

### Within Each User Story

- Tests are authored **first** and observed to fail (Red).
- Models precede services; services precede conversation-service wiring.
- `i18n/{lang}.ts` files for US1 are independent of one another and parallelisable; they precede draft-service tests passing for that language.

### Parallel Opportunities

| Phase | Parallelisable group | Why |
|---|---|---|
| Setup | T003 / T004 / T005 / T006 / T007 / T008 | Different config files |
| Foundational tests | T009 / T010 / T011 / T012 | Different test files |
| Foundational impl | T013 / T014 / T015 / T016 / T017 / T018 / T019 / T020 / T021 | Different source files |
| US1 tests | T026 / T027 / T028 | Different test/bench files |
| US1 models | T029 / T030 / T031 / T032 | Different model files |
| US1 services | T033 / T034 | Different service files (T035–T038 are sequential due to shared deps & shared `conversation-service.ts`) |
| US1 i18n | T039 / T040 / T041 / T042 / T043 | One file per language |
| US2 corpora | T045 / T046 / T047 / T048 / T049 | One YAML per language |
| US2 lexicons | T052 / T053 / T054 / T055 / T056 / T057 | One file per language + extractor |
| US2 tests | T050 / T051 | Different test/bench files |
| US3 tests | T060 / T061 | Different test files |
| Polish reliability tests | T065 / T066 / T067 | Different test/bench files |
| Polish CLI / autostart | T071 / T072 / T073 / T074 / T075 / T076 | Different files |
| Polish inference negatives + pairing | T078 / T079 | Different test directory + new CLI |

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1: Setup
2. Phase 2: Foundational (CRITICAL — blocks all stories)
3. Phase 3: User Story 1
4. **STOP and VALIDATE**: Run `quickstart.md` §3.3 against `FakeWhatsAppPort`, then optionally against a sandbox WhatsApp account
5. Demo / dogfood

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. Add US1 → independent test → demo (MVP)
3. Add US2 → independent test → demo
4. Add US3 → independent test → demo
5. Polish (catch-up, retry, retention, distribution) → release candidate

### Parallel Team Strategy (single-developer fallback: serialise within each phase)

Once Foundational is green:

- Developer A: US1 (T026 → T044)
- Developer B: starts US2 lexicons + corpora (T045–T056) in parallel — independent of US1 services
- Developer C: starts US3 tests (T060–T061) in parallel — independent files
- Re-converge for `conversation-service.ts` integration (T038 → T059 → T062 → T063 → T064 → T070 sequenced)

### Polish Strategy

- Land catch-up + retry (T068 + T069) immediately after MVP — they are reliability-critical even though they live in Polish.
- Distribution (T074) and final smoke (T077) gate the release tag.

---

## Notes

- Constitution Principle II is NON-NEGOTIABLE: every implementation task in a user-story phase has at least one preceding test task. Do not invert the order.
- Constitution Principle IV gates merges on > 5 % bench regressions. T028, T051, T067 are not optional.
- Spec FR-018 (no personal data leaves the device) constrains every external dependency choice. Do not add any cloud SDK, telemetry library, or analytics dependency without spec amendment.
- The `[P]` marker indicates *potential* parallelism; it is not a guarantee that a task is risk-free to start in isolation. Always honour the dependency table above.
- Commit after each task or logical group, with a one-line subject referencing the task ID (e.g., `T034: implement EventService recurrence resolution`).
