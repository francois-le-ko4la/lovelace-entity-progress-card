import { is } from '../../utils/common-checks.js';
import { type Config } from '../../utils/types.js';
import { type JinjaState } from './jinja-state.js';
import { type EntityHelper } from '../values/entity-helper.js';
import { AlertBounds } from './alert-bounds.js';
import { isFaultState } from './bound-value.js';

type AlertKey = 'color' | 'highlight' | 'label' | 'animation';

type AlertRuns = { ping: boolean; blink: boolean; pill: boolean };

type AlertViewDeps = {
  config: () => Config['alert_when'];
  jinjaState: JinjaState;
  // The value above/below compare against; null on a template view (its
  // schema has only the Jinja trigger).
  reading: () => EntityHelper | null;
};

// alert_when's look: an Advanced-mode override wins over the config; each
// getter brings its own default for when neither says anything.
export class AlertView {
  readonly #deps: AlertViewDeps;
  readonly #bounds: AlertBounds;

  constructor(deps: AlertViewDeps) {
    this.#deps = deps;
    this.#bounds = new AlertBounds({ config: deps.config, jinjaState: deps.jinjaState });
  }

  apply() {
    this.#bounds.apply();
  }

  refresh(durationUnit: string | null) {
    this.#bounds.refresh(durationUnit);
  }

  // Advanced mode: the trigger IS the Jinja result - true or an override
  // object both mean active. Otherwise the value against above/below.
  get isActive(): boolean {
    if (this.hasJinja) {
      const result = this.#deps.jinjaState.alertResult;
      return result === true || is.plainObject(result);
    }
    const reading = this.#deps.reading();
    if (!this.#deps.config() || !reading?.isUsable || isFaultState(reading.state)) return false;
    const value = reading.current;
    if (!is.number(value)) return false;
    const { above, below } = this.#bounds;
    return (is.number(above) && value > above) || (is.number(below) && value < below);
  }

  get hasJinja(): boolean {
    return is.nonEmptyString(this.#deps.config()?.jinja);
  }

  #option(key: AlertKey): string | undefined {
    const result = this.#deps.jinjaState.alertResult;
    const override = is.plainObject(result) ? result[key] : undefined;
    return is.nonEmptyString(override) ? override : this.#deps.config()?.[key];
  }

  get color(): string | null {
    return this.#option('color') ?? null;
  }

  get highlight(): string {
    return this.#option('highlight') ?? 'border';
  }

  get label(): string {
    return this.#option('label') ?? '';
  }

  // No `animation`: the pre-1.6 default for `highlight`, so old configs look
  // the same.
  get animation(): string | null {
    if (!this.#deps.config()) return null;
    return this.#option('animation') ?? (this.highlight === 'background' ? 'static' : 'blink');
  }

  // What an active alert animates outside the card's own classes: a copy of the
  // card (ping, blink) or of the pill.
  get runs(): AlertRuns {
    const { animation, highlight } = this;
    const onPill = highlight === 'label';
    return {
      ping: animation === 'ping' && !onPill,
      blink: animation === 'blink' && highlight === 'border',
      pill: animation === 'ping' && onPill,
    };
  }

  // The elements this config can need, none without alert_when; Advanced mode
  // may push any look.
  get parts(): { layer: boolean; tint: boolean; pillPing: boolean } {
    const { hasJinja, highlight, runs } = this;
    return {
      layer: hasJinja || runs.ping || runs.blink,
      tint: hasJinja || highlight === 'background',
      pillPing: hasJinja || runs.pill,
    };
  }
}

export type { AlertRuns };
