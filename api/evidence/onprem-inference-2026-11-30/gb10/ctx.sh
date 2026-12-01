#!/bin/bash
# Context-capacity probe: start llama-server at each size, record KV/state buffers and free memory, stop.
LC=/workspace/llama.cpp
M=/workspace/models/qwen38/UD-Q4_K_XL/Qwen3.8-Flash-Next-UD-Q4_K_XL-00001-of-00004.gguf
OUT=/workspace/logs/ctx
mkdir -p $OUT
for cfg in "262144 1 f16" "524288 2 f16" "1048576 4 f16" "524288 2 q8_0" "1048576 4 q8_0"; do
  set -- $cfg; C=$1; NP=$2; KT=$3; L=$OUT/c${C}_np${NP}_${KT}.log
  $LC/build/bin/llama-server -m $M -ngl 99 -fa on --kv-unified -c $C -np $NP \
    -ctk $KT -ctv $KT --host 127.0.0.1 --port 18080 > $L 2>&1 &
  PID=$!
  for i in $(seq 1 60); do
    curl -sf http://127.0.0.1:18080/health >/dev/null && break
    kill -0 $PID 2>/dev/null || break
    sleep 5
  done
  if curl -sf http://127.0.0.1:18080/health >/dev/null; then S=OK; else S=FAIL; fi
  echo "== c=$C np=$NP kv=$KT: $S | $(free -g | sed -n 2p)"
  grep -iE "kv.*(size|buffer)|recurrent|rs .*size|compute buffer|out of memory|failed" $L | head -8
  kill $PID 2>/dev/null; wait $PID 2>/dev/null
  sleep 3
done
