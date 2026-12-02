import { addDays, dayKey, startOfDay } from "./date";
import { daRipassare, inRipasso, statoDomanda } from "./leitner";
import type { Argomento, MetaDomanda } from "./schema";
import type { ProgressData } from "./storage/types";

export type StatArgomento = {
  argomento: Argomento;
  totale: number;
  maiViste: number;
  viste: number;
  padroneggiate: number;
  risposte: number;
  corrette: number;
  /** accuratezza grezza 0-1 (null se nessuna risposta) */
  accuratezza: number | null;
  /** accuratezza "prudente" (stima bayesiana), usata per ordinare i punti deboli */
  stima: number;
  msMedio: number | null;
  daRipassare: number;
};

export function statPerArgomento(argomenti: Argomento[], meta: MetaDomanda[], p: ProgressData, ora = Date.now()): StatArgomento[] {
  return argomenti.map((a) => {
    const ids = meta.filter((m) => m.a === a.id).map((m) => m.id);
    let maiViste = 0, viste = 0, padr = 0, n = 0, c = 0, ms = 0, rip = 0;
    for (const id of ids) {
      const card = p.cards[id];
      const st = statoDomanda(card);
      if (st === "mai-vista") maiViste++;
      else if (st === "padroneggiata") padr++;
      else viste++;
      if (card) {
        n += card.n;
        c += card.c;
        ms += card.ms;
        if (daRipassare(card, ora)) rip++;
      }
    }
    return {
      argomento: a,
      totale: ids.length,
      maiViste,
      viste,
      padroneggiate: padr,
      risposte: n,
      corrette: c,
      accuratezza: n ? c / n : null,
      stima: (c + 2) / (n + 4),
      msMedio: n ? ms / n : null,
      daRipassare: rip,
    };
  });
}

export type Riepilogo = {
  risposte: number;
  corrette: number;
  accuratezza: number | null;
  msMedio: number | null;
  serie: number;
  serieRecord: number;
  giorniStudio: number;
  maiViste: number;
  viste: number;
  padroneggiate: number;
  daRipassare: number;
  inRipasso: number;
  preferite: number;
  daRivedere: number;
};

export function riepilogo(meta: MetaDomanda[], p: ProgressData, ora = Date.now()): Riepilogo {
  let n = 0, c = 0, ms = 0, mai = 0, viste = 0, padr = 0, rip = 0, inRip = 0, fav = 0, rev = 0;
  for (const m of meta) {
    const card = p.cards[m.id];
    const st = statoDomanda(card);
    if (st === "mai-vista") mai++;
    else if (st === "padroneggiata") padr++;
    else viste++;
    if (!card) continue;
    n += card.n;
    c += card.c;
    ms += card.ms;
    if (daRipassare(card, ora)) rip++;
    if (inRipasso(card)) inRip++;
    if (card.fav) fav++;
    if (card.rev) rev++;
  }
  const { attuale, record, giorni } = serieStudio(p, ora);
  return {
    risposte: n,
    corrette: c,
    accuratezza: n ? c / n : null,
    msMedio: n ? ms / n : null,
    serie: attuale,
    serieRecord: record,
    giorniStudio: giorni,
    maiViste: mai,
    viste,
    padroneggiate: padr,
    daRipassare: rip,
    inRipasso: inRip,
    preferite: fav,
    daRivedere: rev,
  };
}

/** Giorni di studio consecutivi (la serie resta valida fino a fine giornata anche se oggi non hai ancora studiato). */
export function serieStudio(p: ProgressData, ora = Date.now()) {
  const giorni = Object.keys(p.days).filter((k) => p.days[k].n > 0).sort();
  const set = new Set(giorni);
  let attuale = 0;
  let cursore = startOfDay(ora);
  if (!set.has(dayKey(cursore))) cursore = addDays(cursore, -1);
  while (set.has(dayKey(cursore))) {
    attuale++;
    cursore = addDays(cursore, -1);
  }
  let record = 0, corrente = 0, prec: number | null = null;
  for (const k of giorni) {
    const [y, m, d] = k.split("-").map(Number);
    const t = new Date(y, m - 1, d).getTime();
    corrente = prec !== null && dayKey(addDays(prec, 1)) === k ? corrente + 1 : 1;
    record = Math.max(record, corrente);
    prec = t;
  }
  return { attuale, record, giorni: giorni.length };
}

export type PuntoTrend = { giorno: string; ts: number; n: number; c: number; acc: number | null };

export function trend(p: ProgressData, giorni: number, ora = Date.now()): PuntoTrend[] {
  const out: PuntoTrend[] = [];
  const oggi = startOfDay(ora);
  for (let i = giorni - 1; i >= 0; i--) {
    const t = addDays(oggi, -i);
    const k = dayKey(t);
    const d = p.days[k];
    out.push({ giorno: k, ts: t, n: d?.n ?? 0, c: d?.c ?? 0, acc: d && d.n ? d.c / d.n : null });
  }
  return out;
}

export function pct(x: number | null | undefined, cifre = 0): string {
  return x === null || x === undefined ? "—" : `${(x * 100).toFixed(cifre)}%`;
}
