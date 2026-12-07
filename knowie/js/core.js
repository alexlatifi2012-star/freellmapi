/* ============================================================
   core.js — stato condiviso, utilità, navigazione, salvataggi
   ============================================================ */

import {
  data, isConfigured, loadSettings, saveSettings, uid,
} from './store.js';
import { escapeHtml } from './md.js';

/* ------------------------------ stato ------------------------------ */

export const S = {
  settings: loadSettings(),
  chats: [],
  plans: [],
  decks: [],
  route: { name: 'home', param: '' },
  attachments: [],
  draft: '',
  streaming: null,
  busy: false,
  quiz: null,
  prep: null,
  study: null,
  board: null,
  sheetOpen: false,
  ready: false,
  toastTimer: null,
};

export { uid, data, isConfigured, loadSettings, saveSettings };

/* ---------------------------- utilità ---------------------------- */

export const esc = escapeHtml;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function clip(str, max = 9000) {
  const s = String(str || '');
  return s.length > max ? `${s.slice(0, max)}\n\n[…testo tagliato per lunghezza…]` : s;
}

export function relTime(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'adesso';
  if (min < 60) return `${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24 && new Date(ts).getDate() === new Date().getDate()) return `${hours} h`;
  const days = Math.floor(diff / 86400000);
  if (days <= 1) return 'ieri';
  if (days < 7) return `${days} giorni fa`;
  return new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
}

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ------------------------------ streak ------------------------------ */

const DAYS_KEY = 'knowie.days.v1';

function readDays() {
  try {
    const raw = localStorage.getItem(DAYS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function touchDay() {
  const days = new Set(readDays());
  days.add(todayKey());
  try { localStorage.setItem(DAYS_KEY, JSON.stringify([...days].slice(-400))); } catch { /* ignore */ }
}

export function streakCount() {
  const days = new Set(readDays());
  let streak = 0;
  const cursor = new Date();
  // oggi conta se presente; altrimenti partiamo da ieri
  if (!days.has(todayKey())) cursor.setDate(cursor.getDate() - 1);
  for (;;) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!days.has(key)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/* ------------------------------ toast ------------------------------ */

export function toast(message, ms = 2800) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.innerHTML = message;
  el.hidden = false;
  clearTimeout(S.toastTimer);
  S.toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

/* ------------------------------ sheet ------------------------------ */

export function openSheet(html, { onMount } = {}) {
  const wrap = document.getElementById('sheetWrap');
  const sheet = document.getElementById('sheet');
  if (!wrap || !sheet) return;
  sheet.innerHTML = `<div class="sheet-grip"></div>${html}`;
  sheet.dataset.context = '';
  wrap.hidden = false;
  S.sheetOpen = true;
  document.body.style.overflow = 'hidden';
  if (typeof onMount === 'function') onMount(sheet);
}

export function closeSheet() {
  const wrap = document.getElementById('sheetWrap');
  if (!wrap) return;
  wrap.hidden = true;
  S.sheetOpen = false;
  document.body.style.overflow = '';
  const sheet = document.getElementById('sheet');
  if (sheet) sheet.innerHTML = '';
}

/* --------------------------- persistenza --------------------------- */

let chatsTimer = null;
let plansTimer = null;
let decksTimer = null;

export function persistChats(immediate = false) {
  clearTimeout(chatsTimer);
  if (immediate) { data.saveChats(S.chats); return; }
  chatsTimer = setTimeout(() => data.saveChats(S.chats), 350);
}

export function persistPlans(immediate = false) {
  clearTimeout(plansTimer);
  if (immediate) { data.savePlans(S.plans); return; }
  plansTimer = setTimeout(() => data.savePlans(S.plans), 250);
}

export function persistDecks(immediate = false) {
  clearTimeout(decksTimer);
  if (immediate) { data.saveDecks(S.decks); return; }
  decksTimer = setTimeout(() => data.saveDecks(S.decks), 250);
}

export function ensureDeck(name = 'Le mie schede') {
  let deck = S.decks[0];
  if (!deck) {
    deck = { id: uid('deck'), name, cards: [], createdAt: Date.now() };
    S.decks.push(deck);
    persistDecks();
  }
  return deck;
}

export function allCards() {
  return S.decks.flatMap((d) => d.cards || []);
}

/* ------------------------------ rotte ------------------------------ */

let renderer = null;
export function setRenderer(fn) { renderer = fn; }
export function render() { if (renderer) renderer(); }

export function navigate(hash) {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (location.hash === target) { render(); return; }
  try {
    history.pushState(null, '', target);
  } catch {
    location.hash = target;
  }
  render();
}

export function parseRoute() {
  const raw = (location.hash || '#/home').replace(/^#\/?/, '');
  const [name, ...rest] = raw.split('/');
  return { name: name || 'home', param: rest.join('/') };
}

/* ------------------------ normalizzazione dati ------------------------ */

export function normalizeData() {
  S.chats = (Array.isArray(S.chats) ? S.chats : [])
    .filter((c) => c && typeof c === 'object')
    .map((c) => ({
      id: c.id || uid('chat'),
      title: c.title || 'Chat',
      messages: Array.isArray(c.messages) ? c.messages.filter((m) => m && m.role) : [],
      createdAt: c.createdAt || Date.now(),
      updatedAt: c.updatedAt || c.createdAt || Date.now(),
    }));

  S.plans = (Array.isArray(S.plans) ? S.plans : [])
    .filter((p) => p && typeof p === 'object')
    .map((p) => ({
      ...p,
      id: p.id || uid('plan'),
      title: p.title || 'Piano di studio',
      steps: (Array.isArray(p.steps) ? p.steps : []).map((s) => ({
        id: s.id || uid('s'),
        text: String(s.text || s.step || ''),
        minutes: Number(s.minutes) || 25,
        when: String(s.when || ''),
        done: Boolean(s.done),
      })).filter((s) => s.text),
      tips: Array.isArray(p.tips) ? p.tips : [],
    }));

  S.decks = (Array.isArray(S.decks) ? S.decks : [])
    .filter((d) => d && typeof d === 'object')
    .map((d) => ({
      id: d.id || uid('deck'),
      name: d.name || 'Le mie schede',
      createdAt: d.createdAt || Date.now(),
      cards: (Array.isArray(d.cards) ? d.cards : [])
        .filter((c) => c && (c.q || c.a))
        .map((c) => ({ ...c, id: c.id || uid('c'), q: String(c.q || ''), a: String(c.a || ''), ease: Number(c.ease) || 2.5, interval: Number(c.interval) || 0, reps: Number(c.reps) || 0, lapses: Number(c.lapses) || 0, due: Number(c.due) || Date.now() })),
    }));
}

/* --------------------------- setup iniziale --------------------------- */

export function greeting() {
  const h = new Date().getHours();
  if (h < 6) return 'Ancora sveglio';
  if (h < 13) return 'Buongiorno';
  if (h < 18) return 'Buon pomeriggio';
  return 'Buonasera';
}

export function displayName() {
  return (S.settings.name || 'Studente').trim() || 'Studente';
}
