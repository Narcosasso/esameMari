"use client";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { IconArrowRight } from "@/components/icons";
import { Button, Caricamento, Card, PageHeader, Vuoto, cx } from "@/components/ui";
import { useIndice } from "@/lib/data";
import { INTERVALLI_GIORNI } from "@/lib/leitner";
import { useHydrated, useProgress } from "@/lib/progress";
import { avviaSessione, scegliRipasso } from "@/lib/session";

export default function Ripasso() {
  const { indice } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  const router = useRouter();

  const dati = useMemo(() => {
    if (!indice) return null;
    const ora = Date.now();
    const scatole = [0, 0, 0, 0, 0, 0];
    let prossimo: number | null = null;
    for (const m of indice.meta) {
      const c = p.cards[m.id];
      if (!c?.box) continue;
      scatole[c.box - 1]++;
      if (c.box <= 5 && (c.due ?? 0) > ora) prossimo = prossimo === null ? c.due! : Math.min(prossimo, c.due!);
    }
    return { scatole, prossimo, dovute: scegliRipasso(indice.meta, p, 10_000) };
  }, [indice, p]);

  if (!indice || !dati || !hyd) return <Caricamento />;
  const { scatole, prossimo, dovute } = dati;
  const inRipasso = scatole.slice(0, 5).reduce((a, b) => a + b, 0);

  const inizia = (max: number) => {
    avviaSessione({ modalita: "ripasso", titolo: "Ripasso errori", ids: dovute.slice(0, max), mescola: p.impostazioni.mescolaOpzioni });
    router.push("/sessione/");
  };

  return (
    <div className="anim-in">
      <PageHeader titolo="Ripasso errori" sottotitolo="Ripetizione spaziata tipo Leitner: le domande sbagliate tornano a intervalli sempre più lunghi finché non le padroneggi." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="p-5">
          <div className="grid grid-cols-6 items-end gap-2" role="list" aria-label="Domande per scatola">
            {scatole.map((n, i) => {
              const max = Math.max(1, ...scatole);
              return (
                <div key={i} role="listitem" className="flex flex-col items-center gap-1.5">
                  <span className="tnum text-[0.9rem] font-semibold">{n}</span>
                  <div className="flex h-32 w-full items-end rounded-lg bg-surface-2">
                    <div
                      className={cx("w-full rounded-lg transition-[height] duration-500", i === 5 ? "bg-ok" : i === 0 ? "bg-ko" : "bg-accent")}
                      style={{ height: `${(n / max) * 100}%`, opacity: i === 5 ? 1 : 0.55 + i * 0.1 }}
                    />
                  </div>
                  <span className="text-center text-[0.72rem] leading-tight text-muted">
                    {i === 5 ? (
                      "Imparate"
                    ) : (
                      <>
                        Scatola {i + 1}
                        <br />
                        ogni {INTERVALLI_GIORNI[(i + 1) as 1 | 2 | 3 | 4 | 5]}g
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-5 border-t border-line pt-4 text-[0.9rem] leading-relaxed text-ink-2">
            <p>
              <strong>Come funziona:</strong> ogni errore riporta la domanda nella scatola 1 (ripassabile subito). Ogni risposta corretta al momento del ripasso la
              sposta nella scatola successiva, che torna dopo 1, 2, 4, 8 e 16 giorni. Superata la scatola 5 la domanda è considerata imparata.
            </p>
          </div>
        </Card>
        <Card className="p-5 lg:self-start">
          {dovute.length ? (
            <>
              <p className="tnum font-serif text-[2.4rem] font-semibold leading-tight text-accent-2">{dovute.length}</p>
              <p className="text-ink-2">{dovute.length === 1 ? "domanda da ripassare oggi" : "domande da ripassare oggi"}</p>
              <Button className="mt-4 w-full" onClick={() => inizia(Math.min(25, dovute.length))}>
                Ripassa {Math.min(25, dovute.length)} <IconArrowRight size={18} />
              </Button>
              {dovute.length > 25 && (
                <Button variant="secondary" className="mt-2 w-full" onClick={() => inizia(dovute.length)}>
                  Ripassale tutte ({dovute.length})
                </Button>
              )}
            </>
          ) : (
            <Vuoto titolo={inRipasso ? "Niente da ripassare oggi" : "Nessun errore da ripassare"}>
              {prossimo
                ? `Prossimo ripasso: ${new Date(prossimo).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}.`
                : "Le domande che sbagli compariranno qui."}
            </Vuoto>
          )}
        </Card>
      </div>
    </div>
  );
}
