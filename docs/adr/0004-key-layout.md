# 0004 — Key layout

Status: accepted (2026-11-29); extended during PoC build (see "Additions")

## Decision
Bindings use `KeyboardEvent.code` (physical position), so the layout is the
same on any keyboard language. Frequent actions use only keys every laptop has
and the browser does not claim. Rarely changed settings (tempo, master volume)
are on-screen controls, not keys.

```
 1 2 3 4 …        select channel          Shift+digit: mute/unmute channel
 Q W E R T Y      oscillator/clock: wave, pitch, quantize, reset source, clock ratio, curve
 A S D F G H      filter: type, cutoff, resonance, env amount, env attack, env decay
 Z X C            amp: level, attack, decay
 U I              LFO 1 / LFO 2 (press again: rate ↔ shape)
 M                modulation slots (press repeatedly: source → target → depth, slots 1–4)
 - =   ↓ ↑        decrement / increment selected parameter
 Shift / Alt      coarse / fine step on decrement/increment
 Enter … Enter    type an exact value; Esc cancels
 Space            trigger the selected channel now
 , then 1–8       recall snapshot     . then 1–8   store snapshot
```

Rows follow the signal chain rather than mnemonic letters, which collide
(amp/attack) as parameters grow.

## Consequences
- Avoided entirely: Ctrl/Meta combinations (browser-reserved, e.g. Ctrl+W
  cannot be blocked), Alt+Left/Right (history navigation), Tab, F-keys for any
  essential action.
- F13–F24 are optional aliases only (e.g. a rotary encoder on F13/F14 for
  decrement/increment); nothing depends on them.
- More than 9 channels (ADR 0001) will need a channel-cycling key or two-digit
  selection; decided when dynamic channels arrive.

## Additions (PoC build)
- Filter envelope attack moved to G and decay to H (the original G = decay
  predated a filter-envelope attack parameter).
- A key bound to several parameters cycles through them on repeated presses;
  used for LFOs (U, I) and the modulation matrix (M), which has too many
  parameters for one key each. Modulation is slot-based: each of 4 slots routes
  one source to one target with a signed depth.
- Space triggers the selected channel; `,`/`.` + digit recall/store snapshots.
