#!/usr/bin/env bash
# Sensitivity check: break the protocol on purpose and confirm the queries notice.
# A model whose queries stay "true" under a real break proves nothing.
# Mutants are written to a temp dir; the checked-in models are not modified.
set -euo pipefail
cd "$(dirname "$0")"
PROVERIF="${PROVERIF:-$(command -v proverif || echo "$HOME/.opam/fv/bin/proverif")}"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
here="$PWD"

# M1: response key ignores the HPKE export secret (salt-only KDF).
sed 's/hkdf_extract(enc, rn, hpke_export(ks_exp(ss, ehbp_request), ehbp_response))/hkdf_extract(enc, rn, ehbp_response)/' ehbp.pvl > "$T/m1.pvl"
# M2: KEM shared secret ignores the DH value (anyone can derive it from enc).
sed 's/kem_ss(dh, enc, pkS)\./kem_ss(g, enc, pkS)./' ehbp.pvl > "$T/m2.pvl"
# M3: response nonce is a constant instead of random(32).
sed 's/new rn: bitstring;                      (\* SPEC 4.4.1 step 2: random(32) \*)/let rn = seq1 in/' ehbp_main.pv > "$T/m3.pv"
for m in m1 m2; do grep -q 'kem_ss(g, enc\|hkdf_extract(enc, rn, ehbp_response)' "$T/$m.pvl" || { echo "mutation $m did not apply"; exit 1; }; done
grep -q 'let rn = seq1' "$T/m3.pv" || { echo "mutation m3 did not apply"; exit 1; }

run() { echo "== $1"; "$PROVERIF" -lib "$2" "$3" | grep -E '^RESULT' | sort -u; }
run "M1 main"   "$T/m1"        "$here/ehbp_main.pv"
run "M1 strong" "$T/m1"        "$here/ehbp_q1q2_strong.pv"
run "M2 main"   "$T/m2"        "$here/ehbp_main.pv"
run "M2 strong" "$T/m2"        "$here/ehbp_q1q2_strong.pv"
run "M3 main"   "$here/ehbp"   "$T/m3.pv"
