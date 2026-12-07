/* ============================================================
   settings.js — impostazioni: motore AI, profilo, backup
   ============================================================ */

import {
  S, esc, render, toast, openSheet, closeSheet, navigate,
  saveSettings, loadSettings, data,
} from './core.js';
import { PROVIDERS, isConfigured } from './store.js';
import { testConnection, listModels } from './ai.js';
import { icon } from './icons.js';
import { mascot } from './mascot.js';

export function applyTheme(theme = 'dark') {
  const value = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = value;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value === 'light' ? '#f6f5fb' : '#0f0e13');
}

export function viewSettings() {
  const s = S.settings;
  const preset = PROVIDERS[s.provider] || PROVIDERS.custom;
  const ready = isConfigured(s);

  const providerOptions = Object.values(PROVIDERS)
    .map((p) => `<option value="${p.id}" ${s.provider === p.id ? 'selected' : ''}>${esc(p.label)}</option>`)
    .join('');

  return `<div class="view"><div class="page">
    <div class="row" style="padding:6px 2px 14px;gap:8px">
      <h1 style="font-size:26px" class="grow">Impostazioni</h1>
      <span class="badge ${ready ? 'badge--ok' : 'badge--warn'}">${ready ? 'AI collegata' : 'AI da collegare'}</span>
    </div>

    <div class="card card--accent" style="margin-bottom:16px">
      <div class="row" style="gap:12px;align-items:flex-start">
        ${mascot(54)}
        <div class="grow">
          <div class="card-title">Knowie è solo tuo</div>
          <div class="card-sub">Niente account, niente social, niente abbonamento. I tuoi appunti restano sul dispositivo.</div>
        </div>
      </div>
    </div>

    <div class="section-head"><h2>Motore AI</h2></div>
    <div class="set-group">
      <div style="padding:14px 16px">
        <div class="field">
          <label>Provider</label>
          <select class="select" id="setProvider">
            ${providerOptions}
          </select>
          <div class="field-hint">${esc(preset.hint || '')}${preset.keyUrl ? ` · <a href="${preset.keyUrl}" target="_blank" rel="noopener">dove prendere la chiave</a>` : ''}</div>
        </div>

        <div class="field" style="margin-top:14px">
          <label>URL di base (endpoint OpenAI-compatibile)</label>
          <input class="input" id="setBaseUrl" value="${esc(s.baseUrl)}" placeholder="http://localhost:3001/v1" autocapitalize="off" autocorrect="off" spellcheck="false">
        </div>

        <div class="field" style="margin-top:14px">
          <label>Chiave API</label>
          <input class="input" id="setApiKey" type="password" value="${esc(s.apiKey)}" placeholder="Incolla qui la chiave API" autocapitalize="off" autocorrect="off" spellcheck="false">
          <div class="field-hint">Resta salvata solo in questo browser, sul tuo dispositivo. Per Gemini: la trovi su <b>aistudio.google.com/apikey</b>.</div>
        </div>

        <div class="field" style="margin-top:14px">
          <label>Modello</label>
          <input class="input" id="setModel" value="${esc(s.model)}" placeholder="auto" autocapitalize="off" autocorrect="off" spellcheck="false">
          <div class="field-hint">Puoi scriverlo a mano oppure scaricare la lista vera qui sotto. Con FreeLLMAPI lascia <b>auto</b>.</div>
          <button class="btn btn--ghost btn--block" style="margin-top:8px" data-action="settings-models">${icon('search', 16)} Modelli disponibili</button>
        </div>

        <div class="row" style="margin-top:16px;gap:8px">
          <button class="btn btn--ghost grow" data-action="settings-test">${icon('zap', 17)} Prova</button>
          <button class="btn btn--primary grow" data-action="settings-save">${icon('check', 17)} Salva</button>
        </div>
        <div id="settingsTestOut" style="margin-top:10px"></div>
      </div>
    </div>

    <div class="hint-strip hint-strip--info" style="margin-top:12px">
      ${icon('info', 16)}
      <span>Libera l’app da internet: se apri Knowie con <code>https</code>, anche FreeLLMAPI deve essere raggiungibile in <code>https</code> e il suo dominio va aggiunto a <code>DASHBOARD_ORIGINS</code>. In alternativa scegli Google Gemini (chiave gratuita).</span>
    </div>

    <div class="section-head"><h2>Profilo</h2></div>
    <div class="set-group">
      <div style="padding:14px 16px">
        <div class="field">
          <label>Come ti chiami</label>
          <input class="input" id="setName" value="${esc(s.name)}" placeholder="Il tuo nome">
        </div>
      </div>
      <button class="set-row" data-action="settings-theme">
        <span class="set-ico">${icon(s.theme === 'light' ? 'sun' : 'moon', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Tema</span><span class="set-desc" style="display:block">Passa da scuro a chiaro</span></span>
        <span class="switch ${s.theme === 'light' ? 'is-on' : ''}"><i></i></span>
      </button>
    </div>

    <div class="section-head"><h2>I tuoi dati</h2></div>
    <div class="set-group">
      <button class="set-row" data-action="settings-export">
        <span class="set-ico">${icon('download', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Esporta backup</span><span class="set-desc" style="display:block">Chat, piani e schede in un file JSON</span></span>
      </button>
      <button class="set-row" data-action="settings-import">
        <span class="set-ico">${icon('upload', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Importa backup</span><span class="set-desc" style="display:block">Ripristina da un file esportato</span></span>
      </button>
      <button class="set-row" data-action="settings-wipe">
        <span class="set-ico" style="color:var(--err)">${icon('trash', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block;color:var(--err)">Cancella tutto</span><span class="set-desc" style="display:block">Chat, piani, schede e chiave salvata</span></span>
      </button>
    </div>

    <div class="section-head"><h2>Info</h2></div>
    <div class="set-group">
      <div class="set-row">
        <span class="set-ico">${icon('info', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Knowie AI 1.0</span><span class="set-desc" style="display:block">Il tuo tutor personale · ispirato a Knowunity, senza social</span></span>
      </div>
      <div class="set-row">
        <span class="set-ico">${icon('refresh', 18)}</span>
        <span class="grow"><span class="set-label" style="display:block">Funziona offline</span><span class="set-desc" style="display:block">Chat, piani e schede restano leggibili senza rete</span></span>
      </div>
    </div>

    <p class="tiny muted center" style="margin-top:18px;padding:0 12px">
      Knowie non ha classifiche, non ha contenuti di altre persone e non ha nulla da pagare.
      L’unico costo possibile è quello del provider AI che scegli: con Gemini, nel piano gratuito, è zero.
    </p>
    <div style="height:24px"></div>
  </div></div>`;
}

export function mountSettings() {
  const provider = document.getElementById('setProvider');
  if (provider) {
    provider.addEventListener('change', () => {
      const preset = PROVIDERS[provider.value] || PROVIDERS.custom;
      const nextBaseUrl = preset.baseUrl || '';
      const nextModel = preset.model || '';
      const urlEl = document.getElementById('setBaseUrl');
      const modelEl = document.getElementById('setModel');
      if (urlEl) urlEl.value = nextBaseUrl;
      if (modelEl) modelEl.value = nextModel;
      // Salvo TUTTI e tre: se salvo solo il provider, il render rimette i campi
      // vecchi e la richiesta finisce all'indirizzo del provider precedente.
      S.settings = saveSettings({ provider: provider.value, baseUrl: nextBaseUrl, model: nextModel });
      render();
      toast(`Provider: ${preset.label}`);
    });
  }
  const name = document.getElementById('setName');
  if (name) {
    name.addEventListener('change', () => {
      S.settings = saveSettings({ name: name.value.trim() || 'Studente' });
      toast('Nome aggiornato ✓');
    });
  }
}

function readForm() {
  const get = (id) => {
    const el = document.getElementById(id);
    return el ? el.value.trim() : undefined;
  };
  const patch = {};
  const baseUrl = get('setBaseUrl');
  const apiKey = get('setApiKey');
  const model = get('setModel');
  const name = get('setName');
  if (baseUrl !== undefined) patch.baseUrl = baseUrl;
  if (apiKey !== undefined) patch.apiKey = apiKey;
  if (model !== undefined) patch.model = model;
  if (name !== undefined) patch.name = name || 'Studente';
  return patch;
}

export async function handleSettingsAction(action, el) {
  switch (action) {
    case 'open-settings':
      navigate('#/settings');
      return true;

    case 'settings-save': {
      S.settings = saveSettings(readForm());
      toast('Impostazioni salvate ✓');
      render();
      return true;
    }

    case 'settings-test': {
      const out = document.getElementById('settingsTestOut');
      S.settings = saveSettings(readForm());
      if (out) out.innerHTML = '<div class="row" style="gap:8px"><div class="spinner spinner--dark"></div><span class="small muted">Provo la connessione…</span></div>';
      try {
        const res = await testConnection();
        if (out) {
          out.innerHTML = `<div class="feedback feedback--ok">Connessione riuscita ✓<br><span class="tiny muted">${esc(res.model)} · ${res.ms} ms · risposta: “${esc(res.text.slice(0, 40))}”</span></div>`;
        }
        toast('AI collegata ✓');
      } catch (err) {
        if (out) {
          out.innerHTML = `<div class="feedback feedback--no"><b>Non funziona.</b><br>${esc(err.message || 'Errore')}${err.hint ? `<br><span class="tiny muted">${esc(err.hint)}</span>` : ''}</div>`;
        }
      }
      return true;
    }

    case 'settings-models': {
      S.settings = saveSettings(readForm());
      toast('Chiedo la lista al provider…');
      let models = [];
      try {
        models = await listModels();
      } catch (err) {
        toast(err?.message || 'Non riesco a leggere la lista dei modelli');
        return true;
      }
      if (!models.length) {
        toast('Nessun modello restituito: scrivi il nome a mano.');
        return true;
      }
      openSheet(`
        <div class="sheet-title">Modelli disponibili</div>
        <div class="sheet-sub">Lista letta ora dal provider: tocca quello che vuoi usare.</div>
        <div class="stack" style="--gap:6px;max-height:58dvh;overflow:auto">
          ${models.map((m) => `<button class="btn btn--ghost btn--block" data-action="settings-pick-model" data-model="${esc(m)}" style="justify-content:flex-start;font-size:13px;text-align:left">${esc(m)}</button>`).join('')}
        </div>
        <button class="btn btn--ghost btn--block" style="margin-top:10px" data-action="close-sheet">Chiudi</button>
      `);
      return true;
    }

    case 'settings-pick-model': {
      const model = el?.dataset?.model || '';
      if (!model) return true;
      S.settings = saveSettings({ model });
      const input = document.getElementById('setModel');
      if (input) input.value = model;
      closeSheet();
      toast(`Modello impostato: ${model}`);
      render();
      return true;
    }

    case 'settings-theme': {
      const next = (S.settings.theme === 'light') ? 'dark' : 'light';
      S.settings = saveSettings({ theme: next });
      applyTheme(next);
      render();
      return true;
    }

    case 'settings-export': {
      try {
        const payload = await data.exportAll();
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `knowie-backup-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Backup esportato ✓');
      } catch (err) {
        toast(`Export non riuscito: ${err.message}`);
      }
      return true;
    }

    case 'settings-import': {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          await data.importAll(parsed);
          S.chats = await data.loadChats();
          S.plans = await data.loadPlans();
          S.decks = await data.loadDecks();
          S.settings = loadSettings();
          applyTheme(S.settings.theme);
          toast('Backup importato ✓');
          render();
        } catch (err) {
          toast(`Import non riuscito: ${err.message}`);
        }
      };
      input.click();
      return true;
    }

    case 'settings-wipe': {
      openSheet(`
        <div class="sheet-title">Cancellare tutto?</div>
        <div class="sheet-sub">Chat, piani, schede e chiave API verranno rimossi da questo dispositivo. Non si può annullare.</div>
        <div class="stack" style="--gap:8px">
          <button class="btn btn--danger btn--block" data-action="settings-wipe-confirm">Sì, cancella tutto</button>
          <button class="btn btn--ghost btn--block" data-action="close-sheet">Annulla</button>
        </div>
      `);
      return true;
    }

    case 'settings-wipe-confirm': {
      await data.clearAll();
      try { localStorage.clear(); } catch { /* ignore */ }
      S.chats = [];
      S.plans = [];
      S.decks = [];
      S.study = null;
      S.quiz = null;
      S.settings = loadSettings();
      applyTheme(S.settings.theme);
      closeSheet();
      toast('Tutto cancellato');
      navigate('#/home');
      return true;
    }

    case 'close-sheet':
      closeSheet();
      return true;

    default:
      return false;
  }
}
