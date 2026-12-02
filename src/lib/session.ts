"use client";
import { useSyncExternalStore } from "react";
import { daRipassare, padroneggiata } from "./leitner";
import { hashString, seeded, shuffle } from "./random";
import type { Domanda, Lettera, MetaDomanda, Tipo } from "./schema";
import type { ProgressData } from "./storage/types";

export type Modalita = "allenamento" | "esame" | "ripasso";

export type RispostaSessione = {
  /** lettera originale scelta (A-E nel file) */
  scelta: Lettera;
  corretta: boolean;
  ms: number;
};

export type Sessione = {
  id: string;
  modalita: Modalita;
  titolo: string;
  ids: string[];
  creata: number;
  limiteSec?: number;
  indice: number;
  risposte: Record<string, RispostaSessione>;
  segnate: string[];
  conclusa: boolean;
  fine?: number;
  mescola: boolean;
};

const KEY = "biochimica-quiz:sessione:v1";
let cache: Sessione | null | undefined;
const listeners = new Set<() => void>();

function leggi(): Sessione | null {
  if (cache !== undefined) return cache;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as Sessione) : null;
  } catch {
    cache = null;
  }
  return cache;
}

export function getSessione(): Sessione | null {
  return leggi();
}

export function salvaSessione(s: Sessione | null) {
  cache = s;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignorato */
  }
  for (const l of listeners) l();
}

export function aggiornaSessione(fn: (s: Sessione) => Sessione) {
  const s = leggi();
  if (s) salvaSessione(fn(s));
}

export function useSessione(): Sessione | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    leggi,
    () => null,
  );
}

function nuovoId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function avviaSessione(p: Omit<Sessione, "id" | "creata" | "indice" | "risposte" | "segnate" | "conclusa">): Sessione {
  const s: Sessione = { ...p, id: nuovoId(), creata: Date.now(), indice: 0, risposte: {}, segnate: [], conclusa: false };
  salvaSessione(s);
  return s;
}

// ---------------------------------------------------------------- selezione domande

export type Origine = "tutte" | "nuove" | "sbagliate" | "preferite" | "rivedere" | "appelli";

export type FiltriAllenamento = {
  argomenti: string[];
  n: number;
  difficolta: "tutte" | 2 | 3;
  origine: Origine;
  tipi: Tipo[];
};

export function filtraMeta(meta: MetaDomanda[], f: Omit<FiltriAllenamento, "n">, p: ProgressData): MetaDomanda[] {
  const args = new Set(f.argomenti);
  return meta.filter((m) => {
    if (args.size && !args.has(m.a)) return false;
    if (f.difficolta !== "tutte" && m.d !== f.difficolta) return false;
    if (f.tipi.length && !f.tipi.includes(m.t)) return false;
    const c = p.cards[m.id];
    switch (f.origine) {
      case "nuove":
        return !c || c.n === 0;
      case "sbagliate":
        return !!c && c.n > c.c;
      case "preferite":
        return !!c?.fav;
      case "rivedere":
        return !!c?.rev;
      case "appelli":
        return !!m.f;
      default:
        return true;
    }
  });
}

/** Mescola dando priorità a domande mai viste, poi a quelle non ancora padroneggiate. */
export function scegliAllenamento(candidati: MetaDomanda[], n: number, p: ProgressData): string[] {
  const peso = (m: MetaDomanda) => {
    const c = p.cards[m.id];
    if (!c || c.n === 0) return 0;
    return padroneggiata(c) ? 2 : 1;
  };
  const mescolati = shuffle(candidati);
  mescolati.sort((a, b) => peso(a) - peso(b));
  return shuffle(mescolati.slice(0, n).map((m) => m.id));
}

/** Simulazione d'esame: domande casuali, distribuite tra gli argomenti in proporzione al numero di domande. */
export function scegliEsame(meta: MetaDomanda[], argomenti: string[], n: number): string[] {
  const pool = argomenti.length ? meta.filter((m) => argomenti.includes(m.a)) : meta;
  const perArg = new Map<string, MetaDomanda[]>();
  for (const m of shuffle(pool)) perArg.set(m.a, [...(perArg.get(m.a) ?? []), m]);
  const out: string[] = [];
  const code = shuffle([...perArg.values()]);
  while (out.length < n && code.some((c) => c.length)) {
    for (const c of code) {
      const m = c.shift();
      if (m) out.push(m.id);
      if (out.length >= n) break;
    }
  }
  return shuffle(out);
}

export function scegliRipasso(meta: MetaDomanda[], p: ProgressData, max = 50, ora = Date.now()): string[] {
  return meta
    .filter((m) => daRipassare(p.cards[m.id], ora))
    .sort((a, b) => (p.cards[a.id].box ?? 0) - (p.cards[b.id].box ?? 0) || (p.cards[a.id].due ?? 0) - (p.cards[b.id].due ?? 0))
    .slice(0, max)
    .map((m) => m.id);
}

// ---------------------------------------------------------------- ordine opzioni

const POSIZIONALE = /precedent|nessuna delle|tutte le (altre|opzioni|risposte|affermazioni)|entrambe/i;

/** Ordine di visualizzazione delle opzioni: mescolato in modo stabile per sessione, salvo opzioni "posizionali". */
export function ordineOpzioni(d: Domanda, seed: string, mescola: boolean): Lettera[] {
  const orig = d.opzioni.map((o) => o.id);
  if (!mescola || d.opzioni.some((o) => POSIZIONALE.test(o.testo))) return orig;
  return shuffle(orig, seeded(hashString(seed + d.id)));
}
