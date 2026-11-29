# ProVerif on macOS: candidate skill notes

## Install (Apple Silicon, Homebrew opam)

- `opam init -y --bare --disable-sandboxing`, then
  `opam switch create fv ocaml-base-compiler.5.3.0 -y`. In non-interactive
  shells use `eval "$(opam env --switch=fv)"` or `opam exec --switch=fv -- ...`;
  `opam init` cannot update the shell.
- `opam install proverif` pulls `lablgtk` (GTK 2) for the interactive
  simulator and stops at a depext prompt for `gtk+`. Non-interactive runs
  answer "4" (abort). Skip it: download
  `https://bblanche.gitlabpages.inria.fr/proverif/proverif<ver>.tar.gz`,
  `opam install ocamlfind`, `./build -nointeract`, copy `proverif` into
  `$(opam var bin)`. About a minute.
- `brew install graphviz` enables `-graph <dir>`, which writes `traceN.dot`
  and `traceN.pdf` per attack. The directory must exist.
- `proverif --help | head -1` prints the version (`--version` is an unknown
  option).
- Runner scripts: macOS ships bash 3.2, where `"${arr[@]}"` on an empty array
  under `set -u` is an "unbound variable" error. Use `${arr[@]+"${arr[@]}"}`.

## Structuring models

- Put primitives in `foo.pvl` and load with `proverif -lib foo model.pv`
  (no extension on `-lib`). Keeps each variant file short.
- DH: `type G. type exponent. const g: G [data]. fun exp(G, exponent): G.`
  plus `equation forall x: exponent, y: exponent; exp(exp(g,x),y) = exp(exp(g,y),x).`
- KDF / hash / Export: plain `fun` constructors (no destructor) act as random
  oracles. AEAD: `fun aenc(k, n, m)` with
  `reduc forall k, n, m; adec(k, n, aenc(k, n, m)) = m.`; a failing destructor
  in `let x = adec(...) in` silently stops the process (the else branch, if any).
- Model an all-powerful relay by NOT writing a relay process: make its
  credentials `free x: bitstring.` (public) and let it be the channel.
- `fun f(...): t [private].` models an oracle only an honest party can compute
  (for example an LLM behind an enclave).
- `[data]` constructors are invertible by the attacker; use them for wire
  framing the relay may split and rebuild.

## Queries

- Always add a non-vacuity query: `query ...; event(ClientAccept(...)).`
  Expected output `RESULT not event(...) is false.` means the honest run is
  reachable. Without it, a typo that blocks the protocol makes every
  correspondence "true".
- `query secret x.` works on bound names and variables, but covers EVERY
  binding of that identifier, including inlined copies and other processes.
  Give the client's received value a unique name (`rc`, not `r`) or the query
  reports the enclave's answers to the attacker's own sessions.
- Event conjunctions are encoded automatically for `secret`; you do not need
  `event(E(x)) && attacker(x)` by hand.
- Correspondence: `event(A(x)) ==> event(B(x))`; injective with `inj-event`
  on both sides. Variables only in the conclusion are existential.
- When injective fails, ProVerif adds a line
  `RESULT (but event(...) ==> event(...) is true.)` telling you the
  non-injective version holds: that is the signature of a replay.
- To isolate replay from "attacker opened its own session", tag honest
  sessions with a ghost `table honest(x)` the client inserts and the server
  checks with `get honest(=x) in (event ...; P) else P`. Say in the write-up
  that it is instrumentation.

## Strong secrecy

- Use `choice[m0, m1]` in the process (diff-equivalence); result is
  `RESULT Observational equivalence is true.` or `... cannot be proved.`
  ("cannot be proved" is not a proof of attack).
- Keep diff models free of tables and ghost events; differ only where the
  secret enters.
- Pitfall: opaque values make equivalence too easy. If the attacker can never
  inspect a response (for example a private-function output with fresh
  randomness), the equivalence ignores the response path entirely. Add a
  destructor that lets content leak meaning, such as
  `reduc forall m, s; topic(answer(m, s)) = m.`, and confirm with a mutant.

## Reading output

- `grep '^RESULT'` for the summary. Traces print after
  "A more detailed output of the traces is available with" as a sequence of
  `new`, `out`, `in ... at {n} in copy a_k`, `event ... (goal)`. Different
  `copy` indices are different sessions of a replicated process; the same
  input delivered to two copies is a replay.
- ProVerif picks the simplest attacker values: `enc = g` stands for "the
  attacker's own key share". Translate back before explaining the attack.
- Variable names gain suffixes (`m_2`, `rn_6`); RESULT lines quote them, so
  copy them verbatim rather than retyping.

## Mutation testing (do this every time)

- Break the protocol in a temp copy (`sed` on the `.pvl` or process) and
  check the relevant queries flip. A model that cannot fail is not evidence.
- Expect blind spots: symbolic AEAD has no nonce-reuse weakness, so a
  constant nonce changes nothing. Record those as "does not show".

## Runtime

- Small two-party protocols with DH, unbounded sessions: well under a second
  each on an M3 Max. If something runs for minutes, look for an
  over-general replicated input or an equation creating loops.
