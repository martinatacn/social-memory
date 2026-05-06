import type { Strings, EventCategory } from './types.js';

const catLabelsFr: Record<EventCategory, string> = {
  birthday: 'anniversaire',
  wedding_anniversary: 'anniversaire de mariage',
  child_birthday: 'anniversaire de naissance',
  other: 'occasion spéciale',
};

export const fr: Strings = {
  onboarding: {
    welcome: "Bienvenue dans l'Assistant Anniversaire! Dans quelle langue dois-je travailler? Réponds avec : `en`, `de`, `fr`, `it` ou `es`.",
    chooseLanguage: 'Veuillez choisir une langue: `en`, `de`, `fr`, `it`, `es`.',
    invalidLanguage: "Je n'ai pas reconnu cette langue. Réponds avec : `en`, `de`, `fr`, `it` ou `es`.",
    choosePassphrase: "Envoie une phrase de passe pour chiffrer tes données. Je l'oublierai après la dérivation de la clé.",
    emptyPassphrase: 'La phrase de passe doit comporter au moins 8 caractères. Réessaie.',
    keychainPrompt: "Dois-je mémoriser la clé dans le trousseau de l'OS pour ne pas demander au redémarrage? Réponds `oui` ou `non`.",
    setupComplete: "C'est parti! Essaie:\n`add Anna +41791112233 birthday 1990-06-14`\nou parle-moi simplement d'un mariage ou d'une naissance dans ta vie.",
  },
  contact: {
    addConfirm: (name, phone, category, date) =>
      `Je vais retenir **${name}** (${phone}) — *${catLabelsFr[category]}* le **${date}**, récurrence annuelle. Confirmer?`,
    addSuccess: (name, nextReminder) => `Enregistré. Prochain rappel: ${nextReminder}.`,
    duplicatePhone: (existingName) =>
      `Je connais déjà un contact avec ce numéro: **${existingName}**. Mettre à jour ce contact ou annuler? Réponds \`mettre à jour\` ou \`annuler\`.`,
    invalidPhone: "Ce numéro de téléphone ne ressemble pas à un numéro international valide. Renvoie-le au format `+CCNNNNNNN`.",
    notFound: (name) => `Je ne connais personne du nom de **${name}**.`,
    ambiguous: (names) =>
      `Il y a plusieurs contacts avec ce nom:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}\nLequel? Réponds avec le numéro.`,
    listEmpty: "Tu n'as pas encore de contacts. Essaie `add <nom> <téléphone> <catégorie> <date>`.",
    deleteConfirm: (name) => `Supprimer **${name}** et tous ses événements? Cela est irréversible. Réponds \`oui\` ou \`non\`.`,
    deleteSuccess: (name) => `**${name}** et tous ses événements ont été supprimés.`,
  },
  reminder: {
    header: (name, category, date) =>
      `Rappel: l'**${catLabelsFr[category]} de ${name}** est le ${date}. Voici un brouillon:`,
    multiHeader: (count, date) => `Tu as **${count} événements** le ${date}. Voici les brouillons:`,
    draft: (body) => `> ${body}`,
    prompt: "Réponds `envoyer`, `modifier <nouveau texte>`, `régénérer` ou `ignorer`.",
    sendSuccess: (name) => `Ton message a été envoyé à **${name}** via WhatsApp.`,
    skipped: 'Ignoré — aucun message envoyé.',
    undeliverable: (name, phone) =>
      `Le numéro WhatsApp de **${name}** (${phone}) semble invalide. Mets-le à jour avec \`edit ${name} phone <nouveau>\`.`,
    retryFailed: "J'ai essayé 6 fois en une heure sans succès. Réponds `réessayer`, `modifier <texte>` ou `annuler`.",
    belatedException: (name, category, date) =>
      `J'ai manqué le rappel pour l'**${catLabelsFr[category]} de ${name}** le ${date}. Tu peux encore envoyer un message tardif — réponds \`envoyer\`, \`modifier <texte>\` ou \`ignorer\`.`,
  },
  inference: {
    weddingProposal: (names, date) =>
      `Cela ressemble au **mariage de ${names} le ${date}**. Dois-je le mémoriser comme leur anniversaire de mariage annuel (à partir de l'année suivante)? Réponds \`oui\` ou \`non\`.`,
    birthProposal: (name, date) =>
      `Cela ressemble à la **naissance de ${name} le ${date}**. Dois-je le mémoriser comme son anniversaire annuel? Réponds \`oui\` ou \`non\`.`,
    confirmPrompt: "Confirmé! À qui dois-je l'associer? Envoie un numéro de téléphone ou `ignorer`.",
    declined: "D'accord, je ne mémoriserai pas ça.",
    askPhone: (name) =>
      `Je ne connais pas encore **${name}**. Envoie son numéro WhatsApp (format international) ou \`ignorer\`.`,
  },
  prefs: {
    show: (prefs) =>
      `Préférences actuelles:\n${Object.entries(prefs).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
    updated: (key, value) => `Mis à jour: **${key}** → ${value}`,
    invalidKey: "Je ne reconnais pas cette clé de préférence. Essaie `prefs` pour voir toutes les options.",
    invalidValue: (key, allowed) =>
      `Valeur invalide pour **${key}**. Valeurs autorisées: ${allowed.join(', ')}.`,
  },
  drafts: {
    birthday: {
      warm: [
        { variantId: 'fr-bday-warm-1', body: 'Joyeux anniversaire, {name}! 🎂 Je te souhaite une merveilleuse journée!' },
        { variantId: 'fr-bday-warm-2', body: 'Joyeux anniversaire, {name}! J\'espère que ta journée sera aussi merveilleuse que toi.' },
        { variantId: 'fr-bday-warm-3', body: 'Je te souhaite un très joyeux anniversaire, {name}! Que cette année t\'apporte tout ce que tu désires.' },
        { variantId: 'fr-bday-warm-4', body: 'Bon anniversaire! 🎉 À une nouvelle année d\'aventures, {name}!' },
        { variantId: 'fr-bday-warm-5', body: 'Joyeux anniversaire, {name}! Je pense à toi aujourd\'hui.' },
      ],
      neutral: [
        { variantId: 'fr-bday-neutral-1', body: 'Joyeux anniversaire, {name}!' },
        { variantId: 'fr-bday-neutral-2', body: 'Meilleurs vœux pour ton anniversaire, {name}.' },
        { variantId: 'fr-bday-neutral-3', body: 'Bon anniversaire, {name}. J\'espère que tu passes une bonne journée.' },
      ],
      formal: [
        { variantId: 'fr-bday-formal-1', body: 'Veuillez accepter mes sincères félicitations à l\'occasion de votre anniversaire, {name}.' },
        { variantId: 'fr-bday-formal-2', body: 'Je vous adresse mes meilleurs vœux pour votre anniversaire, {name}.' },
      ],
      playful: [
        { variantId: 'fr-bday-playful-1', body: 'Joyeux anniversaire, {name}! 🎉🥳 C\'est la fête!' },
        { variantId: 'fr-bday-playful-2', body: "C'est ton anniversaire, {name}! 🎂🎈 À toi!" },
        { variantId: 'fr-bday-playful-3', body: 'BON ANNIVERSAIRE {name}!! 🎊 J\'espère que c\'est top!' },
      ],
    },
    wedding_anniversary: {
      warm: [
        { variantId: 'fr-ann-warm-1', body: 'Joyeux anniversaire de mariage, {name}! 💕 Je vous souhaite encore une année d\'amour et de bonheur.' },
        { variantId: 'fr-ann-warm-2', body: 'Félicitations pour votre anniversaire de mariage, {name}! Que vous soyez toujours aussi heureux.' },
        { variantId: 'fr-ann-warm-3', body: 'Joyeux anniversaire, {name}! Je vous souhaite joie et amour pour toujours.' },
        { variantId: 'fr-ann-warm-4', body: 'Bon anniversaire de mariage! J\'espère que cette année vous apportera encore plus de bonheur, {name}.' },
        { variantId: 'fr-ann-warm-5', body: 'Je vous souhaite un bel anniversaire de mariage, {name}. 💑' },
      ],
      neutral: [
        { variantId: 'fr-ann-neutral-1', body: 'Joyeux anniversaire de mariage, {name}!' },
        { variantId: 'fr-ann-neutral-2', body: 'Meilleurs vœux pour votre anniversaire de mariage, {name}.' },
      ],
      formal: [
        { variantId: 'fr-ann-formal-1', body: 'Veuillez accepter mes sincères félicitations à l\'occasion de votre anniversaire de mariage, {name}.' },
      ],
      playful: [
        { variantId: 'fr-ann-playful-1', body: 'Joyeux anniversaire de mariage {name}! 🎉 Toujours au top!' },
        { variantId: 'fr-ann-playful-2', body: 'Une autre année ensemble, {name}! Vous êtes parfaits! 💕🎊' },
      ],
    },
    child_birthday: {
      warm: [
        { variantId: 'fr-cbday-warm-1', body: 'Joyeux anniversaire à {name}! 🎂 Je lui souhaite une merveilleuse journée!' },
        { variantId: 'fr-cbday-warm-2', body: "J'espère que {name} passe le plus beau des anniversaires! 🎉" },
        { variantId: 'fr-cbday-warm-3', body: 'Je souhaite à {name} un très joyeux anniversaire!' },
        { variantId: 'fr-cbday-warm-4', body: 'Bon anniversaire {name}! 🎈 Que la fête soit belle!' },
        { variantId: 'fr-cbday-warm-5', body: 'Joyeux anniversaire à {name}! Je lui souhaite tout le bonheur du monde. 🌟' },
      ],
      neutral: [
        { variantId: 'fr-cbday-neutral-1', body: 'Joyeux anniversaire à {name}!' },
        { variantId: 'fr-cbday-neutral-2', body: 'Meilleurs vœux à {name} pour son anniversaire.' },
      ],
      formal: [
        { variantId: 'fr-cbday-formal-1', body: 'Veuillez transmettre mes meilleurs vœux d\'anniversaire à {name}.' },
      ],
      playful: [
        { variantId: 'fr-cbday-playful-1', body: 'BON ANNIVERSAIRE {name}!! 🎂🥳🎉' },
        { variantId: 'fr-cbday-playful-2', body: "C'est l'anniversaire de {name}!! 🎈🎊 Que la fête commence!" },
      ],
    },
    other: {
      warm: [
        { variantId: 'fr-other-warm-1', body: 'Je pense à toi en cette occasion spéciale, {name}. Je te souhaite tout le meilleur!' },
        { variantId: 'fr-other-warm-2', body: 'Je te souhaite une merveilleuse journée, {name}!' },
      ],
      neutral: [
        { variantId: 'fr-other-neutral-1', body: 'Meilleurs vœux pour cette occasion spéciale, {name}.' },
      ],
      formal: [
        { variantId: 'fr-other-formal-1', body: 'Veuillez accepter mes sincères vœux à l\'occasion de cet événement, {name}.' },
      ],
      playful: [
        { variantId: 'fr-other-playful-1', body: 'Bonne journée {name}! 🎉' },
      ],
    },
  } satisfies Strings['drafts'],
  help: `Commandes de l'Assistant Anniversaire:
• \`add <nom> <téléphone> <catégorie> <date>\` — Enregistrer un contact et un événement
• \`list\` — Afficher tous les contacts et événements
• \`prefs\` — Afficher les préférences
• \`aide\` ou \`help\` — Ce message`,
  unknownCommand: "Je n'ai pas reconnu ça comme une commande. Essaie `aide` pour la liste des commandes.",
  wipeConfirm: 'Cela supprimera définitivement **tous** tes contacts, événements et préférences. C\'est irréversible. Saisis ta phrase de passe pour confirmer ou envoie `annuler`.',
  wipeSuccess: 'Toutes les données ont été effacées. Je suis de nouveau en état initial.',
};
