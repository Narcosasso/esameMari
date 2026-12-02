"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { mappaArgomenti, useIndice } from "@/lib/data";
import { fmtDurata } from "@/lib/date";
import { getProgress } from "@/lib/progress";
import { avviaSessione, ordineOpzioni, salvaSessione, type Sessione } from "@/lib/session";
import type { Domanda } from "@/lib/schema";
import { MetaRiga, Opzioni, PannelloSoluzione } from "./QuestionCard";
import { FlagButtons } from "./FlagButtons";
import { Barra, Button, Card, cx } from "./ui";
import { IconCheck, IconRepeat, IconX } from "./icons";

export function Risultati({ s, domande }: { s: Sessione; domande: Domanda[] }) {
  const router = useRouter();
  const { indice } = useIndice();
  const argomenti = indice ? mappaArgomenti(indice) : new Map();
  const [filtro, setFiltro] = useState<"tutte" | "sbagliate">("tutte");

  const n = domande.length;
  const corrette = domande.filter((d) => s.risposte[d.id]?.corretta).length;
  const risposte = domande.filter((d) => s.risposte[d.id]).length;
  const nonDate = n - risposte;
  const sbagliate = domande.filter((d) => !s.risposte[d.id]?.corretta);
  const perc = n ? corrette / n : 0;
  const durata = (s.fine ?? Date.now()) - s.creata;

  const perArg = useMemo(() => {
    const m = new Map<string, [number, number]>();
    for (const d of domande) {
      const [a, c] = m.get(d.argomento) ?? [0, 0];
      m.set(d.argomento, [a + 1, c + (s.risposte[d.id]?.corretta ? 1 : 0)]);
    }
    return [...m.entries()].sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]);
  }, [domande, s.risposte]);

  const messaggio =
    perc >= 0.9 ? "Eccellente: sei pronta." : perc >= 0.75 ? "Ottimo lavoro." : perc >= 0.6 ? "Buona base: ripassa gli errori." : "Serve ancora un po' di lavoro: riparti dagli errori.";

  const ripetiErrori = () => {
    avviaSessione({
      modalita: "allenamento",
      titolo: "Errori della sessione",
      ids: sbagliate.map((d) => d.id),
      mescola: getProgress().impostazioni.mescolaOpzioni,
    });
    window.scrollTo({ top: 0 });
  };

  const lista = filtro === "sbagliate" ? sbagliate : domande;
  const tornaA = s.modalita === "esame" ? "/esame/" : s.modalita === "ripasso" ? "/ripasso/" : "/allenamento/";

  return (
    <div className="pt-safe pb-safe px-safe mx-auto max-w-3xl">
      <p className="mt-6 text-[0.85rem] font-semibold uppercase tracking-wide text-accent md:mt-10">
        {s.modalita === "esame" ? "Simulazione d'esame" : s.modalita === "ripasso" ? "Ripasso" : "Allenamento"} · concluso
      </p>
      <h1 className="mt-1 font-serif text-[1.9rem] font-semibold leading-tight">{s.titolo}</h1>

      <Card className="anim-in mt-5 p-5 md:p-6">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <div>
            <div className="tnum font-serif text-[3.2rem] font-semibold leading-none">
              {corrette}
              <span className="text-[1.6rem] text-muted">/{n}</span>
            </div>
            <div className="mt-1 text-muted">risposte corrette</div>
          </div>
          <div className="tnum text-[1.9rem] font-semibold text-accent">{Math.round(perc * 100)}%</div>
          <div className="text-[0.95rem] text-ink-2">
            <div>Tempo: {fmtDurata(durata)}</div>
            <div>Media: {fmtDurata(n ? durata / Math.max(1, risposte) : 0)} a domanda</div>
            {nonDate > 0 && <div className="text-ko">{nonDate} senza risposta</div>}
          </div>
        </div>
        <Barra valore={perc} className="mt-5 h-2.5" tone={perc >= 0.6 ? "ok" : "ko"} />
        <p className="mt-3 font-medium">{messaggio}</p>

        {perArg.length > 1 && (
          <div className="mt-5 grid gap-2.5 border-t border-line pt-4 sm:grid-cols-2">
            {perArg.map(([a, [tot, ok]]) => (
              <div key={a}>
                <div className="flex justify-between text-[0.85rem]">
                  <span className="truncate pr-2">{argomenti.get(a)?.breve ?? a}</span>
                  <span className="tnum text-muted">
                    {ok}/{tot}
                  </span>
                </div>
                <Barra valore={ok / tot} className="mt-1" tone={ok / tot >= 0.6 ? "ok" : "ko"} />
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {sbagliate.length > 0 && (
            <Button onClick={ripetiErrori}>
              <IconRepeat size={18} /> Riprova le {sbagliate.length} sbagliate
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => {
              salvaSessione(null);
              router.push(tornaA);
            }}
          >
            Nuova sessione
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              salvaSessione(null);
              router.push("/");
            }}
          >
            Torna a Oggi
          </Button>
        </div>
        {sbagliate.length > 0 && (
          <p className="mt-3 text-[0.85rem] text-muted">
            Le domande sbagliate sono già nel <Link href="/ripasso/" className="font-semibold text-accent underline-offset-2 hover:underline">ripasso a ripetizione spaziata</Link>.
          </p>
        )}
      </Card>

      <div className="mt-8 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold">Revisione</h2>
        <div className="flex rounded-xl bg-surface-2 p-1 text-[0.85rem]">
          {(["tutte", "sbagliate"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              aria-pressed={filtro === f}
              className={cx("min-h-9 rounded-lg px-3 font-medium", filtro === f ? "bg-surface shadow-sm" : "text-muted")}
            >
              {f === "tutte" ? `Tutte (${n})` : `Sbagliate (${sbagliate.length})`}
            </button>
          ))}
        </div>
      </div>
      <ol className="mt-3 flex flex-col gap-2.5">
        {lista.map((d) => (
          <VoceRevisione key={d.id} d={d} s={s} numero={domande.indexOf(d) + 1} argomento={argomenti.get(d.argomento)} />
        ))}
      </ol>
      <div className="h-10" />
    </div>
  );
}

function VoceRevisione({ d, s, numero, argomento }: { d: Domanda; s: Sessione; numero: number; argomento?: import("@/lib/schema").Argomento }) {
  const [aperta, setAperta] = useState(false);
  const [sol, setSol] = useState(false);
  const r = s.risposte[d.id];
  const ok = !!r?.corretta;
  return (
    <li>
      <Card as="article" className="overflow-hidden">
        <button type="button" onClick={() => setAperta((a) => !a)} aria-expanded={aperta} className="flex w-full items-start gap-3 p-4 text-left">
          <span
            className={cx("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", ok ? "bg-ok-soft text-ok" : "bg-ko-soft text-ko")}
            aria-label={ok ? "corretta" : r ? "sbagliata" : "senza risposta"}
          >
            {ok ? <IconCheck size={16} /> : <IconX size={16} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="tnum text-[0.78rem] font-semibold text-muted">
              {numero}. {ok ? "Corretta" : r ? "Sbagliata" : "Senza risposta"}
            </span>
            <span className={cx("mt-0.5 block text-[0.95rem]", !aperta && "line-clamp-2")}>{d.testo}</span>
          </span>
        </button>
        {aperta && (
          <div className="border-t border-line px-4 pb-4 pt-3">
            <MetaRiga domanda={d} argomento={argomento} />
            <Opzioni
              domanda={d}
              ordine={ordineOpzioni(d, s.id, s.mescola)}
              scelta={r?.scelta}
              mostraEsito={!!r}
              soluzione={sol}
              bloccata
              onScegli={() => {}}
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              {!ok && !sol ? (
                <Button variant="secondary" onClick={() => setSol(true)}>
                  Mostra soluzione
                </Button>
              ) : (
                <span />
              )}
              <FlagButtons id={d.id} compatto />
            </div>
            {sol && (
              <div className="mt-4">
                <PannelloSoluzione domanda={d} />
              </div>
            )}
          </div>
        )}
      </Card>
    </li>
  );
}

