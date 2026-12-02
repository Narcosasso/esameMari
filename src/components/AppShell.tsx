"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useIndice } from "@/lib/data";
import { daRipassare } from "@/lib/leitner";
import { useHydrated, useProgress } from "@/lib/progress";
import { cx } from "./ui";
import { IconChart, IconClock, IconHome, IconMolecule, IconRepeat, IconSettings, IconStar, IconTarget } from "./icons";

const NAV = [
  { href: "/", label: "Oggi", icon: IconHome },
  { href: "/allenamento/", label: "Allenamento", icon: IconTarget },
  { href: "/esame/", label: "Esame", icon: IconClock },
  { href: "/ripasso/", label: "Ripasso", icon: IconRepeat },
  { href: "/statistiche/", label: "Statistiche", icon: IconChart },
];
const NAV2 = [
  { href: "/salvate/", label: "Salvate", icon: IconStar },
  { href: "/impostazioni/", label: "Impostazioni", icon: IconSettings },
];

function attivo(path: string, href: string) {
  const p = path.endsWith("/") ? path : path + "/";
  return href === "/" ? p === "/" : p.startsWith(href);
}

function useBadgeRipasso() {
  const { indice } = useIndice();
  const p = useProgress();
  const hyd = useHydrated();
  if (!indice || !hyd) return 0;
  const ora = Date.now();
  let n = 0;
  for (const m of indice.meta) if (daRipassare(p.cards[m.id], ora)) n++;
  return n;
}

/** Applica il tema scelto (chiaro/scuro/sistema) all'elemento <html>. */
function ThemeSync() {
  const { impostazioni } = useProgress();
  const hyd = useHydrated();
  useEffect(() => {
    if (!hyd) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const scuro = impostazioni.tema === "dark" || (impostazioni.tema === "system" && mq.matches);
      document.documentElement.dataset.theme = scuro ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", scuro ? "#131312" : "#f6f4ef");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [impostazioni.tema, hyd]);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const inSessione = path.startsWith("/sessione");
  const badge = useBadgeRipasso();

  return (
    <>
      <ThemeSync />
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Vai al contenuto
      </a>

      {/* Sidebar iPad/desktop */}
      {!inSessione && (
        <aside className="pl-safe fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface/70 backdrop-blur md:flex lg:w-64">
          <div className="pt-safe px-5 pb-4">
            <Link href="/" className="mt-5 flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-accent text-accent-ink">
                <IconMolecule size={22} />
              </span>
              <span className="leading-tight">
                <span className="block font-serif text-[1.05rem] font-semibold">Biochimica</span>
                <span className="block text-[0.75rem] text-muted">Allenamento per l&apos;esame</span>
              </span>
            </Link>
          </div>
          <nav aria-label="Navigazione principale" className="flex flex-1 flex-col gap-0.5 px-3">
            {NAV.map((n) => (
              <NavLink key={n.href} {...n} active={attivo(path, n.href)} badge={n.href === "/ripasso/" ? badge : 0} />
            ))}
            <div className="my-3 h-px bg-line" />
            {NAV2.map((n) => (
              <NavLink key={n.href} {...n} active={attivo(path, n.href)} />
            ))}
          </nav>
          <p className="pb-safe px-5 py-4 text-[0.72rem] leading-snug text-muted">Domande basate sulle slide del Modulo di Biochimica Generale.</p>
        </aside>
      )}

      {/* Barra superiore mobile */}
      {!inSessione && (
        <header className="pt-safe pl-safe pr-safe sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur md:hidden">
          <div className="flex h-13 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink">
                <IconMolecule size={19} />
              </span>
              <span className="font-serif text-[1.05rem] font-semibold">Biochimica</span>
            </Link>
            <div className="flex items-center">
              <Link href="/salvate/" aria-label="Domande salvate" className="grid size-11 place-items-center rounded-xl text-ink-2 hover:bg-surface-2">
                <IconStar />
              </Link>
              <Link href="/impostazioni/" aria-label="Impostazioni" className="grid size-11 place-items-center rounded-xl text-ink-2 hover:bg-surface-2">
                <IconSettings />
              </Link>
            </div>
          </div>
        </header>
      )}

      <main
        id="contenuto"
        className={cx("w-full", !inSessione && "px-safe pb-28 pt-5 md:pb-12 md:pl-[calc(15rem+2rem)] md:pt-10 lg:pl-[calc(16rem+3rem)]")}
      >
        {inSessione ? children : <div className="mx-auto max-w-5xl xl:max-w-6xl">{children}</div>}
      </main>

      {/* Tab bar mobile */}
      {!inSessione && (
        <nav
          aria-label="Navigazione principale"
          className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 backdrop-blur-lg md:hidden"
        >
          <ul className="grid grid-cols-5">
            {NAV.map((n) => {
              const a = attivo(path, n.href);
              const b = n.href === "/ripasso/" ? badge : 0;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={a ? "page" : undefined}
                    className={cx("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.68rem] font-medium", a ? "text-accent" : "text-muted")}
                  >
                    <n.icon size={22} strokeWidth={a ? 2.1 : 1.8} />
                    {n.label}
                    {b > 0 && (
                      <span className="tnum absolute right-[calc(50%-1.35rem)] top-1.5 min-w-4.5 rounded-full bg-accent-2 px-1 text-center text-[0.62rem] font-bold leading-[1.1rem] text-white">
                        {b > 99 ? "99+" : b}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}

function NavLink({ href, label, icon: Icon, active, badge = 0 }: { href: string; label: string; icon: typeof IconHome; active: boolean; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors",
        active ? "bg-accent-soft text-ink" : "text-ink-2 hover:bg-surface-2",
      )}
    >
      <Icon size={20} className={active ? "text-accent" : "text-muted"} />
      <span className="flex-1">{label}</span>
      {badge > 0 && <span className="tnum rounded-full bg-accent-2 px-2 py-0.5 text-[0.72rem] font-bold text-white">{badge}</span>}
    </Link>
  );
}
