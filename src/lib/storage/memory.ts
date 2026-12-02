import type { ProgressData, StorageAdapter } from "./types";

/** Usato durante il prerender e quando localStorage non è disponibile. */
export class MemoryAdapter implements StorageAdapter {
  readonly nome = "memoria";
  private data: ProgressData | null = null;
  load() {
    return this.data;
  }
  save(d: ProgressData) {
    this.data = d;
  }
  clear() {
    this.data = null;
  }
}
