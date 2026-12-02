"use client";
import { toggleFlag, useProgress } from "@/lib/progress";
import { cx } from "./ui";
import { IconFlag, IconStar } from "./icons";

export function FlagButtons({ id, compatto }: { id: string; compatto?: boolean }) {
  const p = useProgress();
  const c = p.cards[id];
  const fav = !!c?.fav;
  const rev = !!c?.rev;
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => toggleFlag(id, "fav")}
        aria-pressed={fav}
        title="Preferita (F)"
        className={cx(
          "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-[0.85rem] font-medium transition-colors",
          fav ? "border-warn/40 bg-warn-soft text-warn" : "border-line text-ink-2 hover:bg-surface-2",
        )}
      >
        <IconStar filled={fav} size={18} />
        {!compatto && <span>{fav ? "Preferita" : "Preferita"}</span>}
        {compatto && <span className="sr-only">Preferita</span>}
      </button>
      <button
        type="button"
        onClick={() => toggleFlag(id, "rev")}
        aria-pressed={rev}
        title="Da rivedere (R)"
        className={cx(
          "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-[0.85rem] font-medium transition-colors",
          rev ? "border-accent-2/40 bg-accent-2/10 text-accent-2" : "border-line text-ink-2 hover:bg-surface-2",
        )}
      >
        <IconFlag filled={rev} size={18} />
        {!compatto && <span>Da rivedere</span>}
        {compatto && <span className="sr-only">Da rivedere</span>}
      </button>
    </div>
  );
}
