"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { TrendChart } from "@/components/TrendChart";
import { Button, Caricamento, Card, PageHeader, Segmented, Stat, cx } from "@/components/ui";
import { useIndice } from "@/lib/data";
import { fmtDurata } from "@/lib/date";
import { useHydrated, useProgress } from "@/lib/progress";
import { avviaSessione, scegliAllenamento } from "@/lib/session";
import { pct, riepilogo, statPerArgomento, trend } from "@/lib/stats";

export default function Statistiche() {
  const { indice } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  const router = useRouter();
  const [giorni, setGiorni] = useState(30);

  const dati = useMemo(() => {
    if (!indice) return null;
    return { stat: statPerArgomento(indice.argomenti, indice.meta, p), r: riepilogo(indice.meta, p), punti: trend(p, giorni) };
  }, [indice, p, giorni]);

  if (!indice || !dati || !hyd) return <Caricamento />;
  const { stat, r, punti } = dati;
  const totale = indice.meta.length;
  const deboli = stat
    .filter((s) => s.risposte >= 5)
    .sort((a, b) => a.stima - b.stima)
    .slice(0, 3);
  const conDomande = stat.filter((s) => s.totale > 0);

  const allenaSu = (argomento: string) => {
    const cand = indice.meta.filter((m) => m.a === argomento);
    const breve = indice.argomenti.find((a) => a.id === argomento)?.breve ?? argomento;
    avviaSessione({ modalita: "allenamento", titolo: `Allenamento · ${breve}`, ids: scegliAllenamento(cand, 20, p), mescola: p.impostazioni.mescolaOpzioni });
    router.push("/sessione/");
  };

  return (
    <div className="anim-in">
      <PageHeader titolo="Statistiche" sottotitolo="Come stai andando, argomento per argomento." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Risposte corrette" value={pct(r.accuratezza)} hint={`${r.corrette} su ${r.risposte}`} tone="accent" />
        <Stat label="Tempo medio" value={r.msMedio ? fmtDurata(r.msMedio) : "—"} hint="per domanda" />
        <Stat label="Giorni consecutivi" value={r.serie} hint={`record ${r.serieRecord} · ${r.giorniStudio} giorni totali`} />
        <Stat label="Da ripassare" value={r.daRipassare} hint={`${r.inRipasso} nel ripasso`} tone={r.daRipassare ? "ko" : undefined} />
      </div>

      <Card className="mt-5 p-5">
        <h2 className="font-semibold">Copertura del database</h2>
        <p className="text-[0.85rem] text-muted">{totale} domande in totale</p>
        <Copertura mai={r.maiViste} viste={r.viste} padr={r.padroneggiate} />
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Percentuale di corrette nel tempo</h2>
            <div className="w-44">
              <Segmented
                label="Periodo"
                value={giorni}
                onChange={setGiorni}
                options={[
                  { value: 14, label: "14g" },
                  { value: 30, label: "30g" },
                  { value: 90, label: "90g" },
                ]}
              />
            </div>
          </div>
          {r.risposte ? <TrendChart punti={punti} tipo="accuratezza" /> : <p className="py-10 text-center text-muted">Nessun dato ancora.</p>}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Domande al giorno</h2>
          {r.risposte ? <TrendChart punti={punti} tipo="volume" /> : <p className="py-10 text-center text-muted">Nessun dato ancora.</p>}
        </Card>
      </div>

      {deboli.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 font-serif text-xl font-semibold">Argomenti più deboli</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {deboli.map((s) => (
              <Card key={s.argomento.id} className="flex flex-col p-4">
                <p className="font-semibold">{s.argomento.breve}</p>
                <p className="tnum mt-1 text-[1.6rem] font-semibold text-ko">{pct(s.accuratezza)}</p>
                <p className="text-[0.82rem] text-muted">
                  {s.corrette}/{s.risposte} corrette · {s.msMedio ? fmtDurata(s.msMedio) : "—"} a domanda
                </p>
                <Button variant="secondary" className="mt-3" onClick={() => allenaSu(s.argomento.id)}>
                  Allenati <IconArrowRight size={18} />
                </Button>
              </Card>
            ))}
          </div>
        </>
      )}

      <h2 className="mb-3 mt-8 font-serif text-xl font-semibold">Per argomento</h2>
      <Card className="overflow-x-auto">
        <table className="tnum w-full min-w-[40rem] text-left text-[0.9rem]">
          <thead className="text-[0.75rem] uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-3 font-semibold">Argomento</th>
              <th className="px-3 py-3 font-semibold">Corrette</th>
              <th className="px-3 py-3 font-semibold">Risposte</th>
              <th className="px-3 py-3 font-semibold">Tempo medio</th>
              <th className="w-[34%] px-4 py-3 font-semibold">Mai viste · viste · padroneggiate</th>
            </tr>
          </thead>
          <tbody>
            {conDomande.map((s) => (
              <tr key={s.argomento.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <button type="button" className="text-left font-medium hover:text-accent hover:underline" onClick={() => allenaSu(s.argomento.id)}>
                    {s.argomento.breve}
                  </button>
                </td>
                <td
                  className={cx(
                    "px-3 py-3 font-semibold",
                    s.accuratezza === null ? "text-muted" : s.accuratezza >= 0.7 ? "text-ok" : s.accuratezza < 0.5 ? "text-ko" : "",
                  )}
                >
                  {pct(s.accuratezza)}
                </td>
                <td className="px-3 py-3">{s.risposte}</td>
                <td className="px-3 py-3">{s.msMedio ? fmtDurata(s.msMedio) : "—"}</td>
                <td className="px-4 py-3">
                  <Copertura mai={s.maiViste} viste={s.viste} padr={s.padroneggiate} compatta />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-3 text-[0.8rem] text-muted">
        Una domanda è <strong>padroneggiata</strong> quando l&apos;hai risolta correttamente almeno 2 volte di fila e, se l&apos;avevi sbagliata, è risalita almeno alla
        scatola 4 del ripasso.
      </p>
    </div>
  );
}

function Copertura({ mai, viste, padr, compatta }: { mai: number; viste: number; padr: number; compatta?: boolean }) {
  const tot = Math.max(1, mai + viste + padr);
  const seg = [
    { n: padr, label: "padroneggiate", cls: "bg-ok" },
    { n: viste, label: "viste", cls: "bg-accent" },
    { n: mai, label: "mai viste", cls: "bg-line-strong" },
  ];
  return (
    <div className={compatta ? "" : "mt-3"}>
      <div className={cx("flex gap-[2px] overflow-hidden rounded-full", compatta ? "h-2" : "h-3")} role="img" aria-label={`${padr} padroneggiate, ${viste} viste, ${mai} mai viste`}>
        {seg.map((s) =>
          s.n ? <div key={s.label} className={cx("h-full first:rounded-l-full last:rounded-r-full", s.cls)} style={{ width: `${(s.n / tot) * 100}%` }} title={`${s.n} ${s.label}`} /> : null,
        )}
      </div>
      <div className={cx("mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-muted", compatta ? "text-[0.72rem]" : "text-[0.82rem]")}>
        {seg.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cx("size-2.5 rounded-sm", s.cls)} />
            <span className="tnum font-semibold text-ink-2">{s.n}</span> {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
