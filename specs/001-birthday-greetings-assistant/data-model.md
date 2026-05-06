# Phase 1 Data Model: Birthday & Greetings Assistant

**Date**: 2026-05-06
**Plan**: [plan.md](./plan.md)
**Canonical schema**: [contracts/storage-schema.sql](./contracts/storage-schema.sql)

This document is the human-readable companion to the SQLite schema. It explains entities,
attributes, relationships, validation rules, and state transitions in the language of
the spec, then the contracts file fixes the wire format.

---

## Entity overview

```
   ┌─────────────┐        1..N        ┌─────────────┐
   │   Contact   │◀──────────────────▶│    Event    │
   └─────────────┘                    └─────────────┘
         ▲                                    │
         │                                    │ 1..N (one per occurrence)
         │                                    ▼
         │                            ┌─────────────────┐
         │                            │ EventOccurrence │
         │                            └─────────────────┘
         │                                    │ 0..1
         │                                    ▼
         │                            ┌──────────────────┐
         │                            │  GreetingDraft   │
         │                            └──────────────────┘
         │                                    │ 0..N
         │                                    ▼
         │                            ┌──────────────────┐
         │                            │  DispatchAttempt │
         │                            └──────────────────┘

   ┌──────────────────┐
   │  Preferences     │  (singleton per install)
   └──────────────────┘
```

`Reminder` from the spec is materialized as the union of `EventOccurrence` (the
scheduled occurrence) plus the scheduler's in-memory next-fire selection — there is no
separate `Reminder` row, since every event has a deterministic next occurrence and the
scheduler always reads from `EventOccurrence`.

---

## Contact

A person who may receive a greeting. **Identified uniquely by phone number.**

| Field | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | Internal surrogate key. |
| `phone_e164` | TEXT NOT NULL UNIQUE | The natural key. Validated against E.164 (`^\+[1-9]\d{1,14}$`). Stored normalized. |
| `display_name` | TEXT NOT NULL | Free-form; may repeat across contacts. |
| `relationship` | TEXT NULL | Free-form label (`friend`, `family`, …). |
| `tone_override` | TEXT NULL | One of `warm`, `neutral`, `formal`, `playful`. Falls back to user default. |
| `language_override` | TEXT NULL | One of `en`, `de`, `fr`, `it`, `es`. Falls back to user primary language. |
| `created_at` | TEXT NOT NULL | ISO 8601 UTC. |
| `updated_at` | TEXT NOT NULL | ISO 8601 UTC. |

**Validation rules**:
- `phone_e164` must match E.164. Reject otherwise. (FR-001)
- Adding a contact whose `phone_e164` already exists triggers the merge-or-cancel UX, not
  silent insert. (FR-026)
- `display_name` is `TRIM`-ed; empty after trim → reject.

**Lifecycle**:
- Created → can be edited or deleted at any time. (FR-012)
- On delete, all `Event` rows for the contact are deleted (cascade). All
  `EventOccurrence`, `GreetingDraft`, and `DispatchAttempt` rows referenced by those
  events follow via cascade.

---

## Event

A recurring (default: annual) date-based occurrence linked to one Contact.

| Field | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | Internal surrogate. |
| `contact_id` | INTEGER NOT NULL | FK → `Contact.id` ON DELETE CASCADE. |
| `category` | TEXT NOT NULL | One of `birthday`, `wedding_anniversary`, `child_birthday`, `other`. (FR-002) |
| `origin_date` | TEXT NOT NULL | ISO 8601 date `YYYY-MM-DD`. The first occurrence; for `wedding_anniversary` this is the wedding day; for `child_birthday` the birth date. |
| `origin_year_known` | INTEGER NOT NULL | 0 or 1. When 0, the origin year is treated as "unknown" — used when the user supplies only `MM-DD`. |
| `recurrence` | TEXT NOT NULL DEFAULT 'annual' | Currently `annual` only; structured for future expansion. (FR-003) |
| `notes` | TEXT NULL | Free-form. |
| `inferred` | INTEGER NOT NULL DEFAULT 0 | 0/1. True if created from inference and confirmed by the user (FR-010). Used in observability to compute SC-005. |
| `created_at` | TEXT NOT NULL | ISO 8601 UTC. |
| `updated_at` | TEXT NOT NULL | ISO 8601 UTC. |

**Indexes**: `(contact_id)`, `(category, origin_date)`.

**Validation rules**:
- `(contact_id, category, origin_date)` is unique — prevents duplicate "wedding on
  June 14" entries for the same couple.
- For `wedding_anniversary`: the user-visible "year-N anniversary" is computed as
  `today.year - origin_date.year` when `origin_year_known = 1`.
- For `child_birthday`: the spec assumption is "annually recurring birthday starting on
  the next anniversary of the birth date" — the recurrence resolver (see below) skips
  the origin year.

**Lifecycle**:
- Inferred (proposed) → confirmed → active. Decline = no row inserted.
- Active → user may edit category, date, recurrence, notes. (FR-012)
- Active → deleted by user, or by cascade from Contact deletion.

---

## EventOccurrence

A single scheduled instance of an Event. The scheduler operates on these.

| Field | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `event_id` | INTEGER NOT NULL | FK → `Event.id` ON DELETE CASCADE. |
| `occurrence_date` | TEXT NOT NULL | ISO 8601 date in the user's local time zone. |
| `scheduled_fire_at` | TEXT NOT NULL | ISO 8601 UTC — when the reminder should fire (occurrence date + lead-time offset). |
| `status` | TEXT NOT NULL | See state machine. |
| `fired_at` | TEXT NULL | UTC, when the reminder was actually shown to the user. |
| `created_at` | TEXT NOT NULL | UTC. |
| `updated_at` | TEXT NOT NULL | UTC. |

**Indexes**: `(scheduled_fire_at, status)` — used by both the catch-up sweep and the
"next reminder" picker. `(event_id, occurrence_date)` UNIQUE — prevents double-fire.

**State machine** (matches FR-025):

```
        pending ─────────► fired ──────► sent          (happy path)
            │                  │
            │                  ├─► sent_late          (caught up after grace start, < 24h)
            │                  ├─► skipped            (user declined draft)
            │                  └─► failed_after_retries  (FR-024 budget exhausted)
            │
            └─► missed       (more than 24h late at next launch — surfaced via FR-017 belated flow)
```

Transitions:
- `pending → fired` when the scheduler dispatches the reminder UI to the user.
- `fired → sent` when a `DispatchAttempt` succeeds.
- `fired → sent_late` if the reminder was caught up after `scheduled_fire_at + grace`
  (where `grace` is the user's lead-time offset, typically 5–60 min) but still within
  24 h.
- `fired → skipped` if the user explicitly skips.
- `fired → failed_after_retries` if all retries within the 1 h window fail (FR-024).
- `pending → missed` on a launch where now > scheduled_fire_at + 24 h.

`missed` occurrences are surfaced via the belated-greeting flow (FR-017) but do not fire
a normal reminder.

---

## GreetingDraft

The proposed message attached to an EventOccurrence at the moment of reminder.

| Field | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `occurrence_id` | INTEGER NOT NULL UNIQUE | FK → `EventOccurrence.id` ON DELETE CASCADE. One draft per occurrence (regenerations overwrite). |
| `language` | TEXT NOT NULL | The language the draft was rendered in (per FR-029). |
| `tone` | TEXT NOT NULL | The tone applied (per FR-013). |
| `template_variant_id` | TEXT NOT NULL | Identifier of the template variant — used to enforce the 12-month no-repeat rule per contact. |
| `body` | TEXT NOT NULL | Final rendered message text. |
| `status` | TEXT NOT NULL | `proposed`, `edited`, `approved`, `sent`, `skipped`. |
| `edited_body` | TEXT NULL | Stored separately when the user edits, so we can compute SC-004 (approve-without-edit rate). |
| `created_at` | TEXT NOT NULL | UTC. |
| `updated_at` | TEXT NOT NULL | UTC. |

**State machine**:
```
proposed ─► (user edits) ─► edited ─► approved ─► sent
        ─► (user approves as-is) ────► approved ─► sent
        ─► (user skips) ──────────────► skipped
```

`approved` is a transient state captured for analytics; the row may move to `sent` in
the same DB transaction once dispatch succeeds.

---

## DispatchAttempt

A single attempt to send an approved draft via WhatsApp.

| Field | Type | Notes |
|---|---|---|
| `id` | INTEGER PK | |
| `draft_id` | INTEGER NOT NULL | FK → `GreetingDraft.id` ON DELETE CASCADE. |
| `attempt_number` | INTEGER NOT NULL | 1-based. |
| `started_at` | TEXT NOT NULL | UTC. |
| `completed_at` | TEXT NULL | UTC. |
| `outcome` | TEXT NOT NULL | `success`, `transient_error`, `permanent_error`. |
| `error_class` | TEXT NULL | e.g., `network`, `rate_limited`, `invalid_recipient`. |
| `error_detail` | TEXT NULL | Truncated, redacted message body for diagnostics. |

**Indexes**: `(draft_id, attempt_number)` UNIQUE.

The retry policy in FR-024 is implemented as: schedule next attempt at
`started_at + (30s * 2^(attempt_number - 1))`, capped so the cumulative wall-clock from
attempt #1 stays under 1 hour. After cap, `GreetingDraft.status` flips to
`failed_after_retries` and the user is notified.

**Retention**: Per FR-021, rows older than 90 days are purged on a daily sweep. The
purge runs against `DispatchAttempt` and `GreetingDraft` where the parent occurrence is
in a terminal state.

---

## Preferences (singleton)

| Field | Type | Notes |
|---|---|---|
| `id` | INTEGER PK CHECK(id = 1) | Singleton row. |
| `primary_language` | TEXT NOT NULL | One of `en`, `de`, `fr`, `it`, `es`. (FR-027) |
| `default_tone` | TEXT NOT NULL DEFAULT 'warm' | |
| `lead_time_days` | INTEGER NOT NULL DEFAULT 1 | (FR-004) |
| `same_day_reminder` | INTEGER NOT NULL DEFAULT 1 | 0/1. Whether to also remind on the event day. |
| `time_zone` | TEXT NOT NULL | IANA TZ identifier. |
| `belated_grace_days` | INTEGER NOT NULL DEFAULT 7 | (FR-017) |
| `inference_enabled` | INTEGER NOT NULL DEFAULT 1 | (FR-019) |
| `keychain_caching_enabled` | INTEGER NOT NULL DEFAULT 1 | If 0, daemon re-prompts for passphrase on every start. |
| `updated_at` | TEXT NOT NULL | UTC. |

---

## Schema versioning

Migrations live in `src/lib/storage/migrations/NNN_*.sql` and are applied in order at
startup. The current schema version is recorded in a `schema_version` table with a single
row. The contract test at `tests/contract/storage-schema.test.ts` diffs the live migrated
schema against `contracts/storage-schema.sql` — both must match.

---

## Privacy footprint summary

All entities live exclusively in the SQLCipher-encrypted local DB. No personal data
appears anywhere else: no logs to disk beyond `pino` redacted output, no telemetry, no
cloud copy. Per FR-018, the only personal data leaving the device is the body of an
explicitly approved greeting, transiting WhatsApp's protocol.
