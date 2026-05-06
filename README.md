# Birthday Assistant

> **Disclaimer — Demo Project**
> This project was developed as a demonstration during the **Anthropic Partner Base Camp** programme. It was built with the assistance of Claude Code (Anthropic's AI coding assistant) and Spec-Kit as a showcase of AI-assisted software development practices. An overview of the features and architecture can be found with the explainer.html page.
>
> This is a **test and demo project only**. It is provided as-is, without any warranty or guarantee of fitness for a particular purpose. The authors and contributors accept **no liability** whatsoever for any direct, indirect, incidental, or consequential damages arising from the use or misuse of this software. Use entirely at your own risk.

---

A local-first WhatsApp assistant that remembers birthdays, wedding anniversaries, and child birthdays for your contacts and proposes ready-to-send greetings — delivered as personal messages from your own WhatsApp account.

All data is stored exclusively on your device in an encrypted SQLite database. Nothing is sent to any cloud or third-party service other than the greetings you explicitly approve.

> **Note**: This app uses an unofficial WhatsApp integration (not the WhatsApp Business API). See [Trade-offs](#trade-offs) below.

---

## Features

- **Remember dates** — birthdays, wedding anniversaries, child birthdays, and other personal milestones
- **Infer from conversation** — mention "Anna and Ben are getting married on June 14" and the app proposes to remember the anniversary automatically
- **Reminder + draft loop** — the app reminds you ahead of time and drafts a personalised greeting for you to review, edit, and approve
- **WhatsApp delivery** — approved greetings are sent from your own WhatsApp account so they look like a personal message
- **Five languages** — English, German, French, Italian, Spanish (choose at first run; override per contact)
- **Encrypted storage** — all data encrypted at rest with a passphrase you control
- **No cloud** — fully local; no account, no subscription, no backend

---

## Prerequisites

- **Node.js 20 LTS** — install via [nvm](https://github.com/nvm-sh/nvm): `nvm install 20`
- **A personal WhatsApp account** on your phone
- macOS, Linux, or Windows

---

## Installation

```bash
git clone <repo-url> birthday-assistant
cd birthday-assistant
nvm use          # switches to Node 20
npm ci           # installs all dependencies
npm run build    # compiles TypeScript
```

To make the `birthday-assistant` command available globally:

```bash
npm link
```

---

## First Run

Start the assistant:

```bash
birthday-assistant
```

On first launch it will:

1. **Ask you to pair with WhatsApp** — a QR code is printed in the terminal; scan it from your phone via *Settings → Linked Devices → Link a Device*
2. **Ask you to choose a language** — `en`, `de`, `fr`, `it`, or `es`
3. **Ask you to set a passphrase** — used to encrypt your local database
4. **Ask whether to cache the key** in your OS keychain (recommended) so you don't have to re-enter the passphrase on every restart

After setup, all interaction happens in the **"Message Yourself"** chat in WhatsApp (the self-chat, available in all WhatsApp clients). The assistant reads messages you send there and replies in the same thread.

---

## Autostart

So the assistant is always running and never misses a reminder:

**macOS** — generate and install a launchd agent:
```bash
birthday-assistant autostart install
```

**Linux** — generate a systemd user service:
```bash
birthday-assistant autostart install
systemctl --user enable birthday-assistant
systemctl --user start birthday-assistant
```

**Windows** — registers a Task Scheduler entry at user logon:
```bash
birthday-assistant autostart install
```

---

## Usage

Open the **"Message Yourself"** chat in WhatsApp and type any of the commands below.

### Add a contact and an event

```
add Anna +41791112233 birthday 1990-06-14
add Mum +447911123456 birthday 03-15
add Tom +33612345678 wedding_anniversary 2019-08-24
add Emma +49151234567 child_birthday 2023-11-01
```

Categories: `birthday`, `wedding_anniversary`, `child_birthday`, `other`

Dates: full `YYYY-MM-DD` (year known) or `MM-DD` (year unknown — e.g. for birthdays where you only know the day)

The assistant confirms the entry and tells you when the next reminder fires.

### Infer a date from conversation

Just tell the assistant what's happening:

```
I'm invited to Anna and Ben's wedding on June 14, 2026
Sarah just had a baby — born December 1st
```

The assistant will detect the event, propose to remember it, and ask for a phone number if the contact is new.

### Manage contacts

```
list                          – show all contacts and upcoming events
show Anna                     – show all events for Anna
edit Anna phone +41799999999  – update a field
edit Anna tone playful        – set per-contact greeting tone
edit Anna lang de             – set per-contact language
delete event Anna birthday    – remove one event
delete contact Anna           – remove contact and all their events
```

### When a reminder fires

The assistant will message you in the self-chat:

```
Reminder: Anna's birthday is tomorrow (2026-06-14). Here's a draft:
> Happy Birthday, Anna! 🎂 Wishing you a wonderful day!

Reply: send · edit <new text> · regenerate · skip
```

Reply with:
- `send` — dispatch the draft as-is
- `edit Happy Birthday Anna, thinking of you today!` — use your own text
- `regenerate` — get a different template variant
- `skip` — dismiss without sending (no message goes out)

### Preferences

```
prefs                              – show current settings
set language de                    – change primary language
set tone formal                    – change default greeting tone
set lead_time 2                    – remind 2 days before (default: 1)
set belated_grace 14               – grace window for belated greetings in days
set inference off                  – disable automatic event detection
set tone for Anna warm             – per-contact tone
set language for Anna fr           – per-contact language
```

### Diagnostics and data control

```
status    – WhatsApp session state, scheduler, next reminder
help      – command reference
wipe      – permanently erase all data (prompts for passphrase)
```

From the terminal:

```bash
birthday-assistant doctor          # health check + SC-002 / SC-004 stats
birthday-assistant draft:preview --contact Anna --category birthday --lang en
birthday-assistant pair            # re-pair WhatsApp if session expires
```

---

## How reminders work

- By default you get a reminder **1 day before** and **on the day** at 09:00 in your local time zone
- If the app wasn't running when a reminder was due, it **catches up on next launch** if the reminder is within 24 hours; older reminders are surfaced as belated-greeting opportunities
- If WhatsApp delivery fails, the app **retries with exponential backoff** for up to 1 hour, then asks you what to do

---

## Privacy

- All contacts, events, drafts, and logs are stored **only on your device** in `~/.local/share/birthday-assistant/` (Linux), `~/Library/Application Support/birthday-assistant/` (macOS), or `%APPDATA%\birthday-assistant\` (Windows)
- The database is encrypted with **AES-256 via SQLCipher** using a key derived from your passphrase (argon2id)
- **No personal data is transmitted anywhere** except the body of a greeting you have explicitly approved, which transits WhatsApp's own protocol
- Sent-message logs are **auto-purged after 90 days**
- To delete everything: `wipe` in the self-chat, or uninstall the app

---

## Trade-offs

This app connects to WhatsApp using an unofficial library ([Baileys](https://github.com/WhiskeySockets/Baileys)) that implements the WhatsApp Web multi-device protocol — the same protocol used by WhatsApp Web in your browser.

This is **not** the official WhatsApp Business API. As a result:

- The integration may break when WhatsApp updates its protocol
- Operating outside the official API is contrary to WhatsApp's Terms of Service and carries a small risk of the WhatsApp account being restricted or suspended
- You need your own personal WhatsApp account; the app sends messages *as you*, not from a bot number
- Recipients don't need to opt in — messages arrive as normal personal messages

If you prefer an official, ToS-compliant solution, the WhatsApp Business API is the alternative — but it requires business verification, template approval per language, and charges per conversation.

---

## Development

```bash
npm run test            # run all tests
npm run test:coverage   # run with coverage report (must be ≥ 80% line / ≥ 70% branch)
npm run test:contract   # run contract tests (schema, user-commands, inference corpora)
npm run bench           # run microbenchmarks
npm run lint            # ESLint + Prettier check
npm run typecheck       # tsc --noEmit
```

See [`specs/001-birthday-greetings-assistant/quickstart.md`](specs/001-birthday-greetings-assistant/quickstart.md) for the full developer setup and smoke-test walkthrough.

The feature specification, architecture plan, data model, and implementation tasks are all under [`specs/001-birthday-greetings-assistant/`](specs/001-birthday-greetings-assistant/).

---

## Project structure

```
src/
├── config/         paths, user preferences
├── i18n/           all user-facing strings + greeting templates (en/de/fr/it/es)
├── models/         Contact, Event, EventOccurrence, GreetingDraft, Preferences
├── services/       ContactService, EventService, DraftService, SchedulerService,
│                   DispatchService, ConversationService, InferenceService
├── lib/
│   ├── crypto/     argon2id KDF, OS keychain
│   ├── nlu/        trigger lexicons (5 languages), name extractor
│   ├── storage/    StoragePort, SqlCipherStorageAdapter, migrations
│   ├── time/       recurrence, timezone helpers
│   └── whatsapp/   WhatsAppPort, BaileysAdapter, FakeWhatsAppPort
└── cli/            doctor, draft-preview, pair, autostart

tests/
├── contract/       schema equality, user-commands contract, inference corpora
├── integration/    end-to-end flows via FakeWhatsAppPort
└── unit/           per-module tests
```
