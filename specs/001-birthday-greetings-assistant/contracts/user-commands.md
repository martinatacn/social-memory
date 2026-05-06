# User-Commands Contract

**Surface**: WhatsApp self-chat ("Message Yourself"), in the user's primary language.
**Audience**: This document is the contract for what the user can say, what the
assistant must say back, and how the conversation moves the system through state. It is
the spec-of-record for `tests/contract/user-commands.test.ts`.

The assistant always replies in the user's **primary language** (FR-027). The English
phrasings below are reference renderings; the i18n bundle in `src/i18n/{lang}.ts` carries
the canonical text for each language.

---

## Conversational principles (apply to every command)

1. **Confirm before persisting**. Every state change — adding/editing/deleting a contact
   or event, accepting an inferred event, sending a greeting — requires an explicit
   confirmation message. Single emoji or single-letter answers (`✅`, `y`, `yes`, `1`) are
   accepted in addition to natural-language confirmations.
2. **Default reply window**: the assistant waits up to 24 h for an answer to a question.
   After 24 h with no answer, the assistant retracts the question with a short message
   and the related state change is **not** persisted.
3. **Empty/error states are explicit**: never silent. Every command's failure case below
   has a concrete user-visible message.
4. **Idempotency**: repeating a command never duplicates state. The phone-as-natural-key
   rule (FR-026) protects contacts; the (event, occurrence_date) UNIQUE constraint
   protects occurrences.

---

## Command 1: Onboarding (first run)

**Trigger**: First message in the self-chat after install, or any message before
preferences are populated.

**Flow**:
1. Assistant: "Welcome! Which language should I work in? Reply with one of `en`, `de`,
   `fr`, `it`, `es`."
2. User: e.g., `de`.
3. Assistant: "Got it — **Deutsch**. Now please choose a passphrase to encrypt your data.
   Send it as a single message; I'll forget it after deriving the key."
4. User: passphrase.
5. Assistant: "Encryption is set up. Want me to remember the key in your OS keychain so
   I don't ask again on restart? Reply `yes` or `no`."
6. User: `yes` / `no`.
7. Assistant: "All set. Try `add Anna +41791112233 birthday 1990-06-14` or just tell me
   about a wedding/baby in your life and I'll learn from it."

**Failure cases**:
- Invalid language code → ask again, list the 5 options.
- Empty passphrase → ask again with a minimum-length note.

---

## Command 2: Add a contact + event explicitly

**Trigger phrases (EN)**:
- `add <name> <phone> <category> <date>`
- Free-form: `remember <name>'s birthday on <date>, phone <phone>`

**Required fields**: name, E.164 phone, category, date (or month-day for birthdays).

**Categories**: `birthday`, `wedding_anniversary` (or `anniversary`), `child_birthday`,
`other`.

**Happy path**:
1. Assistant: parses, normalizes phone to E.164, restates: "I'll remember **Anna**
   (+41 79 111 22 33) — *birthday* on **June 14**, recurring annually. Confirm?"
2. User confirms.
3. Assistant: "Saved. Next reminder: 2026-06-13 09:00 (1 day before, your TZ)."

**Empty/error states**:
- Invalid phone → "That phone number doesn't look like a valid international number.
  Could you re-send it in `+CCNNNNNNN` format?"
- Existing phone (FR-026) → "I already know a contact at that number: **Anna (school)**.
  Update that contact, or cancel?"
- Past wedding date with `wedding_anniversary` → "Got it — wedding on 2018-06-14, so
  next reminder is the **8th anniversary** on 2026-06-14."
- Feb-29 birthday → "Got it. In non-leap years I'll remind you on Feb 28 — okay with
  that convention?"

---

## Command 3: List, edit, delete

**Triggers (EN)**:
- `list` → all contacts and their upcoming events, grouped by month.
- `show <name>` → all events for that name (disambiguates if multiple).
- `edit <name> <field> <new value>` → e.g., `edit Anna phone +4179...`
- `delete contact <name>` / `delete event <name> <category>`

**Behaviors**:
- All write commands echo the proposed change and require confirmation.
- Delete cascades through to occurrences/drafts/dispatch attempts (per data model).
- Disambiguation prompt when a name resolves to multiple contacts:
  "I have 2 contacts named **Anna**: 1) +41791112233 (`friend`), 2) +33612345678
  (`family`). Which one?"

**Empty state**:
- `list` with no contacts → "You don't have any contacts yet. Try
  `add <name> <phone> <category> <date>` to start."

---

## Command 4: Inference (the differentiator)

**Trigger**: any free-form message containing a recognizable wedding or child-birth
mention in the user's primary language, with a parseable date.

**Flow**:
1. User (DE example): "Anna und Ben heiraten am 14. Juni 2026!"
2. Assistant: "Sounds like **Anna and Ben's wedding on 2026-06-14**. Should I remember
   this as their wedding anniversary (annually from 2027-06-14)?"
3. User: confirms.
4. Assistant resolves names against existing contacts (FR-011):
   - **Both unknown** → "I don't have **Anna** or **Ben** yet. Send the phone number for
     each — whichever you have. Reply `skip` to drop one." (At least one must be
     supplied to file the event.)
   - **One known, one unknown** → ask only for the missing phone.
   - **Both known** → "I'll attach the anniversary to **Anna** (+41 79…). Want it on
     **Ben** too?"
   - **Ambiguous (multiple Annas)** → list and ask which.
5. On confirm, store with `inferred = 1`.

**False-positive guard**:
- If the user declines, store the inference's *signature* (trigger phrase + date hash)
  in volatile memory for the rest of the session, and do not re-prompt on the same
  message body. (FR-009 corollary, edge case "Inference false positive")

**Inference disabled** (FR-019): when `preferences.inference_enabled = 0`, the assistant
never proposes events from free text. Free text outside known commands receives a brief
"I didn't recognize that as a command — try `help`."

---

## Command 5: Reminder + draft + send (the core loop)

**Trigger**: scheduler fires an `EventOccurrence` whose `scheduled_fire_at` has been
reached (live or via catch-up).

**Flow**:
1. Assistant: "Reminder: **Anna's birthday** is tomorrow (2026-06-14). Here's a draft:
   > *Liebe Anna, alles Gute zum Geburtstag! Ich denke an dich. — Martin*
   Reply `send`, `edit`, `regenerate`, or `skip`."
2. User picks one:
   - `send` → dispatch via WhatsApp, return success message + occurrence link.
   - `edit <new text>` (or `edit` then send the body in the next message) → store
     `edited_body`, prompt to send.
   - `regenerate` → new variant from the same template family (no repeats within 12 mo).
   - `skip` → mark `skipped`, no dispatch.

**Multiple events same day** (FR-015): single reminder lists all drafts, each labelled,
each accepts independent `send/edit/regenerate/skip`.

**Failure paths**:
- WhatsApp dispatch fails after retries (FR-024) → "I tried 6 times over the last hour
  and couldn't deliver Anna's greeting. Reply `retry`, `edit`, or `cancel`."
- Recipient phone invalid (FR-016) → "Anna's number looks invalid (`+99...`). Update it
  with `edit Anna phone <new>`, then I can retry."

**Belated** (FR-017, FR-023): If an occurrence was missed, on next launch the assistant
sends: "I missed reminding you about **Anna's birthday on 2026-06-14**. Within the
**7-day belated window** I can still help — reply `send`, `edit`, or `skip`."

---

## Command 6: Preferences

**Triggers**:
- `prefs` → show all preferences and their current values.
- `set <key> <value>` — keys are: `language`, `tone`, `lead_time`, `same_day`,
  `belated_grace`, `inference`, `keychain_caching`.
- `set tone for <name> <tone>` → contact-level override.
- `set language for <name> <lang>` → contact-level override.

**Validation**: invalid keys/values rejected with a one-line list of allowed values.

---

## Command 7: Wipe / data control

**Triggers**:
- `wipe` → asks for the passphrase, then deletes the encrypted DB and any cached key.
  After wipe the daemon greets the user as a first-run install. (FR-022)
- `export` (v2 — out of scope for v1; the contract shape is reserved here).

---

## Command 8: Diagnostics

**Triggers**:
- `status` → reports: WhatsApp session state, scheduler state (next fire-time), DB
  health, retention sweep age.
- `help` → command summary in the user's primary language.

---

## Contract test mapping

`tests/contract/user-commands.test.ts` exercises one example per branch above against the
`FakeWhatsAppPort` and asserts:
- Exact reply shapes for the happy path of each command (regex-matched, language-tagged).
- All explicit failure messages above are produced for the corresponding inputs.
- No state change occurs without the confirmation step.
- Cascade deletes propagate end-to-end.
