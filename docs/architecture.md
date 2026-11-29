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

## State
- One parameter store is the single source of truth.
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
