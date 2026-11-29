# The Multisound

Rhythmic, generative multi-channel synthesizer in the browser, played from the
computer keyboard. No notes: each channel is a self-running voice clocked by
its own cycle.

## Docs
- `docs/architecture.md` — signal chain, cycle primitive, modulation, state, input layer
- `docs/roadmap.md` — milestones and open decisions
- `docs/adr/` — settled design decisions

## Stack
- TypeScript, Vite, Web Audio API; Vitest for tests.
- All DSP runs in an AudioWorklet. The main thread never generates audio.
- Plain web UI; no framework unless one becomes clearly necessary.

## Hard rules for DSP code
- Real-time safe: no allocation, no locks, no closures created, no console
  logging inside `process()`. Preallocate everything.
- Smooth every parameter that affects audio.
- Anti-alias oscillators.
- Keep DSP in pure, framework-free modules that run in Node for tests.
- Guard against NaN/denormals; clamp output to [-1, 1] at the master.

## State and input
- The parameter store is the single source of truth; UI and input only read/write it.
- Only the input layer knows about keys; everything else sees abstract actions.

## Commands
- `npm run dev` — play in the browser · `npm test` — unit tests · `npm run typecheck`
- `npm run render -- --seconds 8 --preset "Minor machine"` — offline WAV to `out/`
- `npm run smoke` — build + headless-browser test of the real UI (Playwright)

## Testing
- Offline render script: run the DSP for N seconds, write a WAV to listen and compare.
- DSP unit tests: frequency accuracy, filter response at known points, envelope
  timing, cycle wrap/trigger timing, rate modulation, no NaN output.
- Input layer unit tests: key sequences → expected actions.

## Way of working
- Before a milestone, propose a short plan and the files you will touch.
- Explain DSP choices briefly and conceptually; the owner wants to understand
  the design, not just receive code.
- Ask when a design decision is open rather than silently picking one.
