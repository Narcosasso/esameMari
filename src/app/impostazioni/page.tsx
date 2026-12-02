"use client";
import { useRef, useState } from "react";
import { IconDownload, IconMoon, IconSun, IconUpload } from "@/components/icons";
import { Button, Caricamento, Card, PageHeader, Segmented } from "@/components/ui";
import { useIndice } from "@/lib/data";
import { aggiornaImpostazioni, azzeraProgressi, esportaProgressi, importaProgressi, useHydrated, useProgress } from "@/lib/progress";
import type { Tema } from "@/lib/storage";

export default function Impostazioni() {
  const p = useProgress();
  const hyd = useHydrated();
  const { indice } = useIndice();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; testo: string } | null>(null);
  const [modalita, setModalita] = useState<"unisci" | "sostituisci">("unisci");
  if (!hyd) return <Caricamento />;
  const imp = p.impostazioni;

  const esporta = async () => {
    const json = esportaProgressi();
    const nome = `biochimica-progressi-${new Date().toISOString().slice(0, 10)}.json`;
    const f = new File([json], nome, { type: "application/json" });
    // Su iPhone/iPad il foglio di condivisione permette di salvare su File, AirDrop, ecc.
    if (navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f], title: "Progressi Biochimica" });
        setMsg({ ok: true, testo: "Progressi esportati." });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(f);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setMsg({ ok: true, testo: `File "${nome}" scaricato.` });
  };

  const importa = async (f: File) => {
    try {
      const { domande } = importaProgressi(await f.text(), modalita);
      setMsg({ ok: true, testo: `Importazione completata (${domande} domande con progressi).` });
    } catch (e) {
      setMsg({ ok: false, testo: (e as Error).message });
    }
  };

  return (
    <div className="anim-in max-w-3xl">
      <PageHeader titolo="Impostazioni" />

      <Card className="p-5">
        <h2 className="font-semibold">Aspetto</h2>
        <div className="mt-3 max-w-md">
          <Segmented<Tema>
            label="Tema"
            value={imp.tema}
            onChange={(tema) => aggiornaImpostazioni({ tema })}
            options={[
              { value: "system", label: "Automatico" },
              { value: "light", label: "Chiaro" },
              { value: "dark", label: "Scuro" },
            ]}
          />
        </div>
        <p className="mt-2 flex items-center gap-2 text-[0.85rem] text-muted">
          <IconSun size={16} /> / <IconMoon size={16} /> &quot;Automatico&quot; segue le impostazioni del dispositivo.
        </p>
        <label className="mt-5 flex min-h-11 cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block font-medium">Mescola l&apos;ordine delle opzioni</span>
            <span className="block text-[0.85rem] text-muted">Evita di memorizzare la posizione della risposta invece del contenuto.</span>
          </span>
          <input
            type="checkbox"
            className="size-6 shrink-0 accent-[var(--accent)]"
            checked={imp.mescolaOpzioni}
            onChange={(e) => aggiornaImpostazioni({ mescolaOpzioni: e.target.checked })}
          />
        </label>
      </Card>

      <Card className="mt-5 p-5">
        <h2 className="font-semibold">Sposta i progressi tra dispositivi</h2>
        <p className="mt-1 text-[0.9rem] text-ink-2">
          I progressi sono salvati solo su questo dispositivo. Per passarli da iPhone a iPad o PC: esporta qui, invia il file (AirDrop, mail, File) e importalo
          sull&apos;altro dispositivo.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={esporta}>
            <IconDownload size={18} /> Esporta progressi
          </Button>
          <Button variant="secondary" onClick={() => file.current?.click()}>
            <IconUpload size={18} /> Importa…
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importa(f);
              e.target.value = "";
            }}
          />
        </div>
        <div className="mt-4 max-w-md">
          <p className="mb-1.5 text-[0.85rem] font-medium">All&apos;importazione</p>
          <Segmented
            label="Modalità di importazione"
            value={modalita}
            onChange={setModalita}
            options={[
              { value: "unisci", label: "Unisci (consigliato)" },
              { value: "sostituisci", label: "Sostituisci tutto" },
            ]}
          />
        </div>
        {msg && (
          <p role="status" className={`mt-3 text-[0.9rem] font-medium ${msg.ok ? "text-ok" : "text-ko"}`}>
            {msg.ok ? "✓ " : "✗ "}
            {msg.testo}
          </p>
        )}
      </Card>

      <Card className="mt-5 p-5">
        <h2 className="font-semibold">Azzera progressi</h2>
        <p className="mt-1 text-[0.9rem] text-ink-2">Cancella statistiche, ripasso, preferite e cronologia degli esami su questo dispositivo.</p>
        <Button
          variant="danger"
          className="mt-3"
          onClick={() => {
            if (window.confirm("Cancellare tutti i progressi? Conviene esportarli prima.")) {
              azzeraProgressi();
              setMsg({ ok: true, testo: "Progressi azzerati." });
            }
          }}
        >
          Azzera tutto
        </Button>
      </Card>

      <p className="mt-6 text-[0.8rem] text-muted">
        {indice ? `${indice.meta.length} domande · versione dati ${indice.versione}` : ""} · Domande basate esclusivamente sulle slide del Modulo di Biochimica
        Generale; il riferimento di pagina apre il PDF del corso.
      </p>
    </div>
  );
}
