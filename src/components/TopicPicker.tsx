"use client";
import type { Argomento } from "@/lib/schema";
import { Chip } from "./ui";

export function TopicPicker({
  argomenti,
  conteggi,
  selezionati,
  onChange,
}: {
  argomenti: Argomento[];
  conteggi: Record<string, number>;
  selezionati: string[];
  onChange: (ids: string[]) => void;
}) {
  const conDomande = argomenti.filter((a) => (conteggi[a.id] ?? 0) > 0);
  const tutti = conDomande.length > 0 && conDomande.every((a) => selezionati.includes(a.id));
  const toggle = (id: string) => onChange(selezionati.includes(id) ? selezionati.filter((x) => x !== id) : [...selezionati, id]);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[0.85rem] text-muted">{selezionati.length ? `${selezionati.length} selezionati` : "Nessuno selezionato = tutti"}</span>
        <button
          type="button"
          className="min-h-9 rounded-lg px-2 text-[0.85rem] font-semibold text-accent hover:bg-accent-soft"
          onClick={() => onChange(tutti ? [] : conDomande.map((a) => a.id))}
        >
          {tutti ? "Deseleziona tutti" : "Seleziona tutti"}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {argomenti.map((a) => {
          const n = conteggi[a.id] ?? 0;
          return (
            <Chip key={a.id} selected={selezionati.includes(a.id)} onClick={() => n && toggle(a.id)} className={n ? "" : "opacity-45"}>
              <span className="flex-1 leading-snug">{a.titolo}</span>
              <span className="tnum text-[0.8rem] text-muted">{n}</span>
            </Chip>
          );
        })}
      </div>
    </div>
  );
}
