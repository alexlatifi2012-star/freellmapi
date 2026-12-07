/* ============================================================
   features.js — quiz, prep esame, piano, schede, lavagna
   ============================================================ */

import {
  S, esc, uid, clip, navigate, render, toast, openSheet, closeSheet,
  persistPlans, persistDecks, ensureDeck, touchDay, displayName,
} from './core.js';
import { chat, parseJSON, visionMessage } from './ai.js';
import { icon } from './icons.js';
import { mascot } from './mascot.js';
import { renderMarkdown } from './md.js';
import { emptyHtml } from './ui.js';
import { newCard, review, isDue, previewInterval, deckStats } from './srs.js';

const SUBJECTS = ['Matematica', 'Fisica', 'Italiano', 'Storia', 'Inglese', 'Scienze', 'Informatica', 'Filosofia', 'Latino', 'Chimica', 'Biologia', 'Arte', 'Altro'];

/* ============================== QUIZ ============================== */

export function openQuizSheet({ mode = 'quiz', topic = '', context = '' } = {}) {
  const isExam = mode === 'exam';
  const recent = S.chats.slice(0, 5).map((c) => c.title);
  openSheet(`
    <div class="sheet-title">${isExam ? 'Esame di prova' : 'Quiz'}</div>
    <div class="sheet-sub">${isExam
      ? 'Dieci domande, come una verifica vera. Nessun voto, solo per capire cosa sai.'
      : 'Sei domande a risposta multipla con spiegazione.'}</div>
    <div class="field">
      <label>Argomento</label>
      <input class="input" id="quizTopic" placeholder="Es. Le equazioni di primo grado" value="${esc(topic)}">
    </div>
    ${recent.length ? `<div class="chips" style="margin-top:10px">
      ${recent.map((t) => `<button class="chip" data-action="quiz-prefill" data-topic="${esc(t)}">${esc(clip(t, 28))}</button>`).join('')}
    </div>` : ''}
    <button class="btn btn--primary btn--block btn--lg" style="margin-top:14px" data-action="quiz-start" data-mode="${mode}">
      ${icon('play', 18)} ${isExam ? 'Inizia la verifica' : 'Inizia il quiz'}
    </button>
    <p class="tiny muted center" style="margin-top:10px">Se l’argomento è vuoto userò la tua ultima chat.</p>
  `, {
    onMount(sheet) {
      const input = sheet.querySelector('#quizTopic');
      if (input && !topic) setTimeout(() => input.focus(), 250);
      if (context) sheet.dataset.context = context;
    },
  });
}

async function generateQuiz({ topic, mode, context }) {
  const n = mode === 'exam' ? 10 : 6;
  const system = `Sei un professore italiano che prepara verifiche per le scuole superiori.
Scrivi domande chiare, senza ambiguità, con una sola risposta corretta e distrattori plausibili.
Non usare "tutte le precedenti" né "nessuna delle precedenti".`;

  const user = `Argomento: ${topic || 'argomento della conversazione'}
${context ? `Materiale di riferimento:\n${clip(context, 8000)}` : ''}
Crea esattamente ${n} domande a risposta multipla in italiano.
${mode === 'exam' ? 'Difficoltà: verifica scolastica, alcune domande di ragionamento.' : 'Difficoltà: media, adatte a ripassare.'}
Ogni domanda ha 4 opzioni, esattamente una corretta, e una spiegazione breve (1-2 frasi) del perché.

Rispondi SOLO con JSON valido, senza testo prima o dopo:
{"title":"titolo breve del quiz","questions":[{"q":"domanda","options":["opzione 1","opzione 2","opzione 3","opzione 4"],"answer":0,"why":"spiegazione"}]}`;

  const raw = await chat({
    system,
    messages: [{ role: 'user', content: user }],
    json: true,
    temperature: 0.75,
    maxTokens: 3200,
  });

  const parsed = parseJSON(raw);
  const list = Array.isArray(parsed) ? parsed : parsed.questions;
  if (!Array.isArray(list) || !list.length) throw new Error('Il modello non ha restituito domande.');

  const questions = list.map((item) => {
    const options = Array.isArray(item.options) ? item.options.map((o) => String(o).trim()).filter(Boolean) : [];
    let answer = Number.isInteger(item.answer) ? item.answer : Number(item.answer);
    if (Number.isNaN(answer)) answer = 0;
    return {
      q: String(item.q || item.question || '').trim(),
      options,
      answer: Math.min(Math.max(answer, 0), Math.max(options.length - 1, 0)),
      why: String(item.why || item.explanation || '').trim(),
    };
  }).filter((q) => q.q && q.options.length >= 2);

  if (questions.length < 2) throw new Error('Le domande generate non erano valide.');
  return { title: String(parsed.title || topic || 'Quiz'), questions: questions.slice(0, n) };
}

export async function startQuiz({ topic = '', mode = 'quiz', context = '' } = {}) {
  const fallbackTopic = S.chats[0] ? S.chats[0].title : '';
  S.quiz = {
    mode,
    topic: topic || fallbackTopic,
    context,
    status: 'loading',
    questions: [],
    idx: 0,
    answers: [],
    selected: null,
    error: '',
    hint: '',
  };
  closeSheet();
  navigate('#/quiz');

  try {
    const data = await generateQuiz({ topic: topic || fallbackTopic, mode, context });
    S.quiz.title = data.title;
    S.quiz.questions = data.questions;
    S.quiz.status = 'ready';
  } catch (err) {
    S.quiz.status = 'error';
    S.quiz.error = err?.message || 'Errore durante la generazione.';
    S.quiz.hint = err?.hint || '';
  }
  if (S.route.name === 'quiz') render();
}

function quizHeader() {
  const q = S.quiz;
  const total = q.questions.length || 1;
  const pct = Math.round((Math.min(q.idx, total) / total) * 100);
  return `<div class="quiz-top">
    <button class="icon-btn icon-btn--plain" data-action="quiz-exit" aria-label="Chiudi">${icon('x', 22)}</button>
    <div class="progress-bar"><i style="width:${pct}%"></i></div>
    <span class="tiny muted nowrap">${Math.min(q.idx + 1, total)}/${total}</span>
  </div>`;
}

export function viewQuiz() {
  if (!S.quiz) {
    return `<div class="view"><div class="page">${emptyHtml({
      title: 'Nessun quiz attivo',
      sub: 'Scegli un argomento e fatti interrogare.',
      actionHtml: '<button class="btn btn--primary" data-action="chip" data-chip="quiz">Inizia un quiz</button>',
    })}</div></div>`;
  }

  const q = S.quiz;

  if (q.status === 'loading') {
    return `<div class="quiz-shell">${quizHeader()}
      <div class="quiz-body"><div class="quiz-inner">
        <div class="empty">
          ${mascot(90, { float: true })}
          <h3>Sto preparando le domande…</h3>
          <p class="small muted">${esc(q.topic || 'Argomento della chat')}</p>
          <div class="spinner spinner--dark" style="margin-top:8px"></div>
        </div>
      </div></div></div>`;
  }

  if (q.status === 'error') {
    return `<div class="quiz-shell">${quizHeader()}
      <div class="quiz-body"><div class="quiz-inner">
        <div class="empty">
          ${mascot(80)}
          <h3>Non sono riuscito a preparare il quiz</h3>
          <p class="small muted">${esc(q.error || '')}</p>
          ${q.hint ? `<p class="tiny muted">${esc(q.hint)}</p>` : ''}
          <div class="row" style="margin-top:10px;justify-content:center">
            <button class="btn btn--ghost" data-action="quiz-exit">Chiudi</button>
            <button class="btn btn--primary" data-action="quiz-retry">Riprova</button>
          </div>
        </div>
      </div></div></div>`;
  }

  if (q.status === 'done') return viewQuizResult();

  const question = q.questions[q.idx];
  if (!question) return viewQuizResult();
  const answered = q.answers[q.idx] !== undefined;
  const chosen = q.answers[q.idx]?.chosen;

  const options = question.options.map((opt, i) => {
    let cls = 'opt';
    if (answered) {
      if (i === question.answer) cls += ' is-correct';
      else if (i === chosen) cls += ' is-wrong';
      else cls += ' is-dim';
    }
    return `<button class="${cls}" data-action="quiz-answer" data-idx="${i}" ${answered ? 'disabled' : ''}>
      <span class="opt-key">${String.fromCharCode(65 + i)}</span>
      <span class="grow">${esc(opt)}</span>
    </button>`;
  }).join('');

  const feedback = answered
    ? `<div class="feedback ${chosen === question.answer ? 'feedback--ok' : 'feedback--no'}">
        <b>${chosen === question.answer ? 'Giusto!' : 'Non ci siamo.'}</b>
        ${chosen !== question.answer ? `<br>La risposta corretta è <b>${esc(question.options[question.answer] || '')}</b>.` : ''}
        ${question.why ? `<br><span class="dim">${esc(question.why)}</span>` : ''}
      </div>
      <button class="btn btn--primary btn--block btn--lg" style="margin-top:14px" data-action="quiz-next">
        ${q.idx + 1 >= q.questions.length ? 'Vedi il risultato' : 'Avanti'} ${icon('chevron', 17)}
      </button>`
    : `<p class="tiny muted center" style="margin-top:16px">Scegli una risposta.</p>`;

  return `<div class="quiz-shell">${quizHeader()}
    <div class="quiz-body"><div class="quiz-inner">
      <div class="q-card">
        ${q.mode === 'exam' ? '<span class="badge badge--warn" style="margin-bottom:10px">Esame di prova</span>' : ''}
        <div class="q-text">${esc(question.q)}</div>
        <div style="margin-top:14px">${options}</div>
        ${feedback}
      </div>
    </div></div>
  </div>`;
}

function viewQuizResult() {
  const q = S.quiz;
  const total = q.questions.length;
  const score = q.answers.reduce((acc, a) => acc + (a && a.correct ? 1 : 0), 0);
  const pct = total ? Math.round((score / total) * 100) : 0;
  const wrong = q.answers.map((a, i) => ({ ...a, i })).filter((a) => a && !a.correct);

  const message = pct >= 80
    ? 'Ottimo! Questo argomento lo sai.'
    : pct >= 50
      ? 'Ci siamo quasi: rivedi i punti sbagliati e riprova.'
      : 'Serve un ripasso: partiamo dalle risposte sbagliate.';

  return `<div class="quiz-shell">${quizHeader()}
    <div class="quiz-body"><div class="quiz-inner">
      <div class="center" style="padding-top:10px">
        ${mascot(84, { happy: pct >= 60 })}
        <h2 style="margin-top:8px">${score}/${total}</h2>
        <p class="small muted">${esc(message)}</p>
        <div class="score-ring" style="--p:${pct}%;margin-top:16px"><b>${pct}%</b></div>
      </div>

      ${wrong.length ? `<div class="section-head"><h2>Da rivedere</h2></div>
        <div class="stack" style="--gap:8px">
          ${wrong.map((w) => {
            const question = q.questions[w.i];
            const given = question?.options?.[w.chosen] || '—';
            const right = question?.options?.[question.answer] || '—';
            return `<div class="card">
              <div class="card-title" style="font-size:14.5px">${esc(question?.q || '')}</div>
              <div class="card-sub" style="margin-top:6px">La tua risposta: <span style="color:var(--err)">${esc(given)}</span></div>
              <div class="card-sub">Corretta: <span style="color:var(--ok)">${esc(right)}</span></div>
              ${question?.why ? `<div class="card-sub" style="margin-top:6px">${esc(question.why)}</div>` : ''}
            </div>`;
          }).join('')}
        </div>` : `<div class="card card--accent" style="margin-top:18px"><b>Nessun errore.</b><div class="card-sub">Se vuoi, alza la difficoltà con un esame di prova.</div></div>`}

      <div class="stack" style="--gap:8px;margin-top:18px">
        <button class="btn btn--primary btn--block btn--lg" data-action="quiz-retry">${icon('refresh', 18)} Rifai il quiz</button>
        <button class="btn btn--ghost btn--block" data-action="quiz-review-chat">${icon('chat', 17)} Parliamone in chat</button>
        <button class="btn btn--outline btn--block" data-action="quiz-exit">Chiudi</button>
      </div>
      <div style="height:20px"></div>
    </div></div>
  </div>`;
}

/* ============================== PREP ESAME ============================== */

export function viewPrep() {
  if (!S.prep) S.prep = { step: 0, vote: 10, subject: '', topics: '', material: '' };
  const p = S.prep;
  const pct = p.loading ? 100 : Math.round(((p.step + 1) / 3) * 100);

  let body = '';

  if (p.loading) {
    body = `<div class="empty">
      ${mascot(92, { float: true })}
      <h3>Sto costruendo il tuo piano…</h3>
      <p class="small muted">${esc(p.subject || 'Studio')} · obiettivo voto ${p.vote}</p>
      <div class="spinner spinner--dark" style="margin-top:8px"></div>
    </div>`;
  } else if (p.error) {
    body = `<div class="empty">
      ${mascot(78)}
      <h3>Non ce l’ho fatta</h3>
      <p class="small muted">${esc(p.error)}</p>
      <div class="row" style="margin-top:10px;justify-content:center">
        <button class="btn btn--ghost" data-action="prep-back">Indietro</button>
        <button class="btn btn--primary" data-action="prep-generate">Riprova</button>
      </div>
    </div>`;
  } else if (p.step === 0) {
    body = `
      <div class="center" style="padding:10px 0 0">
        ${mascot(92, { float: true })}
        <div class="hero-bubble" style="margin:12px auto 0;max-width:380px">Che voto vogliamo prendere?</div>
      </div>
      <div class="number-picker" style="margin-top:18px">
        ${[10, 9, 8, 7, 6, 5].map((v) => `<button class="np-item ${p.vote === v ? 'is-on' : ''}" data-action="prep-vote" data-v="${v}">${v}</button>`).join('')}
      </div>
      <div style="margin-top:18px">
        <button class="btn btn--light btn--block btn--lg" data-action="prep-next">Punta a ${p.vote}</button>
      </div>
      <p class="tiny muted center" style="margin-top:12px">Nessuna promessa: mi serve per tarare il piano e le domande.</p>
    `;
  } else if (p.step === 1) {
    body = `
      <div class="row" style="gap:12px;align-items:flex-start">
        ${mascot(56)}
        <div class="hero-bubble" style="font-size:15.5px">Quali argomenti ci sono nella tua verifica di ${esc(p.subject || 'questa materia')}?</div>
      </div>

      <div class="section-head"><h2 style="font-size:15px">Materia</h2></div>
      <div class="chips">
        ${SUBJECTS.map((s) => `<button class="chip ${p.subject === s ? 'is-active' : ''}" data-action="prep-subject" data-s="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>

      <div class="field" style="margin-top:16px">
        <label>Argomenti (uno per riga o separati da virgola)</label>
        <textarea class="textarea" id="prepTopics" placeholder="Es. grandezze fisiche, sistema internazionale, notazione scientifica, vettori…">${esc(p.topics)}</textarea>
      </div>

      <button class="btn btn--ghost btn--block" style="margin-top:10px" data-action="prep-material">
        ${icon('camera', 17)} ${p.material ? 'Materiale allegato ✓' : 'Allega una foto o un PDF (facoltativo)'}
      </button>

      <button class="btn btn--primary btn--block btn--lg" style="margin-top:14px" data-action="prep-generate">
        ${icon('sparkles', 18)} Crea il piano di studio
      </button>
      <p class="tiny muted center" style="margin-top:10px">Puoi lasciare vuoto: userò la tua materia e il tuo voto.</p>
      <div style="height:16px"></div>
    `;
  } else {
    body = `<div class="empty">${mascot(80)}<h3>Piano creato</h3></div>`;
  }

  return `<div class="view">
    <div class="page">
      <div class="flow-head">
        <button class="icon-btn icon-btn--plain" data-action="prep-back" aria-label="Indietro">${p.step === 0 ? icon('x', 22) : icon('back', 22)}</button>
        <div class="progress-bar"><i style="width:${pct}%"></i></div>
        <span class="tiny muted nowrap">${Math.min(p.step + 1, 3)}/3</span>
      </div>
      <div class="flow-body">${body}</div>
    </div>
  </div>`;
}

async function generatePlan() {
  const p = S.prep;
  p.loading = true;
  p.error = '';
  render();

  const system = `Sei un coach di studio italiano, esperto di metodo di studio per le scuole superiori.
Costruisci piani realistici: poche cose fatte bene, sessioni corte, ripasso attivo (domande, non rilettura).
Parli semplice, senza frasi motivazionali vuote.`;

  const user = `Piano di studio per uno studente delle superiori.
Materia: ${p.subject || 'da definire'}
Obiettivo: voto ${p.vote} alla prossima verifica
Argomenti: ${p.topics || 'tutto il programma recente'}
${p.material ? `Materiale fornito:\n${clip(p.material, 8000)}` : ''}

Crea 6-8 passi, ordinati dal più importante al meno importante, realizzabili in 4-6 giorni.
Ogni passo deve essere un'azione concreta (es. "Rifai i 3 esercizi sulle conversioni di base", non "studia le conversioni").
Indica minuti realistici (15-45) e quando farlo ("Oggi", "Domani", "Tra 2 giorni", "Prima della verifica").

Rispondi SOLO con JSON valido:
{"title":"titolo breve del piano","steps":[{"text":"azione concreta","minutes":30,"when":"Oggi"}],"tips":["consiglio pratico","consiglio pratico"]}`;

  try {
    const raw = await chat({ system, messages: [{ role: 'user', content: user }], json: true, temperature: 0.6, maxTokens: 2200 });
    const parsed = parseJSON(raw);
    const rawSteps = Array.isArray(parsed) ? parsed : parsed.steps;
    if (!Array.isArray(rawSteps) || !rawSteps.length) throw new Error('Il piano è tornato vuoto.');
    const steps = rawSteps.slice(0, 12).map((s) => ({
      id: uid('s'),
      text: String(s.text || s.step || '').trim(),
      minutes: Number(s.minutes) || 25,
      when: String(s.when || '').trim(),
      done: false,
    })).filter((s) => s.text);

    const plan = {
      id: uid('plan'),
      title: String(parsed.title || `Piano ${p.subject || 'di studio'}`).trim(),
      subject: p.subject,
      target: p.vote,
      topics: p.topics,
      tips: Array.isArray(parsed.tips) ? parsed.tips.map(String).slice(0, 4) : [],
      steps,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    S.plans.unshift(plan);
    persistPlans(true);
    touchDay();
    S.prep = null;
    toast('Piano creato ✓');
    navigate(`#/plan/${plan.id}`);
  } catch (err) {
    p.error = err?.message || 'Errore durante la creazione del piano.';
    p.loading = false;
    render();
  }
}

/* ============================== PIANO ============================== */

export function viewPlan(id) {
  if (id) {
    const plan = S.plans.find((p) => p.id === id);
    if (!plan) return notFound('Piano non trovato', '#/plan');
    const steps = plan.steps || [];
    const done = steps.filter((s) => s.done).length;
    const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;

    return `<div class="view">
      <div class="page">
        <div class="row row--between" style="padding:4px 2px 10px">
          <button class="icon-btn icon-btn--plain" data-action="nav" data-href="#/plan" aria-label="Indietro">${icon('back', 22)}</button>
          <button class="icon-btn icon-btn--plain" data-action="plan-delete" data-plan="${plan.id}" aria-label="Elimina piano">${icon('trash', 20)}</button>
        </div>

        <h1 style="font-size:26px">${esc(plan.title)}</h1>
        <div class="row wrap" style="gap:8px;margin-top:10px">
          ${plan.subject ? `<span class="badge badge--accent">${esc(plan.subject)}</span>` : ''}
          <span class="badge">obiettivo voto ${plan.target || '—'}</span>
          <span class="badge">${done}/${steps.length} fatti</span>
        </div>

        <div class="progress-bar" style="margin:16px 0"><i style="width:${pct}%"></i></div>

        <div class="card">
          ${steps.map((s) => `
            <button class="plan-step ${s.done ? 'is-done' : ''}" data-action="plan-toggle" data-plan="${plan.id}" data-step="${s.id}">
              <span class="check">${icon('check', 14)}</span>
              <span class="grow">
                <span class="ps-text" style="display:block">${esc(s.text)}</span>
                <span class="ps-meta">${s.when ? `${esc(s.when)} · ` : ''}${s.minutes} min</span>
              </span>
            </button>`).join('') || '<p class="small muted">Nessun passo.</p>'}
        </div>

        ${plan.tips?.length ? `<div class="section-head"><h2>Consigli</h2></div>
          <div class="card"><div class="stack" style="--gap:8px">
            ${plan.tips.map((t) => `<div class="row" style="align-items:flex-start">${icon('sparkles', 16)}<span class="small">${esc(t)}</span></div>`).join('')}
          </div></div>` : ''}

        <div class="stack" style="--gap:8px;margin-top:16px">
          <button class="btn btn--primary btn--block btn--lg" data-action="plan-quiz" data-plan="${plan.id}">
            ${icon('help', 18)} Fai una verifica di prova
          </button>
          <button class="btn btn--ghost btn--block" data-action="plan-cards" data-plan="${plan.id}">
            ${icon('cards', 17)} Crea le schede di ripasso
          </button>
        </div>
        <div style="height:24px"></div>
      </div>
    </div>`;
  }

  const plans = S.plans;
  const list = plans.length ? `<div class="stack" style="--gap:10px">
    ${plans.map((p) => {
      const steps = p.steps || [];
      const done = steps.filter((s) => s.done).length;
      const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
      return `<button class="card" style="width:100%;text-align:left" data-action="nav" data-href="#/plan/${p.id}">
        <div class="row row--between">
          <div class="card-title truncate">${esc(p.title)}</div>
          <span class="badge ${pct === 100 ? 'badge--ok' : 'badge--accent'}">${pct}%</span>
        </div>
        <div class="card-sub" style="margin-top:4px">${p.subject ? esc(p.subject) : 'Piano'} · ${done}/${steps.length} passi</div>
        <div class="progress-bar" style="margin-top:10px"><i style="width:${pct}%"></i></div>
      </button>`;
    }).join('')}
  </div>` : emptyHtml({
    title: 'Nessun piano di studio',
    sub: 'Dimmi materia e obiettivo: preparo un piano realistico per la prossima verifica.',
    actionHtml: '<button class="btn btn--primary" data-action="chip" data-chip="prep">Crea un piano</button>',
  });

  return `<div class="view"><div class="page">
    <div class="row row--between" style="padding:6px 2px 14px">
      <h1 style="font-size:26px">Piano</h1>
      <button class="icon-btn" data-action="chip" data-chip="prep" aria-label="Nuovo piano">${icon('plus', 20)}</button>
    </div>
    ${list}
    <div style="height:20px"></div>
  </div></div>`;
}

/* ============================== SCHEDE ============================== */

export function viewDeck(deckId) {
  if (S.study) return viewStudy();
  const decks = S.decks;

  if (deckId) {
    const deck = decks.find((d) => d.id === deckId);
    if (!deck) return notFound('Mazzo non trovato', '#/deck');
    const stats = deckStats(deck.cards);
    return `<div class="view"><div class="page">
      <div class="row" style="padding:4px 2px 12px;gap:8px">
        <button class="icon-btn icon-btn--plain" data-action="nav" data-href="#/deck" aria-label="Indietro">${icon('back', 22)}</button>
        <h1 style="font-size:24px" class="grow truncate">${esc(deck.name)}</h1>
      </div>
      <div class="card">
        <div class="row row--between">
          <div><div class="card-title">${stats.total} schede</div><div class="card-sub">${stats.due} da ripassare oggi</div></div>
          <button class="btn btn--primary" data-action="study-deck" data-deck="${deck.id}">${icon('play', 16)} Studia</button>
        </div>
      </div>
      <div class="section-head"><h2>Tutte le schede</h2></div>
      <div class="stack" style="--gap:8px">
        ${deck.cards.map((c) => `<div class="card">
          <div class="row row--between" style="align-items:flex-start">
            <div class="grow"><div class="card-title" style="font-size:14.5px">${esc(c.q)}</div>
            <div class="card-sub" style="margin-top:4px">${esc(c.a)}</div></div>
            <button class="icon-btn icon-btn--sm icon-btn--plain" data-action="card-delete" data-deck="${deck.id}" data-card="${c.id}" aria-label="Elimina">${icon('trash', 15)}</button>
          </div>
        </div>`).join('') || '<p class="small muted">Nessuna scheda: creane dalla chat.</p>'}
      </div>
      <div style="height:20px"></div>
    </div></div>`;
  }

  const totalDue = decks.reduce((n, d) => n + deckStats(d.cards).due, 0);
  const rows = decks.length ? decks.map((d) => {
    const stats = deckStats(d.cards);
    return `<button class="deck-card" data-action="nav" data-href="#/deck/${d.id}">
      <span class="deck-ico">${icon('cards', 22)}</span>
      <span class="grow" style="min-width:0">
        <span class="card-title truncate" style="display:block">${esc(d.name)}</span>
        <span class="card-sub">${stats.total} schede · ${stats.due} da ripassare</span>
      </span>
      ${stats.due ? `<span class="badge badge--accent">${stats.due}</span>` : `<span class="badge badge--ok">${icon('check', 13)}</span>`}
    </button>`;
  }).join('') : '';

  return `<div class="view"><div class="page">
    <div class="row row--between" style="padding:6px 2px 14px">
      <h1 style="font-size:26px">Schede</h1>
      <button class="icon-btn" data-action="new-cards" aria-label="Nuove schede">${icon('plus', 20)}</button>
    </div>

    ${totalDue ? `<div class="card card--accent" style="margin-bottom:14px">
      <div class="row row--between">
        <div><div class="card-title">${totalDue} schede da ripassare</div><div class="card-sub">5 minuti oggi fanno la differenza.</div></div>
        <button class="btn btn--primary btn--sm" data-action="study-deck" data-deck="${decks[0]?.id || ''}">Inizia</button>
      </div>
    </div>` : ''}

    ${rows ? `<div class="stack" style="--gap:10px">${rows}</div>` : emptyHtml({
      title: 'Nessuna scheda',
      sub: 'Chiedi a Knowie di creare le schede da una spiegazione o da un argomento.',
      actionHtml: '<button class="btn btn--primary" data-action="new-cards">Crea le prime schede</button>',
    })}

    <div class="section-head"><h2>Come funzionano</h2></div>
    <div class="card"><p class="small muted">Usano la <b>ripetizione spaziata</b>: ogni scheda torna esattamente quando stai per dimenticarla. Valuta onestamente con “Ancora / Difficile / Bene / Facile”.</p></div>
    <div style="height:20px"></div>
  </div></div>`;
}

function viewStudy() {
  const st = S.study;
  const deck = S.decks.find((d) => d.id === st.deckId);
  if (!deck) { S.study = null; return viewDeck(); }

  if (st.idx >= st.queue.length) {
    return `<div class="view"><div class="page"><div class="empty" style="padding-top:60px">
      ${mascot(100, { happy: true, float: true })}
      <h3>Ripasso finito!</h3>
      <p class="small muted">${st.reviewed} schede riviste in questa sessione.</p>
      <div class="stack" style="--gap:8px;margin-top:14px;width:100%;max-width:320px">
        <button class="btn btn--primary btn--block" data-action="study-deck" data-deck="${deck.id}">${icon('refresh', 17)} Ripeti ancora</button>
        <button class="btn btn--ghost btn--block" data-action="exit-study">Torna alle schede</button>
      </div>
    </div></div></div>`;
  }

  const card = deck.cards.find((c) => c.id === st.queue[st.idx]);
  if (!card) { st.idx++; return viewStudy(); }

  const pct = Math.round((st.idx / Math.max(st.queue.length, 1)) * 100);

  return `<div class="view"><div class="page">
    <div class="flow-head">
      <button class="icon-btn icon-btn--plain" data-action="exit-study" aria-label="Esci">${icon('x', 22)}</button>
      <div class="progress-bar"><i style="width:${pct}%"></i></div>
      <span class="tiny muted nowrap">${st.idx + 1}/${st.queue.length}</span>
    </div>

    <div class="flash ${st.flipped ? 'is-flipped' : ''}" data-action="flip-card" tabindex="0" role="button" aria-label="Mostra la risposta">
      <div class="flash-inner">
        <div class="flash-face">
          <span class="flash-label">Domanda</span>
          <div class="flash-text">${esc(card.q)}</div>
          <span class="flash-hint">Tocca per vedere la risposta</span>
        </div>
        <div class="flash-face flash-face--back">
          <span class="flash-label">Risposta</span>
          <div class="flash-text" style="font-size:18px">${esc(card.a)}</div>
        </div>
      </div>
    </div>

    ${st.flipped ? `<div class="grade-row">
      <button class="grade grade--again" data-action="grade" data-grade="again">Ancora<small>${previewInterval(card, 'again')}</small></button>
      <button class="grade grade--hard" data-action="grade" data-grade="hard">Difficile<small>${previewInterval(card, 'hard')}</small></button>
      <button class="grade grade--good" data-action="grade" data-grade="good">Bene<small>${previewInterval(card, 'good')}</small></button>
      <button class="grade grade--easy" data-action="grade" data-grade="easy">Facile<small>${previewInterval(card, 'easy')}</small></button>
    </div>` : `<button class="btn btn--primary btn--block btn--lg" style="margin-top:14px" data-action="flip-card">Mostra la risposta</button>`}
    <div style="height:20px"></div>
  </div></div>`;
}

export function startStudy(deckId) {
  const deck = S.decks.find((d) => d.id === deckId) || ensureDeck();
  const cards = deck.cards || [];
  if (!cards.length) { toast('Questo mazzo è vuoto: crea prima le schede.'); return; }
  const due = cards.filter((c) => isDue(c));
  const queue = (due.length ? due : cards).map((c) => c.id);
  S.study = { deckId: deck.id, queue, idx: 0, flipped: false, reviewed: 0 };
  navigate('#/deck');
}

export function openCardsSheet() {
  openSheet(`
    <div class="sheet-title">Crea le schede</div>
    <div class="sheet-sub">Da un argomento o da un testo: genero domanda e risposta per il ripasso.</div>
    <div class="field">
      <label>Argomento o testo</label>
      <textarea class="textarea" id="cardsSource" placeholder="Es. Le conversioni tra basi numeriche — oppure incolla un paragrafo…"></textarea>
    </div>
    <button class="btn btn--primary btn--block btn--lg" style="margin-top:12px" data-action="cards-generate">
      ${icon('sparkles', 18)} Genera le schede
    </button>
    <p class="tiny muted" style="margin-top:10px">Finiscono nel mazzo “Le mie schede”, che resta sul tuo iPad.</p>
  `);
}

export async function makeCardsFromText(text, { source = '' } = {}) {
  const clean = String(text || '').trim();
  if (clean.length < 40) { toast('Testo troppo corto per creare schede.'); return; }

  const system = `Sei un tutor che trasforma materiale di studio in flashcard efficaci.
Una scheda ha una domanda precisa e una risposta breve (max 25 parole), autosufficienti.`;
  const user = `Crea da 5 a 10 flashcard in italiano da questo materiale${source ? ` ("${source}")` : ''}.
Ogni domanda deve poter essere risposta senza vedere il testo.

MATERIALE:
${clip(clean, 9000)}

Rispondi SOLO con JSON valido:
{"cards":[{"q":"domanda","a":"risposta breve"}]}`;

  toast('Creo le schede…', 20000);
  try {
    const raw = await chat({ system, messages: [{ role: 'user', content: user }], json: true, temperature: 0.5, maxTokens: 2000 });
    const parsed = parseJSON(raw);
    const list = Array.isArray(parsed) ? parsed : parsed.cards;
    const cards = (list || []).map((c) => ({ q: String(c.q || c.question || '').trim(), a: String(c.a || c.answer || '').trim() }))
      .filter((c) => c.q && c.a).slice(0, 12);
    if (!cards.length) throw new Error('Nessuna scheda generata.');

    const deck = ensureDeck();
    cards.forEach((c) => deck.cards.push(newCard(c.q, c.a)));
    persistDecks(true);
    toast(`${cards.length} schede aggiunte ✓`);

    openSheet(`
      <div class="sheet-title">Schede create</div>
      <div class="sheet-sub">${cards.length} nuove schede nel mazzo “${esc(deck.name)}”.</div>
      <div class="stack" style="--gap:8px">
        ${cards.slice(0, 6).map((c) => `<div class="card" style="padding:12px">
          <div style="font-weight:650;font-size:14.5px">${esc(c.q)}</div>
          <div class="card-sub" style="margin-top:4px">${esc(c.a)}</div>
        </div>`).join('')}
      </div>
      <div class="stack" style="--gap:8px;margin-top:14px">
        <button class="btn btn--primary btn--block" data-action="study-deck" data-deck="${deck.id}">${icon('play', 17)} Studia ora</button>
        <button class="btn btn--ghost btn--block" data-action="close-sheet">Chiudi</button>
      </div>
    `);
  } catch (err) {
    toast(`Non ho creato le schede: ${err.message || 'errore'}`);
  }
}

/* ============================== LAVAGNA ============================== */

const COLORS = ['#7c3aed', '#111827', '#ef4444', '#10b981', '#f59e0b'];
const SIZES = [{ v: 2.4, label: 'S' }, { v: 4, label: 'M' }, { v: 7, label: 'L' }];

export function viewBoard() {
  if (!S.board) S.board = { color: COLORS[0], size: 4, eraser: false, undo: [], snapshot: null };
  const b = S.board;

  return `<div class="view view--flush" style="display:flex;flex-direction:column;min-height:0;padding-top:calc(env(safe-area-inset-top))">
    <div class="chat-head">
      <button class="icon-btn icon-btn--plain" data-action="back" aria-label="Indietro">${icon('back', 22)}</button>
      <div class="grow"><div class="ch-title">Lavagna</div><div class="ch-sub">Scrivi, disegna, poi chiedi a Knowie</div></div>
      <button class="icon-btn icon-btn--plain" data-action="board-undo" aria-label="Annulla">${icon('undo', 20)}</button>
      <button class="icon-btn icon-btn--plain" data-action="board-clear" aria-label="Cancella tutto">${icon('trash', 20)}</button>
    </div>

    <div class="board-tools">
      ${COLORS.map((c) => `<button class="swatch ${b.color === c && !b.eraser ? 'is-active' : ''}" style="background:${c}" data-action="board-color" data-color="${c}" aria-label="Colore"></button>`).join('')}
      <button class="swatch swatch--eraser ${b.eraser ? 'is-active' : ''}" data-action="board-eraser" aria-label="Gomma">${icon('eraser', 16)}</button>
      <span style="width:1px;height:22px;background:var(--line-2);margin:0 4px"></span>
      ${SIZES.map((s) => `<button class="swatch ${b.size === s.v ? 'is-active' : ''}" style="background:transparent;border:1px solid var(--line-2);display:grid;place-items:center;color:var(--text-dim);font-size:12px;font-weight:800" data-action="board-size" data-size="${s.v}">${s.label}</button>`).join('')}
    </div>

    <div class="board-wrap" id="boardWrap">
      <canvas id="boardCanvas"></canvas>
      <div class="board-hint">Scrivi o disegna · poi “Chiedi a Knowie”</div>
    </div>

    <div style="padding:0 12px 14px">
      <button class="btn btn--primary btn--block btn--lg" data-action="board-ask">
        ${icon('sparkles', 18)} Chiedi a Knowie
      </button>
    </div>
  </div>`;
}

export function mountBoard() {
  const wrap = document.getElementById('boardWrap');
  const canvas = document.getElementById('boardCanvas');
  if (!wrap || !canvas) return;
  const b = S.board || (S.board = { color: COLORS[0], size: 4, eraser: false, undo: [], snapshot: null });

  const rect = wrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const width = Math.max(rect.width, 240);
  const height = Math.max(rect.height, 240);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    wrap.innerHTML = '<div class="empty" style="padding:40px 20px"><h3>Lavagna non disponibile</h3><p class="small">Questo browser non supporta il disegno su canvas. Aggiorna Safari o usa Chrome.</p></div>';
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const redrawSnapshot = () => {
    if (!b.snapshot) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
    };
    img.src = b.snapshot;
  };

  if (b.snapshot) redrawSnapshot();
  else {
    ctx.fillStyle = '#fbfaff';
    ctx.fillRect(0, 0, width, height);
  }

  let drawing = false;
  let last = null;

  const point = (event) => {
    const r = canvas.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  };

  const start = (event) => {
    event.preventDefault();
    if (b._ctx) {
      try {
        b.undo.push(canvas.toDataURL('image/jpeg', 0.7));
        if (b.undo.length > 10) b.undo.shift();
      } catch { /* ignore */ }
    }
    drawing = true;
    last = point(event);
    ctx.beginPath();
    ctx.arc(last.x, last.y, (b.eraser ? b.size * 3 : b.size) / 2, 0, Math.PI * 2);
    ctx.fillStyle = b.eraser ? '#fbfaff' : b.color;
    ctx.fill();
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    }
  };

  const move = (event) => {
    if (!drawing) return;
    event.preventDefault();
    const p = point(event);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = b.eraser ? '#fbfaff' : b.color;
    ctx.lineWidth = b.eraser ? b.size * 3.2 : b.size;
    ctx.stroke();
    last = p;
  };

  const end = (event) => {
    if (!drawing) return;
    drawing = false;
    last = null;
    if (event) event.preventDefault();
    try { b.snapshot = canvas.toDataURL('image/jpeg', 0.72); } catch { /* ignore */ }
  };

  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointerleave', end);
  canvas.addEventListener('pointercancel', end);

  b._canvas = canvas;
  b._ctx = ctx;
  b._size = { width, height };
}

function canvasSnapshot() {
  const canvas = S.board && S.board._canvas;
  if (!canvas) return null;
  try { return canvas.toDataURL('image/jpeg', 0.72); } catch { return null; }
}

async function boardAsk() {
  const snapshot = canvasSnapshot();
  if (!snapshot) { toast('Disegna qualcosa prima.'); return; }
  S.board.snapshot = snapshot;

  openSheet(`<div class="sheet-title">Knowie guarda la lavagna</div>
    <div class="sheet-sub">Sto leggendo quello che hai scritto…</div>
    <div class="center" style="padding:20px"><div class="spinner spinner--dark"></div></div>`);

  try {
    const answer = await chat({
      system: 'Sei un tutor italiano. Leggi la lavagna dell’utente, trascrivi quello che vedi e poi spiega e correggi.',
      messages: [visionMessage(`Questa è la lavagna di ${displayName()}.
1. Trascrivi fedelmente quello che è scritto (anche se scritto a mano o con errori).
2. Di' se il procedimento è giusto e dove sbaglia.
3. Completa o correggi, passo per passo, con la formattazione Markdown.
Se la lavagna è vuota o illeggibile, dillo.`, [snapshot])],
      temperature: 0.3,
      maxTokens: 2000,
    });

    openSheet(`
      <div class="sheet-title">Dalla tua lavagna</div>
      <div class="bubble" style="max-width:100%;margin-top:8px">${renderMarkdown(answer)}</div>
      <div class="stack" style="--gap:8px;margin-top:14px">
        <button class="btn btn--primary btn--block" data-action="board-to-chat" data-kind="answer">${icon('chat', 17)} Continua in chat</button>
        <button class="btn btn--ghost btn--block" data-action="close-sheet">Chiudi</button>
      </div>
    `);
    S.board.lastAnswer = answer;
  } catch (err) {
    openSheet(`<div class="sheet-title">Non riesco a leggere la lavagna</div>
      <div class="feedback feedback--no" style="margin-top:10px">${esc(err.message || 'Errore')}</div>
      ${err.hint ? `<p class="tiny muted" style="margin-top:8px">${esc(err.hint)}</p>` : ''}
      <p class="tiny muted" style="margin-top:8px">Suggerimento: per le foto e i disegni serve un modello che “vede” (Gemini o un router con vision).</p>
      <button class="btn btn--ghost btn--block" style="margin-top:12px" data-action="close-sheet">Chiudi</button>`);
  }
}

/* ============================== helper ============================== */

function notFound(title, href) {
  return `<div class="view"><div class="page">${emptyHtml({
    title,
    sub: 'Potrebbe essere stato eliminato.',
    actionHtml: `<button class="btn btn--primary" data-action="nav" data-href="${href}">Torna indietro</button>`,
  })}</div></div>`;
}

/* ============================== azioni ============================== */

export async function handleFeatureAction(action, el) {
  switch (action) {
    /* ---------- quiz ---------- */
    case 'quiz-prefill': {
      const input = document.getElementById('quizTopic');
      if (input) { input.value = el.dataset.topic || ''; input.focus(); }
      return true;
    }
    case 'quiz-start': {
      const input = document.getElementById('quizTopic');
      const sheet = document.getElementById('sheet');
      const topic = (input ? input.value : '').trim();
      await startQuiz({
        topic,
        mode: el.dataset.mode || 'quiz',
        context: sheet?.dataset?.context || '',
      });
      return true;
    }
    case 'quiz-answer': {
      const q = S.quiz;
      if (!q || q.status !== 'ready') return true;
      const idx = Number(el.dataset.idx);
      if (q.answers[q.idx] !== undefined) return true;
      const question = q.questions[q.idx];
      q.answers[q.idx] = { chosen: idx, correct: idx === question.answer, index: q.idx };
      render();
      return true;
    }
    case 'quiz-next': {
      const q = S.quiz;
      if (!q) return true;
      q.idx++;
      if (q.idx >= q.questions.length) {
        q.status = 'done';
        touchDay();
      }
      render();
      return true;
    }
    case 'quiz-retry': {
      const q = S.quiz;
      if (!q) return true;
      await startQuiz({ topic: q.topic, mode: q.mode, context: q.context });
      return true;
    }
    case 'quiz-exit':
      S.quiz = null;
      navigate('#/home');
      return true;
    case 'quiz-review-chat': {
      const q = S.quiz;
      if (!q) return true;
      const wrong = q.answers.map((a, i) => ({ ...a, i })).filter((a) => a && !a.correct);
      const summary = wrong.map((w) => `- ${q.questions[w.i].q} → corretta: ${q.questions[w.i].options[q.questions[w.i].answer]}`).join('\n');
      S.quiz = null;
      navigate('#/home');
      const { sendPrompt } = await import('./chat.js');
      await sendPrompt(`Ho fatto un quiz su "${q.topic}" e ho sbagliato queste domande:\n${summary || '(nessuna)'}\n\nSpiegami i concetti che mi mancano, partendo dagli errori.`);
      return true;
    }

    /* ---------- prep ---------- */
    case 'prep-vote': {
      if (S.prep) S.prep.vote = Number(el.dataset.v) || 10;
      render();
      return true;
    }
    case 'prep-subject': {
      const taS = document.getElementById('prepTopics');
      if (S.prep) {
        if (taS) S.prep.topics = taS.value;
        S.prep.subject = el.dataset.s || '';
      }
      render();
      return true;
    }
    case 'prep-next': {
      const p = S.prep;
      if (!p) return true;
      const ta = document.getElementById('prepTopics');
      if (ta) p.topics = ta.value;
      p.step = Math.min(p.step + 1, 2);
      render();
      return true;
    }
    case 'prep-back': {
      const p = S.prep;
      if (!p) { navigate('#/home'); return true; }
      const ta = document.getElementById('prepTopics');
      if (ta) p.topics = ta.value;
      if (p.step === 0) { S.prep = null; navigate('#/home'); return true; }
      p.step -= 1;
      render();
      return true;
    }
    case 'prep-material': {
      const p = S.prep;
      if (p) {
        const ta = document.getElementById('prepTopics');
        if (ta) p.topics = ta.value;
      }
      S.pendingIntent = 'prep-material';
      document.getElementById('fileInput')?.click();
      return true;
    }
    case 'prep-generate': {
      const p = S.prep;
      if (!p) return true;
      const ta = document.getElementById('prepTopics');
      if (ta) p.topics = ta.value;
      await generatePlan();
      return true;
    }

    /* ---------- piano ---------- */
    case 'plan-toggle': {
      const plan = S.plans.find((x) => x.id === el.dataset.plan);
      if (!plan) return true;
      const step = plan.steps.find((s) => s.id === el.dataset.step);
      if (!step) return true;
      step.done = !step.done;
      plan.updatedAt = Date.now();
      persistPlans();
      if (step.done) touchDay();
      render();
      return true;
    }
    case 'plan-delete': {
      S.plans = S.plans.filter((p) => p.id !== el.dataset.plan);
      persistPlans(true);
      toast('Piano eliminato');
      navigate('#/plan');
      return true;
    }
    case 'plan-quiz': {
      const plan = S.plans.find((p) => p.id === el.dataset.plan);
      if (!plan) return true;
      await startQuiz({
        mode: 'exam',
        topic: `${plan.subject || plan.title} — ${plan.topics || 'programma'}`,
        context: (plan.steps || []).map((s) => s.text).join('\n'),
      });
      return true;
    }
    case 'plan-cards': {
      const plan = S.plans.find((p) => p.id === el.dataset.plan);
      if (!plan) return true;
      await makeCardsFromText(`Materia: ${plan.subject}. Argomenti: ${plan.topics || plan.title}.
Piano: ${(plan.steps || []).map((s) => s.text).join('; ')}.`, { source: plan.title });
      return true;
    }

    /* ---------- schede ---------- */
    case 'study-deck':
      startStudy(el.dataset.deck);
      return true;
    case 'exit-study':
      S.study = null;
      render();
      return true;
    case 'flip-card': {
      if (!S.study) return true;
      S.study.flipped = !S.study.flipped;
      render();
      return true;
    }
    case 'grade': {
      const st = S.study;
      if (!st) return true;
      const deck = S.decks.find((d) => d.id === st.deckId);
      const card = deck && deck.cards.find((c) => c.id === st.queue[st.idx]);
      if (card) {
        Object.assign(card, review(card, el.dataset.grade));
        persistDecks();
        st.reviewed++;
      }
      st.idx++;
      st.flipped = false;
      render();
      return true;
    }
    case 'card-delete': {
      const deck = S.decks.find((d) => d.id === el.dataset.deck);
      if (!deck) return true;
      deck.cards = deck.cards.filter((c) => c.id !== el.dataset.card);
      persistDecks(true);
      render();
      return true;
    }
    case 'new-cards':
      openCardsSheet();
      return true;
    case 'cards-generate': {
      const ta = document.getElementById('cardsSource');
      const text = ta ? ta.value.trim() : '';
      if (!text) { toast('Scrivi un argomento o incolla il testo.'); return true; }
      closeSheet();
      await makeCardsFromText(text);
      return true;
    }

    /* ---------- lavagna ---------- */
    case 'board-color': {
      if (!S.board) return true;
      S.board.color = el.dataset.color;
      S.board.eraser = false;
      render();
      return true;
    }
    case 'board-eraser': {
      if (!S.board) return true;
      S.board.eraser = !S.board.eraser;
      render();
      return true;
    }
    case 'board-size': {
      if (!S.board) return true;
      S.board.size = Number(el.dataset.size) || 4;
      render();
      return true;
    }
    case 'board-undo': {
      const b = S.board;
      const snap = b && b.undo.pop();
      if (!snap) { toast('Niente da annullare'); return true; }
      b.snapshot = snap;
      render();
      return true;
    }
    case 'board-clear':
      S.board.snapshot = null;
      if (S.board) S.board.undo = [];
      render();
      return true;
    case 'board-ask':
      await boardAsk();
      return true;
    case 'board-to-chat': {
      const text = S.board?.lastAnswer;
      closeSheet();
      S.board.snapshot = null;
      if (text) {
        navigate('#/home');
        const { sendPrompt } = await import('./chat.js');
        await sendPrompt(`Partiamo dalla mia lavagna. La tua analisi era:\n\n${clip(text, 3000)}\n\nApprofondiamo il punto più importante.`);
      }
      return true;
    }

    default:
      return false;
  }
}
