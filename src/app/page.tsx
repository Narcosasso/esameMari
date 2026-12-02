"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { IconArrowRight, IconBulb, IconClock, IconFlame, IconRepeat, IconTarget } from "@/components/icons";
import { Barra, Button, Caricamento, Card, Stat, cx } from "@/components/ui";
import { useIndice } from "@/lib/data";
import { getProgress, useHydrated, useProgress } from "@/lib/progress";
import { avviaSessione, scegliAllenamento, scegliEsame, scegliRipasso, useSessione } from "@/lib/session";
import { pct, riepilogo, statPerArgomento } from "@/lib/stats";
import { cosaStudiareOggi } from "@/lib/suggest";

function saluto() {
  const h = new Date().getHours();
  return h < 5 ? "Buonanotte" : h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
}

export default function Oggi() {
  const { indice, errore } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  const router = useRouter();
  const sessione = useSessione();

  const dati = useMemo(() => {
    if (!indice) return null;
    const stat = statPerArgomento(indice.argomenti, indice.meta, p);
    const r = riepilogo(indice.meta, p);
    return { stat, r, sugg: cosaStudiareOggi(stat, r.daRipassare) };
  }, [indice, p]);

  if (errore) return <p className="text-ko">{errore}</p>;
  if (!indice || !dati || !hyd) return <Caricamento />;
  const { stat, r, sugg } = dati;
  const totale = indice.meta.length;
  const imp = p.impostazioni;

  const iniziaOggi = () => {
    const prog = getProgress();
    const ripasso = scegliRipasso(indice.meta, prog, 20);
    let ids = [...ripasso];
    if (sugg.argomenti.length) {
      const cand = indice.meta.filter((m) => sugg.argomenti.includes(m.a) && !ids.includes(m.id));
      ids = [...ids, ...scegliAllenamento(cand, Math.max(10, 25 - ids.length), prog)];
    }
    if (!ids.length) {
      ids = scegliEsame(indice.meta, [], imp.esameDomande);
      avviaSessione({ modalita: "esame", titolo: "Simulazione d'esame", ids, limiteSec: imp.esameMinuti * 60, mescola: imp.mescolaOpzioni });
    } else {
      avviaSessione({ modalita: ripasso.length && !sugg.argomenti.length ? "ripasso" : "allenamento", titolo: "Studio di oggi", ids, mescola: imp.mescolaOpzioni });
    }
    router.push("/sessione/");
  };

  const esame = () => {
    avviaSessione({
      modalita: "esame",
      titolo: "Simulazione d'esame",
      ids: scegliEsame(indice.meta, [], imp.esameDomande),
      limiteSec: imp.esameMinuti * 60,
      mescola: imp.mescolaOpzioni,
    });
    router.push("/sessione/");
  };

  const ordinati = [...stat].filter((s) => s.totale > 0).sort((a, b) => (a.accuratezza ?? 2) - (b.accuratezza ?? 2));

  return (
    <div className="anim-in">
      <header className="mb-6">
        <p className="text-[0.95rem] text-muted">{new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="font-serif text-[2rem] font-semibold leading-tight tracking-tight md:text-[2.4rem]">{saluto()}</h1>
      </header>

      {sessione && !sessione.conclusa && (
        <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 border-accent/40 p-4">
          <div>
            <p className="font-semibold">Hai una sessione in corso</p>
            <p className="text-[0.9rem] text-muted">
              {sessione.titolo} · {Object.keys(sessione.risposte).length}/{sessione.ids.length} risposte
            </p>
          </div>
          <Button onClick={() => router.push("/sessione/")}>
            Riprendi <IconArrowRight size={18} />
          </Button>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-5 md:p-6">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-accent-soft opacity-70" />
          <div className="relative">
            <p className="flex items-center gap-2 text-[0.8rem] font-semibold uppercase tracking-wider text-accent">
              <IconBulb size={17} /> Cosa studiare oggi
            </p>
            <h2 className="mt-2 font-serif text-[1.45rem] font-semibold leading-snug">{r.risposte === 0 ? "Inizia da qui" : sugg.titolo}</h2>
            <p className="mt-1.5 max-w-prose text-ink-2">
              {r.risposte === 0
                ? `Ci sono ${totale} domande su ${stat.filter((s) => s.totale).length} argomenti. Fai una prima sessione: l'app imparerà dove sei più debole.`
                : sugg.dettaglio}
            </p>
            <Button className="mt-5" onClick={iniziaOggi} disabled={!totale}>
              Inizia lo studio di oggi <IconArrowRight size={18} />
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Serie"
            value={
              <span className="inline-flex items-center gap-1.5">
                <IconFlame size={22} className={r.serie ? "text-accent-2" : "text-muted"} />
                {r.serie} {r.serie === 1 ? "giorno" : "giorni"}
              </span>
            }
            hint={`record ${r.serieRecord}`}
          />
          <Stat label="Corrette" value={pct(r.accuratezza)} hint={`${r.risposte} risposte`} tone="accent" />
          <Stat label="Viste" value={`${r.viste + r.padroneggiate}`} hint={`su ${totale} · ${r.padroneggiate} padroneggiate`} />
          <Stat label="Da ripassare" value={r.daRipassare} hint={r.inRipasso ? `${r.inRipasso} nel ripasso` : "nessun errore in coda"} tone={r.daRipassare ? "ko" : undefined} />
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-serif text-xl font-semibold">Modalità</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <ModeCard href="/allenamento/" icon={<IconTarget size={22} />} titolo="Allenamento" testo="Scegli argomenti, numero e difficoltà. Correzione immediata." />
        <button type="button" onClick={esame} className="text-left">
          <ModeCard
            icon={<IconClock size={22} />}
            titolo="Simulazione d'esame"
            testo={`${imp.esameDomande} domande miste in ${imp.esameMinuti} minuti, correzione alla fine.`}
          />
        </button>
        <ModeCard
          href="/ripasso/"
          icon={<IconRepeat size={22} />}
          titolo="Ripasso errori"
          testo={r.daRipassare ? `${r.daRipassare} domande in scadenza oggi.` : "Le domande sbagliate tornano a intervalli crescenti."}
          evidenza={r.daRipassare > 0}
        />
      </div>

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="font-serif text-xl font-semibold">Argomenti</h2>
        <Link href="/statistiche/" className="text-[0.9rem] font-semibold text-accent hover:underline">
          Statistiche complete
        </Link>
      </div>
      <Card className="divide-y divide-line">
        {ordinati.map((s) => {
          const viste = s.totale - s.maiViste;
          return (
            <div key={s.argomento.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]">
              <span className="truncate font-medium">{s.argomento.breve}</span>
              <span className="tnum text-right text-[0.9rem] font-semibold md:order-last">
                <span className={cx(s.accuratezza === null ? "text-muted" : s.accuratezza >= 0.7 ? "text-ok" : s.accuratezza < 0.5 ? "text-ko" : "text-ink")}>
                  {pct(s.accuratezza)}
                </span>
              </span>
              <div className="col-span-2 flex items-center gap-3 md:col-span-1">
                <Barra valore={viste / s.totale} className="flex-1" />
                <span className="tnum w-16 text-right text-[0.8rem] text-muted">
                  {viste}/{s.totale}
                </span>
              </div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

function ModeCard({ href, icon, titolo, testo, evidenza }: { href?: string; icon: React.ReactNode; titolo: string; testo: string; evidenza?: boolean }) {
  const inner = (
    <Card className={cx("h-full p-4 transition-colors hover:border-line-strong", evidenza && "border-accent-2/50")}>
      <div className="flex items-center gap-3">
        <span className={cx("grid size-10 place-items-center rounded-xl", evidenza ? "bg-accent-2/15 text-accent-2" : "bg-accent-soft text-accent")}>{icon}</span>
        <span className="font-semibold">{titolo}</span>
      </div>
      <p className="mt-2 text-[0.9rem] leading-snug text-muted">{testo}</p>
    </Card>
  );
  return href ? (
    <Link href={href} className="block">
      {inner}
    </Link>
  ) : (
    inner
  );
}
