/** Main thread → worklet messages. */
export type ToEngine =
  | { type: 'param'; c: number; i: number; v: number }
  | { type: 'trigger'; c: number };
