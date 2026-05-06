# Quickstart: Birthday & Greetings Assistant

**Audience**: developers picking up the feature for implementation, plus a manual smoke
test path for end-to-end validation against a sandbox WhatsApp account.

---

## 1. Prerequisites

- Node.js **20 LTS** (the project pins this in `.nvmrc`).
- A SQLCipher-capable build of `better-sqlite3`. The project's `package.json` ships an
  `install` script that picks the right prebuild for your platform.
- macOS / Linux / Windows with libsecret (Linux) installed for `keytar`.
- A **dedicated test WhatsApp account** for smoke tests. Do **not** point the daemon at
  your personal account during development — the WhatsApp ToS risk documented in the
  spec's Clarification Q1 applies even to dev usage.

---

## 2. Repository setup

```bash
# Clone and install
git clone <repo-url> birthday-assistant && cd birthday-assistant
nvm use         # picks up Node 20 from .nvmrc
npm ci          # installs deps; runs SQLCipher prebuild

# Build & lint
npm run build       # tsc strict; emits dist/
npm run lint        # ESLint + Prettier (no warnings allowed on changed files)
npm run typecheck   # tsc --noEmit, redundant with build but used in CI

# Test
npm run test            # Vitest, full unit + integration
npm run test:contract   # Contract tests (storage schema, user-commands, inference corpora)
npm run test:coverage   # Enforces ≥ 80 % line / ≥ 70 % branch
npm run bench           # Microbenchmarks; fails on regression > 5 %
```

---

## 3. First-run flow (manual smoke test)

This walks through the four constitutional gates by exercising the four user stories
end-to-end against a real (sandbox) WhatsApp account.

### 3.1 Pair the daemon to WhatsApp

```bash
npm run dev:pair
```

The CLI prints a QR code. On the test phone, open WhatsApp → Settings → Linked
Devices → "Link a device", and scan. The session is persisted (encrypted) in the local
DB; subsequent runs reuse it.

### 3.2 Onboard

Open the test phone, go to **"Message Yourself"**, and send any text. The daemon
responds with the onboarding flow from `contracts/user-commands.md` §1:
language → passphrase → keychain caching opt-in. Pick `en` and a memorable passphrase
for the smoke test.

### 3.3 US1 — Add and remind (P1, MVP)

In self-chat, send:

```
add Test Friend +15555550100 birthday 1990-06-14
```

Confirm at the prompt. Then jump the system clock for the smoke run:

```bash
npm run smoke:advance-clock -- --to 2026-06-13T08:55:00Z
```

The daemon should fire the reminder within ~30 s. Approve the draft (`send`); a
WhatsApp message goes to `+15555550100`. Verify on the recipient device.

**Pass criteria**:
- Reminder arrived in self-chat with a draft.
- Approval triggered an outbound message.
- `event_occurrence.status` flipped to `sent`; one `dispatch_attempt` row with
  `outcome = success`.

### 3.4 US2 — Inference (P2)

In self-chat, send (English example; the corpus tests cover all 5 languages):

```
Anna and Ben are getting married on June 14, 2026.
```

Confirm the proposed wedding anniversary. The daemon should ask for a phone number for
each unknown name (or skip).

**Pass criteria**:
- Inference proposes a `wedding_anniversary` event with `origin_date = 2026-06-14`.
- After confirmation, `event.inferred = 1` is set.
- A repeat of the same message in the same session does **not** propose again (false-positive
  guard).

### 3.5 US3 — Manage (P3)

```
list
edit Test Friend lang de
delete event Test Friend birthday
```

**Pass criteria**:
- `list` returns a structured group-by-month view.
- `edit` prompts for confirmation before persisting.
- `delete event` cascades — re-running `list` shows zero events for that contact.

### 3.6 Catch-up & retry edge cases

```bash
npm run smoke:simulate-offline -- --hours 6   # daemon pretends it was offline 6 h
```

Verify that any reminders due in the last 6 h fire on the next launch. Then simulate a
dispatch failure:

```bash
npm run smoke:fail-dispatch -- --transient
```

Approve a draft and watch the retry-with-backoff schedule (logged at `info` level). After
the 1 h budget expires, an actionable error appears in self-chat with `retry / edit /
cancel`.

---

## 4. Test layout (constitutional compliance)

| Layer | Path | Purpose | Constitution principle |
|---|---|---|---|
| Unit | `tests/unit/` | Pure-logic correctness for services, models, lib | II |
| Integration | `tests/integration/` | End-to-end via `FakeWhatsAppPort` | II + IV |
| Contract — schema | `tests/contract/storage-schema.test.ts` | Live DB schema must equal `contracts/storage-schema.sql` | I + II |
| Contract — UX | `tests/contract/user-commands.test.ts` | Reply shapes from `contracts/user-commands.md` | III |
| Contract — inference | `tests/contract/inference/{lang}/cases.yaml` | SC-005 reference corpora | II + IV |
| Bench | `bench/*.bench.ts` | p95 budgets per Principle IV | IV |

---

## 5. Common debugging entry points

```bash
# What's the current scheduler state and DB health?
npx birthday-assistant doctor

# Decrypt + dump the DB (requires passphrase)
npx birthday-assistant db:dump --pretty

# Replay a draft generation deterministically
npx birthday-assistant draft:preview --contact "Anna" --category birthday --lang de
```

---

## 6. What's intentionally NOT here for v1

- Multi-device sync — local-first means one daemon per device, no cross-device mirror.
- Backup / export — pencilled in for v2; the contract slot is reserved in
  `user-commands.md` §7.
- Voice notes / images / stickers in greetings — text only.
- Inference of any life event other than weddings and child births.
- Languages beyond `en/de/fr/it/es`.

If anything in this list is needed for v1, return to `/speckit-clarify` rather than
expanding scope here.
