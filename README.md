# Biochimica Quiz

Web app per allenarsi ai quiz di **Biochimica** (Medicina) con **802 domande** a risposta multipla
(5 opzioni, una sola corretta), tratte esclusivamente dalle slide del corso
(`materiale/biochimica-generale.pdf`). Ogni domanda cita le pagine del PDF e ha una spiegazione per
ogni opzione.

## Funzioni

- **Allenamento** per argomento, sottoargomento, difficoltà e tipo di domanda.
- **Simulazione d'esame** a tempo, con correzione finale.
- **Ripasso degli errori** con sistema Leitner (scatole 1-5, intervalli 1/2/4/8/16 giorni).
- **Preferite** e **da rivedere**, **statistiche** con andamento e suggerimento «cosa studiare oggi».
- Progressi salvati nel browser (localStorage), con **esporta/importa** in JSON da Impostazioni.
- **PWA** installabile e utilizzabile offline; tema chiaro/scuro; scorciatoie da tastiera
  (1-5 per rispondere, Invio per proseguire).

## Argomenti

| Argomento | Domande | Pagine |
|---|---:|---|
| Proteine e amminoacidi | 80 | 1-103 |
| Enzimi | 90 | 104-230 |
| Vitamine e coenzimi | 80 | 231-324 |
| Digestione delle proteine | 40 | 325-346 |
| Carboidrati | 70 | 347-420 |
| Digestione dei carboidrati e fibra | 60 | 424-472 |
| Bioenergetica | 52 | 473-494 |
| Lipidi: struttura e dieta | 60 | 495-554 |
| Digestione e assorbimento dei lipidi | 50 | 555-581 |
| Membrane e trasporto | 80 | 582-659 |
| Emoglobina e mioglobina | 80 | 660-716 |
| Eme e bilirubina | 60 | 717-744 |

Il PDF non contiene le vie metaboliche (glicolisi, ciclo di Krebs, β-ossidazione…) in dettaglio,
quindi non ci sono domande specifiche su quelle.

## Sviluppo

Richiede Node.js 20 o successivo.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run validate   # controlla tutte le domande
npm run build      # build statica in out/
npm start          # serve out/ in locale
```

Stack: Next.js (App Router, export statico), TypeScript, Tailwind CSS, Zod, uPlot.

Struttura principale:

- `data/topics.json`: argomenti, prefissi degli id, sottoargomenti e pagine.
- `data/questions/*.json`: le domande (più file per argomento).
- `scripts/`: validazione, impacchettamento dei dati, service worker, bilanciamento delle lettere.
- `src/`: l'app.

## Aggiungere domande

Vedi [`docs/AGGIUNGERE-DOMANDE.md`](docs/AGGIUNGERE-DOMANDE.md): formato, regole, procedura e un
modello di richiesta per generare nuovi lotti con Claude.

## Deploy su Vercel

Il progetto Vercel `biochimica-quiz` è già collegato a questo repository. La configurazione è in
`vercel.json` (nessun framework preset, `npm run build`, cartella di output `out`).

1. **Ogni push** su qualsiasi branch crea un deployment *preview*. I preview sono protetti da
   «Vercel Authentication»: si aprono solo dopo aver fatto login con l'account Vercel.
2. **La produzione** (`https://biochimica-quiz.vercel.app`, pubblica, senza login) si aggiorna dal
   branch `main`. Per pubblicare: apri una pull request dal branch di lavoro verso `main` su GitHub
   e fai merge. Vercel compila e pubblica in 1-2 minuti.
3. In alternativa, dalla dashboard Vercel → progetto → *Deployments* → menu «⋯» di un deployment
   READY → **Promote to Production**.
4. Per rendere pubblici anche i preview (facoltativo): *Settings* → *Deployment Protection* →
   disattiva *Vercel Authentication*.
5. Dopo un aggiornamento, chi ha installato la PWA vede la nuova versione al successivo
   caricamento con connessione (il service worker scarica i nuovi dati in rete per prima cosa).

Se la build fallisce su Vercel, quasi sempre è la validazione delle domande: lancia
`npm run validate` in locale e correggi gli errori indicati.
