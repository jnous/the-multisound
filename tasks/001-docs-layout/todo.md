# 001 — Split preliminary brief out of CLAUDE.md

Goal: CLAUDE.md holds only what an agent needs on every task; design and
planning content moves to docs where it can grow.

## Plan
- [x] `docs/architecture.md` — signal chain, cycle primitive, envelopes,
      modulation, parameter store, input layer (moved verbatim, light edits only)
- [x] `docs/roadmap.md` — milestones 1–8 + open decisions
      (decisions get recorded as ADRs in `docs/adr/` once settled)
- [x] `CLAUDE.md` distilled to: what it is (2–3 lines), stack, hard DSP rules,
      testing rules, way of working, doc map
- [x] Verify: every line of the original brief lands in exactly one place
      (diff original vs. union of new files)
- [x] Commit

## Review
Done. CLAUDE.md 92 → 39 lines. Moved: design detail (cycle primitive, envelopes,
modulation, parameter metadata, key grammar, PolyBLEP/TPT SVF/one-pole) →
architecture.md; milestones + open decisions → roadmap.md. Coverage checked by
grepping each original line against the new files; all misses were rewordings
with content preserved.
