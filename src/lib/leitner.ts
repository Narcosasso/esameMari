import { addDays, startOfDay } from "./date";
import type { Box, CardState } from "./storage/types";

/**
 * Ripetizione spaziata tipo Leitner.
 * - Una domanda entra nel ripasso quando viene sbagliata (scatola 1, ripassabile subito).
 * - Ogni risposta corretta durante il ripasso la sposta nella scatola successiva:
 *   scatola 1→2 dopo 1 giorno, 2→3 dopo 2, 3→4 dopo 4, 4→5 dopo 8, 5→uscita dopo 16.
 * - Un errore la riporta sempre nella scatola 1.
 */
export const INTERVALLI_GIORNI: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };

export function aggiornaCarta(prev: CardState | undefined, corretta: boolean, ms: number, ora = Date.now()): CardState {
  const c: CardState = prev ? { ...prev } : { n: 0, c: 0, cc: 0, ms: 0, last: 0 };
  c.n += 1;
  c.ms += Math.min(ms, 10 * 60_000); // tetto a 10 minuti per non falsare i tempi medi
  c.last = ora;
  if (corretta) {
    c.c += 1;
    c.cc += 1;
    if (c.box && c.box < 6 && (c.due ?? 0) <= ora) {
      const prossima = (c.box + 1) as Box;
      if (prossima === 6) {
        c.box = 6;
        delete c.due;
      } else {
        c.box = prossima;
        c.due = addDays(startOfDay(ora), INTERVALLI_GIORNI[c.box as 1 | 2 | 3 | 4 | 5]);
      }
    }
  } else {
    c.cc = 0;
    c.box = 1;
    c.due = ora;
  }
  return c;
}

export function daRipassare(c: CardState | undefined, ora = Date.now()): boolean {
  return !!c && !!c.box && c.box <= 5 && (c.due ?? 0) <= ora;
}

export function inRipasso(c: CardState | undefined): boolean {
  return !!c && !!c.box && c.box <= 5;
}

/** Padroneggiata: almeno 2 risposte corrette di fila e, se è stata sbagliata, risalita almeno alla scatola 4. */
export function padroneggiata(c: CardState | undefined): boolean {
  return !!c && c.cc >= 2 && (!c.box || c.box >= 4);
}

export type StatoDomanda = "mai-vista" | "vista" | "padroneggiata";
export function statoDomanda(c: CardState | undefined): StatoDomanda {
  if (!c || c.n === 0) return "mai-vista";
  return padroneggiata(c) ? "padroneggiata" : "vista";
}
