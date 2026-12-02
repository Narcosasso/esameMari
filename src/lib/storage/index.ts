import { LocalStorageAdapter } from "./local";
import { MemoryAdapter } from "./memory";
import type { StorageAdapter } from "./types";

export * from "./types";

/**
 * Punto unico in cui si sceglie il backend dei progressi.
 * Per collegare Supabase: implementare StorageAdapter (es. SupabaseAdapter) e restituirlo qui.
 */
export function creaAdapter(): StorageAdapter {
  if (typeof window === "undefined") return new MemoryAdapter();
  try {
    const k = "__test__";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return new LocalStorageAdapter();
  } catch {
    return new MemoryAdapter();
  }
}
