# CLAUDE.md — Generative multi-channel synth

## What this is
A rhythmic, generative multi-channel synthesizer running in the browser, played
from the computer keyboard. There are no notes: each channel is a self-running
voice that triggers itself from its own clock. Sound and rhythm are shaped
entirely through channel parameters.

## Stack
- TypeScript, Vite, Web Audio API.
- All DSP runs in an AudioWorklet. The main thread never generates audio.
- Plain web UI (no framework unless one becomes clearly necessary).
- Input: computer keyboard first; Web MIDI later through the same action layer.
- Tests: Vitest. DSP is tested offline, outside the browser.

## Architecture

### Per channel
Audio chain: oscillator → filter (lowpass/highpass) → amplifier → mixer → master.

### The cycle primitive (core abstraction)
One module covers clocks, LFOs and looping envelopes.
- State: phase in [0, 1), advancing by rate / sampleRate, wrapping at 1.
- Inputs: `rate` (Hz, modulated exponentially in octaves), `reset` (sets phase to 0).
- Outputs:
  - `shape`: phase through a waveform (sine, triangle, ramp, square) → LFO
  - `trigger`: a pulse on wrap-around → clock
  - `curve`: phase through a breakpoint curve → shaped LFO / looping envelope
- Rate must be modulatable, so one cycle can drive another's tempo.

### Envelopes
One-shot, fired by a trigger. Start with attack–decay; ADSR later.
Each channel has an amplitude envelope; a filter envelope follows.

### Modulation
Per-channel matrix: any source (cycle outputs, envelopes) → any target (pitch,
cutoff, resonance, amplitude, cycle rate), with signed depth.
Cross-channel routing comes later.

### State
- One parameter store is the single source of truth.
- UI and input layer read and write the store; they never own state.
- Parameters carry metadata: id, range, default, scaling (linear/exponential),
  unit, step sizes (fine/normal/coarse).
- The audio engine receives parameter changes and smooths them.

### Input layer
- Raw key events → abstract actions (`selectChannel(3)`, `increment(param, step)`,
  `trigger(channel)`, ...). Only this module knows about keys.
- Ignore OS key repeat; implement hold-to-ramp from keydown/keyup timing,
  with acceleration.
- Grammar: number keys select channel, letter keys select parameter, one fixed
  key pair adjusts, modifiers change step size, typed numbers set exact values.
- Prefer keys the browser does not claim; support F13–F24 (remapped via VIA on a
  Keychron keyboard, including a rotary encoder mapped to decrement/increment).

## Hard rules for DSP code
- Real-time safe: no allocation, no locks, no closures created, no console
  logging inside `process()`. Preallocate everything.
- Smooth every parameter that affects audio (one-pole smoothing is fine).
- Anti-alias oscillators (PolyBLEP for saw/square).
- Filter: TPT / Zavalishin state-variable filter, stable under fast modulation.
- Keep DSP in pure, framework-free modules that run in Node for tests.
- Guard against NaN/denormals; clamp output to [-1, 1] at the master.

## Testing
- Offline render: a script that runs the DSP for N seconds and writes a WAV,
  so changes can be listened to and compared.
- Unit tests for DSP: frequency accuracy, filter response at known points,
  envelope timing, cycle wrap/trigger timing, rate modulation, no NaN output.
- Unit tests for the input layer: key sequences → expected actions.

## Way of working
- Build in milestones; each one ends with something audible and playable.
  1. Skeleton: AudioWorklet, one sine channel, frequency/amplitude, WAV render
  2. Keyboard control: input layer, select-and-adjust, display, smoothing
  3. Oscillator waveforms with anti-aliasing
  4. State-variable filter
  5. Cycle as clock + amplitude envelope (first rhythmic sound)
  6. LFOs + modulation matrix, clock rate as a target
  7. Multiple channels, mixer, mute, cross-channel reset
  8. Breakpoint shapes, snapshots, presets
- Before a milestone, propose a short plan and the files you will touch.
- Explain DSP choices briefly and conceptually; the owner wants to understand
  the design, not just receive code.
- Ask when a design decision is open rather than silently picking one.

## Open decisions
- Number of channels: fixed (4 or 8?) or dynamic.
- Pitch: free frequency only, or optional scale quantization.
- Clocks: free-running per channel, or optionally divided from a master clock.
- Exact key layout for parameter groups.
