"use client";
import { useEffect, useState } from "react";
import type { Argomento, Domanda, MetaDomanda } from "./schema";

export type DatiIndice = {
  versione: string;
  totalePagine: number;
  argomenti: Argomento[];
  file: Record<string, string>;
  meta: MetaDomanda[];
};

let indicePromise: Promise<DatiIndice> | null = null;
let indiceCache: DatiIndice | null = null;
const fileCache = new Map<string, Promise<Domanda[]>>();
const domandaCache = new Map<string, Domanda>();

export function caricaIndice(): Promise<DatiIndice> {
  if (!indicePromise) {
    indicePromise = fetch("/data/index.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error("Impossibile caricare l'indice delle domande");
        return r.json() as Promise<DatiIndice>;
      })
      .then((d) => (indiceCache = d))
      .catch((e) => {
        indicePromise = null;
        throw e;
      });
  }
  return indicePromise;
}

export function useIndice(): { indice: DatiIndice | null; errore: string | null } {
  const [indice, setIndice] = useState<DatiIndice | null>(indiceCache);
  const [errore, setErrore] = useState<string | null>(null);
  useEffect(() => {
    if (indice) return;
    caricaIndice().then(setIndice, (e: Error) => setErrore(e.message));
  }, [indice]);
  return { indice, errore };
}

function caricaArgomento(indice: DatiIndice, argomento: string): Promise<Domanda[]> {
  const path = indice.file[argomento];
  if (!path) return Promise.resolve([]);
  let p = fileCache.get(path);
  if (!p) {
    p = fetch(`/data/${path}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Impossibile caricare le domande (${argomento})`);
        return r.json() as Promise<Domanda[]>;
      })
      .then((ds) => {
        for (const d of ds) domandaCache.set(d.id, d);
        return ds;
      })
      .catch((e) => {
        fileCache.delete(path!);
        throw e;
      });
    fileCache.set(path, p);
  }
  return p;
}

/** Carica le domande complete per gli id richiesti, nell'ordine dato. */
export async function caricaDomande(ids: string[]): Promise<Domanda[]> {
  const indice = await caricaIndice();
  const metaById = new Map(indice.meta.map((m) => [m.id, m]));
  const argomenti = new Set(ids.map((id) => metaById.get(id)?.a).filter(Boolean) as string[]);
  await Promise.all([...argomenti].map((a) => caricaArgomento(indice, a)));
  return ids.map((id) => domandaCache.get(id)).filter((d): d is Domanda => !!d);
}

export function mappaArgomenti(indice: DatiIndice): Map<string, Argomento> {
  return new Map(indice.argomenti.map((a) => [a.id, a]));
}
