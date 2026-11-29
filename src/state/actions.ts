/** Abstract actions: the only vocabulary between input devices and state. */
export type StepSize = 'fine' | 'normal' | 'coarse';

export type Action =
  | { type: 'selectChannel'; channel: number }
  /** Select a channel parameter; if the current one is in `keys`, move to the next. */
  | { type: 'selectParam'; keys: readonly string[] }
  | { type: 'adjust'; dir: 1 | -1; step: StepSize }
  | { type: 'adjustGlobal'; key: string; dir: 1 | -1; step: StepSize }
  /** Set the selected parameter to an exact value in display units (enums: 1-based option). */
  | { type: 'setValue'; value: number }
  | { type: 'entry'; text: string | null }
  | { type: 'toggleMute'; channel: number }
  | { type: 'trigger'; channel: number }
  | { type: 'triggerSelected' }
  | { type: 'snapshotStore'; slot: number }
  | { type: 'snapshotRecall'; slot: number }
  | { type: 'prefix'; prefix: string | null }
  | { type: 'loadPreset'; name: string }
  | { type: 'savePreset'; name: string }
  | { type: 'deletePreset'; name: string };
