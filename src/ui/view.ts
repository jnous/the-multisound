import { quantize } from '../dsp/scale';
import { formatValue, noteName } from '../params/format';
import { CH, CHANNEL_SPECS, GLOBAL_SPECS } from '../params/spec';
import { keyLabelFor } from '../input/keymap';
import type { App } from '../state/app';
import { GLOBAL } from '../state/store';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
};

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

  constructor(private readonly app: App) {
    this.root.append(this.globals, this.grid, this.status);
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

  render(): void {
    const { store, ui } = this.app;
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
      tr.append(h('td', 'key', keyLabelFor(s.key) ?? ''), h('td', 'label', s.label));
      for (let c = 0; c < store.channelCount; c++) {
        const v = store.get(c, i);
        let text = formatValue(s, v);
        if (s.key === 'pitch') text += store.get(c, CH.quantize) ? ` → ${noteName(quantize(v))}` : ` ${noteName(v)}`;
        const td = h('td', `value${c === ui.channel ? ' selch' : ''}${c === ui.channel && s.key === ui.param ? ' cur' : ''}`, text);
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
