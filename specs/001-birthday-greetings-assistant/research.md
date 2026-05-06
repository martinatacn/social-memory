# Phase 0 Research: Birthday & Greetings Assistant

**Date**: 2026-05-06
**Plan**: [plan.md](./plan.md)

This document records the technology and design decisions taken to satisfy the spec
under the constraints in the constitution and the Clarifications session of 2026-05-06.
Each entry follows the format: **Decision → Rationale → Alternatives considered**.

---

## 1. WhatsApp integration library

**Decision**: Use [`@whiskeysockets/baileys`](https://github.com/WhiskeySockets/Baileys),
the actively maintained TypeScript implementation of the WhatsApp Web multi-device
protocol. Wrap it behind a `WhatsAppPort` interface so tests can use a `FakeWhatsAppPort`.

**Rationale**:
- Native socket implementation (no Puppeteer / Chromium overhead) → lower memory and
  faster startup; fits the "always-running daemon" profile.
- Multi-device API (post-2021 protocol): the user can keep using WhatsApp on their phone
  while the daemon holds a paired session, which is the exact UX we need.
- Mature: battle-tested across many community projects, semantic-versioned, TypeScript
  types are first-class.
- Active maintenance under WhiskeySockets (the Adiwajshing fork is no longer maintained).

**Alternatives considered**:
- **`whatsapp-web.js`**: Puppeteer-based; spawns a headless Chromium per session; far
  heavier; rejected on memory and battery grounds.
- **WhatsApp Business / Cloud API (official)**: Rejected at the spec level (Clarification
  Q1) because template-only first-contact messaging breaks the "indistinguishable from a
  personal message" UX; requires business verification; charges per conversation.
- **`WPPConnect`**: Puppeteer-based fork of whatsapp-web.js; same drawbacks.

---

## 2. Where does the user actually "talk to" the assistant?

**Decision**: The assistant uses WhatsApp's built-in **"Message Yourself"** chat (the
self-chat, available since 2022 across all clients) as its conversational surface. The
daemon listens for incoming messages in that chat and replies in the same thread.

**Rationale**:
- The spec says "the user interacts with the assistant primarily by chatting with it in
  WhatsApp" and explicitly rejects a separate desktop/web client. With personal-account
  automation chosen (Q1 Option C), the assistant cannot be a separate WhatsApp contact —
  it operates *as* the user.
- The self-chat is the only WhatsApp surface that already exists, is private, and does
  not collide with conversations the user has with real contacts.
- Zero contact-list pollution: nothing the user sees while chatting with friends changes.
- Trivial onboarding: the user just opens "Message Yourself" and types.

**Alternatives considered**:
- **Dedicated "Assistant" contact**: Would require a second WhatsApp account / number,
  which the personal-account-automation model does not allow.
- **Hijacking a real chat (e.g., a notes group with one member)**: Too easy to confuse
  with real conversations; brittle to user actions.
- **Local CLI / desktop window**: Explicitly ruled out by the spec.

**Implication**: `conversation-service.ts` filters incoming `messages.upsert` events for
`fromMe === true && remoteJid === <user's own JID>`, which uniquely identifies self-chat
traffic.

---

## 3. Local storage with encryption at rest (FR-018, FR-020)

**Decision**: Use **SQLCipher**-encrypted SQLite via `better-sqlite3` (built against
SQLCipher) or `@journeyapps/sqlcipher`. Schema lives in `src/lib/storage/migrations/` and
is the canonical source for `contracts/storage-schema.sql`.

**Rationale**:
- SQLCipher provides transparent AES-256 page-level encryption with a long track record
  in production mobile/desktop apps. The encryption key derives from a user-controlled
  passphrase (FR-020).
- `better-sqlite3` is synchronous, fast, and easy to use; with the SQLCipher build it
  meets both performance and encryption needs in one library.
- SQL gives us migrations, indexes, and queryability we will want for catch-up sweeps and
  belated-greeting lookups (FR-017, FR-023).

**Alternatives considered**:
- **Plain SQLite + filesystem encryption** (e.g., FileVault / BitLocker): Rejected
  because it relies on an OS-level guarantee we cannot verify, and provides no protection
  on backups or clipboard-style copies of the file.
- **LevelDB / RocksDB with custom encryption**: Rejected — re-implementing query
  patterns we get for free in SQL.
- **Realm**: Has built-in encryption, but its data model is heavier and the upstream
  (MongoDB) has a different roadmap; SQLite is the more boring/correct choice here.

---

## 4. Key derivation and key storage

**Decision**: At first run, prompt the user (in self-chat) for a passphrase. Derive a
32-byte key with **argon2id** (memory: 64 MB, time: 3, parallelism: 1). Use that key as
the SQLCipher key. Optionally cache the derived key in the **OS keychain** (`keytar`) so
the daemon can reopen the database after a reboot without re-prompting; the user can
disable this and require the passphrase on every start.

**Rationale**:
- argon2id is the current best-practice memory-hard KDF; resists GPU attacks far better
  than PBKDF2.
- OS keychains (macOS Keychain, Windows Credential Vault, Linux libsecret) are protected
  by the OS account credential, which is itself the user-controlled credential that
  FR-020 requires.
- Two-tier model (passphrase first run, keychain after) is what most modern personal
  apps do (e.g., 1Password, Standard Notes).

**Alternatives considered**:
- **PBKDF2-HMAC-SHA256**: SQLCipher's default; rejected in favor of argon2id for
  resistance to GPU/ASIC attacks.
- **Always re-prompt for passphrase on start**: Rejected as the *default* UX (too
  intrusive for a background daemon that may auto-launch on login), but offered as a
  toggle for high-threat users.
- **Hardware-backed (Secure Enclave, TPM)**: Considered for v2; v1 sticks with the
  cross-platform keychain abstraction to avoid platform-specific code paths.

---

## 5. Multi-language inference (FR-009, FR-028, SC-005)

**Decision**: Pattern-based, deterministic, on-device NLU built from three components:
1. **Trigger lexicons** per language (`src/lib/nlu/triggers/{en,de,fr,it,es}.ts`)
   enumerating verbs, nouns, and idioms for "wedding" and "child birth" categories
   (e.g., DE: `Hochzeit`, `geheiratet`, `Trauung`, `Standesamt`, `getraut`).
2. **`chrono-node`** (with locale extensions for DE, FR, IT, ES) for natural-language
   date extraction. Where chrono coverage is weak, supplement with curated regex per
   locale.
3. **Heuristic name extraction**: extract proper-noun spans within ±10 tokens of the
   trigger, then resolve against existing contacts (FR-011); fall back to asking the
   user.

**Rationale**:
- FR-018 forbids transmitting personal data off-device for any reason other than the
  WhatsApp dispatch itself, ruling out cloud LLMs. A bundled local LLM would inflate the
  install footprint by gigabytes and add cold-start latency unbecoming of a daemon.
- Two narrow event categories make a curated lexicon tractable. Each language's lexicon
  fits in ~50–100 entries.
- Determinism is a feature: SC-005 demands measurable accuracy and a hard false-positive
  ceiling. Deterministic pattern matching is auditable and unit-testable; LLM outputs are
  not.

**Alternatives considered**:
- **Cloud LLM (Claude, GPT)**: Violates FR-018; rejected.
- **Local LLM (llama.cpp + a 3 B parameter model)**: ~2 GB on disk; cold-start latency
  blows the 30 s reminder budget; quality varies sharply by language. Rejected.
- **Open-source NER models (e.g., spaCy)**: Add ~500 MB per language for high-quality
  models, no measurable improvement over a curated lexicon for two narrow categories.
  Rejected.

**Risk**: Achieving SC-005's 90 % recall and < 5 % false-positive bounds across all 5
languages is non-trivial. Mitigation: maintain language-tagged reference corpora under
`tests/contract/inference/{lang}/` and treat regression on those tests as a release-blocker.

---

## 6. Greeting draft generation (FR-005, FR-029, SC-004)

**Decision**: Templated draft library with variant rotation. Each (category × language ×
tone) tuple has 5–10 phrasing variants in `src/i18n/{lang}.ts`. Drafts substitute the
recipient's name and any contextual tokens (e.g., wedding count year-N), then pick a
variant pseudo-randomly while avoiding repeats within a 12-month window.

**Rationale**:
- Local-only, deterministic, fast (< 50 ms p95).
- Easy to A/B-tune by adjusting templates without code changes.
- Pairs naturally with FR-013 (per-contact tone/language overrides).

**Alternatives considered**:
- **Local or cloud LLM**: Same FR-018 / footprint objections as inference. Rejected.
- **Single canonical phrasing per category**: Boring; users will learn to recognize the
  bot's style; SC-004 (≥ 60 % approve-without-edit) becomes harder to hit.

---

## 7. Recurrence and time-zone handling

**Decision**: Use **Luxon** for all date math. Recurrence is "annual" by default; the
recurrence resolver (`src/lib/time/recurrence.ts`) produces the next-occurrence DateTime
for any event in the user's TZ. Leap-day events (Feb 29) fire on Feb 28 in non-leap years
per the spec edge case; the user is asked once at event-creation time to confirm this
convention.

**Rationale**:
- Luxon is timezone-aware end-to-end (built on the IANA tz database via Intl) and has a
  saner API than `date-fns-tz` or raw `Intl.DateTimeFormat`.
- Annual recurrence is so simple we don't need rrule.

**Alternatives considered**:
- **`rrule.js`**: Overkill for "every year on (M, D)"; brings RFC 5545 baggage we don't
  need.
- **Native `Date`**: Disqualified by lack of TZ support.

---

## 8. Scheduler and catch-up policy (FR-023, FR-024, SC-002)

**Decision**: Custom scheduler in `src/services/scheduler-service.ts` driven by the
event store. On startup it (a) runs a **catch-up sweep** for any reminders whose
scheduled fire-time fell within the last 24 h while the daemon was offline, and (b)
schedules the next single fire-time using `setTimeout`. Each fire updates the DB and
reschedules. Failed dispatches are retried with **exponential backoff** (base 30 s,
factor 2, capped at 1 h cumulative) per FR-024, with state persisted so retries survive a
restart.

**Rationale**:
- Cron-style libraries (`node-cron`, `bree`) assume the process is always up. We
  explicitly need durable, persistence-driven scheduling for the catch-up case.
- Single timer at a time is simple, predictable, and avoids drift across thousands of
  events.

**Alternatives considered**:
- **`node-cron`**: No catch-up semantics; would silently drop missed reminders → fails
  FR-023.
- **`bullmq` / Redis-backed jobs**: Adds an external dependency, violating local-first.

---

## 9. Distribution / runtime

**Decision**: Distribute as a single self-contained Node.js binary built with **`pkg`**
or **`@yao-pkg/pkg`** (or `bun build --compile` if Bun adoption stays viable). Install
includes a platform-specific autostart hook:
- macOS: `launchd` plist in `~/Library/LaunchAgents/`
- Linux: systemd user unit
- Windows: Task Scheduler entry tied to user logon

**Rationale**:
- Avoids requiring users to install Node.js themselves.
- The platform autostart hook is the closest thing to "the assistant is always there"
  without a separate UI.

**Alternatives considered**:
- **Electron**: Adds ~150 MB per install for no UI we need (the user lives in WhatsApp).
- **Docker container**: Wrong end of the platform spectrum for a personal desktop tool.
- **`npm install -g`**: Requires Node.js as a system dependency; brittle for non-developer
  users.

---

## 10. Testing strategy (Constitution II)

**Decision**:
- **Unit tests** for every service and lib module; coverage ≥ 80 % line / ≥ 70 % branch
  enforced in CI (Vitest + c8).
- **Integration tests** behind `FakeWhatsAppPort` covering the four critical loops:
  (1) add → remind → approve → send, (2) inference → confirm → store, (3) catch-up
  on launch, (4) retry-backoff on dispatch failure.
- **Contract tests**: language-tagged inference corpora under
  `tests/contract/inference/{lang}/cases.yaml`; storage schema test that diffs the live
  migrated schema against `contracts/storage-schema.sql`.
- **Smoke / E2E**: a single manual smoke test documented in `quickstart.md`, plus a
  CI-gated E2E suite that runs against a sandbox WhatsApp account when a CI secret is
  present (skipped in PRs from forks).

**Rationale**: Satisfies Principle II (test-first, ≥ 80 % coverage, no flaky tests).
WhatsApp is the only true external dependency; isolating it behind a port lets the rest
of the codebase be exercised deterministically.

---

## 11. Performance budgets enforcement (Constitution IV)

**Decision**: Add Vitest microbenchmarks for:
- Draft generation per (category × language) — assert p95 < 50 ms.
- Inference scan over a 200-token user message — assert p95 < 100 ms.
- Catch-up sweep over 1,000 stored events — assert p95 < 1 s.

Bench results are written to `bench-results.json` per CI run; the PR job fails if any
budget regresses by > 5 % vs. the baseline on `main` (per Principle IV).

**Rationale**: Performance is a first-class principle; budgets must live in CI to stay
real. Microbenchmarks are cheap enough to run on every PR.

**Alternatives considered**:
- **No bench gate**: Drifts undetected; rejected by Principle IV.
- **`clinic.js`-only profiling**: Useful for diagnosis, not gating.

---

## 12. Open questions deferred to implementation phase

| Topic | Why deferred | Where it gets resolved |
|---|---|---|
| Exact passphrase prompt UX over self-chat (multi-message handshake vs. single message) | Cosmetic; depends on Baileys quirks around message ordering. | First implementation iteration. |
| Cross-platform autostart hook details (paths, permissions) | Platform specifics that don't change the architecture. | Per-platform installer scripts. |
| Migration strategy when adding a 6th language post-v1 | Out of v1 scope; lexicon files are versioned and isolated. | v2 planning. |
| Backup / device-loss recovery | Spec accepts "uninstall = wipe" for v1; backup is v2. | v2 planning. |

No open question blocks v1 implementation.
