"use client";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ className, children, as: As = "section" }: { className?: string; children: ReactNode; as?: "section" | "div" | "article" }) {
  return <As className={cx("rounded-2xl border border-line bg-surface shadow-card", className)}>{children}</As>;
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
const varianti: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-110 active:brightness-95 shadow-sm",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-surface-2",
  ghost: "text-ink-2 hover:bg-surface-2",
  danger: "bg-ko-soft text-ko border border-ko/30 hover:brightness-95",
};

const baseBtn =
  "inline-flex min-h-11 select-none items-center justify-center gap-2 rounded-xl px-4 text-[0.95rem] font-semibold transition-[filter,background-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={cx(baseBtn, varianti[variant], className)} {...p} />;
}

export function ButtonLink({ href, variant = "primary", className, children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cx(baseBtn, varianti[variant], className)}>
      {children}
    </Link>
  );
}

export function PageHeader({ titolo, sottotitolo, azioni }: { titolo: string; sottotitolo?: ReactNode; azioni?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-4 md:mb-7">
      <div>
        <h1 className="font-serif text-[1.75rem] font-semibold leading-tight tracking-tight md:text-[2.1rem]">{titolo}</h1>
        {sottotitolo && <p className="mt-1 text-[0.95rem] text-muted">{sottotitolo}</p>}
      </div>
      {azioni}
    </header>
  );
}

export function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        "inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-left text-[0.92rem] font-medium transition-colors",
        selected ? "border-accent bg-accent-soft text-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong",
        className,
      )}
    >
      <span
        aria-hidden
        className={cx(
          "grid size-4 shrink-0 place-items-center rounded-[5px] border text-[10px]",
          selected ? "border-accent bg-accent text-accent-ink" : "border-line-strong",
        )}
      >
        {selected ? "✓" : ""}
      </span>
      {children}
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-10 flex-1 rounded-lg px-3 text-[0.9rem] font-medium transition-colors",
            value === o.value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "ok" | "ko" | "accent" }) {
  return (
    <div className="rounded-xl bg-surface-2/70 px-4 py-3">
      <div className="text-[0.78rem] font-medium uppercase tracking-wide text-muted">{label}</div>
      <div
        className={cx(
          "tnum mt-0.5 text-[1.55rem] font-semibold leading-tight",
          tone === "ok" && "text-ok",
          tone === "ko" && "text-ko",
          tone === "accent" && "text-accent",
        )}
      >
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[0.8rem] text-muted">{hint}</div>}
    </div>
  );
}

export function Barra({ valore, className, tone = "accent" }: { valore: number; className?: string; tone?: "accent" | "ok" | "ko" | "warn" }) {
  const col = { accent: "bg-accent", ok: "bg-ok", ko: "bg-ko", warn: "bg-warn" }[tone];
  return (
    <div className={cx("h-2 overflow-hidden rounded-full bg-surface-2", className)}>
      <div className={cx("h-full rounded-full transition-[width] duration-500", col)} style={{ width: `${Math.max(0, Math.min(1, valore)) * 100}%` }} />
    </div>
  );
}

export function Caricamento({ testo = "Caricamento…" }: { testo?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-muted" role="status">
      <span className="mr-3 inline-block size-5 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
      {testo}
    </div>
  );
}

export function Vuoto({ titolo, children }: { titolo: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong px-6 py-10 text-center">
      <p className="font-serif text-lg font-semibold">{titolo}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line-strong bg-surface px-1.5 py-0.5 font-mono text-[0.75rem] text-ink-2">{children}</kbd>;
}
