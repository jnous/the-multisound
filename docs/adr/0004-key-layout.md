# 0004 — Key layout

Status: accepted (2026-11-29)

## Decision
Bindings use `KeyboardEvent.code` (physical position), so the layout is the
same on any keyboard language. Frequent actions use only keys every laptop has
and the browser does not claim. Rarely changed settings (tempo, master volume)
are on-screen controls, not keys.

```
 1 2 3 4 …        select channel          Shift+digit: mute/unmute channel
 Q W E R T        oscillator: wave, pitch, quantize, ·, clock ratio
 A S D F G        filter: type, cutoff, resonance, env amount, env decay
 Z X C V          amp: level, attack, decay, ·
 - =   ↓ ↑        decrement / increment selected parameter
 Shift / Alt      coarse / fine step on decrement/increment
 Enter … Enter    type an exact value; Esc cancels
```

Rows follow the signal chain rather than mnemonic letters, which collide
(amp/attack) as parameters grow.

## Consequences
- Avoided entirely: Ctrl/Meta combinations (browser-reserved, e.g. Ctrl+W
  cannot be blocked), Alt+Left/Right (history navigation), Tab, F-keys for any
  essential action.
- F13–F24 are optional aliases only (e.g. a rotary encoder on F13/F14 for
  decrement/increment); nothing depends on them.
- Free slots (`·`) and the remaining letters are reserved for later parameters;
  the modulation matrix layout is decided in milestone 6.
- More than 9 channels (ADR 0001) will need a channel-cycling key or two-digit
  selection; decided when dynamic channels arrive.
