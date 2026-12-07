# Chiavi AI gratuite: cosa esiste davvero (dicembre 2026)

## Prima la domanda scomoda

"Chiavi API potenti gratis" che si trovano su GitHub **non esistono**.
Quelle che ogni tanto si vedono in giro sono chiavi **rubate o dimenticate**
in vecchi repository pubblici:

- vengono revocate in poche ore o giorni (e chi le usa si trova errori a caso);
- usarle è **illegale** (accesso a un servizio altrui senza permesso) e viola i
  termini del provider;
- il rischio concreto è che venga bloccato **il tuo account o la tua rete**, non
  quello del proprietario della chiave.

Per questo non te ne procuro e non te le incollo: chi le pubblica "gratis" di
solito ci guadagna coi tuoi dati.

La buona notizia: i piani gratuiti **veri** bastano per studiare.

---

## I piani gratuiti veri (e quanto danno)

| Provider | Cosa dà gratis | Carta di credito | Dove prendere la chiave |
| --- | --- | --- | --- |
| **Google Gemini** ⭐ | Modelli Flash gratuiti, **legge le foto** degli esercizi | No | <https://aistudio.google.com/apikey> |
| **Groq** ⭐ | ~30 richieste/min e **1.000 richieste/giorno**, risposte velocissime | No | <https://console.groq.com/keys> |
| **OpenRouter** | Modelli contrassegnati `:free`, ma solo ~20 richieste/min e **50/giorno** | No | <https://openrouter.ai/keys> |
| **Mistral** | Piano "gratuito sperimentale" con limiti bassi | No | <https://console.mistral.ai/api-keys> |
| **Cloudflare Workers AI** | ~10.000 "neuroni"/giorno (serve un account Cloudflare) | No | <https://dash.cloudflare.com> |
| **Cohere** | 1.000 chiamate al mese | No | <https://dashboard.cohere.com> |
| **Cerebras** | Solo una prova da 5 $ **con carta** (niente piano gratuito fisso) | Sì | <https://cloud.cerebras.ai> |

Fuori gioco, per non farti perdere tempo:

- **GitHub Models** (la "chiave gratis col token di GitHub") è stato **chiuso il
  30 luglio 2026**: le vecchie guide che lo consigliano sono vecchie.
- **FreeLLMAPI** funziona solo con un computer acceso che fa da server
  (`localhost`): da iPad da solo non parte.

---

## La combinazione migliore per studiare

1. **Gemini** = motore principale: è l'unico dei gratuiti che **guarda le foto**,
   quindi serve per "fotografa l'esercizio" e per la lavagna.
2. **Groq** = secondo motore: quando Gemini ti dice *429* (troppe richieste) o
   vuoi risposte lampo per un quiz, passi a Groq in 10 secondi e la giornata
   riparte.

Nell'app: **Tu** → Impostazioni → **Provider** → scegli Gemini o Groq → il campo
*Modello* si compila da solo → incolla la chiave → **Salva** → **Prova**.

---

## Come non bruciare le richieste gratuite

- Una domanda per messaggio, non cinque argomenti insieme.
- I PDF enormi (200 pagine) consumano molto: allega solo le pagine che servono.
- Quiz e flashcard: meglio 6 domande per volta che 30.
- Se arriva l'errore **429**, aspetta qualche minuto o cambia provider: non è un
  guasto, è il tetto giornaliero.
- Se vedi **401**, la chiave è sbagliata o scaduta: reincollala.

---

## Regola d'oro sulla privacy

La chiave è come la password di casa: **non incollarla** in chat pubbliche, siti
che te la chiedono, né in screenshot. Chi la trova può usarla a tuo nome, e i
limiti gratuiti finiscono subito. Nell'app resta salvata solo nel browser del tuo
iPad.
