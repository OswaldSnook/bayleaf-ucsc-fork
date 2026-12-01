# On-prem inference: GB10 hardware spike

2026-11-30. Exploratory, personal Vast.ai account, no BayLeaf service touched.
Question: could one owned box in a campus office serve a real (not toy)
**unmetered tier** behind BayLeaf API, and what does it cost against renting or
the metered API lane? Raw runs and the exact scripts are in
[`evidence/onprem-inference-2026-11-30/`](evidence/onprem-inference-2026-11-30/).

Vast instances are not a candidate deployment: the host operator has root below
the container, which is weaker than this API's ZOA posture. They were used only
to measure hardware before buying any.

## Setup

Model: Qwen3.8-Flash-Next (125B MoE, 6B active, hybrid Gated DeltaNet + sparse
attention, 51B n-gram "engram" table), Unsloth `UD-Q4_K_XL` GGUF (111 GB incl.
IQ4_NL engram), llama.cpp `5b1ba66` built from source. vLLM 0.32 was ruled out:
its checkpoints keep the engram table in BF16 (about 186 GB total) and it refuses
to start when unified-memory "free" looks low.

## Results

| | GB10 (128 GB unified) | RTX PRO 6000 S (96 GB) | RTX 4090 + EPYC RAM |
| --- | --- | --- | --- |
| Vast $/h billed | 0.75 | 1.80 | 0.52 |
| Prefill tok/s (4096 prompt) | ~1,100 | ~4,500 | ~750 |
| Decode tok/s, 1 user / 16 users total | 32 / 163 | 106 / 610 | 16 / 49 |
| Cold 121K-token prefill | 160 s | 30 s | 206 s |
| Warm (cache-hit) time to first token | 0.3 s | 0.2 s | 0.9-1.4 s |
| Saturated $/M output tokens | $1.28 | $0.82 | $2.95 |

- **Prefix caching works on this hybrid model** (llama.cpp state checkpoints):
  append-only agent turns reprocess 20-40 tokens, not 121K. A short chat in a
  second slot does not evict the agent's cache.
- **Context capacity on GB10:** 262K tokens of f16 KV fits (3 GB spare); 524K
  q8_0 fits with 1 GB spare (too tight). `--cache-ram` must be 0: the default
  host prompt cache OOM-killed the server on unified memory.
- **q8_0 KV slows decode as resident context grows:** equal to f16 when empty,
  about 30% slower at 121K (PRO 6000: 65 vs 90 tok/s). Inferred across runs for
  the GB10 (19 vs 29), not tested head to head there. Prefer f16.
- **CPU+GPU split (4090):** decode bound by host RAM bandwidth; prefill streams
  all experts over PCIe, a ~3 s floor for any batch of 32+ tokens. Worst value per
  dollar of the three.
- Tool calling and reasoning parse cleanly on all three.

## Economics

OpenRouter lists the production sibling `qwen/qwen3.8-flash` at $0.15/M input,
$0.47/M output, $0.016/M cached input (ZDR endpoint not checked). A 150K-context
agent turn at 99% cache hit costs about $0.003 there; a heavy agent day about
$1.50. At campus demand, renting any box costs roughly 10x the API, because
rental bills idle time (low capacity factor).

Owning changes the structure, not just the price: a fixed capacity cost and
near-zero marginal cost (estimated ~$25/month electricity). That is what makes an
**unmetered** tier coherent: the limit becomes capacity, shared by policy, rather
than money. The honest framing is sovereignty and legibility, not efficiency: a
hyperscaler is almost certainly more energy-efficient per token.

GB10 prices moved fast: ASUS Ascent GX10 launched at $2,999 (1 TB, Oct 2025); a
Bay Area retailer listed the 4 TB GX10 at $7,999.99 on 2026-11-30, likely driven
by memory prices. A sourced market survey is in progress separately.

## Candidate design (not adopted)

- One GB10 as **base load** for an unmetered tier; the existing metered API lane
  as the **peaker** when it is full.
- `llama-server -np 2 --kv-unified -c 262144 -ctk f16 -ctv f16 --cache-ram 0`;
  reached through a Cloudflare Tunnel, no inbound ports.
- Fairness starting point: one active request per user and a context cap on the
  unmetered tier; longer agents route to the metered lane.
- Public, content-free telemetry under existing `telemetry/` rules: watts,
  occupancy and queue, joules per answer, capacity factor.
- Idle hours could take batch work to raise capacity factor.

## Open questions

1. Qwen Community License 1.0 terms for serving others, against this API's
   "verifiably open-weight" plaintext policy.
2. UCSC rules for a P3-capable service in an office: physical security, network.
3. Funding: purchase, a gift (conditions: no access, no exclusivity, publication
   freedom, formal UCSC gift process), or NVIDIA's Academic Grant Program.
4. Operations: who responds to failures; automatic fallback to the metered lane.
5. Untested: MTP speculative decoding; slot save/restore with recurrent state.

## Evidence index

- `gb10/`: throughput (`logs/bench.log`), context sweep (`logs/ctx*`), cache test
  (`logs/cache.out` f16 262K, `logs/cache2.out` q8_0 384K), KV-type A/B
  (`logs/ab.out`). Scripts used `/workspace` paths; the root `cachetest.py` is
  the same test with `/root/w` paths.
- `rtx-pro-6000/`, `rtx4090-hybrid/`: `hostbench.sh` runs (`logs/bench.out`,
  `logs/cache.out`, `logs/host.txt`); PRO 6000 adds sampler/KV gap
  (`gap.sh`, `logs/gap_*`) and unified-KV/depth (`depth.py`, `logs/depth*`).
- Reusable versions of the scripts live in Adam's global `llm-serving-technique`
  skill; these copies are the exact artifacts that produced the numbers.
- Server logs show llama-server's "no API key is set" warning. Every server bound
  only to `127.0.0.1` on a short-lived instance, reached over SSH, and was
  destroyed after the run. A deployment would sit behind the API Worker and a
  Cloudflare Tunnel, never on an open port.
- Logs were checked before committing: no credentials, account identifiers, host
  addresses or SSH material.
