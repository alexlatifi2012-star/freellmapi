/* ============================================================
   chat.js — home, chat con Knowie, allegati, azioni rapide
   ============================================================ */

import {
  S, esc, uid, clip, navigate, render, toast, openSheet, closeSheet,
  persistChats, touchDay, streakCount, displayName, greeting, isConfigured,
} from './core.js';
import { chat, endpoint, visionMessage, AIError } from './ai.js';
import { icon } from './icons.js';
import { mascot } from './mascot.js';
import { renderMarkdown, stripMarkdown } from './md.js';
import {
  composerHtml, composerState, messageHtml, chatWelcomeHtml, emptyHtml, titleFrom,
} from './ui.js';
import { dueCards } from './srs.js';
import { allCards } from './core.js';

/* ============================== HOME ============================== */

export function viewHome() {
  const name = displayName();
  const chats = S.chats.slice(0, 6);
  const streak = streakCount();
  const due = dueCards(allCards()).length;
  const plan = S.plans[0];
  const nextStep = plan ? (plan.steps || []).find((s) => !s.done) : null;
  const configured = isConfigured(S.settings);

  const setupCard = configured ? '' : `
    <div class="card card--accent" style="margin-top:16px">
      <div class="card-row">
        <div class="q-icon" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--accent-soft);color:#c4b5fd">${icon('key', 20)}</div>
        <div class="grow">
          <div class="card-title">Collega la tua AI</div>
          <div class="card-sub">Serve solo una volta: chiave di FreeLLMAPI (o di un provider gratuito).</div>
        </div>
      </div>
      <button class="btn btn--primary btn--block" style="margin-top:12px" data-action="open-settings">${icon('settings', 17)} Configura ora</button>
    </div>`;

  const planCard = plan ? `
    <div class="section-head"><h2>Il tuo piano</h2><button class="link-btn" data-action="nav" data-href="#/plan">Apri</button></div>
    <button class="card" style="width:100%;text-align:left" data-action="nav" data-href="#/plan">
      <div class="row row--between">
        <div class="card-title">${esc(plan.title)}</div>
        <span class="badge badge--accent">voto ${plan.target || '—'}</span>
      </div>
      <div class="card-sub" style="margin-top:4px">${nextStep ? `Prossimo passo: ${esc(nextStep.text)}` : 'Piano completato 🎉'}</div>
      <div class="progress-bar" style="margin-top:12px"><i style="width:${planProgress(plan)}%"></i></div>
    </button>` : '';

  const recent = chats.length ? `
    <div class="section-head"><h2>Chat recenti</h2>${S.chats.length > 6 ? '<button class="link-btn" data-action="all-chats">Vedi tutte</button>' : ''}</div>
    <div class="stack" style="--gap:2px">
      ${chats.map((c) => `
        <button class="chat-row" data-action="open-chat" data-id="${c.id}">
          <span class="c-icon">${icon('chat', 17)}</span>
          <span class="grow" style="min-width:0">
            <span class="c-title truncate" style="display:block">${esc(c.title)}</span>
            <span class="c-sub truncate" style="display:block">${esc(lastPreview(c))}</span>
          </span>
          <span class="tiny muted nowrap">${relTimeSafe(c.updatedAt)}</span>
        </button>`).join('')}
    </div>` : `
    <div class="section-head"><h2>Come funziona</h2></div>
    <div class="card">
      <div class="stack" style="--gap:10px">
        <div class="row" style="align-items:flex-start">${icon('camera', 18)}<div><b>Fotografa un esercizio</b><div class="card-sub">Knowie lo legge e te lo spiega passo per passo.</div></div></div>
        <div class="row" style="align-items:flex-start">${icon('help', 18)}<div><b>Fatti interrogare</b><div class="card-sub">Quiz e verifiche di prova su qualsiasi argomento.</div></div></div>
        <div class="row" style="align-items:flex-start">${icon('cards', 18)}<div><b>Ripassa con le schede</b><div class="card-sub">La ripetizione spaziata ti fa ricordare davvero.</div></div></div>
      </div>
    </div>`;

  return `<div class="view">
    <div class="page">
      <div class="row row--between" style="padding:6px 2px 0">
        <button class="row" style="gap:10px;text-align:left" data-action="open-settings">
          <span class="avatar">${esc(initials(name))}</span>
          <span>
            <span class="bold" style="font-size:15px;display:block">${esc(name)}</span>
            <span class="tiny muted">${streak > 0 ? `🔥 ${streak} ${streak === 1 ? 'giorno' : 'giorni'} di fila` : 'Iniziamo oggi'}</span>
          </span>
        </button>
        <button class="icon-btn" data-action="open-settings" aria-label="Impostazioni">${icon('settings', 20)}</button>
      </div>

      <div class="home-hero">
        ${mascot(96, { float: true })}
        <div class="hero-bubble">${greeting()}, ${esc(name.split(' ')[0])}! Che vogliamo fare?</div>
      </div>

      ${setupCard}

      <div class="section-head"><h2>Iniziamo</h2>${due > 0 ? `<span class="badge badge--accent">${due} schede da ripassare</span>` : ''}</div>
      <div class="quick-grid">
        <button class="quick" data-action="chip" data-chip="prep">
          <span class="q-icon">${icon('target', 20)}</span>
          <span><span class="q-title" style="display:block">Prep esame</span><span class="q-sub" style="display:block">Piano di studio su misura</span></span>
        </button>
        <button class="quick" data-action="chip" data-chip="quiz">
          <span class="q-icon">${icon('help', 20)}</span>
          <span><span class="q-title" style="display:block">Quiz</span><span class="q-sub" style="display:block">Fatti interrogare</span></span>
        </button>
        <button class="quick" data-action="chip" data-chip="solve">
          <span class="q-icon">${icon('camera', 20)}</span>
          <span><span class="q-title" style="display:block">Risolvi</span><span class="q-sub" style="display:block">Foto di un esercizio</span></span>
        </button>
        <button class="quick" data-action="nav" data-href="#/board">
          <span class="q-icon">${icon('pen', 20)}</span>
          <span><span class="q-title" style="display:block">Lavagna</span><span class="q-sub" style="display:block">Scrivi e fatti correggere</span></span>
        </button>
      </div>

      ${planCard}
      ${recent}

      <div style="height:8px"></div>
    </div>
  </div>
  ${composerHtml('Scrivi un argomento, un dubbio, un esercizio…')}`;
}

/* ============================== CHAT ============================== */

export function viewChat(id) {
  const chatObj = S.chats.find((c) => c.id === id);
  if (!chatObj) {
    return `<div class="view"><div class="page">${emptyHtml({
      title: 'Chat non trovata',
      sub: 'Forse è stata cancellata.',
      actionHtml: '<button class="btn btn--primary" data-action="nav" data-href="#/home">Torna alla home</button>',
    })}</div></div>`;
  }
  const messages = chatObj.messages || [];
  const streaming = Boolean(S.streaming) && messages.some((m) => m.streaming);

  const body = messages.length
    ? messages.map((m, i) => messageHtml(m, { isLast: i === messages.length - 1 && !m.streaming })).join('')
    : chatWelcomeHtml();

  return `<div class="chat-shell">
    <div class="chat-head">
      <button class="icon-btn icon-btn--plain" data-action="back" aria-label="Indietro">${icon('back', 22)}</button>
      <div class="grow" style="min-width:0">
        <div class="ch-title truncate">${esc(chatObj.title)}</div>
        <div class="ch-sub">${streaming ? 'Knowie sta scrivendo…' : 'Knowie · il tuo tutor'}</div>
      </div>
      ${streaming
        ? `<button class="icon-btn" data-action="stop-stream" aria-label="Ferma">${icon('stop', 18)}</button>`
        : `<button class="icon-btn icon-btn--plain" data-action="new-chat" aria-label="Nuova chat">${icon('plus', 22)}</button>`}
    </div>
    <div class="chat-scroll" id="chatScroll">
      <div class="chat-inner" id="chatInner">${body}</div>
    </div>
    ${composerHtml('Scrivi qui…')}
  </div>`;
}

export function mountChat() {
  scrollChat();
  composerState();
  const input = document.getElementById('composerInput');
  if (input) autoGrow(input);
}

function scrollChat(smooth = false) {
  const el = document.getElementById('chatScroll');
  if (!el) return;
  el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}

/* ---------------------------- invio ---------------------------- */

function createChat(title = 'Nuova chat') {
  const chatObj = {
    id: uid('chat'),
    title,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  S.chats.unshift(chatObj);
  persistChats();
  return chatObj;
}

export async function sendPrompt(text, { newChat = false } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return;
  const { name, param } = S.route;
  if (newChat || name !== 'chat' || !S.chats.find((c) => c.id === param)) {
    const chatObj = createChat(titleFrom(clean));
    navigate(`#/chat/${chatObj.id}`);
    await appendAndSend(chatObj.id, clean, []);
  } else {
    await appendAndSend(param, clean, []);
  }
}

export async function sendFromComposer() {
  const input = document.getElementById('composerInput');
  const text = (input ? input.value : S.draft || '').trim();
  const attachments = (S.attachments || []).slice();
  if (!text && !attachments.length) return;

  // Senza provider configurato non ha senso chiamare l'AI: mandiamo alle Impostazioni.
  if (!isConfigured(S.settings)) {
    toast('Prima collega l’AI: incolla la chiave in Impostazioni.');
    navigate('#/settings');
    return;
  }

  S.attachments = [];
  S.draft = '';
  if (input) { input.value = ''; autoGrow(input); }
  composerState();

  const { name, param } = S.route;
  let chatId = param;
  if (name !== 'chat' || !S.chats.find((c) => c.id === param)) {
    const title = titleFrom(text || (attachments.some((a) => a.type === 'image') ? 'Esercizio dalla foto' : 'Nuova chat'));
    chatId = createChat(title).id;
    navigate(`#/chat/${chatId}`);
  }
  await appendAndSend(chatId, text, attachments);
}

async function appendAndSend(chatId, text, attachments) {
  const chatObj = S.chats.find((c) => c.id === chatId);
  if (!chatObj) return;

  const images = attachments.filter((a) => a.type === 'image').map((a) => a.dataUrl);
  const textDocs = attachments.filter((a) => a.type === 'text');
  const attachmentText = textDocs.map((t) => `[${t.name}]\n${clip(t.text || '', 14000)}`).join('\n\n');
  const attachmentName = textDocs.map((t) => t.name).join(', ');

  if (chatObj.title === 'Nuova chat' || !chatObj.title) {
    chatObj.title = titleFrom(text || (images.length ? 'Esercizio dalla foto' : 'Nuovo materiale'));
  }

  chatObj.messages.push({
    id: uid('m'),
    role: 'user',
    content: text || (images.length ? 'Guarda questa foto e aiutami.' : 'Ecco il materiale.'),
    images,
    attachmentName,
    attachmentText,
    at: Date.now(),
  });
  chatObj.updatedAt = Date.now();
  touchDay();
  persistChats();

  S.route = { name: 'chat', param: chatId };
  render();
  await streamAssistant(chatObj);
}

function systemPrompt() {
  const name = displayName();
  return `Sei Knowie, il tutor personale di ${name}, studente delle scuole superiori in Italia.

PERSONALITÀ
- Sei un tutor bravo: paziente, diretto, incoraggiante. Parli in italiano, informale ma corretto.
- Non ti presenti ogni volta e non fai prediche: vai al punto.

COME SPIEGHI
- Parti dalla risposta, poi spieghi il perché.
- Procedi per passaggi numerati quando c'è un procedimento.
- Chiudi con "Da ricordare" solo quando serve davvero.
- Se l'argomento è astratto, usa un esempio concreto o un'analogia.
- Se l'esercizio ha dei dati, elencali; se mancano, chiedili.

FORMATTAZIONE
- Markdown: titoli brevi con ##, elenchi con -, **grassetti** sulle parole chiave, \`formule\` in codice, tabelle per confronti.
- Non usare HTML.

ATTENZIONE
- Se ricevi foto o documenti, leggi con attenzione testo, numeri e formule e cita ciò che vedi.
- Non inventare nozioni. Se non sei sicuro, dillo chiaramente.
- Rispondi nella lingua dell'utente (di solito italiano).`;
}

function buildHistory(chatObj, { excludeLast = false } = {}) {
  let msgs = (chatObj.messages || []).filter((m) => m.role === 'user' || (m.role === 'assistant' && (m.content || '').trim()));
  if (excludeLast) msgs = msgs.slice(0, -1);
  return msgs.slice(-16).map((m) => {
    let content = m.content || '';
    if (m.attachmentText) content += `\n\n--- MATERIALE ALLEGATO (${m.attachmentName || 'documento'}) ---\n${clip(m.attachmentText, 12000)}`;
    if (m.role === 'user' && m.images && m.images.length) {
      return visionMessage(clip(content, 6000) || 'Guarda la foto.', m.images);
    }
    return { role: m.role, content: clip(content, 12000) };
  });
}

async function streamAssistant(chatObj) {
  const placeholder = {
    id: uid('m'),
    role: 'assistant',
    content: '',
    streaming: true,
    at: Date.now(),
    model: endpoint().model,
  };
  chatObj.messages.push(placeholder);
  render();
  scrollChat();

  const ctrl = new AbortController();
  S.streaming = ctrl;
  let frame = 0;

  try {
    const full = await chat({
      messages: buildHistory(chatObj),
      system: systemPrompt(),
      temperature: 0.55,
      maxTokens: 2600,
      signal: ctrl.signal,
      onDelta: (_d, all) => {
        placeholder.content = all;
        if (!frame) {
          frame = requestAnimationFrame(() => {
            frame = 0;
            paintStream(all);
          });
        }
      },
    });
    if (full) placeholder.content = full;
    if (!placeholder.content.trim()) {
      placeholder.error = 'Il modello non ha restituito testo.';
      placeholder.hint = 'Riprova, oppure cambia modello nelle Impostazioni.';
    }
  } catch (err) {
    if (err && err.name === 'AbortError') {
      if (!placeholder.content.trim()) placeholder.content = '_(interrotto)_';
    } else if (err instanceof AIError) {
      placeholder.error = err.message;
      placeholder.hint = err.hint || '';
      if (err.needsSetup) placeholder.action = 'settings';
    } else {
      placeholder.error = err?.message || 'Errore sconosciuto.';
    }
  } finally {
    S.streaming = null;
    delete placeholder.streaming;
    chatObj.updatedAt = Date.now();
    persistChats();
    render();
    scrollChat();
  }
}

function paintStream(text) {
  const bubble = document.getElementById('liveBubble');
  if (!bubble) return;
  bubble.innerHTML = safeMarkdown(text);
  scrollChat();
}

function safeMarkdown(text) {
  return renderMarkdown(text);
}

/* ---------------------------- allegati ---------------------------- */

export function refreshComposerUI() {
  const box = document.querySelector('.attach-preview');
  if (box) {
    box.innerHTML = (S.attachments || []).map((a, i) => {
      if (a.type === 'image') {
        return `<div class="attach-thumb"><img src="${a.dataUrl}" alt=""><button data-action="remove-attach" data-idx="${i}" aria-label="Rimuovi">✕</button></div>`;
      }
      return `<div class="attach-thumb">${icon('file', 18)}<span class="truncate" style="max-width:52px">${esc(a.name || 'testo')}</span><button data-action="remove-attach" data-idx="${i}" aria-label="Rimuovi">✕</button></div>`;
    }).join('');
    box.hidden = !(S.attachments || []).length;
  }
  composerState();
}

export function openAttachMenu() {
  openSheet(`
    <div class="sheet-title">Aggiungi materiale</div>
    <div class="sheet-sub">Foto, PDF o appunti: Knowie li legge e li usa per rispondere.</div>
    <div class="set-group">
      <button class="set-row" data-action="attach-photo">
        <span class="set-ico">${icon('camera', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Foto</span><span class="set-desc" style="display:block">Scatta o scegli dalla libreria</span></span>
      </button>
      <button class="set-row" data-action="attach-file">
        <span class="set-ico">${icon('file', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">PDF o appunti</span><span class="set-desc" style="display:block">PDF, TXT, Markdown</span></span>
      </button>
      <button class="set-row" data-action="attach-note">
        <span class="set-ico">${icon('book', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Scrivi o incolla il testo</span><span class="set-desc" style="display:block">Appunti, paragrafi, formule</span></span>
      </button>
      <button class="set-row" data-action="goto-board">
        <span class="set-ico">${icon('pen', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Disegna sulla lavagna</span><span class="set-desc" style="display:block">Per esercizi con figure</span></span>
      </button>
    </div>
  `);
}

export function openNoteSheet() {
  openSheet(`
    <div class="sheet-title">Incolla i tuoi appunti</div>
    <div class="sheet-sub">Knowie li userà come base per rispondere e riassumere.</div>
    <div class="field">
      <textarea class="textarea" id="noteInput" placeholder="Incolla qui il testo della pagina, gli appunti o la traccia dell'esercizio…" style="min-height:160px"></textarea>
    </div>
    <button class="btn btn--primary btn--block" style="margin-top:12px" data-action="save-note">${icon('check', 17)} Aggiungi</button>
  `, {
    onMount(sheet) {
      const ta = sheet.querySelector('#noteInput');
      if (ta) setTimeout(() => ta.focus(), 250);
    },
  });
}

export function applyNote(text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  S.attachments.push({ type: 'text', name: 'Appunti', text: clean });
  refreshComposerUI();
  closeSheet();
  toast('Appunti aggiunti ✓');
}

export async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  for (const file of files) {
    try {
      if (file.type.startsWith('image/')) {
        toast('Preparo la foto…', 1200);
        const dataUrl = await compressImage(file);
        S.attachments.push({ type: 'image', name: file.name || 'foto', dataUrl });
      } else if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        toast('Leggo il PDF…', 20000);
        const text = await extractPdf(file);
        if (!text || text.length < 20) {
          toast('Questo PDF sembra una scansione senza testo: mandami una foto della pagina.');
        } else {
          S.attachments.push({ type: 'text', name: file.name, text });
          toast(`PDF letto ✓ (${text.length.toLocaleString('it-IT')} caratteri)`);
        }
      } else if (/text\/|json/.test(file.type) || /\.(txt|md|markdown)$/i.test(file.name)) {
        const text = await file.text();
        S.attachments.push({ type: 'text', name: file.name, text });
        toast('Testo aggiunto ✓');
      } else {
        toast('Formato non supportato: usa una foto, un PDF o un file di testo.');
      }
    } catch (err) {
      console.error(err);
      toast(`Problema con ${file.name}: ${err.message || 'errore'}`);
    }
  }
  refreshComposerUI();
}

async function compressImage(file, maxSide = 1500, quality = 0.82) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  if (scale >= 1 && file.size < 850 * 1024) return dataUrl;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Immagine non leggibile'));
    img.src = src;
  });
}

const PDFJS_VERSION = '4.10.38';
let pdfjsPromise = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import(`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`).then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
      return mod;
    });
  }
  return pdfjsPromise;
}

async function extractPdf(file) {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages = Math.min(doc.numPages, 40);
  let out = '';
  for (let p = 1; p <= pages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    out += content.items.map((it) => it.str).join(' ') + '\n\n';
  }
  return out.replace(/[ \t]{2,}/g, ' ').trim();
}

/* ---------------------------- dettatura ---------------------------- */

export function startDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    toast('La dettatura non è disponibile qui: usa la tastiera.');
    return;
  }
  const rec = new SR();
  rec.lang = 'it-IT';
  rec.interimResults = true;
  rec.continuous = false;
  toast('🎙️ Sto ascoltando…');
  rec.onresult = (event) => {
    let text = '';
    for (const res of event.results) text += res[0].transcript;
    const input = document.getElementById('composerInput');
    if (input) {
      input.value = text;
      S.draft = text;
      autoGrow(input);
      composerState();
    }
  };
  rec.onerror = () => toast('Non ho capito, riprova.');
  try { rec.start(); } catch { toast('Microfono non disponibile.'); }
}

/* ---------------------------- varie ---------------------------- */

export function focusComposer(placeholder) {
  const input = document.getElementById('composerInput');
  if (!input) return;
  if (placeholder) input.placeholder = placeholder;
  input.focus();
  const len = input.value.length;
  input.setSelectionRange(len, len);
}

export function autoGrow(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
}

function initials(name) {
  return String(name || 'S').trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('') || 'S';
}

function relTimeSafe(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'ora';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'ieri';
  if (d < 7) return `${d}g`;
  return new Date(ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

function lastPreview(chatObj) {
  const msgs = chatObj.messages || [];
  const last = [...msgs].reverse().find((m) => (m.content || '').trim());
  return last ? stripMarkdown(last.content, 70) : 'Nessun messaggio';
}

function planProgress(plan) {
  const steps = plan.steps || [];
  if (!steps.length) return 0;
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
}

/* ---------------------------- azioni ---------------------------- */

export async function handleChatAction(action, el) {
  switch (action) {
    case 'new-chat': {
      const chatObj = createChat();
      navigate(`#/chat/${chatObj.id}`);
      return true;
    }
    case 'open-chat':
      navigate(`#/chat/${el.dataset.id}`);
      return true;
    case 'back': {
      if (history.length > 1) history.back();
      else navigate('#/home');
      return true;
    }
    case 'all-chats':
      openAllChats();
      return true;
    case 'send':
      await sendFromComposer();
      return true;
    case 'stop-stream':
      if (S.streaming) S.streaming.abort();
      return true;
    case 'attach-menu':
      openAttachMenu();
      return true;
    case 'attach-photo':
      closeSheet();
      document.getElementById('cameraInput')?.click();
      return true;
    case 'attach-file':
      closeSheet();
      document.getElementById('fileInput')?.click();
      return true;
    case 'attach-note':
      openNoteSheet();
      return true;
    case 'save-note': {
      const ta = document.getElementById('noteInput');
      applyNote(ta ? ta.value : '');
      return true;
    }
    case 'remove-attach': {
      const idx = Number(el.dataset.idx);
      S.attachments.splice(idx, 1);
      refreshComposerUI();
      return true;
    }
    case 'mic':
      startDictation();
      return true;
    case 'goto-board':
      closeSheet();
      navigate('#/board');
      return true;
    case 'chip':
      await handleChip(el.dataset.chip);
      return true;
    case 'msg-action':
      await handleMessageAction(el.dataset.do, el.dataset.msg);
      return true;
    case 'solve-camera':
      closeSheet();
      S.draft = 'Risolvi e spiega passo per passo questo esercizio.';
      S.pendingIntent = 'send';
      document.getElementById('cameraInput')?.click();
      return true;
    case 'solve-lib':
      closeSheet();
      S.draft = 'Risolvi e spiega passo per passo questo esercizio.';
      S.pendingIntent = 'send';
      document.getElementById('fileInput')?.click();
      return true;
    case 'solve-type':
      closeSheet();
      focusComposer('Scrivi qui il testo dell’esercizio…');
      return true;
    case 'summary-file':
      closeSheet();
      S.draft = 'Riassumi questo materiale: un riassunto chiaro, i punti chiave in elenco e un glossario dei termini difficili.';
      S.pendingIntent = 'send';
      document.getElementById('fileInput')?.click();
      return true;
    case 'summary-go': {
      const ta = document.getElementById('summaryInput');
      const text = ta ? ta.value.trim() : '';
      if (!text) { toast('Incolla prima il testo da riassumere.'); return true; }
      closeSheet();
      await sendPrompt(`Riassumi questo materiale: un riassunto chiaro, i punti chiave in elenco e un glossario dei termini difficili.\n\n---\n${text}`);
      return true;
    }
    case 'delete-chat':
      deleteChat(el.dataset.id);
      return true;
    default:
      return false;
  }
}

async function handleChip(chip) {
  const features = await import('./features.js');
  switch (chip) {
    case 'quiz':
      features.openQuizSheet({ mode: 'quiz' });
      return;
    case 'mock':
      features.openQuizSheet({ mode: 'exam' });
      return;
    case 'prep':
      S.prep = { step: 0, vote: 10, subject: '', topics: '', material: '' };
      navigate('#/prep');
      return;
    case 'solve':
      openSheet(`
        <div class="sheet-title">Risolvi un esercizio</div>
        <div class="sheet-sub">Fotografa il testo, oppure scrivilo. Knowie risolve e spiega i passaggi.</div>
        <div class="stack" style="--gap:8px">
          <button class="btn btn--primary btn--lg btn--block" data-action="solve-camera">${icon('camera', 19)} Scatta una foto</button>
          <button class="btn btn--ghost btn--block" data-action="solve-lib">${icon('image', 18)} Scegli dalla libreria</button>
          <button class="btn btn--outline btn--block" data-action="solve-type">${icon('pen', 18)} Scrivo io l'esercizio</button>
        </div>
      `);
      return;
    case 'summary':
      openSheet(`
        <div class="sheet-title">Riassumi i tuoi appunti</div>
        <div class="sheet-sub">Incolla il testo o allega un PDF: ti restituisco riassunto, punti chiave e glossario.</div>
        <div class="field">
          <textarea class="textarea" id="summaryInput" placeholder="Incolla qui il testo da riassumere…" style="min-height:170px"></textarea>
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn btn--ghost grow" data-action="summary-file">${icon('file', 17)} Allega PDF</button>
          <button class="btn btn--primary grow" data-action="summary-go">${icon('sparkles', 17)} Riassumi</button>
        </div>
      `);
      return;
    case 'explain': {
      const input = document.getElementById('composerInput');
      if (input) {
        input.value = 'Spiegami ';
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
      return;
    }
    case 'map':
      await sendPrompt('Fammi una mappa concettuale, in elenco gerarchico, sull’argomento: ');
      return;
    case 'cards':
      features.openCardsSheet();
      return;
    default:
      return;
  }
}

export async function handleSolvePhoto() {
  closeSheet();
  S.pendingSolve = true;
  document.getElementById('cameraInput')?.click();
}

export async function openAllChats() {
  const rows = S.chats.map((c) => `
    <div class="set-row">
      <button class="set-ico" data-action="open-chat" data-id="${c.id}" style="background:var(--surface-2)">${icon('chat', 17)}</button>
      <button class="grow" style="text-align:left" data-action="open-chat" data-id="${c.id}">
        <span class="set-label" style="display:block" >${esc(c.title)}</span>
        <span class="set-desc" style="display:block">${esc(lastPreview(c))} · ${relTimeSafe(c.updatedAt)}</span>
      </button>
      <button class="icon-btn icon-btn--sm icon-btn--plain" data-action="delete-chat" data-id="${c.id}" aria-label="Elimina">${icon('trash', 16)}</button>
    </div>`).join('');

  openSheet(`
    <div class="sheet-title">Le tue chat</div>
    <div class="sheet-sub">${S.chats.length} conversazioni salvate solo su questo dispositivo.</div>
    <div class="set-group">${rows || '<div class="set-row"><span class="set-desc">Ancora nessuna chat.</span></div>'}</div>
  `);
}

export function deleteChat(id) {
  S.chats = S.chats.filter((c) => c.id !== id);
  persistChats(true);
  closeSheet();
  toast('Chat eliminata');
  if (S.route.name === 'chat' && S.route.param === id) navigate('#/home');
  else render();
}

async function handleMessageAction(doWhat, msgId) {
  const chatObj = S.chats.find((c) => c.id === S.route.param);
  const msg = chatObj ? chatObj.messages.find((m) => m.id === msgId) : null;
  if (!msg) return;
  const features = await import('./features.js');

  switch (doWhat) {
    case 'cards':
      features.makeCardsFromText(msg.content, { source: chatObj.title });
      return;
    case 'quiz':
      features.openQuizSheet({
        mode: 'quiz',
        topic: chatObj.title,
        context: msg.content,
      });
      return;
    case 'simpler':
      await sendPrompt('Riscrivi la spiegazione precedente ancora più semplice, come se avessi 12 anni, con un esempio concreto.');
      return;
    case 'regen': {
      const idx = chatObj.messages.indexOf(msg);
      chatObj.messages = chatObj.messages.slice(0, idx);
      persistChats();
      render();
      await streamAssistant(chatObj);
      return;
    }
    case 'copy': {
      try {
        await navigator.clipboard.writeText(msg.content || '');
        toast('Copiato ✓');
      } catch {
        toast('Copia non disponibile');
      }
      return;
    }
    default:
  }
}
