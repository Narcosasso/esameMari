"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FlagButtons } from "@/components/FlagButtons";
import { IconArrowRight } from "@/components/icons";
import { MetaRiga, Opzioni, PannelloSoluzione } from "@/components/QuestionCard";
import { Button, Caricamento, Card, PageHeader, Segmented, Vuoto } from "@/components/ui";
import { caricaDomande, mappaArgomenti, useIndice } from "@/lib/data";
import { useHydrated, useProgress } from "@/lib/progress";
import { avviaSessione } from "@/lib/session";
import type { Domanda } from "@/lib/schema";

export default function Salvate() {
  const { indice } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  const router = useRouter();
  const [vista, setVista] = useState<"fav" | "rev">("fav");
  const [domande, setDomande] = useState<Domanda[] | null>(null);

  const ids = useMemo(() => {
    if (!indice) return [];
    return indice.meta.filter((m) => p.cards[m.id]?.[vista]).map((m) => m.id);
  }, [indice, p, vista]);
  const chiave = ids.join(",");

  useEffect(() => {
    if (!indice) return;
    caricaDomande(chiave ? chiave.split(",") : []).then(setDomande);
  }, [indice, chiave]);

  if (!indice || !hyd) return <Caricamento />;
  const argomenti = mappaArgomenti(indice);

  const studia = () => {
    avviaSessione({ modalita: "allenamento", titolo: vista === "fav" ? "Preferite" : "Da rivedere", ids, mescola: p.impostazioni.mescolaOpzioni });
    router.push("/sessione/");
  };

  return (
    <div className="anim-in">
      <PageHeader titolo="Domande salvate" sottotitolo="Le domande segnate come preferite (stella) o da rivedere (bandierina)." />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="w-full max-w-sm">
          <Segmented
            label="Elenco"
            value={vista}
            onChange={setVista}
            options={[
              { value: "fav", label: "Preferite" },
              { value: "rev", label: "Da rivedere" },
            ]}
          />
        </div>
        {ids.length > 0 && (
          <Button onClick={studia}>
            Studiale ({ids.length}) <IconArrowRight size={18} />
          </Button>
        )}
      </div>
      {!domande ? (
        <Caricamento />
      ) : !domande.length ? (
        <Vuoto titolo={vista === "fav" ? "Nessuna preferita" : "Nessuna domanda da rivedere"}>
          Durante l&apos;allenamento usa {vista === "fav" ? "la stella (tasto F)" : "la bandierina (tasto R)"} per salvare una domanda qui.
        </Vuoto>
      ) : (
        <ol className="flex flex-col gap-3">
          {domande.map((d) => (
            <Voce key={d.id} d={d} argomento={argomenti.get(d.argomento)} />
          ))}
        </ol>
      )}
    </div>
  );
}

function Voce({ d, argomento }: { d: Domanda; argomento?: import("@/lib/schema").Argomento }) {
  const [aperta, setAperta] = useState(false);
  return (
    <li>
      <Card as="article" className="p-4">
        <MetaRiga domanda={d} argomento={argomento} />
        <p className="mt-2">{d.testo}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Button variant="secondary" onClick={() => setAperta((a) => !a)} aria-expanded={aperta}>
            {aperta ? "Nascondi soluzione" : "Mostra soluzione"}
          </Button>
          <FlagButtons id={d.id} compatto />
        </div>
        {aperta && (
          <>
            <Opzioni domanda={d} ordine={d.opzioni.map((o) => o.id)} mostraEsito={false} soluzione bloccata onScegli={() => {}} />
            <div className="mt-4">
              <PannelloSoluzione domanda={d} />
            </div>
          </>
        )}
      </Card>
    </li>
  );
}
