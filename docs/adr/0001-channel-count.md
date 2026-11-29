# 0001 — Channel count

Status: accepted (2026-11-29)

## Decision
The PoC ships with 4 channels. The target is a dynamic channel count.

## Consequences
- Channel count is runtime data, not a constant baked into structure: no code
  path, UI layout or key binding may assume exactly 4.
- The worklet preallocates a pool of channels up to a maximum and tracks how
  many are active, so adding a channel later needs no allocation in `process()`.
