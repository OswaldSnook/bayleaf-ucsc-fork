#!/bin/bash
# A/B: does q8_0 KV itself slow decode? Same small pool (32K, 1 slot), short chat, f16 vs q8_0.
M=/workspace/models/qwen38/UD-Q4_K_XL/Qwen3.8-Flash-Next-UD-Q4_K_XL-00001-of-00004.gguf
for KT in q8_0 f16; do
  /workspace/llama.cpp/build/bin/llama-server -m $M -ngl 99 -fa on -c 32768 -np 1 -ctk $KT -ctv $KT \
    --cache-ram 0 --host 127.0.0.1 --port 18080 > /workspace/logs/ab_$KT.log 2>&1 &
  PID=$!
  until curl -sf http://127.0.0.1:18080/health >/dev/null; do kill -0 $PID || break; sleep 3; done
  for i in 1 2 3; do
    curl -s http://127.0.0.1:18080/v1/chat/completions -H 'Content-Type: application/json' -d '{"messages":[{"role":"user","content":"Write a 200-word story about a heron."}],"max_tokens":200,"chat_template_kwargs":{"enable_thinking":false}}' \
      | python3 -I -c "import json,sys; t=json.load(sys.stdin)['timings']; print('$KT run $i: tg=%.1f t/s (n=%d)'%(t['predicted_per_second'],t['predicted_n']))"
  done
  echo "$KT free: $(free -g | sed -n 2p)"
  grep -iE "flash|fattn|fallback|not supported" /workspace/logs/ab_$KT.log | head -3
  kill $PID; wait $PID 2>/dev/null; sleep 3
done
