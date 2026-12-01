#!/bin/bash
# Qwen3.8-Flash-Next UD-Q4_K_XL on GB10: PP/TG at concurrency 1..16 via llama-batched-bench.
set -e
LC=/workspace/llama.cpp
M=/workspace/models/qwen38/UD-Q4_K_XL/Qwen3.8-Flash-Next-UD-Q4_K_XL-00001-of-00004.gguf
cd $LC && cmake --build build -j 20 --target llama-batched-bench >/dev/null
# Unified KV pool sized for the largest cell: 16 seqs x (4096 + 128) tokens.
$LC/build/bin/llama-batched-bench -m $M -ngl 99 -fa on --kv-unified \
  -c 70000 -b 2048 -ub 512 \
  -npp 512,4096 -ntg 128 -npl 1,2,4,8,16 2>&1 | tee /workspace/logs/bench.log
