# Knowie AI — il tuo tutor personale

Clone **personale** di Knowunity AI: stesso stile (tema scuro, viola, mascotte Knowie), ma
progettato per **una sola persona**. Niente feed, niente profili di altri studenti, niente PRO,
niente limiti giornalieri, niente abbonamento.

È una **PWA**: si apre dal browser, si aggiunge alla schermata Home dell'iPad e funziona come
un'app. I dati (chat, piani, schede) restano **solo sul dispositivo**.

---

## Cosa sa fare

| Funzione | Come funziona |
|---|---|
| **Chat con Knowie** | Spiegazioni passo per passo, esercizi risolti, ripasso. Streaming in tempo reale, markdown, tabelle, formule. |
| **Foto di un esercizio** | Scatti la pagina, l'AI la legge e ti spiega i passaggi. |
| **Riassumi appunti** | Incolli il testo o alleghi un PDF → riassunto, punti chiave, glossario. |
| **Quiz** | 6 domande a risposta multipla su qualsiasi argomento, con spiegazione degli errori. |
| **Esame di prova** | 10 domande, come una verifica vera, con punteggio e "da rivedere". |
| **Prep esame** | «Che voto vogliamo prendere?» → materia e argomenti → piano di studio in 6-8 passi con minuti e giorni. |
| **Piano** | Checklist dei passi, avanzamento, consigli; da lì puoi lanciare una verifica di prova o creare le schede. |
| **Schede** | Flashcard generate dall'AI + **ripetizione spaziata** (SM-2): ogni carta ritorna quando stai per dimenticarla. |
| **Lavagna** | Disegni o scrivi con il dito/Apple Pencil, poi «Chiedi a Knowie»: trascrive, corregge, spiega. |
| **Backup** | Esporta/importa tutto in un file JSON. |

Niente è a pagamento dentro l'app: l'unico "costo" possibile è quello del provider AI che scegli,
e con **FreeLLMAPI** è zero.

---

## Motore AI

Knowie parla con qualunque endpoint compatibile OpenAI (`POST /chat/completions`).
In **Impostazioni → Motore AI** scegli il provider:

| Provider | URL di base | Modello | Vision (foto/lavagna) |
|---|---|---|---|
| **FreeLLMAPI** (predefinito) | `http://localhost:3001/v1` | `auto` | ✅ |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` | ✅ |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` | ❌ |
| Cerebras | `https://api.cerebras.ai/v1` | `llama-3.3-70b` | ❌ |
| OpenRouter | `https://openrouter.ai/api/v1` | `meta-llama/llama-3.3-70b-instruct:free` | ✅ |
| Mistral | `https://api.mistral.ai/v1` | `mistral-small-latest` | ❌ |
| Altro | qualsiasi proxy OpenAI-compatibile | — | — |

La chiave si salva solo in `localStorage` sul dispositivo (mai inviata altrove se non al provider).

### Collegare FreeLLMAPI

FreeLLMAPI (questo repository) espone un endpoint unico con decine di provider gratuiti:

```bash
# nel repo freellmapi
npm install && npm run dev      # dashboard :5173, API :3001
```

Poi nella dashboard: aggiungi le chiavi dei provider gratuiti (Google, Groq, Cerebras…),
prendi la **unified key** dalla pagina *Keys* e incollala in Knowie con:

- URL di base: `http://<ip-del-computer>:3001/v1` (o `https://…` se usi un tunnel)
- Modello: `auto`

⚠️ **Due cose importanti quando l'app è online (https):**

1. **Mixed content**: una pagina `https` non può chiamare `http://`. Serve un URL FreeLLMAPI in
   `https` (Cloudflare Tunnel, Caddy, nginx, Tailscale Funnel…) oppure usare Knowie in locale.
2. **CORS**: aggiungi l'origine dell'app alla variabile `DASHBOARD_ORIGINS` del server:

   ```bash
   DASHBOARD_ORIGINS=https://la-tua-app.vercel.app
   ```

   Riavvia il server dopo averla impostata.

Se non vuoi gestire un server, la via più semplice è una chiave gratuita di **Google AI Studio**
(Gemini): funziona subito da qualsiasi dispositivo, foto comprese.

---

## Struttura

```
knowie/
├── index.html            # shell dell'app
├── app.css               # design system (tema scuro viola, iPad-first)
├── manifest.webmanifest  # installazione PWA
├── sw.js                 # service worker (offline + installazione)
├── icons/                # mascotte e icone app
└── js/
    ├── app.js            # bootstrap, router, sidebar/tab bar, eventi
    ├── core.js           # stato, storage, toast, sheet, streak
    ├── store.js          # IndexedDB + impostazioni + preset provider
    ├── ai.js             # client OpenAI-compatibile (streaming, vision, JSON)
    ├── chat.js           # home, chat, allegati (foto/PDF), azioni rapide
    ├── features.js       # quiz, prep esame, piano, schede, lavagna
    ├── settings.js       # impostazioni, backup, tema
    ├── ui.js             # componenti riusabili
    ├── md.js             # markdown sicuro
    ├── srs.js            # ripetizione spaziata (SM-2)
    ├── mascot.js         # Knowie in SVG
    └── icons.js          # set di icone
```

Nessuna dipendenza, nessun build step: è HTML/CSS/JS statico. Per provarla in locale:

```bash
cd knowie
python3 -m http.server 8080
# apri http://localhost:8080
```

(Il service worker richiede `http://localhost` o `https`.)

---

## Privacy

- Nessun account, nessun analytics, nessun cookie di tracciamento.
- Chat, piani, schede e backup sono in IndexedDB/localStorage sul tuo dispositivo.
- Le richieste AI vanno solo al provider che configuri.
- «Cancella tutto» in Impostazioni rimuove ogni dato locale.
