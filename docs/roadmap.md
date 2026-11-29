# Roadmap

Each milestone ends with something audible and playable. Milestones 1–8
(the PoC) are done; see `tasks/003-poc/todo.md` for what was built and its limits.

1. Skeleton: AudioWorklet, one sine channel, frequency/amplitude, WAV render
2. Keyboard control: input layer, select-and-adjust, display, smoothing
3. Oscillator waveforms with anti-aliasing
4. State-variable filter
5. Cycle as clock + amplitude envelope (first rhythmic sound)
6. LFOs + modulation matrix, clock rate as a target
7. Multiple channels, mixer, mute, cross-channel reset
8. Breakpoint shapes, snapshots, presets

## Decided
- [0001](adr/0001-channel-count.md) — 4 channels for the PoC, dynamic later
- [0002](adr/0002-pitch.md) — free pitch with optional quantization; A minor for the PoC
- [0003](adr/0003-master-clock.md) — channel clocks bound to a master clock; rate modulation is stepped
- [0004](adr/0004-key-layout.md) — key layout

## Open decisions
Once settled, record each as an ADR in `docs/adr/NNNN-<slug>.md` and remove it
from this list.

None currently.
