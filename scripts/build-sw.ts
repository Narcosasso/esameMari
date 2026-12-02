/**
 * Dopo `next build` (export statico in out/), genera out/sw.js con l'elenco dei file da
 * mettere in cache: l'app funziona offline dopo la prima apertura.
 * Il PDF del corso non viene messo in cache (è grande): si apre solo online.
 */
import { readdirSync, statSync, writeFileSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import { ROOT } from "./lib";

const OUT = join(ROOT, "out");
const ESCLUDI = [/^materiale\//, /\.map$/, /^sw\.js$/, /\.txt$/, /^404/, /^_not-found/];

function elenca(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? elenca(p) : [p];
  });
}

const hash = createHash("sha256");
const urls: string[] = [];
for (const file of elenca(OUT).sort()) {
  const rel = relative(OUT, file).split(sep).join("/");
  if (ESCLUDI.some((r) => r.test(rel))) continue;
  hash.update(rel).update(readFileSync(file));
  if (rel === "index.html") urls.push("/");
  else if (rel.endsWith("/index.html")) urls.push("/" + rel.slice(0, -"index.html".length));
  else urls.push("/" + rel);
}
const versione = hash.digest("hex").slice(0, 12);

const sw = `/* generato da scripts/build-sw.ts */
const CACHE = "biochimica-${versione}";
const PRECACHE = ${JSON.stringify(urls)};

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("biochimica-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/materiale/")) return;

  if (req.mode === "navigate") {
    // rete prima (contenuti aggiornati), cache se offline
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
          return res;
        })
        .catch(async () => {
          const c = await caches.open(CACHE);
          let p = url.pathname;
          if (!p.endsWith("/")) p += "/";
          return (await c.match(p)) || (await c.match("/"));
        }),
    );
    return;
  }

  // indice delle domande: rete prima, così vede subito le domande nuove
  if (url.pathname === "/data/index.json") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(url.pathname, copia));
          return res;
        })
        .catch(() => caches.match(url.pathname)),
    );
    return;
  }

  // file statici con hash nel nome: cache prima
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return res;
        }),
    ),
  );
});
`;
writeFileSync(join(OUT, "sw.js"), sw);
console.log(`out/sw.js generato: ${urls.length} file in cache, versione ${versione}`);
