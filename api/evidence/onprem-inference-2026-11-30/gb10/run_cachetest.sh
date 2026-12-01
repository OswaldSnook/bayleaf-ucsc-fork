#!/bin/bash
# Wait for the context sweep, then serve 262K unified across 2 slots and run the cache/tool tests.

M=/workspace/models/qwen38/UD-Q4_K_XL/Qwen3.8-Flash-Next-UD-Q4_K_XL-00001-of-00004.gguf
/workspace/llama.cpp/build/bin/llama-server -m $M -ngl 99 -fa on --kv-unified -c 393216 -np 2 -ctk q8_0 -ctv q8_0 --cache-ram 0 \
  --reasoning-format deepseek --host 127.0.0.1 --port 18080 > /workspace/logs/server.log 2>&1 &
PID=$!
until curl -sf http://127.0.0.1:18080/health >/dev/null; do kill -0 $PID || exit 1; sleep 5; done
python3 -I /workspace/cachetest.py
echo "--- server cache/checkpoint log lines ---"
grep -iE "checkpoint|cache|restor|similar" /workspace/logs/server.log | tail -40
kill $PID
