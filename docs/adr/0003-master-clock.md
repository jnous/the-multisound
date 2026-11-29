# 0003 — Channel clocks bound to a master clock

Status: accepted (2026-11-29)

## Decision
Channel clocks run at a ratio of one master clock (tempo in BPM) instead of
free-running in Hz. This keeps channels rhythmically related.

## Consequences
- A channel clock's rate is `master rate × ratio`, with the ratio chosen from a
  fixed set of musical divisions/multiples.
- Clock phase is derived from the master phase, so bound clocks never drift
  apart.
- Modulating a bound clock's rate steps through the ratio set; it never
  produces an unsynced rate.
- Free-running clocks may return later as an option.
- Cycles used as LFOs are not affected by this decision.
