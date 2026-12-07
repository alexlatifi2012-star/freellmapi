/* ============================================================
   srs.js — ripetizione spaziata (SM-2 semplificato)
   La stessa idea di Anki: rivedi una scheda appena prima
   che tu te la dimentichi.
   ============================================================ */

const DAY = 86_400_000;
const MINUTE = 60_000;

export function newCard(question, answer, hint = '') {
  return {
    id: `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    q: String(question || '').trim(),
    a: String(answer || '').trim(),
    hint: String(hint || '').trim(),
    ease: 2.5,
    interval: 0,
    reps: 0,
    lapses: 0,
    due: Date.now(),
    createdAt: Date.now(),
    lastReview: 0,
  };
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Applica una valutazione alla scheda.
 * grade: 'again' | 'hard' | 'good' | 'easy'
 * Restituisce una nuova scheda (non modifica l'originale).
 */
export function review(card, grade) {
  const now = Date.now();
  const next = { ...card };
  let ease = Number.isFinite(card.ease) ? card.ease : 2.5;
  let interval = Number.isFinite(card.interval) ? card.interval : 0;

  switch (grade) {
    case 'again':
      next.lapses = (card.lapses || 0) + 1;
      next.reps = 0;
      ease = clamp(ease - 0.2, 1.3, 3);
      interval = 0;
      next.due = now + 10 * MINUTE;
      break;
    case 'hard':
      next.reps = (card.reps || 0) + 1;
      ease = clamp(ease - 0.15, 1.3, 3);
      interval = interval < 1 ? 0.5 : Math.max(interval * 1.2, interval + 0.5);
      next.due = now + interval * DAY;
      break;
    case 'easy':
      next.reps = (card.reps || 0) + 1;
      ease = clamp(ease + 0.15, 1.3, 3);
      interval = interval < 1 ? 3 : Math.max(interval * ease * 1.35, interval + 2);
      next.due = now + interval * DAY;
      break;
    case 'good':
    default:
      next.reps = (card.reps || 0) + 1;
      interval = interval < 1 ? 1 : Math.max(interval * ease, interval + 1);
      next.due = now + interval * DAY;
      break;
  }

  next.ease = Math.round(ease * 100) / 100;
  next.interval = Math.round(interval * 100) / 100;
  next.lastReview = now;
  return next;
}

export function isDue(card, at = Date.now()) {
  return (card.due || 0) <= at;
}

export function dueCards(cards, at = Date.now()) {
  return cards.filter((c) => isDue(c, at));
}

/** Anteprima leggibile dell'intervallo che otterresti scegliendo un voto. */
export function previewInterval(card, grade) {
  const next = review(card, grade);
  const delta = Math.max(0, next.due - Date.now());
  if (delta < 60 * MINUTE) return `${Math.round(delta / MINUTE)} min`;
  const days = delta / DAY;
  if (days < 1) return `${Math.round(delta / 3_600_000)} h`;
  if (days < 30) return `${Math.round(days)} g`;
  const months = days / 30;
  if (months < 12) return `${Math.round(months)} mesi`;
  return `${(days / 365).toFixed(1)} anni`;
}

export function deckStats(cards) {
  const now = Date.now();
  const due = cards.filter((c) => isDue(c, now)).length;
  const fresh = cards.filter((c) => !c.lastReview).length;
  const learned = cards.filter((c) => c.reps >= 2).length;
  return { total: cards.length, due, fresh, learned };
}
