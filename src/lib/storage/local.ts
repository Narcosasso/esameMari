import type { ProgressData, StorageAdapter } from "./types";

const KEY = "biochimica-quiz:progress:v1";

export class LocalStorageAdapter implements StorageAdapter {
  readonly nome = "localStorage";

  load(): ProgressData | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as ProgressData) : null;
    } catch {
      return null;
    }
  }

  save(data: ProgressData): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Salvataggio progressi non riuscito", e);
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignorato */
    }
  }

  subscribe(onChange: () => void): () => void {
    const h = (e: StorageEvent) => {
      if (e.key === KEY) onChange();
    };
    window.addEventListener("storage", h);
    return () => window.removeEventListener("storage", h);
  }
}
