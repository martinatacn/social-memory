import type { Strings, EventCategory } from './types.js';

export const en: Strings = {
  onboarding: {
    welcome: "Welcome to Birthday Assistant! Which language should I work in? Reply with one of: `en`, `de`, `fr`, `it`, `es`.",
    chooseLanguage: "Please choose a language: `en`, `de`, `fr`, `it`, `es`.",
    invalidLanguage: "I didn't recognise that language. Please reply with one of: `en`, `de`, `fr`, `it`, `es`.",
    choosePassphrase: "Please send a passphrase to encrypt your data. I'll forget it after deriving the key — don't use something you use elsewhere.",
    emptyPassphrase: "The passphrase must be at least 8 characters. Please try again.",
    keychainPrompt: "Should I remember the key in your OS keychain so I don't ask again on restart? Reply `yes` or `no`.",
    setupComplete: "All set! Try:\n`add Anna +41791112233 birthday 1990-06-14`\nor just tell me about a wedding or baby in your life.",
  },
  contact: {
    addConfirm: (name, phone, category, date) =>
      `I'll remember **${name}** (${phone}) — *${category.replace('_', ' ')}* on **${date}**, recurring annually. Confirm?`,
    addSuccess: (name, nextReminder) =>
      `Saved. Next reminder: ${nextReminder}.`,
    duplicatePhone: (existingName) =>
      `I already know a contact at that number: **${existingName}**. Update that contact, or cancel? Reply \`update\` or \`cancel\`.`,
    invalidPhone: "That phone number doesn't look like a valid international number. Please re-send it in `+CCNNNNNNN` format.",
    notFound: (name) => `I don't have anyone called **${name}**.`,
    ambiguous: (names) =>
      `I have multiple contacts matching that name:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}\nWhich one? Reply with the number.`,
    listEmpty: "You don't have any contacts yet. Try `add <name> <phone> <category> <date>` to start.",
    deleteConfirm: (name) => `Delete **${name}** and all their events? This can't be undone. Reply \`yes\` or \`no\`.`,
    deleteSuccess: (name) => `**${name}** and all their events have been removed.`,
  },
  reminder: {
    header: (name, category, date) =>
      `Reminder: **${name}'s ${category.replace('_', ' ')}** is on ${date}. Here's a draft:`,
    multiHeader: (count, date) =>
      `You have **${count} events** coming up on ${date}. Here are the drafts:`,
    draft: (body) => `> ${body}`,
    prompt: "Reply `send`, `edit <new text>`, `regenerate`, or `skip`.",
    sendSuccess: (name) => `Your greeting has been sent to **${name}** via WhatsApp.`,
    skipped: "Skipped — no message sent.",
    undeliverable: (name, phone) =>
      `**${name}'s** WhatsApp number (${phone}) looks invalid. Update it with \`edit ${name} phone <new>\`, then I can retry.`,
    retryFailed: "I tried 6 times over the last hour and couldn't deliver the greeting. Reply `retry`, `edit <new text>`, or `cancel`.",
    belatedException: (name, category, date) =>
      `I missed reminding you about **${name}'s ${category.replace('_', ' ')}** on ${date}. Still within the belated window — reply \`send\`, \`edit <text>\`, or \`skip\`.`,
  },
  inference: {
    weddingProposal: (names, date) =>
      `Sounds like **${names}'s wedding on ${date}**. Should I remember this as their wedding anniversary (annually from the year after)? Reply \`yes\` or \`no\`.`,
    birthProposal: (name, date) =>
      `Sounds like **${name}'s birth on ${date}**. Should I remember this as their annual birthday? Reply \`yes\` or \`no\`.`,
    confirmPrompt: "Confirmed! Who should I link this to? Send a phone number, or `skip` to file under a new contact.",
    declined: "No problem, I won't remember that.",
    askPhone: (name) =>
      `I don't have **${name}** yet. Send their WhatsApp phone number (international format), or \`skip\` to ignore.`,
  },
  prefs: {
    show: (prefs) =>
      `Current preferences:\n${Object.entries(prefs).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
    updated: (key, value) => `Updated: **${key}** → ${value}`,
    invalidKey: "I don't recognise that preference key. Try `prefs` to see all options.",
    invalidValue: (key, allowed) =>
      `Invalid value for **${key}**. Allowed values: ${allowed.join(', ')}.`,
  },
  drafts: {
    birthday: {
      warm: [
        { variantId: 'en-bday-warm-1', body: 'Happy Birthday, {name}! 🎂 Wishing you a wonderful day filled with joy!' },
        { variantId: 'en-bday-warm-2', body: 'Happy Birthday, {name}! Hope your day is as wonderful as you are!' },
        { variantId: 'en-bday-warm-3', body: 'Wishing you a very happy birthday, {name}! May this year bring you everything you wish for.' },
        { variantId: 'en-bday-warm-4', body: "Happy Birthday! 🎉 Here's to another year of adventures, {name}!" },
        { variantId: 'en-bday-warm-5', body: 'Many happy returns of the day, {name}! Thinking of you today.' },
      ],
      neutral: [
        { variantId: 'en-bday-neutral-1', body: 'Happy Birthday, {name}!' },
        { variantId: 'en-bday-neutral-2', body: 'Best wishes on your birthday, {name}.' },
        { variantId: 'en-bday-neutral-3', body: 'Happy Birthday, {name}. Hope you have a good day.' },
      ],
      formal: [
        { variantId: 'en-bday-formal-1', body: 'Dear {name}, please accept my warmest congratulations on your birthday.' },
        { variantId: 'en-bday-formal-2', body: 'I would like to wish you a very happy birthday, {name}.' },
      ],
      playful: [
        { variantId: 'en-bday-playful-1', body: "Happy Birthday, {name}! 🎉🥳 Party time!" },
        { variantId: 'en-bday-playful-2', body: "It's your birthday, {name}! Time to celebrate! 🎂🎈" },
        { variantId: 'en-bday-playful-3', body: "HAPPY BIRTHDAY {name}!! 🎊 Hope it's epic!" },
      ],
    },
    wedding_anniversary: {
      warm: [
        { variantId: 'en-ann-warm-1', body: 'Happy Anniversary, {name}! Wishing you another year of love and happiness together. 💕' },
        { variantId: 'en-ann-warm-2', body: 'Happy {year} Anniversary, {name}! Here\'s to many more wonderful years together.' },
        { variantId: 'en-ann-warm-3', body: 'Congratulations on your anniversary, {name}! Wishing you joy and love always.' },
        { variantId: 'en-ann-warm-4', body: 'Happy Anniversary! I hope this year brings you even more happiness, {name}.' },
        { variantId: 'en-ann-warm-5', body: 'Wishing you a beautiful anniversary, {name}. 💑' },
      ],
      neutral: [
        { variantId: 'en-ann-neutral-1', body: 'Happy Anniversary, {name}!' },
        { variantId: 'en-ann-neutral-2', body: 'Best wishes on your anniversary, {name}.' },
      ],
      formal: [
        { variantId: 'en-ann-formal-1', body: 'Please accept my sincere congratulations on your wedding anniversary, {name}.' },
        { variantId: 'en-ann-formal-2', body: 'Wishing you a very happy anniversary, {name}.' },
      ],
      playful: [
        { variantId: 'en-ann-playful-1', body: 'Happy Anniversary {name}! 🎉 Still going strong!' },
        { variantId: 'en-ann-playful-2', body: "Another year together, {name}! You two are goals! 💕🎊" },
      ],
    },
    child_birthday: {
      warm: [
        { variantId: 'en-cbday-warm-1', body: 'Happy Birthday to {name}! 🎂 Wishing them a fantastic day!' },
        { variantId: 'en-cbday-warm-2', body: 'Hope {name} has the most wonderful birthday! 🎉' },
        { variantId: 'en-cbday-warm-3', body: 'Wishing {name} a very happy birthday! Many happy returns.' },
        { variantId: 'en-cbday-warm-4', body: 'Happy Birthday {name}! 🎈 Hope the celebrations are amazing!' },
        { variantId: 'en-cbday-warm-5', body: 'Happy Birthday to your little one {name}! Wishing them all the joy in the world. 🌟' },
      ],
      neutral: [
        { variantId: 'en-cbday-neutral-1', body: 'Happy Birthday to {name}!' },
        { variantId: 'en-cbday-neutral-2', body: 'Best wishes to {name} on their birthday.' },
      ],
      formal: [
        { variantId: 'en-cbday-formal-1', body: 'Please convey my birthday wishes to {name}.' },
      ],
      playful: [
        { variantId: 'en-cbday-playful-1', body: 'HAPPY BIRTHDAY {name}!! 🎂🥳🎉 Party time!' },
        { variantId: 'en-cbday-playful-2', body: 'It\'s {name}\'s birthday!! 🎈🎊 Hope they have a blast!' },
      ],
    },
    other: {
      warm: [
        { variantId: 'en-other-warm-1', body: 'Thinking of you on this special occasion, {name}. Wishing you all the best!' },
        { variantId: 'en-other-warm-2', body: 'Wishing you a wonderful day, {name}!' },
      ],
      neutral: [
        { variantId: 'en-other-neutral-1', body: 'Best wishes on this special day, {name}.' },
      ],
      formal: [
        { variantId: 'en-other-formal-1', body: 'Please accept my sincere wishes on this occasion, {name}.' },
      ],
      playful: [
        { variantId: 'en-other-playful-1', body: 'Hope you have an amazing day, {name}! 🎉' },
      ],
    },
  } satisfies Strings['drafts'],
  help: `Birthday Assistant commands:
• \`add <name> <phone> <category> <date>\` — register a contact and event
• \`list\` — show all contacts and upcoming events
• \`show <name>\` — show events for a contact
• \`edit <name> <field> <value>\` — update a contact or event
• \`delete contact <name>\` — remove a contact
• \`delete event <name> <category>\` — remove an event
• \`set <key> <value>\` — update a preference
• \`set tone for <name> <tone>\` — per-contact tone override
• \`prefs\` — show current preferences
• \`wipe\` — erase all data
• \`status\` — system health
• \`help\` — this message

Categories: birthday, wedding_anniversary, child_birthday, other
Tones: warm, neutral, formal, playful`,
  unknownCommand: "I didn't recognise that as a command. Try `help` for a list of commands.",
  wipeConfirm: "This will permanently erase **all** your contacts, events, and preferences. There is no undo. Please re-enter your passphrase to confirm, or send `cancel`.",
  wipeSuccess: "All data has been wiped. I'm back to a first-run state.",
};
