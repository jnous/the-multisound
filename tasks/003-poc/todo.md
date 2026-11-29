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
- [x] 2 Keyboard control: specs, store, actions, input layer, display, smoothing
- [x] 3 Oscillator waveforms (PolyBLEP saw/square, triangle, sine)
- [x] 4 TPT state-variable filter (LP/HP)
- [x] 5 Master clock + bound channel clocks + amp envelope; scale quantization
- [x] 6 LFOs, filter envelope, modulation slots, stepped clock-rate modulation
- [x] 7 4 channels, mixer, mute, cross-channel reset
- [x] 8 Breakpoint curves, snapshots, presets

## Review
All 8 milestones done; each verified by unit tests (74), an offline render and
the Playwright browser smoke test (18 steps over the real UI), then pushed.

Decisions taken while building (no owner input; easy to revisit):
- Modulation matrix is slot-based (4 slots × source/target/depth), not a full
  source × target grid: keyboard-editable via one cycling key (M). ADR 0004.
- Filter env attack/decay on G/H (ADR 0004 originally had decay on G).
- Quantization snaps after modulation (ADR 0002).
- Reset by another channel also fires the reset channel (like hard sync).
- Triangle oscillator is not band-limited (corner aliasing falls at 12 dB/oct).

Known limits / next candidates:
- Breakpoint curves are a fixed set of 8; no curve editor yet.
- Presets live in localStorage only (no export/import).
- Channel count is fixed at 4 in `src/main.ts`; engine pool supports 16.
- Clock ratios are a fixed set; no swing.
