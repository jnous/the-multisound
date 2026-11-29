# 003 — PoC: milestones 1–8

Goal: every planned PoC feature playable in a browser. The owner is notified when done.
Each milestone: implement → unit tests → offline render → browser smoke test → commit + push.

## Shared design (decided up front so milestones compose)
- `src/params/spec.ts`: per-channel and global parameter specs (range, default,
  scaling, unit, fine/normal/coarse steps in normalized units). Built from the
  channel count (ADR 0001). Used by both the engine and the UI.
- `src/dsp/*`: pure modules, no DOM or worklet APIs, run in Node.
  `Engine` owns a preallocated channel pool (MAX_CHANNELS) and the master clock.
- `src/worklet/processor.ts`: thin AudioWorkletProcessor around `Engine`; params
  arrive as `{c, i, v}` messages (handled outside `process()`).
- `src/state/*`: `ParamStore` (single source of truth) + UI state; `applyAction`.
- `src/input/*`: `InputController` (key events → actions, hold-to-ramp, entry mode).
  Pure, with time injected, so it can be tested.
- `src/ui/*`: plain DOM display. `src/main.ts` wires everything.
- `scripts/render.ts`: offline WAV render through `Engine`.
- Browser smoke test: Playwright against `vite preview`.

## Milestones
- [x] 1 Skeleton: Vite/TS/Vitest, worklet, one sine channel (freq/amp), WAV render
- [ ] 2 Keyboard control: specs, store, actions, input layer, display, smoothing
- [ ] 3 Oscillator waveforms (PolyBLEP saw/square, triangle, sine)
- [ ] 4 TPT state-variable filter (LP/HP)
- [ ] 5 Master clock + bound channel clocks + amp envelope; scale quantization
- [ ] 6 LFOs, filter envelope, modulation slots, stepped clock-rate modulation
- [ ] 7 4 channels, mixer, mute, cross-channel reset
- [ ] 8 Breakpoint curves, snapshots, presets

## Review
