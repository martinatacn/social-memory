import type { Strings, EventCategory } from './types.js';

const catLabelsIt: Record<EventCategory, string> = {
  birthday: 'compleanno',
  wedding_anniversary: 'anniversario di matrimonio',
  child_birthday: 'compleanno del bambino',
  other: 'occasione speciale',
};

export const it: Strings = {
  onboarding: {
    welcome: "Benvenuto nell'Assistente Compleanni! In quale lingua vuoi che lavori? Rispondi con: `en`, `de`, `fr`, `it` o `es`.",
    chooseLanguage: 'Scegli una lingua: `en`, `de`, `fr`, `it`, `es`.',
    invalidLanguage: 'Non ho riconosciuto quella lingua. Rispondi con: `en`, `de`, `fr`, `it` o `es`.',
    choosePassphrase: 'Invia una passphrase per cifrare i tuoi dati. La dimenticherò dopo aver derivato la chiave.',
    emptyPassphrase: 'La passphrase deve essere di almeno 8 caratteri. Riprova.',
    keychainPrompt: 'Devo memorizzare la chiave nel portachiavi del sistema operativo per non doverla richiedere al riavvio? Rispondi `sì` o `no`.',
    setupComplete: "Tutto pronto! Prova:\n`add Anna +41791112233 birthday 1990-06-14`\noppure raccontami di un matrimonio o di una nascita nella tua vita.",
  },
  contact: {
    addConfirm: (name, phone, category, date) =>
      `Ricorderò **${name}** (${phone}) — *${catLabelsIt[category]}* il **${date}**, ricorrenza annuale. Confermi?`,
    addSuccess: (name, nextReminder) => `Salvato. Prossimo promemoria: ${nextReminder}.`,
    duplicatePhone: (existingName) =>
      `Conosco già un contatto con questo numero: **${existingName}**. Aggiornare quel contatto o annullare? Rispondi \`aggiorna\` o \`annulla\`.`,
    invalidPhone: "Quel numero di telefono non sembra un numero internazionale valido. Reinvia nel formato `+CCNNNNNNN`.",
    notFound: (name) => `Non conosco nessuno di nome **${name}**.`,
    ambiguous: (names) =>
      `Ci sono più contatti con quel nome:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}\nQuale? Rispondi con il numero.`,
    listEmpty: "Non hai ancora contatti. Prova `add <nome> <telefono> <categoria> <data>`.",
    deleteConfirm: (name) => `Eliminare **${name}** e tutti i suoi eventi? Non è reversibile. Rispondi \`sì\` o \`no\`.`,
    deleteSuccess: (name) => `**${name}** e tutti i suoi eventi sono stati eliminati.`,
  },
  reminder: {
    header: (name, category, date) =>
      `Promemoria: il **${catLabelsIt[category]} di ${name}** è il ${date}. Ecco una bozza:`,
    multiHeader: (count, date) => `Hai **${count} eventi** il ${date}. Ecco le bozze:`,
    draft: (body) => `> ${body}`,
    prompt: "Rispondi `invia`, `modifica <nuovo testo>`, `rigenera` o `salta`.",
    sendSuccess: (name) => `Il tuo messaggio è stato inviato a **${name}** tramite WhatsApp.`,
    skipped: 'Saltato — nessun messaggio inviato.',
    undeliverable: (name, phone) =>
      `Il numero WhatsApp di **${name}** (${phone}) sembra non valido. Aggiornalo con \`edit ${name} phone <nuovo>\`.`,
    retryFailed: "Ho provato 6 volte nell'ultima ora senza riuscire a consegnare il messaggio. Rispondi `riprova`, `modifica <testo>` o `annulla`.",
    belatedException: (name, category, date) =>
      `Ho mancato il promemoria per il **${catLabelsIt[category]} di ${name}** il ${date}. Puoi ancora inviare un saluto in ritardo — rispondi \`invia\`, \`modifica <testo>\` o \`salta\`.`,
  },
  inference: {
    weddingProposal: (names, date) =>
      `Sembra il **matrimonio di ${names} il ${date}**. Devo ricordarlo come il loro anniversario di matrimonio annuale (dall'anno successivo)? Rispondi \`sì\` o \`no\`.`,
    birthProposal: (name, date) =>
      `Sembra la **nascita di ${name} il ${date}**. Devo ricordarlo come il suo compleanno annuale? Rispondi \`sì\` o \`no\`.`,
    confirmPrompt: "Confermato! A chi devo associarlo? Invia un numero di telefono o `salta`.",
    declined: "Capito, non lo ricorderò.",
    askPhone: (name) =>
      `Non conosco ancora **${name}**. Invia il suo numero WhatsApp (formato internazionale) o \`salta\`.`,
  },
  prefs: {
    show: (prefs) =>
      `Preferenze attuali:\n${Object.entries(prefs).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
    updated: (key, value) => `Aggiornato: **${key}** → ${value}`,
    invalidKey: "Non riconosco quella chiave di preferenza. Prova `prefs` per vedere tutte le opzioni.",
    invalidValue: (key, allowed) =>
      `Valore non valido per **${key}**. Valori consentiti: ${allowed.join(', ')}.`,
  },
  drafts: {
    birthday: {
      warm: [
        { variantId: 'it-bday-warm-1', body: 'Buon compleanno, {name}! 🎂 Ti auguro una meravigliosa giornata piena di gioia!' },
        { variantId: 'it-bday-warm-2', body: 'Tanti auguri di buon compleanno, {name}! Spero che la tua giornata sia speciale.' },
        { variantId: 'it-bday-warm-3', body: 'Auguri di cuore, {name}! Che questo anno ti porti tutto ciò che desideri.' },
        { variantId: 'it-bday-warm-4', body: 'Buon compleanno! 🎉 Ad un altro anno di avventure, {name}!' },
        { variantId: 'it-bday-warm-5', body: 'Tanti auguri, {name}! Penso a te oggi.' },
      ],
      neutral: [
        { variantId: 'it-bday-neutral-1', body: 'Buon compleanno, {name}!' },
        { variantId: 'it-bday-neutral-2', body: 'Auguri per il tuo compleanno, {name}.' },
        { variantId: 'it-bday-neutral-3', body: 'Buon compleanno, {name}. Spero che tu passi una buona giornata.' },
      ],
      formal: [
        { variantId: 'it-bday-formal-1', body: 'Gentile {name}, voglia accettare le mie più sentite congratulazioni per il suo compleanno.' },
        { variantId: 'it-bday-formal-2', body: 'Le porgo i miei migliori auguri di buon compleanno, {name}.' },
      ],
      playful: [
        { variantId: 'it-bday-playful-1', body: 'Buon compleanno, {name}! 🎉🥳 Che festa!' },
        { variantId: 'it-bday-playful-2', body: 'È il tuo compleanno, {name}! 🎂🎈 Si festeggia!' },
        { variantId: 'it-bday-playful-3', body: 'BUON COMPLEANNO {name}!! 🎊 Spero sia fantastico!' },
      ],
    },
    wedding_anniversary: {
      warm: [
        { variantId: 'it-ann-warm-1', body: 'Buon anniversario, {name}! 💕 Vi auguro un altro anno d\'amore e felicità insieme.' },
        { variantId: 'it-ann-warm-2', body: 'Tanti auguri per il vostro anniversario di matrimonio, {name}! Che siate sempre così felici.' },
        { variantId: 'it-ann-warm-3', body: 'Buon anniversario, {name}! Vi auguro gioia e amore per sempre. 💑' },
        { variantId: 'it-ann-warm-4', body: "Buon anniversario! Spero che quest'anno vi porti ancora più felicità, {name}." },
        { variantId: 'it-ann-warm-5', body: 'Vi auguro un bellissimo anniversario, {name}. 💑' },
      ],
      neutral: [
        { variantId: 'it-ann-neutral-1', body: 'Buon anniversario di matrimonio, {name}!' },
        { variantId: 'it-ann-neutral-2', body: "Auguri per il vostro anniversario, {name}." },
      ],
      formal: [
        { variantId: 'it-ann-formal-1', body: 'Voglia accettare le mie più sincere felicitazioni per il suo anniversario di matrimonio, {name}.' },
      ],
      playful: [
        { variantId: 'it-ann-playful-1', body: 'Buon anniversario {name}! 🎉 Sempre fortissimi!' },
        { variantId: 'it-ann-playful-2', body: "Un altro anno insieme, {name}! Siete fantastici! 💕🎊" },
      ],
    },
    child_birthday: {
      warm: [
        { variantId: 'it-cbday-warm-1', body: 'Tanti auguri a {name}! 🎂 Le auguro una giornata meravigliosa!' },
        { variantId: 'it-cbday-warm-2', body: 'Spero che {name} abbia un fantastico compleanno! 🎉' },
        { variantId: 'it-cbday-warm-3', body: 'Tanti auguri di buon compleanno a {name}!' },
        { variantId: 'it-cbday-warm-4', body: 'Buon compleanno {name}! 🎈 Che si festeggi!' },
        { variantId: 'it-cbday-warm-5', body: 'Buon compleanno a {name}! Gli/Le auguro tutta la gioia del mondo. 🌟' },
      ],
      neutral: [
        { variantId: 'it-cbday-neutral-1', body: 'Tanti auguri di buon compleanno a {name}!' },
        { variantId: 'it-cbday-neutral-2', body: 'Auguri a {name} per il suo compleanno.' },
      ],
      formal: [
        { variantId: 'it-cbday-formal-1', body: 'Voglia trasmettere i miei auguri di compleanno a {name}.' },
      ],
      playful: [
        { variantId: 'it-cbday-playful-1', body: 'BUON COMPLEANNO {name}!! 🎂🥳🎉' },
        { variantId: 'it-cbday-playful-2', body: 'È il compleanno di {name}!! 🎈🎊 Che inizi la festa!' },
      ],
    },
    other: {
      warm: [
        { variantId: 'it-other-warm-1', body: "Penso a te in questa occasione speciale, {name}. Ti auguro tutto il meglio!" },
        { variantId: 'it-other-warm-2', body: 'Ti auguro una meravigliosa giornata, {name}!' },
      ],
      neutral: [
        { variantId: 'it-other-neutral-1', body: "Auguri per questa occasione speciale, {name}." },
      ],
      formal: [
        { variantId: 'it-other-formal-1', body: "Voglia accettare i miei sinceri auguri in occasione di questo evento, {name}." },
      ],
      playful: [
        { variantId: 'it-other-playful-1', body: 'Buona giornata {name}! 🎉' },
      ],
    },
  } satisfies Strings['drafts'],
  help: `Comandi dell'Assistente Compleanni:
• \`add <nome> <telefono> <categoria> <data>\` — Registra contatto ed evento
• \`list\` — Mostra tutti i contatti ed eventi
• \`prefs\` — Mostra preferenze
• \`aiuto\` o \`help\` — Questo messaggio`,
  unknownCommand: "Non ho riconosciuto quel comando. Prova `aiuto` per l'elenco dei comandi.",
  wipeConfirm: 'Questo cancellerà definitivamente **tutti** i tuoi contatti, eventi e preferenze. Non è reversibile. Inserisci la tua passphrase per confermare o invia `annulla`.',
  wipeSuccess: 'Tutti i dati sono stati cancellati. Sono di nuovo in stato iniziale.',
};
