# Formal verification passes: evidence

Dated run records for `playbooks/formal-verification.md`. Read only for diagnosis.

- 2026-11-29: first pass. A medium open-weight model (Lathe sandbox, OWUI) drafted
  Lean, LemmaScript/Dafny and CryptoVerif work on `claimOrigin.ts` and Sealed;
  independent reviewer agents found its Sealed models unfaithful (toy crypto,
  secret salt, no response direction, weak adversary). Follow-up spikes and fixes:
  #181 (fast-check, `bucketKey`), #182 (ProVerif EHBP + Tinfoil router source audit
  at v0.0.179), #183/#184 (Alloy, Rooms resurrection; Rooms 94f5ba63), #186/#187
  (Quint/TLC, Inboxes H1-H3; Inboxes 30fb7b7c), #185 (Hypothesis, retention
  cleanup; image 536797ae4857, first scheduled run 2026-11-30). Greptile ran out
  of credits and CodeRabbit hit its free limit mid-pass; #185 and #187 merged on
  earlier Greptile reviews with a note. Survey predicted FV would delete ~250 test
  lines; the Hypothesis property added ~110.
