/* ============================================================
   store.js — dati locali (IndexedDB) + impostazioni (localStorage)
   Tutto resta sul dispositivo: nessun account, nessun server.
   ============================================================ */

const DB_NAME = 'knowie';
const DB_VERSION = 1;
const STORE = 'kv';
const SETTINGS_KEY = 'knowie.settings.v1';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB non disponibile in questo browser'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function idbGet(key, fallback = null) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result === undefined ? fallback : req.result);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[store] lettura fallita', err);
    return fallback;
  }
}

async function idbSet(key, value) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('[store] scrittura fallita', err);
    return false;
  }
}

async function idbDel(key) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('[store] cancellazione fallita', err);
    return false;
  }
}

/* ------------------------------ API ------------------------------ */

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const data = {
  async loadChats() {
    const v = await idbGet('chats', []);
    return Array.isArray(v) ? v : [];
  },
  saveChats(chats) {
    return idbSet('chats', chats);
  },
  async loadPlans() {
    const v = await idbGet('plans', []);
    return Array.isArray(v) ? v : [];
  },
  savePlans(plans) {
    return idbSet('plans', plans);
  },
  async loadDecks() {
    const v = await idbGet('decks', []);
    return Array.isArray(v) ? v : [];
  },
  saveDecks(decks) {
    return idbSet('decks', decks);
  },
  async clearAll() {
    await Promise.all([idbDel('chats'), idbDel('plans'), idbDel('decks')]);
  },
  async exportAll() {
    return {
      app: 'knowie',
      version: DB_VERSION,
      exportedAt: new Date().toISOString(),
      chats: await idbGet('chats', []),
      plans: await idbGet('plans', []),
      decks: await idbGet('decks', []),
      settings: loadSettings(),
    };
  },
  async importAll(payload) {
    if (!payload || payload.app !== 'knowie') throw new Error('File non valido: non è un backup di Knowie.');
    if (Array.isArray(payload.chats)) await idbSet('chats', payload.chats);
    if (Array.isArray(payload.plans)) await idbSet('plans', payload.plans);
    if (Array.isArray(payload.decks)) await idbSet('decks', payload.decks);
    if (payload.settings && typeof payload.settings === 'object') saveSettings(payload.settings);
  },
};

/* --------------------------- impostazioni --------------------------- */

export const PROVIDERS = {
  freellmapi: {
    id: 'freellmapi',
    label: 'FreeLLMAPI (serve un computer)',
    baseUrl: 'http://localhost:3001/v1',
    model: 'auto',
    keyUrl: 'https://github.com/tashfeenahmed/freellmapi',
    hint: 'Il router gratuito di questo progetto: decine di provider dietro un’unica chiave. Scegli il modello "auto" e lascia che scelga lui.',
    vision: true,
    needsKey: true,
    local: true,
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash',
    keyUrl: 'https://aistudio.google.com/apikey',
    hint: 'Chiave gratuita da Google AI Studio. In italiano è il migliore tra i gratuiti e legge le foto degli esercizi. Con “Modelli disponibili” vedi i nomi aggiornati.',
    vision: true,
    needsKey: true,
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'qwen/qwen3.8-27b',
    keyUrl: 'https://console.groq.com/keys',
    hint: 'Qwen 3.8 27B su Groq: ~450 token/s, ragiona bene in italiano e legge anche le foto. Gratis con ~30 richieste/min e 1.000/giorno.',
    vision: true,
    needsKey: true,
  },
  cerebras: {
    id: 'cerebras',
    label: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1',
    model: 'gpt-oss-120b',
    keyUrl: 'https://cloud.cerebras.ai',
    hint: 'Risposte quasi istantanee. Attenzione: dal 2026 non ha più un piano gratuito permanente, solo una prova con carta di credito.',
    vision: false,
    needsKey: true,
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openrouter/free',
    keyUrl: 'https://openrouter.ai/keys',
    hint: 'Tanti modelli gratuiti (:free) con una sola chiave, ma solo ~50 richieste al giorno. Modello “openrouter/free” sceglie da sé quello libero.',
    vision: true,
    needsKey: true,
  },
  mistral: {
    id: 'mistral',
    label: 'Mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-small-latest',
    keyUrl: 'https://console.mistral.ai/api-keys',
    hint: 'Piano gratuito sperimentale.',
    vision: false,
    needsKey: true,
  },
  custom: {
    id: 'custom',
    label: 'Altro (OpenAI-compatibile)',
    baseUrl: '',
    model: '',
    keyUrl: null,
    hint: 'Qualsiasi server con API /chat/completions compatibile OpenAI (es. Ollama, LM Studio, un tuo proxy).',
    vision: true,
    needsKey: false,
  },
};

export const DEFAULT_SETTINGS = {
  // Default: Gemini, così una installazione nuova non punta a localhost
  // (che su iPad/telefono non esiste) e la schermata Impostazioni è già pronta.
  provider: 'gemini',
  baseUrl: PROVIDERS.gemini.baseUrl,
  apiKey: '',
  model: PROVIDERS.gemini.model,
  name: 'Studente',
  theme: 'dark',
  onboarded: false,
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    let merged = { ...DEFAULT_SETTINGS, ...(parsed && typeof parsed === 'object' ? parsed : {}) };

    // Migrazione una-tantum: FreeLLMAPI su localhost non può funzionare da iPad
    // o telefono (quel server esiste solo sul computer). Portiamo su Gemini.
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(merged.baseUrl || '');
    if (merged.provider === 'freellmapi' && isLocal && !merged.localMigrated) {
      merged = {
        ...merged,
        provider: 'gemini',
        baseUrl: PROVIDERS.gemini.baseUrl,
        model: PROVIDERS.gemini.model,
        apiKey: '',
        localMigrated: true,
      };
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
    }

    // Allineamento: indirizzo e modello devono essere dello stesso servizio
    // del provider scelto, altrimenti la chiave finisce all'endpoint sbagliato
    // (es. chiave Groq mandata a Google → 400 "Please pass a valid API key").
    const chosen = PROVIDERS[merged.provider];
    if (chosen && chosen.id !== 'custom' && chosen.baseUrl) {
      const host = (u) => {
        try { return new URL(u).host; } catch { return ''; }
      };
      if (host(merged.baseUrl) !== host(chosen.baseUrl)) {
        merged = { ...merged, baseUrl: chosen.baseUrl, model: chosen.model };
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
      }
    }

    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(patch = {}) {
  const next = { ...loadSettings(), ...patch };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[store] impossibile salvare le impostazioni', err);
  }
  return next;
}

export function isConfigured(settings = loadSettings()) {
  const provider = PROVIDERS[settings.provider] || PROVIDERS.custom;
  if (!settings.baseUrl) return false;
  if (provider.needsKey && !settings.apiKey) return false;
  return true;
}
