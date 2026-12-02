/**
 * Ridistribuisce in modo uniforme la lettera della risposta corretta (A-E)
 * all'interno di uno o più file di domande, spostando l'opzione corretta
 * senza cambiarne il contenuto. Le domande con opzioni "posizionali"
 * (es. "nessuna delle precedenti") non vengono toccate.
 *
 * Uso: npm run bilancia -- data/questions/enzimi.extra-01.json [altri file...]
 *
 * Il risultato è deterministico (dipende dal nome del file), quindi
 * rilanciarlo sullo stesso file non cambia nulla.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LETTERE, type FileDomande } from "../src/lib/schema";

const POSIZIONALE = /precedent|nessuna delle|tutte le (altre|opzioni|risposte|affermazioni)|entrambe/i;

/** Generatore pseudo-casuale con seme (mulberry32). */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Uso: npm run bilancia -- <file.json> [altri file...]");
  process.exit(1);
}

for (const path of files) {
  const dati = JSON.parse(readFileSync(path, "utf8")) as FileDomande;
  const rand = rng(hash(path.split("/").pop() ?? path));
  const target = dati.domande.map((_, i) => LETTERE[i % 5]);
  for (let i = target.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [target[i], target[j]] = [target[j], target[i]];
  }

  let spostate = 0;
  dati.domande.forEach((d, i) => {
    if (d.opzioni.some((o) => POSIZIONALE.test(o.testo))) return;
    const corretta = d.opzioni.find((o) => o.id === d.corretta)!;
    const altre = d.opzioni.filter((o) => o !== corretta);
    const pos = LETTERE.indexOf(target[i]);
    const nuove = [...altre.slice(0, pos), corretta, ...altre.slice(pos)];
    nuove.forEach((o, k) => (o.id = LETTERE[k]));
    if (d.corretta !== target[i]) spostate++;
    d.opzioni = nuove;
    d.corretta = target[i];
  });

  writeFileSync(path, JSON.stringify(dati, null, 2) + "\n");
  const conteggio = Object.fromEntries(LETTERE.map((l) => [l, dati.domande.filter((d) => d.corretta === l).length]));
  console.log(`${path}: ${spostate} risposte spostate → ${JSON.stringify(conteggio)}`);
}
