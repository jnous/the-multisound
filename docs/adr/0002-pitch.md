# 0002 — Pitch: free frequency with optional scale quantization

Status: accepted (2026-11-29)

## Decision
Pitch is a free frequency by default. Each channel can optionally quantize
to a scale. The PoC supports a single scale: A natural minor (A B C D E F G),
12-TET, A4 = 440 Hz.

## Consequences
- Quantization is a per-channel on/off parameter.
- It applies to the final pitch, after modulation, so pitch modulation of a
  quantized channel steps through scale notes rather than gliding.
- Root note and scale selection are later additions; the scale lives in one
  table so adding them changes data, not structure.
