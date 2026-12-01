#!/bin/bash
# Why does llama-server decode at ~65 t/s when batched-bench does ~106? Vary KV type and sampler width.
M=/root/w/models/UD-Q4_K_XL/Qwen3.8-Flash-Next-UD-Q4_K_XL-00001-of-00004.gguf
for KT in f16 q8_0; do
  /root/w/llama.cpp/build/bin/llama-server -m $M -ngl 99 -fa on --kv-unified -c 262144 -np 2 -ctk $KT -ctv $KT \
    --cache-ram 0 --host 127.0.0.1 --port 18080 > /root/w/logs/gap_$KT.log 2>&1 &
  PID=$!
  until curl -sf http://127.0.0.1:18080/health >/dev/null; do kill -0 $PID || break; sleep 3; done
  for S in '"top_p":0.8' '"top_p":0.8,"top_k":20' '"temperature":0'; do
    for i in 1 2; do
      curl -s http://127.0.0.1:18080/v1/chat/completions -H 'Content-Type: application/json' -d '{"messages":[{"role":"user","content":"Write a 200-word story about a heron."}],"max_tokens":200,"chat_template_kwargs":{"enable_thinking":false},'"$S"'}' \
        | python3 -I -c "import json,sys; t=json.load(sys.stdin)['timings']; print('kv=$KT sampler=[$S] run $i: tg=%.1f t/s'%t['predicted_per_second'])"
    done
  done
  kill $PID; wait $PID 2>/dev/null; sleep 2
done
