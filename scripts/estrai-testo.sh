#!/usr/bin/env bash
# Estrae il testo del PDF del corso, una sezione per pagina ("=== P<n> ===").
# Serve come base per scrivere/verificare le domande. Richiede poppler-utils (pdftotext).
set -euo pipefail
cd "$(dirname "$0")/.."
PDF="materiale/biochimica-generale.pdf"
OUT="materiale/testo/pagine.txt"
mkdir -p "$(dirname "$OUT")"
N=$(pdfinfo "$PDF" | awk '/^Pages:/{print $2}')
: > "$OUT"
for ((p=1; p<=N; p++)); do
  t=$(pdftotext -f "$p" -l "$p" "$PDF" - | tr -s ' \t' ' ' | sed '/^\s*$/d' | paste -sd'/' | sed 's#/# / #g')
  printf '=== P%d ===\n%s\n' "$p" "$t" >> "$OUT"
done
echo "Testo estratto: $OUT ($N pagine)"
