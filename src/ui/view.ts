import { quantize } from '../dsp/scale';
import { formatValue, noteName } from '../params/format';
import { CH, CHANNEL_SPECS, GLOBAL_SPECS } from '../params/spec';
import { keyLabelFor } from '../input/keymap';
import { CURVES } from '../dsp/curve';
import type { App } from '../state/app';
import { SNAPSHOT_SLOTS, type Library } from '../state/library';
import { GLOBAL } from '../state/store';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
};

/** Small inline drawing of a breakpoint curve. */
function curveSvg(curve: number): SVGSVGElement {
  const pts = CURVES[curve] ?? CURVES[0];
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-1 -1 42 14');
  svg.setAttribute('class', 'curve');
  const line = document.createElementNS(ns, 'polyline');
  const coords: string[] = [];
  for (let k = 0; k < pts.length; k += 2) coords.push(`${pts[k] * 40},${12 - pts[k + 1] * 12}`);
  line.setAttribute('points', coords.join(' '));
  svg.append(line);
  return svg;
}

/** A button that never takes keyboard focus, so Space/Enter stay with the synth. */
export function button(label: string, onClick: () => void): HTMLButtonElement {
  const b = h('button', '', label);
  b.tabIndex = -1;
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', onClick);
  return b;
}

/** Plain DOM display. Reads state; writes only through `app.dispatch`. */
export class View {
  readonly root = h('div', 'synth');
  private readonly globals = h('div', 'globals');
  private readonly grid = h('table', 'grid');
  private readonly status = h('div', 'status');
  private pending = false;

  private readonly libraryBar = h('div', 'library');
  private readonly presetSelect = h('select');
  private readonly slots: HTMLButtonElement[] = [];
  private activeSlot = -1;

  constructor(private readonly app: App, private readonly library: Library) {
    this.root.append(this.globals, this.libraryBar, this.grid, this.status);
    this.buildLibrary();
    app.store.subscribe(() => this.schedule());
    app.onUiChange(() => this.schedule());
    this.buildGlobals();
    this.render();
  }

  private schedule(): void {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      this.render();
    });
  }

  private buildGlobals(): void {
    GLOBAL_SPECS.forEach((s, i) => {
      const box = h('span', 'global');
      const val = h('span', 'value');
      val.dataset.global = String(i);
      box.append(h('span', 'label', s.label),
        button('−', () => this.app.dispatch({ type: 'adjustGlobal', key: s.key, dir: -1, step: 'normal' })),
        val,
        button('+', () => this.app.dispatch({ type: 'adjustGlobal', key: s.key, dir: 1, step: 'normal' })));
      this.globals.append(box);
    });
  }

  private buildLibrary(): void {
    const sel = this.presetSelect;
    sel.id = 'preset';
    sel.addEventListener('change', () => {
      this.app.dispatch({ type: 'loadPreset', name: sel.value });
      sel.blur(); // give the keyboard back to the synth
    });
    const save = button('save as…', () => {
      const name = prompt('Preset name')?.trim();
      if (name) this.app.dispatch({ type: 'savePreset', name });
    });
    const del = button('delete', () => {
      if (!this.library.isFactory(sel.value) && confirm(`Delete preset "${sel.value}"?`))
        this.app.dispatch({ type: 'deletePreset', name: sel.value });
    });
    del.id = 'preset-delete';
    const snaps = h('span', 'snapshots');
    snaps.append(h('span', 'label', 'snapshots'));
    for (let i = 0; i < SNAPSHOT_SLOTS; i++) {
      const b = button(String(i + 1), () => {}); // click recalls, shift-click stores
      b.addEventListener('click', (e) => {
        this.app.dispatch(e.shiftKey ? { type: 'snapshotStore', slot: i } : { type: 'snapshotRecall', slot: i });
      });
      b.title = 'click: recall · shift-click: store';
      b.dataset.slot = String(i);
      this.slots.push(b);
      snaps.append(b);
    }
    this.libraryBar.append(h('span', 'label', 'preset'), sel, save, del, snaps);
  }

  /** Called by the owner after a preset or snapshot changes what is current. */
  setCurrent(preset: string | null, slot: number): void {
    if (preset !== null) this.presetSelect.dataset.current = preset;
    this.activeSlot = slot;
    this.schedule();
  }

  private renderLibrary(): void {
    const sel = this.presetSelect;
    const names = this.library.presetNames();
    if (sel.options.length !== names.length || names.some((n, i) => sel.options[i].value !== n))
      sel.replaceChildren(...names.map((n) => {
        const o = h('option', '', this.library.isFactory(n) ? n : `${n} *`);
        o.value = n;
        return o;
      }));
    sel.value = sel.dataset.current ?? names[0];
    this.slots.forEach((b, i) => {
      b.classList.toggle('filled', this.library.snapshot(i) !== null);
      b.classList.toggle('active', i === this.activeSlot);
    });
  }

  render(): void {
    const { store, ui } = this.app;
    this.renderLibrary();
    this.globals.querySelectorAll<HTMLElement>('[data-global]').forEach((el) => {
      const i = Number(el.dataset.global);
      el.textContent = formatValue(GLOBAL_SPECS[i], store.get(GLOBAL, i));
    });

    const rows: HTMLTableRowElement[] = [];
    const head = h('tr');
    head.append(h('th', 'key', 'key'), h('th', '', 'param'));
    for (let c = 0; c < store.channelCount; c++) {
      const muted = 'mute' in CH && store.get(c, CH.mute) ? ' muted' : '';
      head.append(h('th', `ch${c === ui.channel ? ' sel' : ''}${muted}`, `ch ${c + 1}`));
    }
    rows.push(head);
    CHANNEL_SPECS.forEach((s, i) => {
      const tr = h('tr', s.key === ui.param ? 'sel' : '');
      tr.append(h('td', 'key', s.key === 'mute' ? '⇧n' : keyLabelFor(s.key) ?? ''), h('td', 'label', s.label));
      for (let c = 0; c < store.channelCount; c++) {
        const v = store.get(c, i);
        let text = formatValue(s, v);
        if (s.key === 'pitch') text += store.get(c, CH.quantize) ? ` → ${noteName(quantize(v))}` : ` ${noteName(v)}`;
        const td = h('td', `value${c === ui.channel ? ' selch' : ''}${c === ui.channel && s.key === ui.param ? ' cur' : ''}`, text);
        if (s.key === 'curve') td.append(curveSvg(v));
        td.dataset.channel = String(c);
        td.dataset.param = s.key;
        td.addEventListener('click', () => {
          this.app.dispatch({ type: 'selectChannel', channel: c });
          if (ui.param !== s.key) this.app.dispatch({ type: 'selectParam', keys: [s.key] });
        });
        tr.append(td);
      }
      rows.push(tr);
    });
    this.grid.replaceChildren(...rows);

    const spec = CHANNEL_SPECS[CH[ui.param]];
    this.status.textContent =
      ui.entry !== null ? `ch ${ui.channel + 1} ${spec.label} = ${ui.entry}▌  (Enter to set, Esc to cancel)`
      : ui.prefix !== null ? `snapshot ${ui.prefix}: press 1–8`
      : `ch ${ui.channel + 1} · ${spec.label}`;
  }
}
