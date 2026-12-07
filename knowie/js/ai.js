/* ============================================================
   ai.js — client per endpoint compatibili OpenAI
   Predefinito: FreeLLMAPI (router gratuito di questo repo).
   ============================================================ */

import { loadSettings, PROVIDERS } from './store.js';

export class AIError extends Error {
  constructor(message, { status = 0, hint = '', cause = null } = {}) {
    super(message);
    this.name = 'AIError';
    this.status = status;
    this.hint = hint;
    this.cause = cause;
  }
}

const trimSlash = (url) => String(url || '').trim().replace(/\/+$/, '');

export function endpoint(settings = loadSettings()) {
  const preset = PROVIDERS[settings.provider] || PROVIDERS.custom;
  const baseUrl = trimSlash(settings.baseUrl || preset.baseUrl || '');
  return {
    baseUrl,
    apiKey: (settings.apiKey || '').trim(),
    model: (settings.model || preset.model || '').trim() || 'auto',
    preset,
  };
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part.text === 'string') return part.text;
        return '';
      })
      .join('');
  }
  return '';
}

function extractChunk(json) {
  const choice = json && json.choices && json.choices[0];
  if (!choice) return '';
  if (choice.delta) return textOf(choice.delta.content);
  if (choice.message) return textOf(choice.message.content);
  if (typeof choice.text === 'string') return choice.text;
  return '';
}

function friendly(status, bodyText) {
  const snippet = String(bodyText || '').slice(0, 240).replace(/\s+/g, ' ').trim();
  if (status === 400) {
    return new AIError('Il provider ha rifiutato la richiesta (400).', {
      status,
      needsSetup: true,
      hint: 'Quasi sempre vuol dire che la chiave non è di questo servizio: controlla in Impostazioni che Provider, indirizzo di base e chiave siano tutti dello stesso provider.',
    });
  }
  if (status === 401 || status === 403) {
    return new AIError('La chiave API non è valida o non ha permessi.', {
      status,
      needsSetup: true,
      hint: 'Controlla la chiave nelle Impostazioni. Se usi FreeLLMAPI, è la "unified key" che trovi in alto nella pagina Keys della dashboard.',
    });
  }
  if (status === 402) {
    return new AIError('Il provider chiede un credito per questa richiesta.', {
      status,
      hint: 'Con FreeLLMAPI scegli il modello "auto": usa solo i piani gratuiti.',
    });
  }
  if (status === 404) {
    return new AIError('Endpoint o modello non trovato (404).', {
      status,
      needsSetup: true,
      hint: 'Verifica l’URL di base (es. deve finire con /v1) e il nome del modello.',
    });
  }
  if (status === 429) {
    return new AIError('Troppe richieste in questo momento.', {
      status,
      hint: 'Aspetta qualche secondo e riprova. Con FreeLLMAPI il router passa automaticamente a un altro provider.',
    });
  }
  if (status >= 500) {
    return new AIError('Il provider ha avuto un errore interno.', {
      status,
      hint: snippet || 'Riprova tra poco.',
    });
  }
  return new AIError(`Richiesta rifiutata (${status}).`, { status, hint: snippet });
}

/**
 * Chiamata chat/completions.
 * @param {object} opts
 * @param {Array} opts.messages  [{role, content}] — content può essere stringa o array (vision)
 * @param {string} [opts.system]
 * @param {boolean} [opts.json]
 * @param {number} [opts.temperature]
 * @param {number} [opts.maxTokens]
 * @param {(delta:string, full:string)=>void} [opts.onDelta]  se presente → streaming
 * @param {AbortSignal} [opts.signal]
 * @returns {Promise<string>}
 */
export async function chat({
  messages,
  system,
  json = false,
  temperature = 0.6,
  maxTokens = 2600,
  onDelta,
  signal,
  settings = loadSettings(),
} = {}) {
  const { baseUrl, apiKey, model, preset } = endpoint(settings);
  if (!baseUrl) {
    throw new AIError('Non hai ancora collegato un’AI.', {
      hint: 'Apri Impostazioni → Motore AI e inserisci l’indirizzo di FreeLLMAPI (o di un altro provider).',
    });
  }
  if (preset.needsKey && !apiKey) {
    throw new AIError('Manca la chiave API.', {
      hint: 'Apri Impostazioni → Motore AI e incolla la chiave. Resta salvata solo su questo dispositivo.',
    });
  }

  const msgs = [];
  if (system) msgs.push({ role: 'system', content: system });
  for (const m of messages || []) {
    if (!m || !m.role) continue;
    msgs.push({ role: m.role, content: m.content });
  }

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const buildBody = (withJson) => {
    const body = {
      model,
      messages: msgs,
      temperature,
      max_tokens: maxTokens,
      stream: Boolean(onDelta),
    };
    if (withJson) body.response_format = { type: 'json_object' };
    return body;
  };

  const doFetch = (withJson, useStream) =>
    fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(withJson ? buildBody(true) : { ...buildBody(false), stream: useStream }),
      signal,
    });

  let res;
  try {
    res = await doFetch(json, Boolean(onDelta));
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    const local = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(baseUrl);
    throw new AIError('Non riesco a raggiungere l’AI.', {
      hint: local
        ? 'L’indirizzo “localhost” esiste solo su un computer con il server FreeLLMAPI acceso: su iPad non c’è. Apri Impostazioni, scegli Gemini (o un altro provider) e incolla la sua chiave.'
        : 'Controlla di essere connesso a internet e che indirizzo e chiave del provider siano giusti (Impostazioni).',
      needsSetup: local,
      cause: err,
    });
  }

  // alcuni provider non accettano response_format: riproviamo senza
  if (!res.ok && json) {
    let detail = '';
    try { detail = await res.clone().text(); } catch { /* ignore */ }
    if (/response_format|json_object|unsupported|invalid.*parameter/i.test(detail) && res.status >= 400 && res.status < 500) {
      res = await doFetch(false, Boolean(onDelta));
    }
  }

  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch { /* ignore */ }
    throw friendly(res.status, detail);
  }

  const contentType = res.headers.get('content-type') || '';
  const looksLikeSse = contentType.includes('event-stream') || contentType.includes('ndjson');

  // risposta non in streaming (provider che ignorano stream:true o non supportano SSE)
  if (!res.body || !looksLikeSse) {
    let raw;
    try {
      raw = await res.text();
    } catch (err) {
      throw new AIError('Risposta illeggibile dal provider.', { cause: err });
    }
    try {
      const payload = JSON.parse(raw);
      if (payload && payload.error) throw friendly(400, JSON.stringify(payload.error));
      const out = extractChunk(payload).trim();
      if (out && onDelta) onDelta(out, out);
      return out;
    } catch (err) {
      if (err instanceof AIError) throw err;
      // alcuni provider ignorano stream:false: proviamo a leggere l'SSE comunque
      if (raw.includes('data:')) {
        return readSse(new Response(raw), { onDelta });
      }
      throw new AIError('Risposta illeggibile dal provider.', { cause: err });
    }
  }

  const full = await readSse(res, { onDelta });
  return full.trim();
}

async function readSse(res, { onDelta } = {}) {
  const reader = res.body.getReader();
  const byLines = new TextDecoder();
  let buffer = '';
  let full = '';
  let done = false;

  while (!done) {
    const { value, done: streamDone } = await reader.read();
    if (streamDone) break;
    buffer += byLines.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.replace(/\r$/, '').trim();
      if (!line || line.startsWith(':')) continue;
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') { done = true; break; }
      try {
        const parsed = JSON.parse(data);
        if (parsed && parsed.error) throw friendly(400, JSON.stringify(parsed.error));
        const delta = extractChunk(parsed);
        if (delta) {
          full += delta;
          if (onDelta) onDelta(delta, full);
        }
      } catch (err) {
        if (err instanceof AIError) throw err;
        // frammento JSON incompleto: ignora
      }
    }
  }
  return full;
}

/** Messaggio con immagini (vision). */
export function visionMessage(prompt, images = []) {
  const content = [{ type: 'text', text: prompt }];
  for (const img of images) {
    if (!img) continue;
    content.push({ type: 'image_url', image_url: { url: img } });
  }
  return { role: 'user', content };
}

/** Estrae JSON valido da una risposta (anche con ```json … ```). */
export function parseJSON(text) {
  if (!text || !String(text).trim()) throw new Error('La risposta era vuota.');
  let t = String(text).trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();

  const firstObj = t.indexOf('{');
  const firstArr = t.indexOf('[');
  const candidates = [firstObj, firstArr].filter((i) => i >= 0);
  if (!candidates.length) throw new Error('La risposta non conteneva JSON.');
  const start = Math.min(...candidates);
  const open = t[start];
  const close = open === '{' ? '}' : ']';

  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  const slice = end === -1 ? t.slice(start) : t.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    // ultimo tentativo: virgole finali
    return JSON.parse(slice.replace(/,\s*([}\]])/g, '$1'));
  }
}

/** Verifica rapida della configurazione. */
/**
 * Chiede al provider l'elenco dei modelli disponibili (GET /models).
 * Serve per non dover indovinare i nomi dei modelli a mano.
 */
export async function listModels() {
  const { baseUrl, apiKey } = endpoint();
  if (!baseUrl) {
    throw new AIError('Manca l’indirizzo del provider.', { hint: 'Apri Impostazioni e scegli un provider.' });
  }
  let res;
  try {
    res = await fetch(`${baseUrl}/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    });
  } catch (err) {
    throw new AIError('Non riesco a scaricare la lista dei modelli.', {
      hint: 'Controlla la connessione: puoi comunque scrivere il nome del modello a mano.',
      cause: err,
    });
  }
  if (!res.ok) {
    throw new AIError('Il provider non mi ha dato la lista dei modelli.', {
      hint: 'Controlla la chiave. Se non funziona, scrivi il nome del modello a mano nel campo Modello.',
    });
  }
  let json = null;
  try { json = await res.json(); } catch { /* ignore */ }
  const arr = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  return arr
    .map((m) => (m && (m.id || m.name)) || '')
    .filter((x) => typeof x === 'string' && x)
    .sort();
}

export async function testConnection() {
  const started = performance.now();
  const { model } = endpoint();
  const text = await chat({
    messages: [{ role: 'user', content: 'Rispondi solo con la parola: ok' }],
    temperature: 0,
    maxTokens: 20,
  });
  return { ok: true, model, ms: Math.round(performance.now() - started), text };
}
