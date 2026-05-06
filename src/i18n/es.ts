import type { Strings, EventCategory } from './types.js';

const catLabelsEs: Record<EventCategory, string> = {
  birthday: 'cumpleaños',
  wedding_anniversary: 'aniversario de boda',
  child_birthday: 'cumpleaños del niño',
  other: 'ocasión especial',
};

export const es: Strings = {
  onboarding: {
    welcome: '¡Bienvenido al Asistente de Cumpleaños! ¿En qué idioma debo trabajar? Responde con: `en`, `de`, `fr`, `it` o `es`.',
    chooseLanguage: 'Por favor elige un idioma: `en`, `de`, `fr`, `it`, `es`.',
    invalidLanguage: 'No reconocí ese idioma. Responde con: `en`, `de`, `fr`, `it` o `es`.',
    choosePassphrase: 'Envía una frase de contraseña para cifrar tus datos. La olvidaré después de derivar la clave.',
    emptyPassphrase: 'La frase de contraseña debe tener al menos 8 caracteres. Inténtalo de nuevo.',
    keychainPrompt: '¿Debo recordar la clave en el llavero del sistema para no preguntar al reiniciar? Responde `sí` o `no`.',
    setupComplete: '¡Todo listo! Prueba:\n`add Anna +41791112233 birthday 1990-06-14`\no simplemente cuéntame sobre una boda o un bebé en tu vida.',
  },
  contact: {
    addConfirm: (name, phone, category, date) =>
      `Recordaré a **${name}** (${phone}) — *${catLabelsEs[category]}* el **${date}**, recurrencia anual. ¿Confirmas?`,
    addSuccess: (name, nextReminder) => `Guardado. Próximo recordatorio: ${nextReminder}.`,
    duplicatePhone: (existingName) =>
      `Ya conozco un contacto con ese número: **${existingName}**. ¿Actualizar ese contacto o cancelar? Responde \`actualizar\` o \`cancelar\`.`,
    invalidPhone: "Ese número de teléfono no parece un número internacional válido. Reenvíalo en formato `+CCNNNNNNN`.",
    notFound: (name) => `No conozco a nadie llamado **${name}**.`,
    ambiguous: (names) =>
      `Hay varios contactos con ese nombre:\n${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}\n¿Cuál? Responde con el número.`,
    listEmpty: "Aún no tienes contactos. Prueba `add <nombre> <teléfono> <categoría> <fecha>`.",
    deleteConfirm: (name) => `¿Eliminar a **${name}** y todos sus eventos? Esto no se puede deshacer. Responde \`sí\` o \`no\`.`,
    deleteSuccess: (name) => `**${name}** y todos sus eventos han sido eliminados.`,
  },
  reminder: {
    header: (name, category, date) =>
      `Recordatorio: el **${catLabelsEs[category]} de ${name}** es el ${date}. Aquí tienes un borrador:`,
    multiHeader: (count, date) => `Tienes **${count} eventos** el ${date}. Aquí están los borradores:`,
    draft: (body) => `> ${body}`,
    prompt: "Responde `enviar`, `editar <nuevo texto>`, `regenerar` o `saltar`.",
    sendSuccess: (name) => `Tu saludo fue enviado a **${name}** por WhatsApp.`,
    skipped: 'Saltado — no se envió ningún mensaje.',
    undeliverable: (name, phone) =>
      `El número de WhatsApp de **${name}** (${phone}) parece no válido. Actualízalo con \`edit ${name} phone <nuevo>\`.`,
    retryFailed: "Lo intenté 6 veces en la última hora y no pude entregar el saludo. Responde `reintentar`, `editar <texto>` o `cancelar`.",
    belatedException: (name, category, date) =>
      `Me perdí el recordatorio para el **${catLabelsEs[category]} de ${name}** el ${date}. Aún puedes enviar un saludo tardío — responde \`enviar\`, \`editar <texto>\` o \`saltar\`.`,
  },
  inference: {
    weddingProposal: (names, date) =>
      `Parece la **boda de ${names} el ${date}**. ¿Debo recordarlo como su aniversario de boda anual (a partir del año siguiente)? Responde \`sí\` o \`no\`.`,
    birthProposal: (name, date) =>
      `Parece el **nacimiento de ${name} el ${date}**. ¿Debo recordarlo como su cumpleaños anual? Responde \`sí\` o \`no\`.`,
    confirmPrompt: "¡Confirmado! ¿A quién debo asociarlo? Envía un número de teléfono o `saltar`.",
    declined: "De acuerdo, no lo recordaré.",
    askPhone: (name) =>
      `Todavía no conozco a **${name}**. Envía su número de WhatsApp (formato internacional) o \`saltar\`.`,
  },
  prefs: {
    show: (prefs) =>
      `Preferencias actuales:\n${Object.entries(prefs).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
    updated: (key, value) => `Actualizado: **${key}** → ${value}`,
    invalidKey: "No reconozco esa clave de preferencia. Prueba `prefs` para ver todas las opciones.",
    invalidValue: (key, allowed) =>
      `Valor no válido para **${key}**. Valores permitidos: ${allowed.join(', ')}.`,
  },
  drafts: {
    birthday: {
      warm: [
        { variantId: 'es-bday-warm-1', body: '¡Feliz cumpleaños, {name}! 🎂 ¡Te deseo un día maravilloso lleno de alegría!' },
        { variantId: 'es-bday-warm-2', body: '¡Feliz cumpleaños, {name}! Espero que tu día sea tan maravilloso como tú.' },
        { variantId: 'es-bday-warm-3', body: 'Te deseo un muy feliz cumpleaños, {name}. Que este año te traiga todo lo que deseas.' },
        { variantId: 'es-bday-warm-4', body: '¡Feliz cumpleaños! 🎉 ¡Por otro año de aventuras, {name}!' },
        { variantId: 'es-bday-warm-5', body: '¡Muchas felicidades, {name}! Hoy pienso en ti.' },
      ],
      neutral: [
        { variantId: 'es-bday-neutral-1', body: '¡Feliz cumpleaños, {name}!' },
        { variantId: 'es-bday-neutral-2', body: 'Mis mejores deseos en tu cumpleaños, {name}.' },
        { variantId: 'es-bday-neutral-3', body: 'Feliz cumpleaños, {name}. Espero que tengas un buen día.' },
      ],
      formal: [
        { variantId: 'es-bday-formal-1', body: 'Estimado/a {name}, le transmito mis más sinceras felicitaciones en su cumpleaños.' },
        { variantId: 'es-bday-formal-2', body: 'Le deseo un muy feliz cumpleaños, {name}.' },
      ],
      playful: [
        { variantId: 'es-bday-playful-1', body: '¡Feliz cumpleaños, {name}! 🎉🥳 ¡Es hora de celebrar!' },
        { variantId: 'es-bday-playful-2', body: '¡Es tu cumpleaños, {name}! 🎂🎈 ¡A festejar!' },
        { variantId: 'es-bday-playful-3', body: '¡FELIZ CUMPLEAÑOS {name}!! 🎊 ¡Espero que sea increíble!' },
      ],
    },
    wedding_anniversary: {
      warm: [
        { variantId: 'es-ann-warm-1', body: '¡Feliz aniversario, {name}! 💕 ¡Les deseo otro año de amor y felicidad juntos!' },
        { variantId: 'es-ann-warm-2', body: '¡Felicitaciones por su aniversario de boda, {name}! Que sigan siendo siempre tan felices.' },
        { variantId: 'es-ann-warm-3', body: '¡Feliz aniversario, {name}! Les deseo alegría y amor para siempre. 💑' },
        { variantId: 'es-ann-warm-4', body: '¡Feliz aniversario! Espero que este año les traiga aún más felicidad, {name}.' },
        { variantId: 'es-ann-warm-5', body: 'Les deseo un hermoso aniversario, {name}. 💑' },
      ],
      neutral: [
        { variantId: 'es-ann-neutral-1', body: '¡Feliz aniversario de boda, {name}!' },
        { variantId: 'es-ann-neutral-2', body: 'Mis mejores deseos en su aniversario, {name}.' },
      ],
      formal: [
        { variantId: 'es-ann-formal-1', body: 'Le transmito mis más sinceras felicitaciones con motivo de su aniversario de boda, {name}.' },
      ],
      playful: [
        { variantId: 'es-ann-playful-1', body: '¡Feliz aniversario {name}! 🎉 ¡Siguen siendo los mejores!' },
        { variantId: 'es-ann-playful-2', body: '¡Otro año juntos, {name}! ¡Son increíbles! 💕🎊' },
      ],
    },
    child_birthday: {
      warm: [
        { variantId: 'es-cbday-warm-1', body: '¡Feliz cumpleaños a {name}! 🎂 ¡Le deseo un día fantástico!' },
        { variantId: 'es-cbday-warm-2', body: '¡Espero que {name} tenga el cumpleaños más especial! 🎉' },
        { variantId: 'es-cbday-warm-3', body: '¡Muchas felicidades a {name} en su cumpleaños!' },
        { variantId: 'es-cbday-warm-4', body: '¡Feliz cumpleaños {name}! 🎈 ¡Que la celebración sea increíble!' },
        { variantId: 'es-cbday-warm-5', body: '¡Feliz cumpleaños a {name}! Le deseo toda la alegría del mundo. 🌟' },
      ],
      neutral: [
        { variantId: 'es-cbday-neutral-1', body: '¡Feliz cumpleaños a {name}!' },
        { variantId: 'es-cbday-neutral-2', body: 'Mis mejores deseos a {name} en su cumpleaños.' },
      ],
      formal: [
        { variantId: 'es-cbday-formal-1', body: 'Por favor, transmita mis felicitaciones de cumpleaños a {name}.' },
      ],
      playful: [
        { variantId: 'es-cbday-playful-1', body: '¡FELIZ CUMPLEAÑOS {name}!! 🎂🥳🎉' },
        { variantId: 'es-cbday-playful-2', body: '¡Es el cumpleaños de {name}!! 🎈🎊 ¡Que empiece la fiesta!' },
      ],
    },
    other: {
      warm: [
        { variantId: 'es-other-warm-1', body: 'Pienso en ti en esta ocasión especial, {name}. ¡Te deseo todo lo mejor!' },
        { variantId: 'es-other-warm-2', body: '¡Te deseo un maravilloso día, {name}!' },
      ],
      neutral: [
        { variantId: 'es-other-neutral-1', body: 'Mis mejores deseos en esta ocasión especial, {name}.' },
      ],
      formal: [
        { variantId: 'es-other-formal-1', body: 'Le transmito mis más sinceros deseos con motivo de este evento, {name}.' },
      ],
      playful: [
        { variantId: 'es-other-playful-1', body: '¡Que tengas un gran día, {name}! 🎉' },
      ],
    },
  } satisfies Strings['drafts'],
  help: `Comandos del Asistente de Cumpleaños:
• \`add <nombre> <teléfono> <categoría> <fecha>\` — Registrar contacto y evento
• \`list\` — Ver todos los contactos y eventos
• \`prefs\` — Ver preferencias
• \`ayuda\` o \`help\` — Este mensaje`,
  unknownCommand: 'No reconocí eso como un comando. Prueba `ayuda` para ver la lista de comandos.',
  wipeConfirm: 'Esto eliminará permanentemente **todos** tus contactos, eventos y preferencias. No hay vuelta atrás. Introduce tu frase de contraseña para confirmar, o envía `cancelar`.',
  wipeSuccess: 'Todos los datos han sido eliminados. Estoy de vuelta en estado inicial.',
};
