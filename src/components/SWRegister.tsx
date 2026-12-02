"use client";
import { useEffect } from "react";

/** Registra il service worker (solo in produzione) per l'uso offline. */
export function SWRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const onLoad = () => navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("SW non registrato", e));
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
  }, []);
  return null;
}
