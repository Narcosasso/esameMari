/**
 * Prepara i dati per l'app in public/data:
 *  - index.json: argomenti + metadati leggeri di ogni domanda (per filtri e statistiche)
 *  - q/<argomento>.json: le domande complete, caricate solo quando servono
 */
import { mkdirSync, writeFileSync, rmSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { FileDomande, type MetaDomanda } from "../src/lib/schema";
import { ROOT, caricaIndice, leggiFileDomande } from "./lib";

const OUT = join(ROOT, "public", "data");
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "q"), { recursive: true });

const indice = caricaIndice();
const meta: MetaDomanda[] = [];
const hash = createHash("sha256");
const file: Record<string, string> = {};

const perArgomento = new Map<string, import("../src/lib/schema").Domanda[]>();
for (const f of leggiFileDomande()) {
  const parsed = FileDomande.parse(f.raw);
  perArgomento.set(f.argomento, [...(perArgomento.get(f.argomento) ?? []), ...parsed.domande]);
}
for (const [argomento, domande] of [...perArgomento.entries()].sort()) {
  domande.sort((a, b) => a.id.localeCompare(b.id));
  const json = JSON.stringify(domande);
  const h = createHash("sha256").update(json).digest("hex").slice(0, 10);
  const nome = `${argomento}.${h}.json`;
  writeFileSync(join(OUT, "q", nome), json);
  file[argomento] = `q/${nome}`;
  hash.update(json);
  for (const d of domande) {
    meta.push({ id: d.id, a: d.argomento, d: d.difficolta, t: d.tipo, s: d.sottoargomento, ...(d.fonte ? { f: 1 as const } : {}) });
  }
}

const versione = hash.digest("hex").slice(0, 12);
writeFileSync(
  join(OUT, "index.json"),
  JSON.stringify({ versione, totalePagine: indice.totalePagine, argomenti: indice.argomenti, file, meta }),
);
// PDF del corso, per i link "p. N" nelle soluzioni (non viene messo nella cache offline)
const pdf = join(ROOT, "materiale", "biochimica-generale.pdf");
if (existsSync(pdf)) {
  mkdirSync(join(ROOT, "public", "materiale"), { recursive: true });
  copyFileSync(pdf, join(ROOT, "public", "materiale", "biochimica-generale.pdf"));
}

console.log(`public/data pronto: ${meta.length} domande, versione ${versione}`);
