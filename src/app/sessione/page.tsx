"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlagButtons } from "@/components/FlagButtons";
import { IconArrowLeft, IconArrowRight, IconClose, IconFlag, IconGrid, IconKeyboard } from "@/components/icons";
import { MetaRiga, Opzioni, PannelloSoluzione, Testo } from "@/components/QuestionCard";
import { Risultati } from "@/components/Risultati";
import { Button, ButtonLink, Caricamento, Kbd, cx } from "@/components/ui";
import { caricaDomande, mappaArgomenti, useIndice } from "@/lib/data";
import { fmtTimer } from "@/lib/date";
import { registraEsame, registraRisposte, toggleFlag, useHydrated } from "@/lib/progress";
import { aggiornaSessione, ordineOpzioni, salvaSessione, useSessione, type Sessione } from "@/lib/session";
import type { Domanda, Lettera } from "@/lib/schema";

export default function PaginaSessione() {
  const s = useSessione();
  const hyd = useHydrated();
  const [domande, setDomande] = useState<Domanda[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const idSessione = s?.id;
  const ids = s?.ids;

  useEffect(() => {
    if (!ids) return;
    setDomande(null);
    caricaDomande(ids).then(setDomande, (e: Error) => setErrore(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idSessione]);

  if (!hyd) return <Caricamento />;
  if (!s)
    return (
      <div className="pt-safe mx-auto max-w-md px-6 py-20 text-center">
        <p className="font-serif text-2xl font-semibold">Nessuna sessione in corso</p>
        <p className="mt-2 text-muted">Scegli come vuoi allenarti.</p>
        <div className="mt-6 flex flex-col gap-2">
          <ButtonLink href="/allenamento/">Allenamento</ButtonLink>
          <ButtonLink href="/esame/" variant="secondary">
            Simulazione d&apos;esame
          </ButtonLink>
          <ButtonLink href="/" variant="ghost">
            Torna a Oggi
          </ButtonLink>
        </div>
      </div>
    );
  if (errore) return <p className="p-8 text-center text-ko">{errore}</p>;
  if (!domande) return <Caricamento testo="Preparo le domande…" />;
  if (!domande.length)
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <p className="font-serif text-xl font-semibold">Le domande di questa sessione non sono più disponibili.</p>
        <Button className="mt-6" onClick={() => salvaSessione(null)}>
          Chiudi sessione
        </Button>
      </div>
    );
  if (s.conclusa) return <Risultati s={s} domande={domande} />;
  return s.modalita === "esame" ? <Esame s={s} domande={domande} /> : <Allenamento s={s} domande={domande} />;
}

// ------------------------------------------------------------------ barra superiore

function BarraSessione({ s, totale, fatte, destra }: { s: Sessione; totale: number; fatte: number; destra?: React.ReactNode }) {
  const router = useRouter();
  const esci = () => {
    const msg =
      s.modalita === "esame"
        ? "Abbandonare la simulazione? Le risposte non verranno conteggiate."
        : "Interrompere la sessione? Le risposte già date restano salvate nelle statistiche.";
    if (window.confirm(msg)) {
      salvaSessione(null);
      router.push("/");
    }
  };
  return (
    <header className="pt-safe pl-safe pr-safe sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 md:px-6">
        <button type="button" onClick={esci} aria-label="Esci dalla sessione" className="grid size-11 shrink-0 place-items-center rounded-xl text-ink-2 hover:bg-surface-2">
          <IconClose size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[0.9rem] font-semibold">{s.titolo}</span>
            <span className="tnum shrink-0 text-[0.85rem] text-muted">
              {Math.min(fatte + 1, totale)} / {totale}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={totale} aria-valuenow={fatte} aria-label="Avanzamento">
            <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(fatte / totale) * 100}%` }} />
          </div>
        </div>
        {destra}
      </div>
    </header>
  );
}

function useScorciatoie(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      ref.current(e);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
}

function letteraDaTasto(key: string): number {
  const k = key.toLowerCase();
  if (k >= "1" && k <= "5") return Number(k) - 1;
  const i = ["a", "b", "c", "d", "e"].indexOf(k);
  return i;
}

function SuggerimentiTastiera({ esame }: { esame?: boolean }) {
  return (
    <div className="hidden items-start gap-2 text-[0.8rem] leading-relaxed text-muted lg:flex">
      <IconKeyboard size={18} className="mt-0.5 shrink-0" />
      <p>
        <Kbd>1</Kbd>–<Kbd>5</Kbd> rispondi · <Kbd>Invio</Kbd> {esame ? "domanda successiva" : "avanti"}
        {!esame && (
          <>
            {" "}
            · <Kbd>S</Kbd> soluzione
          </>
        )}
        {esame && (
          <>
            {" "}
            · <Kbd>←</Kbd> <Kbd>→</Kbd> naviga · <Kbd>M</Kbd> segna
          </>
        )}{" "}
        · <Kbd>F</Kbd> preferita · <Kbd>R</Kbd> da rivedere
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ allenamento / ripasso

function Allenamento({ s, domande }: { s: Sessione; domande: Domanda[] }) {
  const { indice } = useIndice();
  const argomenti = useMemo(() => (indice ? mappaArgomenti(indice) : new Map()), [indice]);
  const i = Math.min(s.indice, domande.length - 1);
  const d = domande[i];
  const r = s.risposte[d.id];
  const [soluzione, setSoluzione] = useState(false);
  const inizio = useRef(Date.now());
  const top = useRef<HTMLDivElement>(null);
  const ordine = useMemo(() => ordineOpzioni(d, s.id, s.mescola), [d, s.id, s.mescola]);
  const corrette = domande.filter((x) => s.risposte[x.id]?.corretta).length;
  const sbagliate = Object.keys(s.risposte).length - corrette;

  useEffect(() => {
    inizio.current = Date.now();
    setSoluzione(false);
  }, [d.id]);

  const scegli = useCallback(
    (l: Lettera) => {
      if (s.risposte[d.id]) return;
      const corretta = l === d.corretta;
      const ms = Date.now() - inizio.current;
      aggiornaSessione((x) => ({ ...x, risposte: { ...x.risposte, [d.id]: { scelta: l, corretta, ms } } }));
      registraRisposte([{ id: d.id, argomento: d.argomento, corretta, ms }]);
    },
    [d, s.risposte],
  );

  const avanti = useCallback(() => {
    if (!s.risposte[d.id]) return;
    if (i + 1 >= domande.length) aggiornaSessione((x) => ({ ...x, conclusa: true, fine: Date.now() }));
    else aggiornaSessione((x) => ({ ...x, indice: i + 1 }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [d.id, i, domande.length, s.risposte]);

  useScorciatoie((e) => {
    const li = letteraDaTasto(e.key);
    if (li >= 0 && !r) {
      e.preventDefault();
      scegli(ordine[li]);
    } else if (e.key === "Enter" && r) {
      e.preventDefault();
      avanti();
    } else if ((e.key === "s" || e.key === "S") && r && !r.corretta) {
      setSoluzione((x) => !x);
    } else if (e.key === "f" || e.key === "F") {
      toggleFlag(d.id, "fav");
    } else if (e.key === "r" || e.key === "R") {
      toggleFlag(d.id, "rev");
    }
  });

  const ultima = i + 1 >= domande.length;

  return (
    <div className="min-h-dvh">
      <BarraSessione
        s={s}
        totale={domande.length}
        fatte={Object.keys(s.risposte).length}
        destra={
          <div className="tnum hidden shrink-0 items-center gap-3 text-[0.85rem] font-semibold sm:flex">
            <span className="text-ok" title="Corrette">
              ✓ {corrette}
            </span>
            <span className="text-ko" title="Sbagliate">
              ✗ {sbagliate}
            </span>
          </div>
        }
      />
      <div ref={top} className="px-safe mx-auto grid max-w-6xl gap-6 pb-40 pt-5 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8 lg:pb-16 lg:pt-8">
        <article key={d.id} className="anim-in min-w-0" aria-labelledby={`q-${d.id}`}>
          <MetaRiga domanda={d} argomento={argomenti.get(d.argomento)} />
          <h2 id={`q-${d.id}`} className="prose-q mt-3 font-medium text-ink">
            <span className="sr-only">Domanda {i + 1}: </span>
            <Testo testo={d.testo} />
          </h2>
          <Opzioni domanda={d} ordine={ordine} scelta={r?.scelta} mostraEsito={!!r} soluzione={soluzione} bloccata={!!r} onScegli={scegli} />
          {soluzione && (
            <div className="mt-5 lg:hidden">
              <PannelloSoluzione domanda={d} />
            </div>
          )}
        </article>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <div aria-live="polite" className="min-h-0">
            {r && (
              <div
                className={cx(
                  "anim-in flex items-center gap-3 rounded-2xl border p-4",
                  r.corretta ? "border-ok/40 bg-ok-soft text-ok" : "border-ko/40 bg-ko-soft text-ko",
                )}
              >
                <span className={cx("grid size-10 place-items-center rounded-full text-white dark:text-black", r.corretta ? "bg-ok" : "bg-ko")} aria-hidden>
                  {r.corretta ? "✓" : "✗"}
                </span>
                <div>
                  <p className="font-semibold">{r.corretta ? "Risposta corretta" : "Risposta sbagliata"}</p>
                  <p className="text-[0.85rem] text-ink-2">
                    {r.corretta ? "Ottimo, continua così." : "La domanda è stata aggiunta al ripasso."}
                  </p>
                </div>
              </div>
            )}
          </div>
          {soluzione && (
            <div className="hidden lg:block">
              <PannelloSoluzione domanda={d} />
            </div>
          )}
          <div className="hidden flex-col gap-3 lg:flex">
            {r && !r.corretta && !soluzione && (
              <Button variant="secondary" onClick={() => setSoluzione(true)}>
                Mostra soluzione
              </Button>
            )}
            <Button onClick={avanti} disabled={!r}>
              {ultima ? "Vedi risultati" : "Avanti"} <IconArrowRight size={18} />
            </Button>
            <FlagButtons id={d.id} />
            <SuggerimentiTastiera />
          </div>
        </aside>
      </div>

      {/* azioni mobile/iPad verticale */}
      <div className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2.5">
          <FlagButtons id={d.id} compatto />
          <div className="flex flex-1 justify-end gap-2">
            {r && !r.corretta && !soluzione && (
              <Button variant="secondary" onClick={() => setSoluzione(true)} className="px-3">
                Soluzione
              </Button>
            )}
            <Button onClick={avanti} disabled={!r} className="min-w-28">
              {ultima ? "Risultati" : "Avanti"} <IconArrowRight size={18} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ simulazione d'esame

function Esame({ s, domande }: { s: Sessione; domande: Domanda[] }) {
  const { indice } = useIndice();
  const argomenti = useMemo(() => (indice ? mappaArgomenti(indice) : new Map()), [indice]);
  const i = Math.min(s.indice, domande.length - 1);
  const d = domande[i];
  const r = s.risposte[d.id];
  const ordine = useMemo(() => ordineOpzioni(d, s.id, s.mescola), [d, s.id, s.mescola]);
  const [mappa, setMappa] = useState(false);
  const [ora, setOra] = useState(Date.now());
  const ingresso = useRef(Date.now());
  const tempi = useRef<Record<string, number>>({});
  const consegnata = useRef(false);

  const limite = s.limiteSec ?? 0;
  const restanti = limite ? limite - (ora - s.creata) / 1000 : Infinity;
  const date = domande.filter((x) => s.risposte[x.id]).length;

  // accumula il tempo passato su ogni domanda
  const accumula = useCallback(() => {
    const t = Date.now();
    tempi.current[d.id] = (tempi.current[d.id] ?? 0) + (t - ingresso.current);
    ingresso.current = t;
  }, [d.id]);

  const vai = useCallback(
    (j: number) => {
      if (j < 0 || j >= domande.length) return;
      accumula();
      aggiornaSessione((x) => ({ ...x, indice: j }));
      setMappa(false);
      window.scrollTo({ top: 0 });
    },
    [accumula, domande.length],
  );

  const consegna = useCallback(
    (auto = false) => {
      if (consegnata.current) return;
      const mancanti = domande.length - domande.filter((x) => s.risposte[x.id]).length;
      if (!auto && !window.confirm(mancanti ? `Hai ancora ${mancanti} ${mancanti === 1 ? "domanda" : "domande"} senza risposta. Consegnare comunque?` : "Consegnare la simulazione?")) return;
      consegnata.current = true;
      accumula();
      const fine = Date.now();
      const risposte = { ...s.risposte };
      for (const id of Object.keys(risposte)) risposte[id] = { ...risposte[id], ms: tempi.current[id] ?? risposte[id].ms };
      registraRisposte(
        domande.filter((x) => risposte[x.id]).map((x) => ({ id: x.id, argomento: x.argomento, corretta: risposte[x.id].corretta, ms: risposte[x.id].ms })),
      );
      registraEsame({
        ts: fine,
        n: domande.length,
        corrette: domande.filter((x) => risposte[x.id]?.corretta).length,
        durataMs: fine - s.creata,
        limiteSec: limite,
      });
      aggiornaSessione((x) => ({ ...x, risposte, conclusa: true, fine }));
      window.scrollTo({ top: 0 });
    },
    [accumula, domande, limite, s.creata, s.risposte],
  );

  useEffect(() => {
    const t = setInterval(() => setOra(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (limite && restanti <= 0) consegna(true);
  }, [restanti, limite, consegna]);

  const scegli = (l: Lettera) => {
    const prev = s.risposte[d.id];
    aggiornaSessione((x) => {
      const risposte = { ...x.risposte };
      if (prev?.scelta === l) delete risposte[d.id];
      else risposte[d.id] = { scelta: l, corretta: l === d.corretta, ms: prev?.ms ?? 0 };
      return { ...x, risposte };
    });
  };
  const segna = () => aggiornaSessione((x) => ({ ...x, segnate: x.segnate.includes(d.id) ? x.segnate.filter((y) => y !== d.id) : [...x.segnate, d.id] }));

  useScorciatoie((e) => {
    const li = letteraDaTasto(e.key);
    if (li >= 0) {
      e.preventDefault();
      scegli(ordine[li]);
    } else if (e.key === "Enter" || e.key === "ArrowRight") {
      e.preventDefault();
      if (i + 1 < domande.length) vai(i + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      vai(i - 1);
    } else if (e.key === "m" || e.key === "M") segna();
    else if (e.key === "f" || e.key === "F") toggleFlag(d.id, "fav");
    else if (e.key === "r" || e.key === "R") toggleFlag(d.id, "rev");
  });

  const critico = limite && restanti < 120;
  const segnata = s.segnate.includes(d.id);

  const griglia = (
    <div>
      <div className="mb-2 flex items-center justify-between text-[0.85rem]">
        <span className="font-semibold">Mappa domande</span>
        <span className="tnum text-muted">
          {date}/{domande.length} risposte
        </span>
      </div>
      <ol className="grid grid-cols-7 gap-1.5">
        {domande.map((x, j) => {
          const risp = !!s.risposte[x.id];
          const seg = s.segnate.includes(x.id);
          return (
            <li key={x.id}>
              <button
                type="button"
                onClick={() => vai(j)}
                aria-current={j === i ? "step" : undefined}
                aria-label={`Domanda ${j + 1}${risp ? ", risposta data" : ", senza risposta"}${seg ? ", segnata" : ""}`}
                className={cx(
                  "tnum relative grid aspect-square w-full min-h-10 place-items-center rounded-lg border text-[0.85rem] font-semibold",
                  risp ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink-2",
                  j === i && "ring-2 ring-accent-2 ring-offset-2 ring-offset-bg",
                )}
              >
                {j + 1}
                {seg && <span aria-hidden className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-bg bg-accent-2" />}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 flex items-center gap-3 text-[0.75rem] text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="size-2.5 rounded-sm bg-accent" /> risposta data
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-accent-2" /> segnata
        </span>
      </p>
    </div>
  );

  return (
    <div className="min-h-dvh">
      <BarraSessione
        s={s}
        totale={domande.length}
        fatte={i}
        destra={
          limite ? (
            <div
              role="timer"
              aria-label="Tempo rimanente"
              className={cx("tnum shrink-0 rounded-lg px-2.5 py-1 text-[0.95rem] font-bold", critico ? "bg-ko-soft text-ko" : "bg-surface-2 text-ink")}
            >
              {fmtTimer(restanti)}
            </div>
          ) : null
        }
      />
      <div className="px-safe mx-auto grid max-w-6xl gap-6 pb-40 pt-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8 lg:pb-16 lg:pt-8">
        <article key={d.id} className="anim-in min-w-0">
          <div className="flex items-center justify-between gap-2">
            <MetaRiga domanda={d} argomento={argomenti.get(d.argomento)} />
          </div>
          <h2 className="prose-q mt-3 font-medium">
            <span className="tnum mr-1 font-semibold text-accent">{i + 1}.</span>
            <Testo testo={d.testo} className="inline" />
          </h2>
          <Opzioni domanda={d} ordine={ordine} scelta={r?.scelta} mostraEsito={false} soluzione={false} bloccata={false} onScegli={scegli} />
          <p className="mt-3 text-[0.8rem] text-muted">Puoi cambiare risposta fino alla consegna; tocca di nuovo un&apos;opzione per deselezionarla.</p>
        </article>
        <aside className="hidden flex-col gap-4 lg:sticky lg:top-20 lg:flex lg:self-start">
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">{griglia}</div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => vai(i - 1)} disabled={i === 0} aria-label="Domanda precedente" className="px-3">
              <IconArrowLeft size={18} />
            </Button>
            <Button variant="secondary" onClick={() => vai(i + 1)} disabled={i + 1 >= domande.length} className="flex-1">
              Successiva <IconArrowRight size={18} />
            </Button>
          </div>
          <Button variant={segnata ? "danger" : "ghost"} onClick={segna}>
            <IconFlag size={18} filled={segnata} /> {segnata ? "Segnata per dopo" : "Segna per dopo"}
          </Button>
          <Button onClick={() => consegna(false)}>Consegna</Button>
          <SuggerimentiTastiera esame />
        </aside>
      </div>

      {mappa && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMappa(false)}>
          <div
            className="pb-safe anim-in absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Mappa domande"
          >
            {griglia}
            <Button className="mt-4 w-full" onClick={() => consegna(false)}>
              Consegna la simulazione
            </Button>
          </div>
        </div>
      )}

      <div className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2.5">
          <Button variant="secondary" onClick={() => vai(i - 1)} disabled={i === 0} aria-label="Domanda precedente" className="px-3">
            <IconArrowLeft size={18} />
          </Button>
          <Button variant="secondary" onClick={() => setMappa(true)} aria-label="Mappa domande e consegna" className="px-3">
            <IconGrid size={18} />
            <span className="tnum text-[0.85rem]">
              {date}/{domande.length}
            </span>
          </Button>
          <Button variant={segnata ? "danger" : "secondary"} onClick={segna} aria-label={segnata ? "Rimuovi segno" : "Segna per dopo"} aria-pressed={segnata} className="px-3">
            <IconFlag size={18} filled={segnata} />
          </Button>
          <div className="flex-1" />
          {i + 1 < domande.length ? (
            <Button onClick={() => vai(i + 1)} className="min-w-28">
              Avanti <IconArrowRight size={18} />
            </Button>
          ) : (
            <Button onClick={() => consegna(false)} className="min-w-28">
              Consegna
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

