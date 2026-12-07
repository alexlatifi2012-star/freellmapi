/* ============================================================
   app.js — avvio, shell (sidebar + tab bar), router, eventi
   ============================================================ */

import {
  S, esc, navigate, parseRoute, setRenderer, toast,
  closeSheet, openSheet, saveSettings, loadSettings, data, allCards,
  streakCount, displayName, normalizeData,
} from './core.js';
import { viewHome, viewChat, mountChat, handleChatAction, sendFromComposer, handleFiles, autoGrow } from './chat.js';
import {
  viewQuiz, viewPrep, viewPlan, viewDeck, viewBoard, mountBoard,
  handleFeatureAction,
} from './features.js';
import { viewSettings, handleSettingsAction, mountSettings, applyTheme } from './settings.js';
import { mascot } from './mascot.js';
import { icon } from './icons.js';
import { composerState } from './ui.js';
import { dueCards } from './srs.js';
import { isConfigured } from './store.js';

/* ------------------------------ shell ------------------------------ */

const TABS = [
  { key: 'home', label: 'Home', icon: 'sparkles', href: '#/home' },
  { key: 'plan', label: 'Piano', icon: 'target', href: '#/plan' },
  { key: 'deck', label: 'Schede', icon: 'cards', href: '#/deck' },
  { key: 'board', label: 'Lavagna', icon: 'pen', href: '#/board' },
  { key: 'settings', label: 'Tu', icon: 'settings', href: '#/settings' },
];

function activeTab(route) {
  if (route.name === 'chat' || route.name === 'quiz' || route.name === 'prep') return 'home';
  return route.name;
}

function renderShell(route) {
  const active = activeTab(route);
  const due = dueCards(allCards()).length;
  const streak = streakCount();
  const name = displayName();
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('') || 'S';

  const tabbar = document.getElementById('tabbar');
  if (tabbar) {
    tabbar.innerHTML = TABS.map((t) => {
      const badge = t.key === 'deck' && due > 0 ? `<span class="tab-badge">${due > 99 ? '99' : due}</span>` : '';
      return `<button class="tab ${active === t.key ? 'is-active' : ''}" data-action="nav" data-href="${t.href}">
        ${icon(t.icon, 23)}<span>${t.label}</span>${badge}
      </button>`;
    }).join('');
  }

  const sidebar = document.getElementById('sidebar');
  if (sidebar) {
    const chats = S.chats.slice(0, 14).map((c) => `
      <button class="sidebar-chat ${route.name === 'chat' && route.param === c.id ? 'is-active' : ''}" data-action="open-chat" data-id="${c.id}">
        ${icon('chat', 16)}<span>${esc(c.title)}</span>
      </button>`).join('');

    sidebar.innerHTML = `
      <div class="sidebar-brand">
        ${mascot(30)}
        <span class="brand-name">Knowie</span>
      </div>
      <div class="sidebar-profile">
        <div class="avatar">${esc(initials)}</div>
        <div class="grow" style="min-width:0">
          <div class="p-name truncate">${esc(name)}</div>
          <div class="p-sub truncate">${streak > 0 ? `🔥 ${streak} giorni` : 'Iniziamo oggi'}${due ? ` · ${due} schede` : ''}</div>
        </div>
        <button class="icon-btn icon-btn--sm icon-btn--plain" data-action="open-settings" aria-label="Impostazioni">${icon('settings', 17)}</button>
      </div>
      <div class="sidebar-nav">
        ${TABS.map((t) => `<button class="nav-item ${active === t.key ? 'is-active' : ''}" data-action="nav" data-href="${t.href}">
          ${icon(t.icon, 21)}<span>${t.label}</span>
          ${t.key === 'deck' && due ? `<span class="nav-badge">${due}</span>` : ''}
        </button>`).join('')}
      </div>
      <div class="sidebar-section">Chat recenti</div>
      <div style="flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:1px">
        ${chats || '<p class="small muted" style="padding:6px 12px">Nessuna chat.</p>'}
      </div>
      <button class="sidebar-new" data-action="new-chat">${icon('plus', 18)} Nuova chat</button>
    `;
  }
}

/* ------------------------------ router ------------------------------ */

function renderApp() {
  const route = parseRoute();
  S.route = route;
  const main = document.getElementById('main');
  if (!main) return;

  let html = '';
  switch (route.name) {
    case 'chat': html = viewChat(route.param); break;
    case 'quiz': html = viewQuiz(); break;
    case 'prep': html = viewPrep(); break;
    case 'plan': html = viewPlan(route.param); break;
    case 'deck': html = viewDeck(route.param); break;
    case 'board': html = viewBoard(); break;
    case 'settings': html = viewSettings(); break;
    case 'new': {
      const chatId = createNewChat();
      navigate(`#/chat/${chatId}`);
      return;
    }
    case 'home':
    default: html = viewHome(); break;
  }

  main.innerHTML = html;
  renderShell(route);
  document.title = route.name === 'home' ? 'Knowie AI' : `Knowie · ${route.name}`;

  requestAnimationFrame(() => {
    if (route.name === 'chat') mountChat();
    if (route.name === 'board') mountBoard();
    if (route.name === 'settings') mountSettings();
    composerState();
  });
}

function createNewChat() {
  const id = `chat_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  S.chats.unshift({ id, title: 'Nuova chat', messages: [], createdAt: Date.now(), updatedAt: Date.now() });
  data.saveChats(S.chats);
  return id;
}

/* ------------------------------ eventi ------------------------------ */

async function handleAction(action, el, event) {
  if (!action) return;

  if (action === 'nav' && el.dataset.href) {
    navigate(el.dataset.href);
    return;
  }
  if (action === 'close-sheet') {
    closeSheet();
    return;
  }
  if (action === 'onboard-done') {
    const input = document.getElementById('onbName');
    const name = input ? input.value.trim() : '';
    S.settings = saveSettings({ name: name || 'Studente', onboarded: true });
    closeSheet();
    renderApp();
    if (!isConfigured(S.settings)) navigate('#/settings');
    return;
  }

  if (await handleChatAction(action, el, event)) return;
  if (await handleFeatureAction(action, el)) return;
  if (await handleSettingsAction(action, el)) return;
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  // ignora i click su elementi disabilitati
  if (el.disabled) return;
  event.preventDefault();
  handleAction(el.dataset.action, el, event).catch((err) => {
    console.error(err);
    toast(err?.message || 'Qualcosa è andato storto');
  });
});

document.addEventListener('input', (event) => {
  const el = event.target;
  if (el && el.id === 'composerInput') {
    S.draft = el.value;
    autoGrow(el);
    composerState();
  }
});

document.addEventListener('keydown', (event) => {
  const el = event.target;
  if (el && el.id === 'composerInput') {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendFromComposer().catch((err) => toast(err.message));
    }
  }
  if (event.key === 'Escape' && S.sheetOpen) closeSheet();
});

window.addEventListener('popstate', () => renderApp());

function wireFileInputs() {
  const fileInput = document.getElementById('fileInput');
  const cameraInput = document.getElementById('cameraInput');

  const onChange = async (event) => {
    const input = event.target;
    const files = input.files ? Array.from(input.files) : [];
    if (!files.length) return;
    input.value = '';
    await handleFiles(files);

    if (S.pendingIntent === 'send') {
      S.pendingIntent = null;
      await sendFromComposer();
    } else if (S.pendingIntent === 'prep-material') {
      S.pendingIntent = null;
      const text = (S.attachments || []).filter((a) => a.type === 'text').map((a) => a.text).join('\n\n');
      const images = (S.attachments || []).filter((a) => a.type === 'image');
      if (S.prep) {
        S.prep.material = text || (images.length ? '(materiale fotografico allegato)' : '');
      }
      S.attachments = [];
      toast(images.length ? 'Foto allegata: verrà letta durante la creazione del piano.' : 'Materiale allegato ✓');
      if (S.route.name === 'prep') renderApp();
    }
  };

  if (fileInput) fileInput.addEventListener('change', onChange);
  if (cameraInput) cameraInput.addEventListener('change', onChange);
}

/* ------------------------------ avvio ------------------------------ */

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (!location.protocol.startsWith('http')) return;
  if (location.search.includes('nosw')) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[sw]', err));
  });
}

function showOnboarding() {
  openSheet(`
    <div class="center" style="padding:8px 0 0">${mascot(92, { float: true })}</div>
    <div class="sheet-title center" style="margin-top:10px">Ciao, sono Knowie</div>
    <div class="sheet-sub center" style="max-width:340px;margin:0 auto 14px">
      Il tuo tutor personale: spiegazioni, quiz, schede e lavagna.
      Nessun account, nessun social, nessun abbonamento.
    </div>
    <div class="field">
      <label>Come ti chiami?</label>
      <input class="input" id="onbName" placeholder="Il tuo nome" autocomplete="given-name">
    </div>
    <button class="btn btn--primary btn--block btn--lg" style="margin-top:14px" data-action="onboard-done">
      Iniziamo
    </button>
    <p class="tiny muted center" style="margin-top:12px">Poi collega l’AI in Impostazioni: basta una chiave Gemini gratuita.</p>
  `, {
    onMount(sheet) {
      const input = sheet.querySelector('#onbName');
      if (!input) return;
      // Enter nella tastiera conferma e chiude l'onboarding.
      input.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        input.blur();
        const done = sheet.querySelector('[data-action="onboard-done"]');
        if (done) done.click();
      });
    },
  });
}

async function boot() {
  const main = document.getElementById('main');
  applyTheme(S.settings.theme);

  if (main) {
    main.innerHTML = `<div class="loading-screen">
      <div>${mascot(88, { float: true })}</div>
      <div class="ls-text">Carico i tuoi appunti…</div>
    </div>`;
  }

  try {
    const [chats, plans, decks] = await Promise.all([
      data.loadChats(),
      data.loadPlans(),
      data.loadDecks(),
    ]);
    S.chats = Array.isArray(chats) ? chats : [];
    S.plans = Array.isArray(plans) ? plans : [];
    S.decks = Array.isArray(decks) ? decks : [];
  } catch (err) {
    console.warn('[boot] dati non caricati', err);
  }

  normalizeData();
  S.settings = loadSettings();
  S.ready = true;
  setRenderer(renderApp);
  renderApp();
  wireFileInputs();
  registerSW();

  if (!S.settings.onboarded) {
    setTimeout(showOnboarding, 500);
  } else if (!isConfigured(S.settings) && location.hash === '' ) {
    // niente blocco: la home mostra già la card "Collega la tua AI"
  }
}

let booted = false;
function start() {
  if (booted) return;
  booted = true;
  boot();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
