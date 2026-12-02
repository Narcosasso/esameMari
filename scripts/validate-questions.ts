/**
 * Valida tutte le domande in data/questions:
 *  - schema Zod (struttura, 5 opzioni A-E, difficoltà 2-3, pagine 1-744)
 *  - coerenza con l'indice (argomento, prefisso id, sottoargomento, pagine)
 *  - id univoci, domande duplicate o quasi uguali
 *  - coerenza tra risposta corretta e spiegazioni
 *  - distribuzione delle lettere corrette, dei tipi e delle difficoltà
 *
 * Uso: npm run validate            (report completo)
 *      npm run validate -- --quiet (solo errori e riepilogo)
 */
import { FileDomande, LETTERE, type Domanda } from "../src/lib/schema";
import { caricaIndice, leggiFileDomande, shingles, jaccard, paroleChiave, normalizza } from "./lib";

const quiet = process.argv.includes("--quiet");
const errori: string[] = [];
const avvisi: string[] = [];
const err = (m: string) => errori.push(m);
const warn = (m: string) => avvisi.push(m);

const indice = caricaIndice();
const argomenti = new Map(indice.argomenti.map((a) => [a.id, a]));
const tutte: Domanda[] = [];
const idVisti = new Map<string, string>();

for (const f of leggiFileDomande()) {
  const arg = argomenti.get(f.argomento);
  if (!arg) {
    err(`${f.file}: argomento "${f.argomento}" non presente in data/topics.json`);
    continue;
  }
  const parsed = FileDomande.safeParse(f.raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      const id = (f.raw as { domande?: { id?: string }[] })?.domande?.[Number(issue.path[1])]?.id;
      err(`${f.file}${id ? ` [${id}]` : ""} ${path}: ${issue.message}`);
    }
    continue;
  }
  const file = parsed.data;
  if (file.argomento !== f.argomento) err(`${f.file}: campo argomento "${file.argomento}" diverso dal nome del file`);

  const titoliSotto = new Set(arg.sottoargomenti.map((s) => s.titolo));
  const pagineArg = [arg.pagine, ...arg.sottoargomenti.map((s) => s.pagine)];

  for (const d of file.domande) {
    const tag = `${f.file} [${d.id}]`;
    if (d.argomento !== arg.id) err(`${tag}: argomento "${d.argomento}" ≠ "${arg.id}"`);
    if (!d.id.startsWith(arg.prefisso + "-")) err(`${tag}: l'id deve iniziare con "${arg.prefisso}-"`);
    if (idVisti.has(d.id)) err(`${tag}: id duplicato (già in ${idVisti.get(d.id)})`);
    idVisti.set(d.id, f.file);
    if (!titoliSotto.has(d.sottoargomento)) err(`${tag}: sottoargomento "${d.sottoargomento}" non presente nell'indice`);
    for (const p of d.pagine) {
      if (!pagineArg.some(([a, b]) => p >= a && p <= b)) warn(`${tag}: pagina ${p} fuori dalle pagine dell'argomento`);
    }

    // --- coerenza risposta / spiegazioni ---
    for (const o of d.opzioni) {
      const inizio = normalizza(o.spiegazione).split(" ")[0];
      if (o.id === d.corretta && inizio !== "corretta") {
        err(`${tag}: la spiegazione dell'opzione corretta ${o.id} deve iniziare con "Corretta"`);
      }
      if (o.id !== d.corretta && inizio !== "errata") {
        err(`${tag}: la spiegazione del distrattore ${o.id} deve iniziare con "Errata"`);
      }
    }
    // le opzioni vengono mescolate in app: le spiegazioni non devono citare le lettere
    for (const testo of [d.spiegazione, ...d.opzioni.map((o) => o.spiegazione)]) {
      const m = testo.match(/\b(?:opzion[ei]|rispost[ae]|alternativ[ae]|lettera)\s+\(?[A-E]\)?(?![\w'])/);
      if (m) err(`${tag}: le spiegazioni non devono citare le lettere delle opzioni ("${m[0]}"), perché l'ordine viene mescolato`);
    }
    const rif = [...d.spiegazione.matchAll(/\b(?:risposta|opzione|alternativa)\s+(?:corretta\s+)?(?:è\s+)?(?:la\s+)?\(?([A-E])\)?\b/g)];
    for (const m of rif) {
      const contesto = d.spiegazione.slice(Math.max(0, (m.index ?? 0) - 25), (m.index ?? 0) + m[0].length + 25).toLowerCase();
      if (m[1] !== d.corretta && /corrett|giust/.test(contesto) && !/non\s|errat|sbagliat/.test(contesto)) {
        err(`${tag}: la spiegazione sembra indicare ${m[1]} come corretta, ma corretta = ${d.corretta}`);
      }
    }
    const kwCorretta = paroleChiave(d.opzioni.find((o) => o.id === d.corretta)!.testo);
    const kwSpieg = new Set(paroleChiave(d.spiegazione + " " + d.opzioni.find((o) => o.id === d.corretta)!.spiegazione));
    if (kwCorretta.length >= 2 && !kwCorretta.some((w) => kwSpieg.has(w))) {
      warn(`${tag}: la spiegazione non richiama nessun termine dell'opzione corretta`);
    }
    if (/\b(sempre|mai)\b/i.test(d.opzioni.find((o) => o.id === d.corretta)!.testo)) {
      warn(`${tag}: l'opzione corretta contiene "sempre/mai": verificare che non sia un indizio`);
    }
    tutte.push(d);
  }

  // --- distribuzione delle lettere corrette nel file ---
  const n = file.domande.length;
  if (n >= 20) {
    for (const l of LETTERE) {
      const q = file.domande.filter((d) => d.corretta === l).length / n;
      if (q > 0.32 || q < 0.1) warn(`${f.file}: lettera ${l} corretta nel ${(q * 100).toFixed(0)}% delle domande`);
    }
  }
}

// --- duplicati e quasi-duplicati (su tutto il database) ---
const firme = tutte.map((d) => ({
  d,
  stem: shingles(d.testo),
  full: shingles(d.testo + " " + d.opzioni.find((o) => o.id === d.corretta)!.testo),
  testoNorm: normalizza(d.testo),
}));
for (let i = 0; i < firme.length; i++) {
  for (let j = i + 1; j < firme.length; j++) {
    const a = firme[i], b = firme[j];
    if (a.testoNorm === b.testoNorm && normalizza(a.d.opzioni.map((o) => o.testo).sort().join("|")) === normalizza(b.d.opzioni.map((o) => o.testo).sort().join("|"))) {
      err(`duplicato: ${a.d.id} e ${b.d.id} hanno stesso testo e stesse opzioni`);
      continue;
    }
    const s = jaccard(a.full, b.full);
    if (s >= 0.8) err(`quasi duplicato (${(s * 100).toFixed(0)}%): ${a.d.id} ~ ${b.d.id}`);
    else if (s >= 0.55 && jaccard(a.stem, b.stem) >= 0.55) warn(`domande simili (${(s * 100).toFixed(0)}%): ${a.d.id} ~ ${b.d.id}`);
  }
}

// --- riepilogo ---
const perArg = new Map<string, Domanda[]>();
for (const d of tutte) perArg.set(d.argomento, [...(perArg.get(d.argomento) ?? []), d]);

console.log("\nRiepilogo domande");
console.log("─".repeat(78));
for (const a of indice.argomenti) {
  const ds = perArg.get(a.id) ?? [];
  const d3 = ds.filter((d) => d.difficolta === 3).length;
  const tipi = Object.entries(
    ds.reduce<Record<string, number>>((acc, d) => ((acc[d.tipo] = (acc[d.tipo] ?? 0) + 1), acc), {}),
  )
    .map(([t, c]) => `${t}:${c}`)
    .join(" ");
  console.log(`${a.breve.padEnd(24)} ${String(ds.length).padStart(4)}  diff3:${String(d3).padStart(3)}  ${tipi}`);
}
console.log("─".repeat(78));
console.log(`Totale: ${tutte.length} domande`);

if (!quiet || errori.length) {
  if (avvisi.length && !quiet) {
    console.log(`\nAvvisi (${avvisi.length}):`);
    for (const a of avvisi) console.log("  ⚠ " + a);
  }
}
if (errori.length) {
  console.log(`\nErrori (${errori.length}):`);
  for (const e of errori) console.log("  ✗ " + e);
  process.exit(1);
}
console.log(`\n✓ Validazione superata${avvisi.length ? ` (${avvisi.length} avvisi${quiet ? ", usa npm run validate per vederli" : ""})` : ""}.`);
