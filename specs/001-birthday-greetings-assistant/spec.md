# Feature Specification: Birthday & Greetings Assistant

**Feature Branch**: `001-birthday-greetings-assistant`
**Created**: 2026-05-06
**Status**: Draft
**Input**: User description: "i want to have an assistant that rembers birthdays, child birth, anniverseries etc. and propose greetins whishes to be sent out. It can be told when the dates are but also infer it if you tell it that you are invited for a wedding and then remember it as the anniversary. Same for a child birth. Communication should be through WhatsApp."

## Clarifications

### Session 2026-05-06

- Q: How should approved greetings be delivered to recipients via WhatsApp? → A: Personal-account automation — the assistant signs into the user's own WhatsApp account (e.g., via a WhatsApp Web bridge or equivalent unofficial library) and dispatches messages programmatically on the user's behalf after explicit per-occurrence approval. Recipient opt-in is not required; messages reach recipients exactly as if the user had typed and sent them. Trade-off acknowledged: this approach operates outside WhatsApp's official Business API and is contrary to WhatsApp's Terms of Service in many jurisdictions, with a corresponding risk of account suspension; the user has accepted this trade-off for v1.
- Q: How should the system treat the user's stored personal data (contacts, events, drafts, sent-message logs)? → A: Local-first only. All personal data is stored exclusively on the user's device, encrypted at rest with a user-controlled secret. There is no cloud copy and no server-side replica. Sent-message logs are retained on a 90-day rolling window and then purged. Account deletion is achieved by uninstalling the assistant (or invoking an in-app "wipe" action), which removes all locally stored data.
- Q: How should the system behave when reminders or sends cannot happen at the planned moment? → A: Catch up on next launch within a 24-hour grace window, and retry failed sends with exponential backoff for up to 1 hour. Specifically: any reminder whose scheduled time fell within the past 24 hours while the assistant was not running fires immediately on next launch; reminders older than 24 hours are dropped (and surface as a "missed event" entry the user can act on via the existing belated-greeting flow). After a user approves a greeting, a failed WhatsApp dispatch is retried automatically with exponential backoff for up to 1 hour; if still unsuccessful, the user is shown an actionable error with options to retry, edit, or cancel.
- Q: What makes a contact unique inside the assistant? → A: Phone number is the unique key. Each contact is identified by a normalized international (E.164) phone number; display name is a free-form attribute and is allowed to repeat across contacts. Adding a contact with a phone number that already exists triggers a confirmation prompt offering to update the existing record rather than creating a duplicate. Inference matches by name first; if the name maps to zero contacts, the assistant prompts to create one (and asks for the phone number); if it maps to two or more, the assistant asks the user to disambiguate before storing the event.
- Q: Which language(s) must the assistant understand for inference and produce in greetings? → A: One user-chosen primary language. On first run the user selects a primary language from a fixed v1 set (English, German, French, Italian, Spanish); both inference and default greeting drafts operate in that language. The user can change the primary language later in preferences. Per-contact greeting-language overrides (per FR-013) remain available, but inference is performed only in the primary language; mentions in any other language are ignored by the inference engine in v1.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Remember a date and send a greeting on time (Priority: P1)

The user tells the assistant about an important date for someone they care about
(for example, a friend's birthday). When the date approaches, the assistant
reminds the user and offers a ready-to-send greeting. The user reviews the
draft, optionally tweaks it, and confirms; the greeting is then delivered to
the recipient through WhatsApp.

**Why this priority**: This is the core value proposition — never miss an
important date and always have a thoughtful message ready. Without this loop,
nothing else in the product matters. It is the MVP slice.

**Independent Test**: Can be fully tested by adding a single contact with a
single upcoming birthday, waiting for (or simulating) the reminder, approving
the proposed greeting, and confirming the recipient received the WhatsApp
message.

**Acceptance Scenarios**:

1. **Given** a user with no contacts, **When** the user asks the assistant to
   remember a friend's birthday with a name, phone number, and date, **Then**
   the assistant confirms the entry and the date is persisted as an annually
   recurring event.
2. **Given** an upcoming birthday at the user's configured lead time, **When**
   the lead time is reached, **Then** the user receives a reminder containing
   a proposed greeting message addressed to the recipient.
3. **Given** a proposed greeting shown to the user, **When** the user
   approves it without changes, **Then** the message is delivered to the
   recipient via WhatsApp and the event is marked complete for that
   occurrence.
4. **Given** a proposed greeting shown to the user, **When** the user edits
   the message and then approves, **Then** the edited version is delivered
   via WhatsApp.
5. **Given** a proposed greeting shown to the user, **When** the user
   chooses to skip it, **Then** no message is sent and the event is marked
   skipped for that occurrence.

---

### User Story 2 - Infer dates from natural conversation (Priority: P2)

While chatting with the assistant, the user mentions a life event in passing —
for example, "I'm invited to Anna and Ben's wedding on June 14" or "Sarah just
had a baby last Tuesday." The assistant recognizes the implied recurring
date, asks the user to confirm, and then files it as an annual anniversary
or child's birthday for the right person.

**Why this priority**: This is the differentiator versus a plain calendar app.
Most users will not stop to formally register every life event, but they will
mention them in conversation. Capturing those moments is what makes the
assistant feel intelligent rather than clerical. It depends on US1 already
being functional (because it uses the same storage and reminder loop).

**Independent Test**: Can be tested by sending the assistant a single message
mentioning a wedding date or a birth date, confirming the proposed event in
the follow-up question, and verifying the event appears in the contact's
stored events with the correct category and date.

**Acceptance Scenarios**:

1. **Given** the user mentions attending or hearing about a wedding with a
   specific date and the names of the couple, **When** the assistant detects
   the mention, **Then** the assistant proposes to remember the date as that
   couple's wedding anniversary and asks for confirmation before saving.
2. **Given** the user mentions a child birth with a specific date and the
   name of the child or parents, **When** the assistant detects the mention,
   **Then** the assistant proposes to remember the date as the child's
   birthday (recurring annually) and asks for confirmation.
3. **Given** an inferred event the user confirms, **When** the user accepts,
   **Then** the event is stored against the relevant contact (creating the
   contact if needed) and reminders begin at the next anniversary.
4. **Given** an inferred event the user declines, **When** the user declines,
   **Then** no event is stored and the assistant does not re-prompt for that
   same mention again.
5. **Given** a mention is ambiguous (e.g., "my cousin's wedding" with no
   name), **When** the assistant cannot identify the contact, **Then** the
   assistant asks the user to identify the person before storing anything.

---

### User Story 3 - Manage and customize stored people and events (Priority: P3)

Over time the user accumulates contacts and events. They want to see the list,
correct mistakes, remove people who are no longer relevant, and adjust the
tone or language of greetings for specific people.

**Why this priority**: Once the assistant has been used for a while, lack of
manageability becomes the limiting factor. Without it, errors and obsolete
data accumulate and trust erodes. It is not required for the very first
useful interaction, hence P3.

**Independent Test**: Can be tested by listing all stored contacts, editing
one contact's date, deleting another contact, and changing the greeting tone
for a third — all without going through the reminder flow.

**Acceptance Scenarios**:

1. **Given** stored contacts and events, **When** the user asks to list them,
   **Then** the assistant returns each person with their associated events
   and dates.
2. **Given** an existing event, **When** the user asks to change its date or
   category, **Then** the change is persisted and future reminders use the
   new value.
3. **Given** an existing contact, **When** the user asks to delete the
   contact, **Then** the contact and all of their events are removed and no
   further reminders are scheduled.
4. **Given** a contact with the default greeting tone, **When** the user
   sets a custom tone or preferred language for that contact, **Then**
   subsequent drafts for that contact use the new tone or language.

---

### Edge Cases

- **Multiple events on the same calendar day**: the assistant groups all
  reminders for that day into a single notification rather than firing
  separate reminders.
- **Past date entered**: when the user supplies a date that has already
  passed (e.g., a wedding from last year), the assistant uses the date as the
  origin and schedules reminders for the next anniversary.
- **Date with no year**: when the user supplies only a month and day (common
  for birthdays), the assistant treats it as recurring annually with no
  specific origin year.
- **Leap-day birthdays (Feb 29)**: the assistant reminds on Feb 28 in
  non-leap years and confirms this convention with the user once.
- **Missing or invalid WhatsApp number**: the assistant flags the event as
  un-deliverable and asks the user to supply a valid number before the next
  reminder fires.
- **Recipient on a different time zone or locale**: the reminder fires based
  on the user's local time; the message text uses the user's preferred
  language unless overridden per contact.
- **User snoozes a reminder**: the assistant offers to re-prompt within the
  same day; if the day passes without action, the assistant offers a "send
  belated greeting" option for a configurable grace period.
- **Same recipient has overlapping events** (e.g., a birthday and an
  anniversary in the same week): each event produces its own draft, clearly
  labelled by category, so the user can approve or skip each independently.
- **Ambiguous person reference in conversation**: the assistant asks the
  user to identify the person rather than guessing.
- **Inference false positive**: if the user declines an inferred event, the
  assistant does not propose the same inference again from the same mention.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to register a contact by providing at least
  a display name and a WhatsApp-reachable phone number normalized to
  international (E.164) format. The phone number is the contact's unique
  identifier; display names may repeat across contacts.
- **FR-002**: Users MUST be able to add an event for a registered contact by
  choosing a category (birthday, wedding anniversary, child's birthday, or
  other personal milestone) and a date.
- **FR-003**: System MUST treat every stored event as recurring annually
  unless the user explicitly marks it as one-time.
- **FR-004**: System MUST notify the user ahead of each event at the user's
  configured lead time (default: one day before and on the event day, in the
  user's local time zone).
- **FR-005**: System MUST present, with each reminder, a proposed greeting
  message tailored to the event category and the recipient.
- **FR-006**: Users MUST be able to review the proposed greeting and choose
  to approve it as-is, edit it, request a regenerated draft, or skip it.
- **FR-007**: System MUST deliver an approved greeting to the recipient via
  WhatsApp by dispatching it from the user's own WhatsApp account, so the
  message appears to the recipient as a normal personal message from the
  user.
- **FR-008**: System MUST NOT deliver any greeting without explicit user
  approval for that specific occurrence in the initial release.
- **FR-009**: System MUST detect, in user-supplied free-text messages,
  references to life events that imply a recurring date — specifically
  weddings (which become wedding anniversaries) and child births (which
  become child birthdays).
- **FR-010**: When a date is inferred from conversation, system MUST present
  the inferred event to the user and require explicit confirmation before
  persisting it.
- **FR-011**: When an inferred event references a person, the system MUST
  resolve the reference against existing contacts by display name. If the
  name matches exactly one contact, the system MUST propose binding the
  event to that contact and ask the user to confirm. If the name matches
  zero contacts, the system MUST ask the user whether to create a new
  contact (and collect a phone number before persisting). If the name
  matches two or more contacts, the system MUST ask the user to choose the
  intended person before persisting the event.
- **FR-012**: Users MUST be able to view, edit, and delete any stored
  contact and any stored event at any time.
- **FR-013**: Users MUST be able to set a preferred tone and a preferred
  language for greetings, both globally and per contact.
- **FR-014**: System MUST persist contacts, events, drafts, and preferences
  so that data survives across sessions.
- **FR-015**: System MUST handle multiple events on the same day by
  presenting them together in a single reminder rather than fragmenting
  them.
- **FR-016**: System MUST flag an event as un-deliverable when the
  recipient's WhatsApp number is missing or invalid, and prompt the user to
  fix it before the next reminder.
- **FR-017**: System MUST allow the user to send a belated greeting for a
  configurable grace period after a missed event.
- **FR-018**: System MUST store all personal data (contacts, events,
  drafts, sent-message logs, preferences) exclusively on the user's own
  device. There MUST be no cloud copy or server-side replica, and the
  system MUST NOT transmit personal data to any third party beyond what is
  unavoidably required to relay an approved message through WhatsApp itself.
- **FR-019**: System MUST allow the user to disable inference globally if
  they prefer to enter all events manually.
- **FR-020**: System MUST encrypt all locally stored personal data at rest,
  using a secret derived from a user-controlled credential (e.g., a device
  unlock factor or a passphrase). Data MUST be unreadable to anyone who
  obtains the device storage without that credential.
- **FR-021**: System MUST automatically purge sent-message logs older than
  90 days on a rolling basis. Contacts, events, and preferences are
  retained until the user explicitly deletes them.
- **FR-022**: System MUST provide an in-app action that wipes all locally
  stored personal data (contacts, events, drafts, logs, preferences) and
  reverts the assistant to a first-run state. Uninstalling the assistant
  MUST also leave no recoverable personal data on the device.
- **FR-023**: When the assistant is not running at a reminder's scheduled
  time, the system MUST fire that reminder on next launch if the scheduled
  time falls within a 24-hour grace window. Reminders older than 24 hours
  MUST be marked as missed and surfaced as a belated-greeting opportunity
  per FR-017 rather than fired as a normal reminder.
- **FR-024**: After the user approves a greeting, the system MUST attempt
  to dispatch it via WhatsApp and, on failure (network error, transient
  WhatsApp error, account-level rate limit, etc.), MUST automatically
  retry with exponential backoff for up to 1 hour before surfacing an
  actionable error to the user offering retry, edit, or cancel.
- **FR-025**: System MUST clearly distinguish, in the user-visible record
  of an event occurrence, whether a greeting was sent successfully, sent
  late (after the scheduled lead time), skipped, missed (never reminded),
  or failed-after-retries (approved but not delivered).
- **FR-026**: When the user attempts to add a contact whose normalized
  phone number already exists, the system MUST detect the collision and
  offer to update the existing contact rather than silently creating a
  duplicate.
- **FR-027**: System MUST prompt the user to select a primary language on
  first run from a defined v1 set (English, German, French, Italian,
  Spanish) and MUST allow the user to change the primary language at any
  time via preferences.
- **FR-028**: Inference (per FR-009) MUST operate only in the user's
  current primary language. Mentions phrased in any other language MUST
  NOT trigger event proposals in v1.
- **FR-029**: Greeting drafts MUST default to the user's primary language;
  when a contact has a per-contact language override, drafts for that
  contact MUST be produced in the override language.

### Key Entities *(include if feature involves data)*

- **Contact**: A person who may receive a greeting. Identified uniquely by
  a WhatsApp-reachable phone number in international (E.164) format. Holds
  a free-form display name (which may repeat across contacts), an optional
  relationship label (friend, family, colleague), and per-contact
  preferences (tone, language).
- **Event**: A date-based occurrence linked to a contact. Holds a category
  (birthday, wedding anniversary, child's birthday, other), an origin date,
  a recurrence rule (default: annual), and free-form notes.
- **Reminder**: A user-facing prompt scheduled for an upcoming event
  occurrence. Holds the lead-time offset, the scheduled local time, and
  references the event(s) it covers.
- **Greeting Draft**: A proposed message tied to a specific event occurrence.
  Holds draft text, a status (proposed, edited, approved, sent, skipped),
  and a timestamp.
- **User Preferences**: Per-user defaults for lead time, language, tone,
  inference-on/off, and grace period for belated greetings.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can register a contact with one event in under 2
  minutes from first interaction with the assistant. *(Measured via a manual
  walkthrough during release validation per `quickstart.md`; not gated in
  CI.)*
- **SC-002**: At least 95 % of scheduled reminders fire within 5 minutes of
  their configured time **while the assistant is running**, measured over
  a rolling 30-day window. Reminders that occur while the device or app is
  unavailable and are caught up on next launch within the 24-hour grace
  window count as "delivered" but not toward the 5-minute target.
- **SC-003**: From the moment a reminder is shown to the moment a greeting
  is approved and sent, the median user takes under 1 minute. *(Measured via
  manual walkthrough during release validation; not gated in CI.)*
- **SC-004**: Users approve a proposed greeting without editing it in at
  least 60 % of occurrences (proxy for draft quality). *(Tracked locally via
  the `doctor` CLI which computes the ratio from `greeting_draft.edited_body`
  presence; instrumented but not gated in CI.)*
- **SC-005**: When the user mentions a wedding date or a child birth **in
  their selected primary language** (one of English, German, French,
  Italian, or Spanish), the assistant proposes the correct corresponding
  recurring event in at least 90 % of cases, with fewer than 5 % false
  positives, measured against a curated reference set per language.
- **SC-006**: 100 % of greetings delivered have a recorded user approval
  for that specific occurrence — no message ever leaves the system without
  explicit consent in the initial release.
- **SC-007**: A user can find any previously stored contact or event and
  edit it in under 30 seconds. *(Measured via manual walkthrough during
  release validation; not gated in CI.)*
- **SC-008**: After 30 days of usage, fewer than 5 % of stored events are
  flagged as un-deliverable due to missing or invalid contact details.

## Assumptions

- The user already has a personal WhatsApp account; the assistant uses that
  same account as both the user's interface and the outbound channel for
  greetings, signing in on the user's behalf and dispatching messages
  programmatically after explicit per-occurrence approval.
- This delivery model relies on unofficial integration with WhatsApp (no
  WhatsApp Business API, no recipient opt-in flow). The user has accepted
  the resulting trade-offs for v1: the integration can break with WhatsApp
  client updates, and operating outside the official API may violate
  WhatsApp's Terms of Service in some jurisdictions, with a non-zero risk of
  the user's account being restricted or suspended.
- The user interacts with the assistant primarily by chatting with it in
  WhatsApp (no separate web or desktop client is assumed for v1).
- Phone numbers are provided by the user in international format when a
  contact is added; the assistant does not auto-import the user's phone
  book.
- Mentioning a wedding date implies an annually recurring wedding
  anniversary starting one year after the wedding; mentioning a child's
  birth implies an annually recurring birthday starting on the next
  anniversary of the birth date.
- The user's time zone is inferred from the device on first run and can be
  changed afterwards.
- The user's primary language is selected explicitly on first run from a
  fixed v1 set (English, German, French, Italian, Spanish) and can be
  changed afterwards. Inference operates only in the primary language;
  greeting drafts default to the primary language but can be overridden
  per contact.
- Greetings default to a short, warm, personal tone; users may override the
  tone per contact.
- Sending always requires explicit user approval in v1. An auto-send or
  "trusted contacts" mode is out of scope for v1 and may be revisited later.
- Inference is limited to weddings and child births in v1. Other life events
  (graduations, new jobs, deaths, etc.) are explicitly out of scope.
- The assistant deals with one user at a time; multi-user accounts, shared
  reminders, or family calendars are out of scope for v1.
- Personal data is stored locally on the user's device only, encrypted at
  rest with a user-controlled secret. No backend service, cloud database,
  or server-side replica holds copies of contacts, events, drafts, or sent
  messages.
- Sent-message logs are retained for 90 days on a rolling window and then
  automatically purged; contacts, events, and preferences persist until the
  user explicitly deletes them or wipes the assistant.
- Because there is no cloud account, there is no separate "delete my
  account" workflow beyond the in-app wipe action and uninstalling the
  assistant.
