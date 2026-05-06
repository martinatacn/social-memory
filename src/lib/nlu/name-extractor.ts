export interface NameExtractionResult {
  names: string[];
  rawText: string;
}

/**
 * Common stop words and day/month names to exclude across EN/DE/FR/IT/ES.
 * Uppercase variants are included as keys to simplify matching against
 * capitalised tokens.
 */
const STOP_WORDS = new Set([
  // English
  'The', 'A', 'An', 'And', 'Or', 'But', 'In', 'On', 'At', 'To', 'For',
  'Of', 'By', 'With', 'From', 'Is', 'Are', 'Was', 'Were', 'Be', 'Been',
  'Have', 'Has', 'Had', 'Do', 'Does', 'Did', 'Will', 'Would', 'Could',
  'Should', 'May', 'Might', 'Shall', 'Can', 'My', 'Your', 'His', 'Her',
  'Its', 'Our', 'Their', 'We', 'They', 'He', 'She', 'It', 'I', 'You',
  'That', 'This', 'Just', 'Today', 'Yesterday', 'Tomorrow',

  // German
  'Die', 'Der', 'Das', 'Ein', 'Eine', 'Und', 'Oder', 'Aber', 'In', 'An',
  'Auf', 'Zu', 'Von', 'Mit', 'Aus', 'Bei', 'Nach', 'Vor', 'Ist', 'Sind',
  'War', 'Waren', 'Mein', 'Dein', 'Sein', 'Ihr', 'Unser', 'Heute', 'Gestern',
  'Morgen', 'Ich', 'Du', 'Er', 'Sie', 'Wir', 'Am', 'Zum', 'Zur', 'Vom',

  // French
  'Le', 'La', 'Les', 'Un', 'Une', 'Des', 'Et', 'Ou', 'Mais', 'En', 'Au',
  'Aux', 'De', 'Du', 'Par', 'Sur', 'Est', 'Sont', 'Mon', 'Ton', 'Son',
  'Notre', 'Votre', 'Leur', 'Je', 'Tu', 'Il', 'Nous', 'Vous', 'Ils',
  'Aujourd', 'Hier', 'Demain', 'Ce', 'Se',

  // Italian
  'Il', 'Lo', 'Gli', 'Uno', 'Una', 'Del', 'Della', 'Dei', 'Delle', 'Ed',
  'Sia', 'Per', 'Con', 'Nel', 'Nella', 'Nei', 'Nelle', 'Al', 'Alla',
  'Agli', 'Alle', 'Dal', 'Dalla', 'Dai', 'Dalle', 'Mio', 'Tuo', 'Suo',
  'Oggi', 'Ieri', 'Domani',

  // Spanish
  'El', 'Los', 'Las', 'Unos', 'Unas', 'Del', 'Por', 'Para', 'Con',
  'Sin', 'Desde', 'Hacia', 'Entre', 'Mi', 'Tu', 'Su', 'Nuestro',
  'Vuestro', 'Yo', 'Tú', 'Él', 'Ella', 'Nosotros', 'Ellos', 'Ellas',
  'Hoy', 'Ayer', 'Mañana',

  // English day names
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',

  // German day names
  'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag',

  // French day names
  'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche',

  // Italian day names
  'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica',

  // Spanish day names
  'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo',

  // English month names
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',

  // German month names
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
  'September', 'Oktober', 'November', 'Dezember',

  // French month names
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août',
  'Septembre', 'Octobre', 'Novembre', 'Décembre',

  // Italian month names
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio',
  'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',

  // Spanish month names
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto',
  'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',

  // Common sentence-starting words that appear capitalised but are not names
  'When', 'Where', 'What', 'Who', 'How', 'Why', 'If', 'Because', 'So',
  'Also', 'Then', 'Now', 'Just', 'Last', 'Next', 'First', 'Second',
  'Third', 'Same', 'Other', 'Both', 'All', 'Some', 'No', 'Not',
  'Very', 'Really', 'Too', 'Also',
]);

/**
 * Tokenise `text` into words, splitting on whitespace and punctuation
 * (keeping only tokens ≥ 2 chars long that start with an uppercase letter).
 * Returns both the token strings and their positions in the split array.
 */
function tokenise(text: string): string[] {
  // Split on whitespace and common punctuation; keep raw tokens for position tracking
  return text.split(/[\s,;:!?.()\[\]{}"']+/);
}

/**
 * Extract candidate proper names from `text`.
 *
 * @param text         The raw message text.
 * @param triggerIndex Character offset of the trigger match inside `text`.
 *                     Used to estimate which tokens are "near" the trigger.
 */
export function extractNames(text: string, triggerIndex: number): NameExtractionResult {
  const allTokens = tokenise(text);

  // Estimate the token index for the trigger by counting tokens up to triggerIndex
  const prefix = text.slice(0, triggerIndex);
  const prefixTokenCount = tokenise(prefix).length;
  const estimatedTriggerTokenIndex = Math.max(0, prefixTokenCount - 1);

  const windowStart = Math.max(0, estimatedTriggerTokenIndex - 10);
  const windowEnd = Math.min(allTokens.length, estimatedTriggerTokenIndex + 11);

  const candidates: string[] = [];

  for (let i = windowStart; i < windowEnd; i++) {
    const token = allTokens[i];
    if (token === undefined) continue;

    // Must be at least 2 chars
    if (token.length < 2) continue;

    // Must start with uppercase letter
    if (!/^[A-ZÁÉÍÓÚÄÖÜÀÂÈÊÎÔÙÛÆŒÑÇÌÒÙÜÀÁÂ]/u.test(token)) continue;

    // Skip stop words
    if (STOP_WORDS.has(token)) continue;

    // Skip pure numbers (e.g. year "2026")
    if (/^\d+$/.test(token)) continue;

    // Skip tokens that look like ordinal suffixes or abbreviations (all caps ≤ 3 chars)
    if (token.length <= 3 && /^[A-Z]+$/.test(token)) continue;

    if (!candidates.includes(token)) {
      candidates.push(token);
    }
  }

  return {
    names: candidates.slice(0, 3),
    rawText: text,
  };
}
