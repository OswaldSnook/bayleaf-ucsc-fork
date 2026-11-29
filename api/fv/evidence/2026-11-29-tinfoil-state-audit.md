# Tinfoil per-credential state reachable through BayLeaf Sealed: source audit

Date: 2026-11-29. Scope: read-only audit for bayleaf-ucsc/bayleaf#182, follow-up "Ask Tinfoil whether any
credential-reachable endpoint stores per-credential state". No live inference requests were sent, so no
probe was run against production. Every claim below comes from reading source code at the pinned commits,
unless it is marked otherwise.

Adversary: BayLeaf itself (operator with deploy rights) holding every user's `tk_` key and the Campus Pass
pool key, able to open its own EHBP sessions to any `*.tinfoil.sh` origin. The question is whether such a
holder can read back, or probe, state that a user's sealed requests left behind.

## Pinned sources

| Repo | Commit | How pinned |
|---|---|---|
| bayleaf-ucsc/bayleaf | `414df4a` | local HEAD |
| tinfoilsh/confidential-model-router | `0f1270114bd6066772a83540b8a491c0450b6e0d` (tag `v0.0.179`) | **deployed**: see section 1 |
| tinfoilsh/confidential-deepseek-v4-1-flash | `db69b55` (HEAD) | HEAD only; image digest placeholder at HEAD |
| tinfoilsh/confidential-glm5-3-nvfp4 | `f379bf8` (HEAD) | HEAD only |
| tinfoilsh/confidential-kimi-k3-1-pro | `e95e9b6` (HEAD) | HEAD only |
| tinfoilsh/confidential-decision-models | `0f84dbd` (HEAD) | HEAD only |
| tinfoilsh/confidential-websearch | `d078b3c` (HEAD) | HEAD only |
| tinfoilsh/confidential-doc-upload | `a6f7fb8` (HEAD) | HEAD only |
| vllm-project/vllm | tag `v0.31.0` (`db9527a`) | version asserted in deepseek Dockerfile:19 |
| npm `opencode-tinfoil@0.3.1` | tarball | `SEALED_PLUGIN`, bayleaf `api/src/constants.ts:38` |
| npm `tinfoil@1.2.1` (gitHead `50e6645`) | tarball | exact dependency of opencode-tinfoil 0.3.1 |
| tinfoilsh/tinfoil-python | `v0.15.0` (`781d33e`), and HEAD `bf3f677` (0.16.0rc4) | 0.15.0 is current PyPI stable |
| tinfoilsh/tinfoil-js | `ba39238` (2.0.0-rc.6, npm `next`) | HEAD only, not used by BayLeaf today |

## 1. Deployed version

`GET https://api.bayleaf.dev/sealed/attestation` (BayLeaf relay of `https://atc.tinfoil.sh/attestation`,
bayleaf `api/src/routes/sealed.ts:144`, `:485-505`) and a direct fetch of the ATC both returned a bundle with
`digest = 63ccf36e517f064725749c9feaf5c0521f4a4e8603398db9d7877f357757dfbc` (the relay reports domain
`inference.tinfoil.sh`, the ATC `router-0.tinfoil.sh`; same digest and measurements). The Sigstore
certificate in the bundle names:

- source repo `tinfoilsh/confidential-model-router`, ref `refs/tags/v0.0.179`,
  commit `0f1270114bd6066772a83540b8a491c0450b6e0d`;
- workflow `.github/workflows/tinfoil-release-publish.yml@refs/tags/v0.0.179`, run 44398505004;
- subject `tinfoil-deployment.json` with sha256 equal to the digest above; Rekor logIndex 3978410112.

That commit's `tinfoil-config.yml:7` pins the router container
`ghcr.io/tinfoilsh/confidential-model-router@sha256:6531d8e2...42bb`, with `CACHE_SALT_ENABLED: "true"`
(`:12`) and the control-plane URLs (`:14-15`). It is 4 commits behind `ea051bb` (the commit looked at first);
the diff is about verification status and trust-anchor metrics, and touches none of the state below.

Gaps (uncertain):
- I decoded the bundle; I did not cryptographically verify the SEV-SNP report against the measurement, which
  is the SDK's job. The mapping digest to commit rests on the Sigstore certificate fields.
- I did not rebuild the image to confirm `sha256:6531d8e2...` comes from the source at `0f12701`.
- **The model, websearch and doc-upload enclaves are not pinned.** The router verifies them itself, against the
  repos in `config.yml:4-66` ("Trust anchor only", `config.yml:1`). Their HEAD `tinfoil-config.yml` files carry
  placeholder image digests that get rewritten at release, so I audited HEAD configs. Which release each
  model enclave runs is visible only to the router (and to Tinfoil).

## 2. Endpoints and state

The router's ingress shim allows `/` and `/v1/*` (`tinfoil-config.yml` shim paths). EHBP is terminated in the
shim, so the router sees plaintext JSON. Dispatch is in `main.go:622-972`:

- `/v1/chat/completions/input_tokens`, `/v1/responses/input_tokens` (`input_tokens.go:45`): token counting;
  `conversation`, `previous_response_id`, `previous_input_messages` are rejected as unsupported (`:29-33`).
- `/v1/realtime` (WebSocket), `/v1/models` (proxied from the control plane, `main.go:711-747`),
  `/v1/audio/speech`, `/v1/audio/*`, `/v1/convert/file` (doc-upload), and everything else as OpenAI-style JSON
  (`main.go:785`), including `/v1/chat/completions`, `/v1/completions`, `/v1/responses`, `/v1/decisions`,
  `/v1/embeddings`. BayLeaf's relay forwards any POST path (`sealed.ts:616-617`), so all of these are reachable.
- Tool runtime (web search, PII check), activated by router-only body options (`main.go:801`, `:850`, `:917-954`).

### Inventory

| # | State | Where | Keyed by | Lifetime | Credential holder can read or probe? | Citation |
|---|---|---|---|---|---|---|
| A | **vLLM prefix (KV) cache** | GPU memory in model enclaves; GLM also offloads to CPU-memory KV (`--kv-offloading-size 256`, LRU) | `cache_salt` = SHA-256(tag, tk_key [, user_cache_secret]), injected by the router; client `cache_salt` stripped | Until LRU eviction (no TTL) | **Yes, if no `user_cache_secret`**: salt is computable from the key alone (tenant mode). Probe by timing **and by exact `cached_prompt_tokens`** (row B). With a secret the holder does not know: no. | cmr `main.go:54-65`, `:889-894`; `cache_salt.go:18-23`, `:43-60`; `cachesalt/cachesalt.go` `Derive`; glm `tinfoil-config.yml:38-49`; kimi `:90-92`; deepseek: no flag, vLLM 0.31.0 default `enable_prefix_caching: bool = True` (`vllm/config/cache.py:142`, model overrides possible at `arg_utils.py:2956-2990`, so **likely, not confirmed**); decision models `--no-enable-prefix-caching` (decision `tinfoil-config.yml:59,96,133`) |
| B | **Usage header** `X-Tinfoil-Usage-Metrics` | Plaintext response header or trailer, outside EHBP | per request | per response | **Yes, and BayLeaf already relays it**: `prompt, completion, total, cached_prompt_tokens, uncached_prompt_tokens, model, web_search_calls, cost_usd`. This turns row A into a deterministic oracle, block granularity. It also shows BayLeaf the **model name** and **web-search use** of every non-streaming user request. | cmr `manager/proxy.go:36-38`, `:374-400`, `:591-615`; bayleaf `sealed.ts:182` (comment lists only prompt/completion/total), `:653`, `:720`, `:745` |
| C | Cache-aware replica routing | Router process memory | routing key from salt + first ~1024 bytes of prompt + process secret | ~10 min warm window, in memory | Indirectly: same-salt requests are steered to the warm replica, which strengthens the row A timing signal. Same salt boundary. Config `cache_route` mode comes from runtime config, not checked. | cmr `cacheroute/cacheroute.go:1-10`, `:50`, `:55`, `:177`; `main.go:956-970`, `:1009-1018` |
| D | Route-context cache | Router memory, LRU 50 MiB | sha256(tk_key) + sha256(model) | Until evicted; stale entries are kept through outages | No content. Holds org/user ID, priority, rate-limit decision. | cmr `route_context_cache.go:10-25`, `:35-37`; `route_context.go:45-63` |
| E | Rate limit / quota counters | **Tinfoil control plane** (`api.tinfoil.sh/api/shim/route-context`), fleet-shared | API key + model | Unknown (control plane) | Observable as 429s and Retry-After. Reveals volume, which BayLeaf already sees. | cmr `route_context.go:22`, `:260-300`; `main.go:590-620` |
| F | Billing events | **Control plane** via `usage-reporting-go` | raw api key passed to client (hashing not verified), model, prompt/cached/completion tokens, request_path, streaming, enclave, request_id | Unknown | Per-key spend is readable through the Tinfoil admin/usage API that BayLeaf already uses; no content. | cmr `billing/events.go:21-33`, `:59`, `:111`; `manager/proxy.go:346-350`, `:442-450` |
| G | Unknown-model reports | Control plane `/api/internal/unknown-model-requests` | api_key + the client-supplied `model` string | Unknown | Not readable back in public code. Carries a string from the encrypted body. | cmr `billing/unknown_model.go:20`, `:32-33`; `main.go:860-862` |
| H | Responses API store (`store`, `previous_response_id`, GET by id) | vLLM in model enclave | response id | n/a | **No, as configured**: router passes `/v1/responses` to vLLM unchanged; vLLM 0.31.0 ignores `store` unless `VLLM_ENABLE_RESPONSES_API_STORE=1` (default 0), which no audited model config sets; shims expose only `POST /v1/responses`, not `/v1/responses/{id}`. | vllm `envs.py:268`, `:1897-1899`; deepseek `tinfoil-config.yml` shim paths; glm `:99-106`; kimi `:122-129` |
| I | Conversations, files, vector stores, batches | none | n/a | n/a | **No such endpoints found** in router dispatch or model shims. `/v1/files`-style paths would fall into the generic JSON branch and 404 on model lookup. | cmr `main.go:683-972` |
| J | Doc conversion (`/v1/convert/file`, base64 file inputs) | doc-upload enclave, then VLM via router | n/a | request | No retention found (read-only rootfs, no parser tmpfs). Its VLM calls set a **random per-call** `user_cache_secret`, so they leave no probeable cache. | doc-upload `SECURITY.md:13-21`, `internal/server/vlm.go:129`, `:159`; cmr `responses_file_inputs.go:78-160` |
| K | Web search and fetch | websearch enclave, then **Exa** (`api.exa.ai`) | Exa's own content cache (by URL, across all Exa customers) | Exa policy | Content-derived queries and URLs **leave the TEE** for Exa. Exa's cache is global, not per credential, and `max_age_hours=-1` (cache-only) can probe "was this URL fetched recently by anyone". Only active when the request opts into web search. | websearch `README.md:3`, `internal/search/exa.go:15`, `internal/fetch/fetch.go:24-25`, `internal/server/handlers.go:92` |
| L | Logs | Router | n/a | n/a | Tool-runtime content tracing compiles out of production builds (`!toolruntime_debug`). A targeted grep found no Info/Warn/Error log of bodies. **Not exhaustive.** | cmr `toolruntime/local_debug_disabled.go:1-44` |

Bottom line: no endpoint found stores user content in a way a credential holder can **read back**. The one
per-credential state that **can be probed** is the prefix cache (A). It can be probed precisely through
`cached_prompt_tokens` (B), not just by timing, and only when the user's request carried no
`user_cache_secret` that the holder lacks.

## 3. BayLeaf client mode

The dichotomy in tinfoil-js 2.x (router or gateway client adds a secret; explicit-enclave client adds
nothing, `tinfoil-js packages/tinfoil/src/internal/cachesecret.ts:7-19`) **does not apply to the clients
BayLeaf documents today**:

- **OpenCode/OpenChamber** (managed and hand-authored): `opencode-tinfoil@0.3.1` → `tinfoil@1.2.1`
  `SecureClient` with `baseURL=https://api.bayleaf.dev/sealed/v1/`, `attestationBundleURL=.../sealed`, no
  `enclaveURL` (bayleaf `api/src/routes/wellknown.ts:345-357`, `llms.ts:345-386`). `SecureClient.createTransport`
  **always** resolves a secret: option, then `TINFOIL_USER_CACHE_SECRET`, then a persisted
  `~/.tinfoil/user_cache_secret` (0600) generated on first use, injected below EHBP for `/chat/completions`,
  `/completions`, `/responses` (tinfoil@1.2.1 `dist/secure-client.js:238-247`, `dist/user-cache-secret.js:9-23`,
  `:41-60`, `:97-114`). So the user-mode salt is on by default.
- **Python** (`pip install tinfoil`, `TinfoilAI(api_key, base_url, attestation_bundle_url)`; bayleaf
  `llms.ts:965-975`, `templates/dashboard.tsx:233-240`; `scripts/sealed/proxy.py:4`, `:20-51`): PyPI stable is
  0.15.0, which also always injects the persisted secret (tinfoil-python v0.15.0 `src/tinfoil/client.py:631-634`,
  `:738-756`; `user_cache_secret.py:10-13`, `:53-57`).
- BayLeaf's docs already name the file (`llms.ts:284`, `:935`), which confirms the setup is understood.

Caveats:
- `/v1/decisions` is salted by the router but not by any SDK (paths above). That is harmless today, since
  decision models disable prefix caching.
- **Upgrade cliffs.** tinfoil-python 0.16 removes `TinfoilAI` (`src/tinfoil/__init__.py:102`), so the
  documented snippet and `proxy.py`'s `tinfoil>=0.15.0` would fail at import (loudly, not silently). Its router
  client uses a per-process random secret, and its enclave client adds none (`_clients.py:421-460`). tinfoil-js
  2.x drops file persistence (`cachesecret.ts:17-19`) and adds nothing in explicit-enclave mode. A future BayLeaf
  migration could therefore silently fall back to tenant mode.
- **BayLeaf controls the client.** The managed config is served by BayLeaf, and `opencode-tinfoil` accepts a
  `userCacheSecret` option (`opencode-tinfoil@0.3.1 dist/index.js:40`). A malicious remote config could set a
  secret BayLeaf knows, or pin a different plugin version. The plugin is published from `rndmcnlly/opencode-tinfoil`
  (npm `repository.url`), which is BayLeaf's operator. Today's defense is the existing advice to copy the config
  locally (`llms.ts:928-933`).
- **Campus Pass** users share one pool key (`api/src/utils/backend.ts:39`). With a per-user secret they get
  separate namespaces. Any campus client without a secret shares a tenant namespace with every other such client,
  so this is a cross-user probe, not just a BayLeaf one.
- Raw EHBP clients (curl, custom code) and the usage header row B are outside this protection.

## 4. Data leaving the enclave boundary (public code)

Control plane `api.tinfoil.sh`: per request api_key + model for admission (rows E, D), billing events with
token counts including cached tokens and the path (F), unknown-model strings (G), model list (`main.go:711-747`),
router config updates (`tinfoil-config.yml:15`, which cannot re-pin repos per `config.yml:1`). Tool calls carry a
signed usage context with an API-key hash (`toolruntime/runtime.go:120-140`). Exa receives search queries and
fetch URLs (K). Relay or network observers see the plaintext usage header (B), chunk sizes and timing.

## 5. Recommendations for BayLeaf

1. Docs (`sealed.ts:101-104`, README Sealed section, llms.txt Sealed section): state that confidentiality
   against a credential-holding BayLeaf depends on Tinfoil statelessness. The one known per-credential state is
   the vLLM prefix cache, which is isolated from BayLeaf only by the client's `user_cache_secret`. Tell users
   to keep the default persisted secret and never take one from BayLeaf, and tell raw/custom clients to set
   `user_cache_secret` in the sealed body.
2. Correct `sealed.ts:182`, `api/README.md:249`, `llms.ts:367`, `:984`: the usage header shows BayLeaf the
   model, cached and uncached prompt tokens, web-search calls and cost. "Cannot inspect" the model is false; only
   "cannot rewrite" holds.
3. Consider stripping `cached_prompt_tokens`/`uncached_prompt_tokens` (and maybe `model`) from the relayed header,
   with the caveat that BayLeaf code doing this is not a defense against BayLeaf.
4. Pin `tinfoil>=0.15,<0.16` in `proxy.py` and the docs. Before any SDK migration, require that the replacement
   still sends a stable `user_cache_secret` (add a harness check that a sealed request body carries one, from the
   client side).
5. Consider a BayLeaf harness test: two requests under one key, with different and same secrets, asserting
   `cached_prompt_tokens` is 0 across secrets. This would be the empirical companion to the ProVerif state variant.

## 6. Questions only Tinfoil can answer

1. Which release of each model, websearch and doc-upload enclave currently serves `deepseek-v4-1-flash`,
   `glm-5-3`, `kimi-k3-1-pro` and `decision-*`, and does DeepSeek run with prefix caching enabled?
2. Are model enclaves directly reachable with a `tk_` key, bypassing the router's salt injection? Do their shims
   accept a client-chosen `cache_salt`?
3. Does any control-plane or admin API expose per-request data (cached tokens, paths, model, timestamps) per key,
   and what are the retention periods for route-context, billing and unknown-model records? Does
   `usage-reporting-go` send the raw key or a hash?
4. Is `cache_route` enforced in production, and is KV offload ever to disk?
5. Exa terms: retention and ZDR status for queries; whether cache-only probing is intended.
6. Any planned stateful endpoints (Responses store, conversations, files, vector stores, batches)? Would Tinfoil
   commit to announcing them, given that §7.4 of the EHBP spec makes them a relay-readable surface?
