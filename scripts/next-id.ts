/**
 * Mostra, per ogni argomento, quante domande ci sono e il prossimo id libero.
 * Uso: npm run next-id            (tutti gli argomenti)
 *      npm run next-id -- enzimi  (un solo argomento)
 */
import { caricaIndice, tutteLeDomande } from "./lib";

const filtro = process.argv[2];
const indice = caricaIndice();
const domande = tutteLeDomande();

for (const a of indice.argomenti) {
  if (filtro && a.id !== filtro) continue;
  const nums = domande
    .filter((d) => d.id.startsWith(a.prefisso + "-"))
    .map((d) => Number(d.id.split("-")[1]))
    .filter((n) => n < 900); // 900-999 riservati alle domande delle prove d'esame
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  console.log(
    `${a.id.padEnd(24)} ${String(domande.filter((d) => d.argomento === a.id).length).padStart(4)} domande   prossimo id: ${a.prefisso}-${String(next).padStart(3, "0")}   file: data/questions/${a.id}.json   pagine ${a.pagine[0]}-${a.pagine[1]}`,
  );
}
