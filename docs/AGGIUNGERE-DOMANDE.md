# Come aggiungere nuove domande

Le domande sono file JSON in `data/questions/`. All'avvio della build vengono validate
(`npm run validate`) e impacchettate per l'app (`npm run data`): basta aggiungere un file,
fare commit e push, e Vercel pubblica la nuova versione da solo.

## 1. Procedura in breve

```bash
npm run next-id                      # prossimo id libero per ogni argomento
# … crea o modifica il file JSON (vedi sotto) …
npm run bilancia -- data/questions/enzimi.extra-01.json   # distribuisce le lettere A-E
npm run validate                     # controlla schema, duplicati e convenzioni
git add data/questions && git commit -m "Domande: Enzimi, 30 nuove" && git push
```

Per provarle in locale: `npm run dev` e apri http://localhost:3000.

## 2. Dove mettere le domande

- Un argomento può avere più file. L'argomento è la parte del nome **prima del primo punto**:
  `enzimi.json`, `enzimi.b.json`, `enzimi.extra-01.json`, `enzimi.appelli.json` finiscono tutti in «Enzimi».
- Per un nuovo lotto crea un file nuovo, ad esempio `data/questions/enzimi.extra-01.json`,
  invece di allungare quelli esistenti: è più facile da rivedere e da annullare.
- Gli argomenti, i prefissi degli id, i sottoargomenti e i loro intervalli di pagine sono in
  `data/topics.json`. Il campo `sottoargomento` di ogni domanda deve coincidere **esattamente**
  con uno dei titoli elencati lì.

| Argomento (file)          | Prefisso | Pagine PDF |
|---------------------------|----------|------------|
| proteine                  | `pro`    | 1-103      |
| enzimi                    | `enz`    | 104-230    |
| vitamine                  | `vit`    | 231-324    |
| digestione-proteine       | `dig`    | 325-346    |
| carboidrati               | `cho`    | 347-420    |
| digestione-carboidrati    | `cdg`    | 424-472    |
| bioenergetica             | `bio`    | 473-494    |
| lipidi                    | `lip`    | 495-554    |
| digestione-lipidi         | `ldg`    | 555-581    |
| membrane                  | `mem`    | 582-659    |
| emoglobina                | `hb`     | 660-716    |
| eme-bilirubina            | `eme`    | 717-744    |

## 3. Formato di un file

```json
{
  "argomento": "enzimi",
  "titolo": "Enzimi (extra 01)",
  "domande": [
    {
      "id": "enz-088",
      "argomento": "enzimi",
      "sottoargomento": "Cinetica di Michaelis-Menten",
      "difficolta": 3,
      "tipo": "ragionamento",
      "testo": "Testo della domanda (almeno 25 caratteri)…",
      "opzioni": [
        { "id": "A", "testo": "…", "spiegazione": "Errata: perché…" },
        { "id": "B", "testo": "…", "spiegazione": "Corretta: perché…" },
        { "id": "C", "testo": "…", "spiegazione": "Errata: perché…" },
        { "id": "D", "testo": "…", "spiegazione": "Errata: perché…" },
        { "id": "E", "testo": "…", "spiegazione": "Errata: perché…" }
      ],
      "corretta": "B",
      "spiegazione": "Spiegazione completa della soluzione (almeno 100 caratteri), basata solo sul PDF.",
      "pagine": [140, 141]
    }
  ]
}
```

Regole controllate dal validatore:

- **id**: prefisso dell'argomento + 3 cifre (`enz-088`), unico in tutto il progetto.
  Gli id **900-999** sono riservati alle domande prese dalle prove d'esame
  (file `<argomento>.appelli.json`, con il campo facoltativo `"fonte": "Appello 29/06/2026"`).
- **difficolta**: `2` (medio-alta) o `3` (alta, livello esame).
- **tipo**: `affermazioni`, `ragionamento`, `collegamento`, `caso_clinico`, `calcolo`, `deficit_enzimatico`.
- **opzioni**: esattamente 5, con id `A`-`E` in ordine, testi diversi tra loro, **una sola corretta**.
- **spiegazione di ogni opzione**: inizia con `Corretta` per la giusta e `Errata` per le altre.
  Nelle domande «quale NON è…» si usa `Corretta come risposta:` / `Errata come risposta:`.
- **pagine**: numeri di pagina del PDF `materiale/biochimica-generale.pdf` (1-744). Nella spiegazione
  l'app mostra un link «p. N» che apre il PDF a quella pagina.
- **Niente riferimenti alle lettere** nelle spiegazioni («come nell'opzione B»): l'app mescola
  l'ordine delle opzioni a ogni sessione. Fanno eccezione le domande con opzioni posizionali
  («nessuna delle precedenti», «tutte le altre»), che non vengono mescolate.
- Una domanda troppo simile a un'altra già presente (testo + opzioni) blocca la validazione.

Gli avvisi (⚠) non bloccano la build ma vanno letti: pagine fuori dall'intervallo
dell'argomento, distribuzione delle lettere sbilanciata, ecc.

## 4. Generare domande con Claude

Puoi chiedere a Claude (in Claude Code, con questo repository aperto) un nuovo lotto.
Modello di richiesta:

> Genera altre **30** domande sull'argomento **enzimi**, sottoargomento
> **«Inibizione enzimatica»**, usando **solo** le pagine **150-175** del PDF
> `materiale/biochimica-generale.pdf` (testo estratto in `materiale/testo/pagine.txt`;
> guarda anche le slide che sono solo immagini).
> Segui `docs/AGGIUNGERE-DOMANDE.md`: 5 opzioni con una sola corretta, spiegazione per ogni
> opzione, difficoltà 2-3, mix di tipi (ragionamento, caso clinico, calcolo…), pagine citate.
> Non ripetere domande già presenti nei file `data/questions/enzimi*.json`.
> Usa gli id da `npm run next-id -- enzimi` in poi, salva in
> `data/questions/enzimi.extra-01.json`, poi esegui `npm run bilancia` e `npm run validate`,
> correggi gli errori e fai commit.

Suggerimenti:

- Indica sempre le pagine: più l'intervallo è stretto, più le domande sono precise.
- Chiedi lotti da 20-40 domande: oltre, la qualità tende a calare.
- Rileggi qualche domanda a campione nell'app prima di fidarti del lotto intero.

## 5. Aggiungere domande da una prova d'esame

1. Metti il PDF della prova in `materiale/prove-esame/`.
2. Trascrivi ogni domanda nel file `data/questions/<argomento>.appelli.json` dell'argomento
   giusto, con id dal 900 in su (`enz-903`, `enz-904`…) e `"fonte": "Appello GG/MM/AAAA"`.
3. Aggiungi spiegazioni e pagine del PDF come per le altre domande.
4. `npm run validate`, commit e push.

Nell'app le domande d'esame mostrano un'etichetta con la `fonte` (es. «Appello 29/06/2026»).

## 6. Correggere o eliminare una domanda

- Per correggere: modifica il JSON e lancia `npm run validate`.
- Per eliminare: togli l'oggetto dal file. Non riutilizzare l'id: i progressi salvati sui
  dispositivi sono legati agli id, e un id riciclato erediterebbe la storia della domanda vecchia.
