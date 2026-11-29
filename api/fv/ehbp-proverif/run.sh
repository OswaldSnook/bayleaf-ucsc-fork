#!/usr/bin/env bash
# Run every EHBP ProVerif model and print its RESULT lines.
#   ./run.sh            results only
#   ./run.sh --graphs   also write attack-trace graphs to traces/ (needs graphviz `dot`)
set -euo pipefail
cd "$(dirname "$0")"

PROVERIF="${PROVERIF:-$(command -v proverif || echo "$HOME/.opam/fv/bin/proverif")}"
[ -x "$PROVERIF" ] || { echo "proverif not found; see README.md (Reproduction)"; exit 1; }
"$PROVERIF" --help 2>&1 | head -1

GRAPH=()
if [ "${1:-}" = "--graphs" ]; then mkdir -p traces; fi

for f in ehbp_main ehbp_q1q2_strong ehbp_q5_stateful ehbp_q5b_bound ehbp_q6_bodyless_old ehbp_q7_truncation; do
  echo "== $f.pv"
  if [ "${1:-}" = "--graphs" ]; then
    mkdir -p "traces/$f"; GRAPH=(-graph "traces/$f")
  fi
  start=$(date +%s)
  "$PROVERIF" ${GRAPH[@]+"${GRAPH[@]}"} -lib ehbp "$f.pv" | grep -E '^RESULT' || { echo "  (no RESULT lines: syntax error?)"; exit 1; }
  echo "  ($(( $(date +%s) - start ))s)"
done
