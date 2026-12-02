"use client";
import { TIPO_LABEL, type Argomento, type Domanda, type Lettera } from "@/lib/schema";
import { cx } from "./ui";
import { IconBook, IconCheck, IconX } from "./icons";

export const LETTERE_VIS = ["A", "B", "C", "D", "E"] as const;

export function Testo({ testo, className }: { testo: string; className?: string }) {
  const par = testo.split(/\n{2,}/);
  return (
    <div className={className}>
      {par.map((p, i) => (
        <p key={i} className={i ? "mt-3" : ""}>
          {p.split("\n").map((r, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {r}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

export function Difficolta({ d }: { d: 2 | 3 }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={d === 3 ? "Difficoltà alta" : "Difficoltà medio-alta"}>
      <span className="sr-only">{d === 3 ? "Difficoltà alta" : "Difficoltà medio-alta"}</span>
      {[1, 2, 3].map((i) => (
        <span key={i} aria-hidden className={cx("h-2.5 w-1.5 rounded-full", i <= d ? "bg-accent-2" : "bg-line-strong")} />
      ))}
    </span>
  );
}

export function MetaRiga({ domanda, argomento, extra }: { domanda: Domanda; argomento?: Argomento; extra?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.8rem] text-muted">
      {argomento && <span className="font-semibold text-accent">{argomento.breve}</span>}
      <span>{domanda.sottoargomento}</span>
      <span className="rounded-md bg-surface-2 px-1.5 py-0.5">{TIPO_LABEL[domanda.tipo]}</span>
      <Difficolta d={domanda.difficolta} />
      {domanda.fonte && <span className="rounded-md bg-warn-soft px-1.5 py-0.5 font-semibold text-warn">{domanda.fonte}</span>}
      {extra}
    </div>
  );
}

type Props = {
  domanda: Domanda;
  ordine: Lettera[];
  scelta?: Lettera;
  /** mostra giusto/sbagliato sulla risposta data (allenamento/ripasso) */
  mostraEsito: boolean;
  /** mostra risposta corretta e spiegazioni delle opzioni */
  soluzione: boolean;
  bloccata: boolean;
  onScegli: (l: Lettera) => void;
};

export function Opzioni({ domanda, ordine, scelta, mostraEsito, soluzione, bloccata, onScegli }: Props) {
  const byId = new Map(domanda.opzioni.map((o) => [o.id, o]));
  return (
    <ol className="mt-5 flex flex-col gap-2.5" aria-label="Opzioni di risposta">
      {ordine.map((id, i) => {
        const o = byId.get(id)!;
        const selezionata = scelta === id;
        const giusta = id === domanda.corretta;
        const esitoSel = mostraEsito && selezionata;
        const evidenziaGiusta = soluzione && giusta;
        const stato = esitoSel ? (giusta ? "ok" : "ko") : evidenziaGiusta ? "ok" : selezionata ? "sel" : "idle";
        return (
          <li key={id}>
            <button
              type="button"
              disabled={bloccata}
              aria-pressed={selezionata}
              onClick={() => onScegli(id)}
              className={cx(
                "group flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition-[background-color,border-color,box-shadow] duration-150 md:px-4 md:py-3.5",
                "min-h-14 disabled:cursor-default",
                stato === "idle" && "border-line bg-surface hover:border-line-strong hover:bg-surface-2/60",
                stato === "sel" && "border-accent bg-accent-soft ring-1 ring-accent",
                stato === "ok" && "border-ok bg-ok-soft ring-1 ring-ok",
                stato === "ko" && "border-ko bg-ko-soft ring-1 ring-ko",
                esitoSel && (giusta ? "anim-pop" : "anim-shake"),
                soluzione && !giusta && !selezionata && "opacity-80",
              )}
            >
              <span
                aria-hidden
                className={cx(
                  "tnum mt-px grid size-8 shrink-0 place-items-center rounded-xl border text-[0.9rem] font-bold",
                  stato === "idle" && "border-line-strong text-ink-2 group-hover:border-ink-2",
                  stato === "sel" && "border-accent bg-accent text-accent-ink",
                  stato === "ok" && "border-ok bg-ok text-white dark:text-black",
                  stato === "ko" && "border-ko bg-ko text-white dark:text-black",
                )}
              >
                {stato === "ok" ? <IconCheck size={17} /> : stato === "ko" ? <IconX size={17} /> : LETTERE_VIS[i]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="sr-only">Opzione {LETTERE_VIS[i]}: </span>
                <span className="prose-q block text-ink">{o.testo}</span>
                {(esitoSel || evidenziaGiusta) && (
                  <span className={cx("mt-1 block text-[0.8rem] font-semibold", stato === "ok" ? "text-ok" : "text-ko")}>
                    {esitoSel ? (giusta ? "La tua risposta · corretta" : "La tua risposta · sbagliata") : "Risposta corretta"}
                  </span>
                )}
                {soluzione && !mostraEsito && selezionata && !giusta && (
                  <span className="mt-1 block text-[0.8rem] font-semibold text-ko">La tua risposta · sbagliata</span>
                )}
                {soluzione && (
                  <span className={cx("mt-2 block border-t pt-2 text-[0.9rem] leading-relaxed text-ink-2", giusta ? "border-ok/30" : "border-line")}>
                    {o.spiegazione}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function PannelloSoluzione({ domanda }: { domanda: Domanda }) {
  return (
    <section aria-label="Soluzione" className="anim-in rounded-2xl border border-line bg-surface p-4 shadow-card md:p-5">
      <h3 className="flex items-center gap-2 font-serif text-lg font-semibold">
        <IconBook size={19} className="text-accent" /> Spiegazione
      </h3>
      <Testo testo={domanda.spiegazione} className="mt-2 text-[0.98rem] leading-relaxed text-ink-2" />
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-[0.85rem] text-muted">
        <span>Fonte: slide del corso,</span>
        {domanda.pagine.map((p) => (
          <a
            key={p}
            href={`/materiale/biochimica-generale.pdf#page=${p}`}
            target="_blank"
            rel="noopener"
            className="tnum inline-flex min-h-8 items-center rounded-lg bg-surface-2 px-2 font-semibold text-accent underline-offset-2 hover:underline"
          >
            p. {p}
          </a>
        ))}
      </div>
    </section>
  );
}
