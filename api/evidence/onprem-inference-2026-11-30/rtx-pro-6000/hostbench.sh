#!/bin/bash
# Qwen3.8-Flash-Next UD-Q4_K_XL: setup + batched-bench + cache test on a rented dGPU host.
# Usage: hostbench.sh gpu|hybrid   (gpu: all layers in VRAM; hybrid: routed experts in system RAM)
MODE=$1
W=/root/w; mkdir -p $W/logs; cd $W
L=$W/logs
M=$W/models/UD-Q4_K_XL/Qwen3.8-Flash-Next-UD-Q4_K_XL-00001-of-00004.gguf
NT=${NT:-$(nproc)}  # override: rented containers often see all host cores

{ nvidia-smi; nproc; free -g; lscpu | grep -E "Model name|Socket|NUMA node\(s\)"; } > $L/host.txt 2>&1

export DEBIAN_FRONTEND=noninteractive
apt-get update -q >/dev/null && apt-get install -y -q git cmake python3-pip curl >/dev/null
pip install -q --break-system-packages "huggingface_hub[cli]" hf_xet

# Download and build in parallel.
( hf download unsloth/Qwen3.8-Flash-Next-GGUF --include "UD-Q4_K_XL/*" --local-dir $W/models > $L/download.log 2>&1; echo dl-exit=$? >> $L/download.log ) &
DL=$!
( git clone -q --depth 1 https://github.com/ggml-org/llama.cpp && cd llama.cpp && git log -1 --format="%h %cd" \
  && cmake -B build -DGGML_CUDA=ON -DCMAKE_CUDA_ARCHITECTURES=native -DLLAMA_CURL=OFF -DCMAKE_BUILD_TYPE=Release \
  && cmake --build build -j $NT --target llama-server llama-batched-bench ) > $L/build.log 2>&1
echo build-exit=$? >> $L/build.log
wait $DL
date > $L/setup.done

if [ "$MODE" = hybrid ]; then
  OFF="-ngl 99 --n-cpu-moe 48 -t $NT"; UB="-b 4096 -ub 4096"
else
  OFF="-ngl 99"; UB="-b 2048 -ub 512"
fi

./llama.cpp/build/bin/llama-batched-bench -m $M $OFF -fa on --kv-unified -c 70000 $UB \
  -npp 512,4096 -ntg 128 -npl 1,2,4,8,16 > $L/bench.out 2>&1
nvidia-smi --query-gpu=memory.used,memory.total --format=csv >> $L/bench.out

./llama.cpp/build/bin/llama-server -m $M $OFF -fa on --kv-unified -c 262144 -np 2 \
  -ctk q8_0 -ctv q8_0 --cache-ram 0 $UB --reasoning-format deepseek \
  --host 127.0.0.1 --port 18080 > $L/server.log 2>&1 &
SP=$!
until curl -sf http://127.0.0.1:18080/health >/dev/null; do kill -0 $SP || break; sleep 5; done
nvidia-smi --query-gpu=memory.used,memory.total --format=csv > $L/server_mem.txt; free -g >> $L/server_mem.txt
python3 -I $W/cachetest.py > $L/cache.out 2>&1
kill $SP
date > $L/all.done
