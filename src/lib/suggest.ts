import type { StatArgomento } from "./stats";

export type Suggerimento = {
  titolo: string;
  dettaglio: string;
  /** argomenti consigliati (id) */
  argomenti: string[];
  ripassi: number;
};

/**
 * "Cosa studiare oggi":
 * 1. prima i ripassi in scadenza (Leitner);
 * 2. poi i 2 argomenti più deboli (stima bayesiana dell'accuratezza, almeno 5 risposte);
 * 3. se ci sono argomenti poco esplorati (<25% viste), uno di questi.
 */
export function cosaStudiareOggi(stat: StatArgomento[], daRipassare: number): Suggerimento {
  const conDati = stat.filter((s) => s.risposte >= 5 && s.totale > 0);
  const deboli = conDati
    .filter((s) => (s.accuratezza ?? 1) < 0.8)
    .sort((a, b) => a.stima - b.stima)
    .slice(0, 2);
  const inesplorati = stat
    .filter((s) => s.totale > 0 && (s.totale - s.maiViste) / s.totale < 0.25)
    .sort((a, b) => a.totale - a.maiViste - (b.totale - b.maiViste) || b.totale - a.totale);

  const scelti = [...deboli];
  if (scelti.length < 2 && inesplorati.length) {
    for (const s of inesplorati) {
      if (scelti.length >= 2) break;
      if (!scelti.includes(s)) scelti.push(s);
    }
  }

  const parti: string[] = [];
  if (daRipassare > 0) parti.push(`${daRipassare} ${daRipassare === 1 ? "domanda" : "domande"} da ripassare`);
  for (const s of scelti) {
    parti.push(
      s.accuratezza === null || s.risposte < 5
        ? `${s.argomento.breve} (ancora da esplorare)`
        : `${s.argomento.breve} (${Math.round((s.accuratezza ?? 0) * 100)}% corrette)`,
    );
  }

  if (!parti.length) {
    return {
      titolo: "Simulazione d'esame",
      dettaglio: "Sei in buona forma su tutti gli argomenti: mettiti alla prova con una simulazione a tempo.",
      argomenti: [],
      ripassi: 0,
    };
  }
  const titolo = daRipassare > 0 ? "Inizia dai ripassi" : deboli.length ? "Rinforza i punti deboli" : "Esplora nuovi argomenti";
  return { titolo, dettaglio: parti.join(" · "), argomenti: scelti.map((s) => s.argomento.id), ripassi: daRipassare };
}
