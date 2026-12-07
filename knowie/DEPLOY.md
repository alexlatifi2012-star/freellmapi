# Pubblicare Knowie AI su internet

L'app è già **online** su Vercel:

```
https://knowie-alexlatifi2012-9255.vercel.app
```

Ora però Vercel mostra la pagina di login: è la **protezione del progetto**
(*Vercel Authentication*), attiva per default. Basta spegnerla una volta, poi
il link funziona per sempre e si può installare sull'iPad.

---

## Passo 1 — Disattivare la protezione (20 secondi)

1. Vai su <https://vercel.com> e accedi (account `alexlatifi2012@gmail.com`).
2. Apri il progetto **knowie**.
3. **Settings** → **Deployment Protection**.
4. Alla voce **Vercel Authentication** scegli **Disabled** e premi **Save**.

Fatto: ricarica il link e vedrai l'app (sfondo scuro, mascotte e tab in basso).

> Se non vuoi toccare Vercel, dimmelo: si può mettere online anche su GitHub
> Pages (Settings → Pages → branch `arena/63959f6b-freellmapi`, cartella `/docs`,
> da creare) oppure aprire l'app dal percorso locale `knowie/index.html`.

---

## Passo 2 — Installare sull'iPad

1. Apri il link in **Safari** (non Chrome).
2. Tocca **Condividi** (quadrato con la freccia in su).
3. **Aggiungi alla schermata Home** → **Aggiungi**.
4. Apri l'icona "Knowie": parte a schermo intero, senza barra di Safari.

---

## Passo 3 — Inserire la chiave dell'AI

Dentro l'app: &#8942; (in alto) → **Impostazioni** → scegli il provider e incolla la chiave.

### Opzione A — Google Gemini (5 minuti, consigliata per studiare)

1. Vai su <https://aistudio.google.com/apikey> e accedi con Google.
2. **Create API key** → copia la chiave (inizia con `AIza…`).
3. Nell'app: provider **Gemini**, incolla la chiave, **Testa connessione**, salva.

Il piano gratuito basta per uso personale (più generoso di sera/notte).

### Opzione B — FreeLLMAPI (se hai il server acceso)

1. Avvia il server FreeLLMAPI (`npm run dev` nella cartella del progetto) e crea
   una chiave `freellmapi-…` dalla dashboard.
2. Nell'app: provider **FreeLLMAPI**, base URL `http://localhost:3001/v1`, chiave `freellmapi-…`.
3. Sul server va aggiunta l'origine dell'app: `DASHBOARD_ORIGINS=https://knowie-alexlatifi2012-9255.vercel.app`
   (altrimenti il browser blocca le chiamate per CORS).
4. Se l'app è su `https` e il server su `http://localhost`, Safari blocca la
   richiesta (contenuto misto): serve un tunnel `https` (Cloudflare, ngrok…) e
   mettere quell'indirizzo come base URL.

---

## Aggiornare l'app online

Gli asset (CSS, JS, icone) sono serviti dalla CDN jsDelivr e puntano a un commit
preciso del repository (`@fe67bfb`). Per pubblicare una modifica:

1. Modifica i file in `knowie/`, poi `git commit` e `git push`.
2. Aggiorna il commit nei riferimenti: `knowie/deploy/index.html`,
   `knowie/deploy/shell.js`, `knowie/deploy/shell.txt` (cerca `@fe67bfb`).
3. Ricarica la pagina sul dispositivo (il service worker prende la nuova versione
   al secondo avvio).

---

## Struttura del deploy

| File | Ruolo |
| --- | --- |
| `knowie/deploy/index.html` | Pagina pubblicata su Vercel (carica CSS/JS dalla CDN) |
| `knowie/deploy/sw.js` | Service worker del deploy: cache offline di pagina + moduli |
| `knowie/deploy/shell.js` | Stessa pagina esportata come modulo JS |
| `knowie/deploy/shell.txt` | Stessa pagina in testo semplice |
| `knowie/index.html` | Versione locale (asset in relativo, funziona da cartella) |
