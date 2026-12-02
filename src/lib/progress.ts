"use client";
import { useSyncExternalStore } from "react";
import { dayKey } from "./date";
import { aggiornaCarta } from "./leitner";
import { creaAdapter, progressVuoto, IMPOSTAZIONI_DEFAULT, type ProgressData, type StorageAdapter, type Impostazioni, type EsitoEsame, type CardState } from "./storage";

let adapter: StorageAdapter | null = null;
let stato: ProgressData = progressVuoto();
let caricato = false;
const listeners = new Set<() => void>();

function init() {
  if (caricato || typeof window === "undefined") return;
  caricato = true;
  adapter = creaAdapter();
  stato = normalizza(adapter.load());
  adapter.subscribe?.(() => {
    stato = normalizza(adapter!.load());
    emit();
  });
}

function normalizza(d: ProgressData | null): ProgressData {
  const base = progressVuoto();
  if (!d || d.v !== 1) return base;
  return {
    ...base,
    ...d,
    cards: d.cards ?? {},
    days: d.days ?? {},
    esami: d.esami ?? [],
    impostazioni: { ...IMPOSTAZIONI_DEFAULT, ...(d.impostazioni ?? {}) },
  };
}

function emit() {
  for (const l of listeners) l();
}

function commit(next: ProgressData) {
  next.aggiornato = Date.now();
  stato = next;
  adapter?.save(stato);
  emit();
}

function subscribe(l: () => void) {
  init();
  listeners.add(l);
  return () => listeners.delete(l);
}

const SERVER = progressVuoto();

export function getProgress(): ProgressData {
  init();
  return stato;
}

export function useProgress(): ProgressData {
  return useSyncExternalStore(subscribe, getProgress, () => SERVER);
}

/** true dopo l'idratazione (per evitare differenze tra prerender e client). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export type Risposta = { id: string; argomento: string; corretta: boolean; ms: number };

export function registraRisposte(risposte: Risposta[], ora = Date.now()) {
  if (!risposte.length) return;
  const s = getProgress();
  const cards = { ...s.cards };
  const days = { ...s.days };
  const k = dayKey(ora);
  const day = days[k] ? { ...days[k], a: { ...days[k].a } } : { n: 0, c: 0, ms: 0, a: {} };
  for (const r of risposte) {
    cards[r.id] = aggiornaCarta(cards[r.id], r.corretta, r.ms, ora);
    day.n += 1;
    day.c += r.corretta ? 1 : 0;
    day.ms += Math.min(r.ms, 10 * 60_000);
    const [an, ac] = day.a[r.argomento] ?? [0, 0];
    day.a[r.argomento] = [an + 1, ac + (r.corretta ? 1 : 0)];
  }
  days[k] = day;
  commit({ ...s, cards, days });
}

export function registraEsame(e: EsitoEsame) {
  const s = getProgress();
  commit({ ...s, esami: [...s.esami, e].slice(-100) });
}

function vuota(): CardState {
  return { n: 0, c: 0, cc: 0, ms: 0, last: 0 };
}

export function toggleFlag(id: string, flag: "fav" | "rev") {
  const s = getProgress();
  const c = { ...(s.cards[id] ?? vuota()) };
  if (c[flag]) delete c[flag];
  else c[flag] = true;
  commit({ ...s, cards: { ...s.cards, [id]: c } });
}

export function aggiornaImpostazioni(p: Partial<Impostazioni>) {
  const s = getProgress();
  commit({ ...s, impostazioni: { ...s.impostazioni, ...p } });
}

export function esportaProgressi(): string {
  return JSON.stringify({ app: "biochimica-quiz", esportato: new Date().toISOString(), dati: getProgress() }, null, 1);
}

/** Importa un file esportato. modalita "sostituisci" o "unisci" (per ogni domanda tiene lo stato più recente). */
export function importaProgressi(json: string, modalita: "sostituisci" | "unisci"): { domande: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Il file non è un JSON valido.");
  }
  const dati = (parsed as { dati?: ProgressData })?.dati ?? (parsed as ProgressData);
  if (!dati || dati.v !== 1 || typeof dati.cards !== "object") throw new Error("Il file non contiene progressi validi di questa app.");
  const entrante = normalizza(dati);
  if (modalita === "sostituisci") {
    commit(entrante);
    return { domande: Object.keys(entrante.cards).length };
  }
  const s = getProgress();
  const cards = { ...s.cards };
  for (const [id, c] of Object.entries(entrante.cards)) {
    const mia = cards[id];
    if (!mia || c.last > mia.last) cards[id] = { ...c, fav: c.fav || mia?.fav, rev: c.rev || mia?.rev } as CardState;
    else cards[id] = { ...mia, fav: mia.fav || c.fav, rev: mia.rev || c.rev } as CardState;
    if (!cards[id].fav) delete cards[id].fav;
    if (!cards[id].rev) delete cards[id].rev;
  }
  const days = { ...s.days };
  for (const [k, d] of Object.entries(entrante.days)) {
    if (!days[k] || d.n > days[k].n) days[k] = d;
  }
  const esami = [...s.esami, ...entrante.esami]
    .filter((e, i, arr) => arr.findIndex((x) => x.ts === e.ts) === i)
    .sort((a, b) => a.ts - b.ts)
    .slice(-100);
  commit({ ...s, cards, days, esami });
  return { domande: Object.keys(entrante.cards).length };
}

export function azzeraProgressi() {
  const imp = getProgress().impostazioni;
  commit({ ...progressVuoto(), impostazioni: imp });
}
