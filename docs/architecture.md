# Architecture

## Per channel
Audio chain: oscillator → filter (lowpass/highpass) → amplifier → mixer → master.

Each channel is a self-running voice that triggers itself from its own clock.
There are no notes; sound and rhythm are shaped entirely through channel
parameters.

## The cycle primitive (core abstraction)
One module covers clocks, LFOs and looping envelopes.
- State: phase in [0, 1), advancing by rate / sampleRate, wrapping at 1.
- Inputs: `rate` (Hz, modulated exponentially in octaves), `reset` (sets phase to 0).
- Outputs:
  - `shape`: phase through a waveform (sine, triangle, ramp, square) → LFO
  - `trigger`: a pulse on wrap-around → clock
  - `curve`: phase through a breakpoint curve → shaped LFO / looping envelope
- Rate must be modulatable, so one cycle can drive another's tempo.

## Envelopes
One-shot, fired by a trigger. Start with attack–decay; ADSR later.
Each channel has an amplitude envelope; a filter envelope follows.

## Modulation
Per-channel matrix: any source (cycle outputs, envelopes) → any target (pitch,
cutoff, resonance, amplitude, cycle rate), with signed depth.
Cross-channel routing comes later.

PoC implementation (`src/dsp/modulation.ts`, `src/dsp/channel.ts`):
- 4 slots per channel, each `source → target × depth` (depth −1..1); slots on
  the same target add.
- Sources: LFO 1, LFO 2 (bipolar), amp envelope, filter envelope, clock curve
  (the channel's breakpoint curve run by its clock phase: a looping envelope
  locked to the rhythm), all 0..1 except the LFOs.
- Targets and what depth 1 means: pitch ±2 oct, cutoff ±6 oct, resonance ±1,
  level ±1, clock rate ±8 ratio steps (stepped, ADR 0003), LFO rates ±4 oct.
- Modulation is evaluated per sample; clock-rate modulation uses the previous
  sample's value (one sample of latency).

## Clocks
A master clock counts beats at the global tempo. Each channel clock is bound
to it at a ratio (ADR 0003): its position is `(beats − origin) × ratio`, so
clocks stay phase-aligned. Cross-channel reset restarts a clock (sets `origin`)
when its source channel fires; chains resolve within the same sample.

## Breakpoint curves
Fixed set of named curves (`src/dsp/curve.ts`): points `(x, y)` linearly
interpolated, equal `x` makes a jump. Each channel picks one; it drives the
clock-curve source and the LFOs' `curve` shape.

## State
- One parameter store is the single source of truth (`src/state/store.ts`).
- Snapshots (8 slots) and user presets are copies of all values, persisted in
  `localStorage`; factory presets live in `src/presets.ts`. Loading replaces
  everything: missing keys fall back to defaults.
- UI and input layer read and write the store; they never own state.
- Parameters carry metadata: id, range, default, scaling (linear/exponential),
  unit, step sizes (fine/normal/coarse).
- The audio engine receives parameter changes and smooths them.

## Input layer
- Raw key events → abstract actions (`selectChannel(3)`, `increment(param, step)`,
  `trigger(channel)`, ...). Only this module knows about keys.
- Web MIDI later, through the same action layer.
- Ignore OS key repeat; implement hold-to-ramp from keydown/keyup timing,
  with acceleration.
- Grammar: number keys select channel, letter keys select parameter, one fixed
  key pair adjusts, modifiers change step size, typed numbers set exact values.
- Prefer keys the browser does not claim; support F13–F24 (remapped via VIA on a
  Keychron keyboard, including a rotary encoder mapped to decrement/increment).

## DSP choices
- Oscillators: anti-aliased, PolyBLEP for saw/square.
- Filter: TPT / Zavalishin state-variable filter, stable under fast modulation.
- Parameter smoothing: one-pole is sufficient.
