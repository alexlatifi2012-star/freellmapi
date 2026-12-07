# Guida: installare Knowie sul tuo iPad

Tempo: 3 minuti. Serve solo Safari.

---

## 1. Apri l'app

Apri il link dell'app (te lo passo io in chat, es. `https://knowie-….vercel.app`) **in Safari**.
Non Chrome, non l'app di Instagram: Safari.

> Se stai provando l'app dalla preview del sandbox, quel link vale solo finché la sessione è aperta.
> Per un indirizzo stabile usa il deploy su Vercel (te lo preparo io).

## 2. Aggiungila alla schermata Home

1. Tocca il pulsante **Condividi** (il quadrato con la freccia verso l'alto), in alto.
2. Scorri e scegli **«Aggiungi a Home»**.
3. Metti il nome **Knowie** e tocca **Aggiungi**.

Ora hai l'icona con la mascotte viola: si apre a tutto schermo, senza barra del browser,
come una vera app. Funziona anche offline (chat, piani e schede restano leggibili).

## 3. Collega l'AI (una volta sola)

Al primo avvio Knowie ti chiede il nome, poi ti porta in **Impostazioni → Motore AI**.

### Opzione A — Google Gemini (la più semplice, gratis)

1. Apri [aistudio.google.com/apikey](https://aistudio.google.com/apikey) e crea una chiave API (gratis).
2. In Knowie: provider **Google Gemini**, incolla la chiave, tocca **Salva** → **Prova**.
3. Se compare «Connessione riuscita ✓» sei a posto.

Con Gemini funziona tutto, comprese le **foto degli esercizi** e la **lavagna**.

### Opzione B — FreeLLMAPI (tanti provider gratuiti, un'unica chiave)

Serve un computer o un server che faccia girare FreeLLMAPI (questo repository).

1. Sul computer: `npm install && npm run dev` → dashboard su `http://<ip>:3001`.
2. Nella dashboard aggiungi le chiavi gratuite dei provider e copia la **unified key**.
3. Consenti all'app di chiamare il server: nel file `.env` del server

   ```bash
   DASHBOARD_ORIGINS=https://la-tua-app.vercel.app
   ```

   e riavvia.
4. In Knowie: provider **FreeLLMAPI**, URL di base `https://…/v1`, chiave = unified key, modello `auto`.

⚠️ Se apri Knowie in `https`, l'URL di FreeLLMAPI deve essere **anche lui https**
(Cloudflare Tunnel, Caddy, nginx o Tailscale Funnel). Altrimenti il browser blocca la richiesta.
In alternativa apri Knowie in locale (`http://localhost:8080`) e usa `http://localhost:3001/v1`.

---

## 4. Come si usa (in 30 secondi)

- **Home**: scrivi un dubbio, oppure tocca una delle quattro card.
- **Risolvi**: fotografa l'esercizio → Knowie lo legge e lo spiega.
- **Prep esame**: scegli il voto che vuoi, la materia e gli argomenti → ottieni un piano con i passi.
- **Quiz / Esame di prova**: ti interroga, ti dice cosa hai sbagliato e perché.
- **Schede**: ripasso a ripetizione spaziata. Valuta onestamente: «Ancora / Difficile / Bene / Facile».
- **Lavagna**: scrivi con il dito o con l'Apple Pencil, poi «Chiedi a Knowie»: trascrive, corregge e spiega.
- **Tu** (ultima tab): nome, tema chiaro/scuro, backup, chiave API.

## Consigli per l'iPad

- **Non chiudere l'app mentre scrive**: la risposta arriva in streaming. Il pulsante ■ interrompe.
- **Foto**: inquadra dritto, con buona luce; una pagina per foto è meglio di due.
- **PDF**: se è una scansione senza testo, Knowie te lo dice: in quel caso manda una foto.
- **Backup**: ogni tanto fai *Impostazioni → Esporta backup*. Se cambi iPad, reimporti tutto.
- **Dettatura**: il microfono usa il riconoscimento vocale di iOS (se disponibile).

---

## Se qualcosa non funziona

| Messaggio | Cosa significa | Rimedio |
|---|---|---|
| «Manca la chiave API» | non hai incollato la chiave | Impostazioni → chiave → Salva |
| «La chiave API non è valida» | chiave sbagliata o scaduta | ricontrolla copiando di nuovo |
| «Non riesco a raggiungere l'AI» | URL sbagliato, server spento, CORS o mixed content | controlla URL `…/v1`, che il server sia acceso e `DASHBOARD_ORIGINS` |
| «Troppe richieste» | limite del piano gratuito | aspetta qualche secondo; con FreeLLMAPI il router cambia provider da solo |
| «Non riesco a leggere la lavagna» | il modello non vede le immagini | usa Gemini o un modello con vision |

Per ripartire da zero: *Impostazioni → Cancella tutto*.
