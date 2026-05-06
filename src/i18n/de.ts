import type { Strings, EventCategory } from './types.js';

export const de: Strings = {
  onboarding: {
    welcome: 'Willkommen beim Geburtstags-Assistenten! In welcher Sprache soll ich arbeiten? Antworte mit: `en`, `de`, `fr`, `it` oder `es`.',
    chooseLanguage: 'Bitte wähle eine Sprache: `en`, `de`, `fr`, `it`, `es`.',
    invalidLanguage: 'Diese Sprache habe ich nicht erkannt. Bitte antworte mit: `en`, `de`, `fr`, `it` oder `es`.',
    choosePassphrase: 'Bitte sende eine Passphrase zum Verschlüsseln deiner Daten. Ich vergesse sie nach der Schlüsselableitung.',
    emptyPassphrase: 'Die Passphrase muss mindestens 8 Zeichen lang sein. Bitte erneut versuchen.',
    keychainPrompt: 'Soll ich den Schlüssel im OS-Schlüsselbund speichern, damit ich beim Neustart nicht erneut fragen muss? Antworte mit `ja` oder `nein`.',
    setupComplete: 'Alles bereit! Versuche es mit:\n`add Anna +41791112233 birthday 1990-06-14`\noder erzähl mir einfach von einer Hochzeit oder einem Baby in deinem Leben.',
  },
  contact: {
    addConfirm: (name, phone, _category: EventCategory, date) => {
      const catLabels: Record<EventCategory, string> = {
        birthday: 'Geburtstag',
        wedding_anniversary: 'Hochzeitstag',
        child_birthday: 'Kindergeburtstag',
        other: 'Sonstiges',
      };
      return `Ich merke mir **${name}** (${phone}) — *${catLabels[_category]}* am **${date}**, jährlich wiederkehrend. Bestätigen?`;
    },
    addSuccess: (name, nextReminder) => `Gespeichert. Nächste Erinnerung: ${nextReminder}.`,
    duplicatePhone: (existingName) =>
      `Ich kenne bereits einen Kontakt mit dieser Nummer: **${existingName}**. Diesen aktualisieren oder abbrechen? Antworte mit \`aktualisieren\` oder \`abbrechen\`.`,
    invalidPhone: 'Diese Telefonnummer sieht nicht wie eine gültige internationale Nummer aus. Bitte im Format `+CCNNNNNNN` erneut senden.',
    notFound: (name) => `Ich kenne niemanden namens **${name}**.`,
    ambiguous: (names) =>
      `Es gibt mehrere Kontakte mit diesem Namen:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}\nWelcher? Bitte mit der Zahl antworten.`,
    listEmpty: "Du hast noch keine Kontakte. Versuche es mit `add <Name> <Telefon> <Kategorie> <Datum>`.",
    deleteConfirm: (name) => `**${name}** und alle zugehörigen Ereignisse löschen? Das kann nicht rückgängig gemacht werden. Antworte mit \`ja\` oder \`nein\`.`,
    deleteSuccess: (name) => `**${name}** und alle zugehörigen Ereignisse wurden gelöscht.`,
  },
  reminder: {
    header: (name, category, date) => {
      const catLabels: Record<EventCategory, string> = {
        birthday: 'Geburtstag',
        wedding_anniversary: 'Hochzeitstag',
        child_birthday: 'Kindergeburtstag',
        other: 'besonderer Anlass',
      };
      return `Erinnerung: **${name}s ${catLabels[category]}** ist am ${date}. Hier ist ein Entwurf:`;
    },
    multiHeader: (count, date) => `Du hast **${count} Ereignisse** am ${date}. Hier sind die Entwürfe:`,
    draft: (body) => `> ${body}`,
    prompt: "Antworte mit `senden`, `bearbeiten <neuer Text>`, `neu generieren` oder `überspringen`.",
    sendSuccess: (name) => `Dein Gruß wurde per WhatsApp an **${name}** gesendet.`,
    skipped: 'Übersprungen — keine Nachricht gesendet.',
    undeliverable: (name, phone) =>
      `Die WhatsApp-Nummer von **${name}** (${phone}) scheint ungültig zu sein. Aktualisiere sie mit \`edit ${name} phone <neu>\`.`,
    retryFailed: 'Ich habe es 6 Mal in der letzten Stunde versucht, konnte den Gruß aber nicht zustellen. Antworte mit `erneut versuchen`, `bearbeiten <Text>` oder `abbrechen`.',
    belatedException: (name, category, date) => {
      const catLabels: Record<EventCategory, string> = {
        birthday: 'Geburtstag',
        wedding_anniversary: 'Hochzeitstag',
        child_birthday: 'Kindergeburtstag',
        other: 'besonderen Anlass',
      };
      return `Ich habe die Erinnerung für **${name}s ${catLabels[category]}** am ${date} verpasst. Du kannst noch einen verspäteten Gruß senden — antworte mit \`senden\`, \`bearbeiten <Text>\` oder \`überspringen\`.`;
    },
  },
  inference: {
    weddingProposal: (names, date) =>
      `Klingt nach **${names}s Hochzeit am ${date}**. Soll ich das als jährlichen Hochzeitstag (ab dem Folgejahr) speichern? Antworte mit \`ja\` oder \`nein\`.`,
    birthProposal: (name, date) =>
      `Klingt nach **${name}s Geburt am ${date}**. Soll ich das als jährlichen Geburtstag speichern? Antworte mit \`ja\` oder \`nein\`.`,
    confirmPrompt: 'Bestätigt! Wem soll ich das zuordnen? Sende eine Telefonnummer oder `überspringen`.',
    declined: 'In Ordnung, ich merke mir das nicht.',
    askPhone: (name) =>
      `Ich kenne **${name}** noch nicht. Sende ihre/seine WhatsApp-Nummer (internationales Format) oder \`überspringen\`.`,
  },
  prefs: {
    show: (prefs) =>
      `Aktuelle Einstellungen:\n${Object.entries(prefs).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
    updated: (key, value) => `Aktualisiert: **${key}** → ${value}`,
    invalidKey: 'Diesen Einstellungsschlüssel kenne ich nicht. Versuche `prefs`, um alle Optionen zu sehen.',
    invalidValue: (key, allowed) =>
      `Ungültiger Wert für **${key}**. Erlaubte Werte: ${allowed.join(', ')}.`,
  },
  drafts: {
    birthday: {
      warm: [
        { variantId: 'de-bday-warm-1', body: 'Herzlichen Glückwunsch zum Geburtstag, {name}! 🎂 Ich wünsche dir einen wunderschönen Tag voller Freude!' },
        { variantId: 'de-bday-warm-2', body: 'Alles Gute zum Geburtstag, {name}! Hoffentlich wird es ein toller Tag.' },
        { variantId: 'de-bday-warm-3', body: 'Herzlichen Glückwunsch, {name}! Möge dieses Jahr all deine Wünsche erfüllen.' },
        { variantId: 'de-bday-warm-4', body: 'Happy Birthday, {name}! 🎉 Auf ein weiteres tolles Jahr!' },
        { variantId: 'de-bday-warm-5', body: 'Alles Gute zum Geburtstag, {name}! Ich denke heute an dich.' },
      ],
      neutral: [
        { variantId: 'de-bday-neutral-1', body: 'Herzlichen Glückwunsch zum Geburtstag, {name}!' },
        { variantId: 'de-bday-neutral-2', body: 'Alles Gute zum Geburtstag, {name}.' },
        { variantId: 'de-bday-neutral-3', body: 'Herzlichen Glückwunsch, {name}. Ich hoffe, du hast einen schönen Tag.' },
      ],
      formal: [
        { variantId: 'de-bday-formal-1', body: 'Sehr geehrte/r {name}, ich möchte Ihnen herzlich zu Ihrem Geburtstag gratulieren.' },
        { variantId: 'de-bday-formal-2', body: 'Bitte erlauben Sie mir, Ihnen zu Ihrem Geburtstag zu gratulieren, {name}.' },
      ],
      playful: [
        { variantId: 'de-bday-playful-1', body: 'ALLES GUTE ZUM GEBURTSTAG, {name}!! 🎉🥳' },
        { variantId: 'de-bday-playful-2', body: 'Hey {name}, heute ist dein großer Tag! 🎂🎈 Feier ordentlich!' },
        { variantId: 'de-bday-playful-3', body: 'Herzlichen Glückwunsch, {name}!! 🎊 Auf dich!' },
      ],
    },
    wedding_anniversary: {
      warm: [
        { variantId: 'de-ann-warm-1', body: 'Herzlichen Glückwunsch zum Hochzeitstag, {name}! 💕 Auf viele weitere gemeinsame Jahre!' },
        { variantId: 'de-ann-warm-2', body: 'Alles Gute zum Hochzeitstag, {name}! Ich wünsche euch viel Liebe und Glück.' },
        { variantId: 'de-ann-warm-3', body: 'Happy Anniversary, {name}! Möge eure Liebe für immer andauern. 💑' },
        { variantId: 'de-ann-warm-4', body: 'Herzliche Glückwünsche zum Hochzeitstag, {name}!' },
        { variantId: 'de-ann-warm-5', body: 'Alles Gute zum {year}. Hochzeitstag, {name}!' },
      ],
      neutral: [
        { variantId: 'de-ann-neutral-1', body: 'Herzlichen Glückwunsch zum Hochzeitstag, {name}!' },
        { variantId: 'de-ann-neutral-2', body: 'Alles Gute zum Jahrestag, {name}.' },
      ],
      formal: [
        { variantId: 'de-ann-formal-1', body: 'Erlauben Sie mir, Ihnen herzlich zu Ihrem Hochzeitstag zu gratulieren, {name}.' },
      ],
      playful: [
        { variantId: 'de-ann-playful-1', body: 'Happy Anniversary, {name}! 🎉 Immer noch unschlagbar!' },
        { variantId: 'de-ann-playful-2', body: 'Noch ein Jahr zusammen, {name}! Ihr seid einfach toll! 💕🎊' },
      ],
    },
    child_birthday: {
      warm: [
        { variantId: 'de-cbday-warm-1', body: 'Herzlichen Glückwunsch zum Geburtstag an {name}! 🎂 Alles Gute!' },
        { variantId: 'de-cbday-warm-2', body: 'Ich hoffe, {name} hat einen fantastischen Geburtstag! 🎉' },
        { variantId: 'de-cbday-warm-3', body: 'Alles Gute zum Geburtstag an {name}! Viele Glückwünsche.' },
        { variantId: 'de-cbday-warm-4', body: 'Happy Birthday {name}! 🎈 Hoffentlich wird gefeiert!' },
        { variantId: 'de-cbday-warm-5', body: 'Herzlichen Glückwunsch an {name}! Ich wünsche ihm/ihr alles Gute. 🌟' },
      ],
      neutral: [
        { variantId: 'de-cbday-neutral-1', body: 'Herzlichen Glückwunsch zum Geburtstag an {name}!' },
        { variantId: 'de-cbday-neutral-2', body: 'Alles Gute an {name} zu ihrem/seinem Geburtstag.' },
      ],
      formal: [
        { variantId: 'de-cbday-formal-1', body: 'Bitte richten Sie {name} meine herzlichen Glückwünsche zum Geburtstag aus.' },
      ],
      playful: [
        { variantId: 'de-cbday-playful-1', body: 'HERZLICHEN GLÜCKWUNSCH {name}!! 🎂🥳🎉' },
        { variantId: 'de-cbday-playful-2', body: 'Es ist {name}s Geburtstag!! 🎈🎊 Hoffentlich wird es ein Riesenspaß!' },
      ],
    },
    other: {
      warm: [
        { variantId: 'de-other-warm-1', body: 'Ich denke heute an dich anlässlich dieses besonderen Anlasses, {name}. Alles Gute!' },
        { variantId: 'de-other-warm-2', body: 'Ich wünsche dir einen wunderschönen Tag, {name}!' },
      ],
      neutral: [
        { variantId: 'de-other-neutral-1', body: 'Herzliche Glückwünsche zum besonderen Anlass, {name}.' },
      ],
      formal: [
        { variantId: 'de-other-formal-1', body: 'Bitte erlauben Sie mir, Ihnen zu diesem Anlass zu gratulieren, {name}.' },
      ],
      playful: [
        { variantId: 'de-other-playful-1', body: 'Alles Gute heute, {name}! 🎉' },
      ],
    },
  } satisfies Strings['drafts'],
  help: `Geburtstags-Assistent Befehle:
• \`add <Name> <Telefon> <Kategorie> <Datum>\` — Kontakt und Ereignis registrieren
• \`list\` — Alle Kontakte und Ereignisse anzeigen
• \`show <Name>\` — Ereignisse für einen Kontakt anzeigen
• \`edit <Name> <Feld> <Wert>\` — Kontakt oder Ereignis aktualisieren
• \`delete contact <Name>\` — Kontakt löschen
• \`prefs\` — Aktuelle Einstellungen anzeigen
• \`hilfe\` oder \`help\` — Diese Nachricht

Kategorien: birthday, wedding_anniversary, child_birthday, other`,
  unknownCommand: 'Das habe ich nicht als Befehl erkannt. Versuche `hilfe` für eine Übersicht.',
  wipeConfirm: 'Hiermit werden **alle** deine Kontakte, Ereignisse und Einstellungen dauerhaft gelöscht. Das kann nicht rückgängig gemacht werden. Bitte gib deine Passphrase zur Bestätigung ein oder sende `abbrechen`.',
  wipeSuccess: 'Alle Daten wurden gelöscht. Ich bin wieder im Erstzustand.',
};
