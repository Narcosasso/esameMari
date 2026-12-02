"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { TopicPicker } from "@/components/TopicPicker";
import { Barra, Button, Caricamento, Card, PageHeader, Segmented } from "@/components/ui";
import { useIndice } from "@/lib/data";
import { fmtDurata } from "@/lib/date";
import { aggiornaImpostazioni, useHydrated, useProgress } from "@/lib/progress";
import { avviaSessione, scegliEsame } from "@/lib/session";

export default function Esame() {
  const { indice } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  const router = useRouter();
  const [argomenti, setArgomenti] = useState<string[]>([]);
  const imp = p.impostazioni;

  const conteggi = useMemo(() => {
    const c: Record<string, number> = {};
    for (const m of indice?.meta ?? []) c[m.a] = (c[m.a] ?? 0) + 1;
    return c;
  }, [indice]);

  if (!indice || !hyd) return <Caricamento />;
  const disponibili = argomenti.length ? indice.meta.filter((m) => argomenti.includes(m.a)).length : indice.meta.length;
  const n = Math.min(imp.esameDomande, disponibili);

  const inizia = () => {
    avviaSessione({
      modalita: "esame",
      titolo: "Simulazione d'esame",
      ids: scegliEsame(indice.meta, argomenti, n),
      limiteSec: imp.esameMinuti ? imp.esameMinuti * 60 : undefined,
      mescola: imp.mescolaOpzioni,
    });
    router.push("/sessione/");
  };

  const storico = [...p.esami].reverse().slice(0, 10);

  return (
    <div className="anim-in">
      <PageHeader titolo="Simulazione d'esame" sottotitolo="Domande miste a tempo, come all'appello: vedi i risultati e le soluzioni solo alla consegna." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-5 p-4 md:p-5">
            <div>
              <h2 className="mb-2 font-semibold">Numero di domande</h2>
              <Segmented
                label="Numero di domande"
                value={imp.esameDomande}
                onChange={(v) => aggiornaImpostazioni({ esameDomande: v })}
                options={[
                  { value: 21, label: "21 (appello)" },
                  { value: 30, label: "30" },
                  { value: 45, label: "45" },
                  { value: 60, label: "60" },
                ]}
              />
            </div>
            <div>
              <h2 className="mb-2 font-semibold">Tempo</h2>
              <Segmented
                label="Tempo a disposizione"
                value={imp.esameMinuti}
                onChange={(v) => aggiornaImpostazioni({ esameMinuti: v })}
                options={[
                  { value: 20, label: "20 min" },
                  { value: 30, label: "30 min" },
                  { value: 45, label: "45 min" },
                  { value: 60, label: "60 min" },
                  { value: 0, label: "Senza limite" },
                ]}
              />
            </div>
          </Card>
          <Card className="p-4 md:p-5">
            <h2 className="mb-1 font-semibold">Argomenti</h2>
            <p className="mb-3 text-[0.85rem] text-muted">Di default l&apos;esame pesca da tutti gli argomenti.</p>
            <TopicPicker argomenti={indice.argomenti} conteggi={conteggi} selezionati={argomenti} onChange={setArgomenti} />
          </Card>
        </div>
        <div className="flex flex-col gap-5 lg:sticky lg:top-8 lg:self-start">
          <Card className="p-5">
            <p className="tnum font-serif text-[2.2rem] font-semibold leading-tight">{n} domande</p>
            <p className="text-ink-2">{imp.esameMinuti ? `${imp.esameMinuti} minuti` : "senza limite di tempo"}</p>
            <ul className="mt-3 list-disc pl-5 text-[0.88rem] text-muted">
              <li>Puoi cambiare risposta e segnare domande per dopo.</li>
              <li>Allo scadere del tempo la prova viene consegnata.</li>
              <li>Le sbagliate entrano nel ripasso.</li>
            </ul>
            <Button className="mt-4 w-full" onClick={inizia} disabled={!n}>
              Inizia la simulazione <IconArrowRight size={18} />
            </Button>
          </Card>
          {storico.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-semibold">Ultime simulazioni</h2>
              <ul className="flex flex-col gap-3">
                {storico.map((e) => (
                  <li key={e.ts}>
                    <div className="flex justify-between text-[0.88rem]">
                      <span>{new Date(e.ts).toLocaleDateString("it-IT", { day: "numeric", month: "short" })}</span>
                      <span className="tnum font-semibold">
                        {e.corrette}/{e.n} <span className="font-normal text-muted">· {fmtDurata(e.durataMs)}</span>
                      </span>
                    </div>
                    <Barra valore={e.corrette / e.n} className="mt-1" tone={e.corrette / e.n >= 0.6 ? "ok" : "ko"} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
