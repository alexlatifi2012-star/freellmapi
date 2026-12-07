/* ============================================================
   ui.js — pezzi di interfaccia riusabili
   ============================================================ */

import { S, esc, clip } from './core.js';
import { mascot, mascotAvatar } from './mascot.js';
import { icon } from './icons.js';
import { renderMarkdown, stripMarkdown } from './md.js';

/* ---------------------------- composer ---------------------------- */

export function composerHtml(placeholder = 'Chiedi a Knowie…') {
  const previews = (S.attachments || []).map((a, i) => {
    if (a.type === 'image') {
      return `<div class="attach-thumb"><img src="${a.dataUrl}" alt="${esc(a.name || 'foto')}"><button data-action="remove-attach" data-idx="${i}" aria-label="Rimuovi">✕</button></div>`;
    }
    return `<div class="attach-thumb">${icon('file', 18)}<span class="truncate" style="max-width:52px">${esc(a.name || 'testo')}</span><button data-action="remove-attach" data-idx="${i}" aria-label="Rimuovi">✕</button></div>`;
  }).join('');

  return `<div class="composer-dock">
    <div class="composer">
      <div class="attach-preview" ${previews ? '' : 'hidden'}>${previews}</div>
      <div class="composer-main">
        <button class="icon-btn icon-btn--plain" data-action="attach-menu" aria-label="Allega materiale">${icon('plus', 21)}</button>
        <textarea id="composerInput" rows="1" enterkeyhint="send"
          placeholder="${esc(placeholder)}">${esc(S.draft || '')}</textarea>
        <div class="composer-tools">
          <button class="icon-btn icon-btn--plain" data-action="mic" aria-label="Detta">${icon('mic', 20)}</button>
          <button class="icon-btn icon-btn--plain" data-action="attach-photo" aria-label="Foto">${icon('camera', 20)}</button>
          <button class="send" data-action="send" aria-label="Invia">${icon('send', 19)}</button>
        </div>
      </div>
    </div>
  </div>`;
}

export function composerState() {
  const input = document.getElementById('composerInput');
  const send = document.querySelector('.composer .send');
  if (!input || !send) return;
  const hasText = input.value.trim().length > 0;
  const hasAttach = (S.attachments || []).length > 0;
  send.disabled = !(hasText || hasAttach);
}

/* ---------------------------- messaggi ---------------------------- */

export function messageHtml(msg, { isLast = false } = {}) {
  const isUser = msg.role === 'user';
  if (isUser) {
    const imgs = (msg.images || [])
      .map((src) => `<img src="${src}" alt="allegato" style="max-width:210px;max-height:210px;border-radius:14px;border:1px solid var(--line-2);object-fit:cover">`)
      .join('');
    return `<div class="msg msg--me">
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:min(100%,640px)">
        <div class="bubble bubble--me">${esc(msg.content || '')}</div>
        ${imgs ? `<div class="row wrap" style="gap:6px;justify-content:flex-end">${imgs}</div>` : ''}
        ${msg.attachmentName ? `<span class="tiny muted">${icon('file', 13)} ${esc(msg.attachmentName)}</span>` : ''}
      </div>
    </div>`;
  }

  const body = msg.error
    ? `<div class="feedback feedback--no">${icon('info', 16)} <strong>Non ce l’ho fatta.</strong><br>${esc(msg.error)}${msg.hint ? `<br><span class="tiny muted">${esc(msg.hint)}</span>` : ''}${msg.action === 'settings' ? `<div style="margin-top:10px"><button class="btn btn--primary" style="padding:9px 15px;font-size:13.5px" data-action="open-settings">Apri Impostazioni</button></div>` : ''}</div>`
    : msg.content
      ? renderMarkdown(msg.content)
      : `<span class="typing"><i></i><i></i><i></i></span>`;

  return `<div class="msg" data-msgid="${msg.id}">
    ${mascotAvatar(34)}
    <div class="grow" style="min-width:0">
      <div class="bubble" ${msg.streaming ? 'id="liveBubble"' : ''}>${body}</div>
      ${isLast && !msg.error && msg.content ? messageActionsHtml(msg) : ''}
      ${msg.model ? `<div class="tiny muted" style="margin-top:6px;opacity:.7">${esc(msg.model)}</div>` : ''}
    </div>
  </div>`;
}

function messageActionsHtml(msg) {
  return `<div class="msg-actions">
    <button class="mini-btn mini-btn--accent" data-action="msg-action" data-do="cards" data-msg="${msg.id}">${icon('cards', 14)} Crea schede</button>
    <button class="mini-btn" data-action="msg-action" data-do="quiz" data-msg="${msg.id}">${icon('help', 14)} Quiz</button>
    <button class="mini-btn" data-action="msg-action" data-do="simpler" data-msg="${msg.id}">${icon('sparkles', 14)} Più semplice</button>
    <button class="mini-btn" data-action="msg-action" data-do="regen" data-msg="${msg.id}">${icon('refresh', 14)} Rigenera</button>
    <button class="mini-btn" data-action="msg-action" data-do="copy" data-msg="${msg.id}">${icon('copy', 14)} Copia</button>
  </div>`;
}

export function chatWelcomeHtml() {
  return `<div class="chat-welcome">
    ${mascot(84, { float: true })}
    <div class="bubble">Sono Knowie 👋 Scrivimi cosa stai studiando, oppure mandami la foto di un esercizio: te lo spiego passo per passo.</div>
    <div class="chips" style="justify-content:center;flex-wrap:wrap;overflow:visible;mask-image:none">
      <button class="chip" data-action="chip" data-chip="spiega">${icon('sparkles', 16)} Spiegami un argomento</button>
      <button class="chip" data-action="chip" data-chip="solve">${icon('camera', 16)} Risolvi un esercizio</button>
      <button class="chip" data-action="chip" data-chip="summary">${icon('file', 16)} Riassumi appunti</button>
    </div>
  </div>`;
}

export function emptyHtml({ iconName = 'sparkles', title, sub = '', actionHtml = '' }) {
  return `<div class="empty">
    ${mascot(76)}
    <h3>${esc(title)}</h3>
    ${sub ? `<p class="small">${sub}</p>` : ''}
    ${actionHtml}
  </div>`;
}

export function titleFrom(text, fallback = 'Nuova chat') {
  const t = stripMarkdown(text || '', 60).trim();
  if (!t) return fallback;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function clipForModel(text, max = 9000) {
  return clip(text, max);
}
