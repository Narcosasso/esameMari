import { z } from "zod";

/** Schema condiviso tra app e script di validazione. */

export const LETTERE = ["A", "B", "C", "D", "E"] as const;
export const Lettera = z.enum(LETTERE);
export type Lettera = z.infer<typeof Lettera>;

export const TIPI = ["affermazioni", "ragionamento", "collegamento", "caso_clinico", "calcolo", "deficit_enzimatico"] as const;
export const Tipo = z.enum(TIPI);
export type Tipo = z.infer<typeof Tipo>;

export const TIPO_LABEL: Record<Tipo, string> = {
  affermazioni: "Analisi di affermazioni",
  ragionamento: "Ragionamento",
  collegamento: "Collegamento",
  caso_clinico: "Caso clinico",
  calcolo: "Calcolo",
  deficit_enzimatico: "Deficit enzimatico",
};

export const PAGINE_PDF = 744;

const Intervallo = z.tuple([z.number().int().min(1), z.number().int().min(1)]);

export const Sottoargomento = z.object({
  titolo: z.string().min(3),
  pagine: Intervallo,
});

export const Argomento = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  prefisso: z.string().regex(/^[a-z]{2,4}$/),
  titolo: z.string().min(3),
  breve: z.string().min(3),
  pagine: Intervallo,
  sottoargomenti: z.array(Sottoargomento).min(1),
});
export type Argomento = z.infer<typeof Argomento>;

export const Indice = z.object({
  fonte: z.string(),
  totalePagine: z.number().int(),
  argomenti: z.array(Argomento).min(1),
});
export type Indice = z.infer<typeof Indice>;

export const Opzione = z.object({
  id: Lettera,
  testo: z.string().min(1),
  /** Perché l'opzione è corretta oppure perché è sbagliata. */
  spiegazione: z.string().min(15),
});
export type Opzione = z.infer<typeof Opzione>;

export const Domanda = z
  .object({
    id: z.string().regex(/^[a-z]{2,4}-\d{3}$/, "id nel formato pre-000"),
    argomento: z.string(),
    sottoargomento: z.string().min(3),
    /** 2 = medio-alta, 3 = alta (livello esame difficile). */
    difficolta: z.union([z.literal(2), z.literal(3)]),
    tipo: Tipo,
    testo: z.string().min(25),
    opzioni: z.array(Opzione).length(5),
    corretta: Lettera,
    /** Spiegazione completa della soluzione. */
    spiegazione: z.string().min(100),
    /** Pagine del PDF (1-744) da cui deriva la domanda. */
    pagine: z.array(z.number().int().min(1).max(PAGINE_PDF)).min(1),
    /** Se la domanda proviene da una prova d'esame reale. */
    fonte: z.string().optional(),
  })
  .strict()
  .superRefine((d, ctx) => {
    const ids = d.opzioni.map((o) => o.id).join("");
    if (ids !== "ABCDE") {
      ctx.addIssue({ code: "custom", message: `opzioni devono essere in ordine A-E (trovato ${ids})`, path: ["opzioni"] });
    }
    const testi = d.opzioni.map((o) => o.testo.trim().toLowerCase());
    if (new Set(testi).size !== testi.length) {
      ctx.addIssue({ code: "custom", message: "opzioni duplicate", path: ["opzioni"] });
    }
  });
export type Domanda = z.infer<typeof Domanda>;

export const FileDomande = z
  .object({
    argomento: z.string(),
    titolo: z.string(),
    domande: z.array(Domanda),
  })
  .strict();
export type FileDomande = z.infer<typeof FileDomande>;

/** Metadati leggeri usati dall'app per filtrare senza caricare i testi. */
export type MetaDomanda = {
  id: string;
  a: string; // argomento
  d: 2 | 3; // difficoltà
  t: Tipo;
  s: string; // sottoargomento
  f?: 1; // da prova d'esame
};
