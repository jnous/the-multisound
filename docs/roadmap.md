# Roadmap

Each milestone ends with something audible and playable.

1. Skeleton: AudioWorklet, one sine channel, frequency/amplitude, WAV render
2. Keyboard control: input layer, select-and-adjust, display, smoothing
3. Oscillator waveforms with anti-aliasing
4. State-variable filter
5. Cycle as clock + amplitude envelope (first rhythmic sound)
6. LFOs + modulation matrix, clock rate as a target
7. Multiple channels, mixer, mute, cross-channel reset
8. Breakpoint shapes, snapshots, presets

## Open decisions
Once settled, record each as an ADR in `docs/adr/NNNN-<slug>.md` and remove it
from this list.

- Number of channels: fixed (4 or 8?) or dynamic.
- Pitch: free frequency only, or optional scale quantization.
- Clocks: free-running per channel, or optionally divided from a master clock.
- Exact key layout for parameter groups.
