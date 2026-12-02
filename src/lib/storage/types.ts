/**
 * Modello dei progressi. È volutamente compatto (niente log illimitati) per stare
 * comodamente nel localStorage e per essere sincronizzabile in futuro con un backend.
 */

export type Box = 1 | 2 | 3 | 4 | 5 | 6; // 6 = uscita dal ripasso (padroneggiata)

export type CardState = {
  /** tentativi totali */
  n: number;
  /** risposte corrette */
  c: number;
  /** corrette consecutive (si azzera all'errore) */
  cc: number;
  /** tempo totale di risposta (ms) */
  ms: number;
  /** timestamp ultimo tentativo */
  last: number;
  /** scatola Leitner: presente solo se la domanda è stata sbagliata almeno una volta */
  box?: Box;
  /** timestamp del prossimo ripasso */
  due?: number;
  /** preferita */
  fav?: true;
  /** segnata come da rivedere */
  rev?: true;
};

export type DayStat = {
  /** risposte date */
  n: number;
  /** corrette */
  c: number;
  /** tempo totale (ms) */
  ms: number;
  /** per argomento: [risposte, corrette] */
  a: Record<string, [number, number]>;
};

export type EsitoEsame = {
  ts: number;
  n: number;
  corrette: number;
  durataMs: number;
  limiteSec: number;
};

export type Tema = "system" | "light" | "dark";

export type Impostazioni = {
  tema: Tema;
  esameDomande: number;
  esameMinuti: number;
  mescolaOpzioni: boolean;
};

export type ProgressData = {
  v: 1;
  aggiornato: number;
  cards: Record<string, CardState>;
  days: Record<string, DayStat>;
  esami: EsitoEsame[];
  impostazioni: Impostazioni;
};

export const IMPOSTAZIONI_DEFAULT: Impostazioni = {
  tema: "system",
  esameDomande: 21,
  esameMinuti: 30,
  mescolaOpzioni: true,
};

export function progressVuoto(): ProgressData {
  return { v: 1, aggiornato: 0, cards: {}, days: {}, esami: [], impostazioni: { ...IMPOSTAZIONI_DEFAULT } };
}

/**
 * Strato di salvataggio astratto. Oggi: localStorage. Domani: per esempio Supabase
 * (stessa interfaccia, con merge per `aggiornato` tra dispositivi).
 */
export interface StorageAdapter {
  readonly nome: string;
  load(): ProgressData | null;
  save(data: ProgressData): void;
  clear(): void;
  /** Notifica modifiche fatte da un'altra scheda/dispositivo. */
  subscribe?(onChange: () => void): () => void;
}
