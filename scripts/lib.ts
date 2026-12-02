import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { Indice, FileDomande, type Domanda } from "../src/lib/schema";

export const ROOT = join(import.meta.dirname, "..");
export const DIR_DOMANDE = join(ROOT, "data", "questions");

export function caricaIndice() {
  const raw = JSON.parse(readFileSync(join(ROOT, "data", "topics.json"), "utf8"));
  return Indice.parse(raw);
}

export type FileLetto = { file: string; argomento: string; raw: unknown };

export function leggiFileDomande(): FileLetto[] {
  if (!existsSync(DIR_DOMANDE)) return [];
  return readdirSync(DIR_DOMANDE)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ({
      file: f,
      // più file per argomento: "enzimi.json", "enzimi.appelli.json", "enzimi.extra-01.json"
      argomento: basename(f, ".json").split(".")[0],
      raw: JSON.parse(readFileSync(join(DIR_DOMANDE, f), "utf8")),
    }));
}

export function tutteLeDomande(): Domanda[] {
  return leggiFileDomande().flatMap((f) => FileDomande.parse(f.raw).domande);
}

const STOP = new Set(
  "il lo la i gli le un uno una di a da in con su per tra fra e ed o od che non si è sono del dello della dei degli delle al allo alla ai agli alle dal dalla dai nel nella nei nelle sul sulla sui come più meno quale quali seguenti seguente affermazione affermazioni risulta corretta errata vera falsa".split(
    " ",
  ),
);

export function normalizza(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9αβγδεωκ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function paroleChiave(s: string): string[] {
  return normalizza(s)
    .split(" ")
    .filter((w) => w.length > 2 && !STOP.has(w));
}

export function shingles(s: string, n = 3): Set<string> {
  const w = paroleChiave(s);
  const out = new Set<string>();
  if (w.length < n) {
    out.add(w.join(" "));
    return out;
  }
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}
