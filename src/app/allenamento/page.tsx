"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { TopicPicker } from "@/components/TopicPicker";
import { Button, Caricamento, Card, Chip, PageHeader, Segmented } from "@/components/ui";
import { useIndice } from "@/lib/data";
import { useHydrated, useProgress } from "@/lib/progress";
import { TIPI, TIPO_LABEL, type Tipo } from "@/lib/schema";
import { avviaSessione, filtraMeta, scegliAllenamento, type Origine } from "@/lib/session";

const ORIGINI: { value: Origine; label: string; desc: string }[] = [
  { value: "tutte", label: "Tutte", desc: "priorità a quelle mai viste" },
  { value: "nuove", label: "Mai viste", desc: "solo domande nuove" },
  { value: "sbagliate", label: "Già sbagliate", desc: "almeno un errore" },
  { value: "preferite", label: "Preferite", desc: "segnate con la stella" },
  { value: "rivedere", label: "Da rivedere", desc: "segnate con la bandierina" },
  { value: "appelli", label: "Appelli reali", desc: "domande uscite all'esame" },
];

export default function Allenamento() {
  const { indice } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  const router = useRouter();
  const [argomenti, setArgomenti] = useState<string[]>([]);
  const [n, setN] = useState(20);
  const [difficolta, setDifficolta] = useState<"tutte" | 2 | 3>("tutte");
  const [origine, setOrigine] = useState<Origine>("tutte");
  const [tipi, setTipi] = useState<Tipo[]>([]);

  const conteggi = useMemo(() => {
    const c: Record<string, number> = {};
    if (!indice) return c;
    for (const m of filtraMeta(indice.meta, { argomenti: [], difficolta, origine, tipi }, p)) c[m.a] = (c[m.a] ?? 0) + 1;
    return c;
  }, [indice, difficolta, origine, tipi, p]);

  const candidati = useMemo(() => (indice ? filtraMeta(indice.meta, { argomenti, difficolta, origine, tipi }, p) : []), [indice, argomenti, difficolta, origine, tipi, p]);

  if (!indice || !hyd) return <Caricamento />;

  const quante = n === 0 ? candidati.length : Math.min(n, candidati.length);
  const titoloSessione =
    argomenti.length === 1 ? indice.argomenti.find((a) => a.id === argomenti[0])!.breve : argomenti.length ? `${argomenti.length} argomenti` : "Tutti gli argomenti";

  const inizia = () => {
    const ids = scegliAllenamento(candidati, quante, p);
    avviaSessione({ modalita: "allenamento", titolo: `Allenamento · ${titoloSessione}`, ids, mescola: p.impostazioni.mescolaOpzioni });
    router.push("/sessione/");
  };

  return (
    <div className="anim-in">
      <PageHeader titolo="Allenamento" sottotitolo="Correzione immediata dopo ogni risposta. Per le sbagliate puoi aprire la soluzione completa." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-5">
          <Card className="p-4 md:p-5">
            <h2 className="mb-3 font-semibold">Argomenti</h2>
            <TopicPicker argomenti={indice.argomenti} conteggi={conteggi} selezionati={argomenti} onChange={setArgomenti} />
          </Card>
          <Card className="flex flex-col gap-5 p-4 md:p-5">
            <div>
              <h2 className="mb-2 font-semibold">Numero di domande</h2>
              <Segmented
                label="Numero di domande"
                value={n}
                onChange={setN}
                options={[
                  { value: 10, label: "10" },
                  { value: 20, label: "20" },
                  { value: 30, label: "30" },
                  { value: 50, label: "50" },
                  { value: 0, label: "Tutte" },
                ]}
              />
            </div>
            <div>
              <h2 className="mb-2 font-semibold">Difficoltà</h2>
              <Segmented
                label="Difficoltà"
                value={difficolta}
                onChange={setDifficolta}
                options={[
                  { value: "tutte", label: "Tutte" },
                  { value: 2, label: "Medio-alta" },
                  { value: 3, label: "Alta" },
                ]}
              />
            </div>
            <div>
              <h2 className="mb-2 font-semibold">Quali domande</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {ORIGINI.map((o) => (
                  <Chip key={o.value} selected={origine === o.value} onClick={() => setOrigine(o.value)}>
                    <span className="flex flex-col">
                      <span>{o.label}</span>
                      <span className="text-[0.78rem] font-normal text-muted">{o.desc}</span>
                    </span>
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-2 font-semibold">
                Tipo di domanda <span className="font-normal text-muted">(facoltativo)</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {TIPI.map((t) => (
                  <Chip key={t} selected={tipi.includes(t)} onClick={() => setTipi(tipi.includes(t) ? tipi.filter((x) => x !== t) : [...tipi, t])}>
                    {TIPO_LABEL[t]}
                  </Chip>
                ))}
              </div>
            </div>
          </Card>
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Card className="p-5">
            <p className="text-[0.85rem] text-muted">Disponibili con questi filtri</p>
            <p className="tnum font-serif text-[2.4rem] font-semibold leading-tight">{candidati.length}</p>
            <p className="mt-1 text-[0.9rem] text-ink-2">
              La sessione avrà <strong className="tnum">{quante}</strong> {quante === 1 ? "domanda" : "domande"}.
            </p>
            <Button className="mt-4 w-full" onClick={inizia} disabled={!quante}>
              Inizia <IconArrowRight size={18} />
            </Button>
            {!candidati.length && <p className="mt-3 text-[0.85rem] text-ko">Nessuna domanda corrisponde ai filtri scelti.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
