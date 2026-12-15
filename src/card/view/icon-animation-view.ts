import { is } from '../../utils/common-checks.js';
import { ICON_ANIMATIONS, iconAnimationOf, ICON_ANIMATION_SPEEDS, SPEED_ANIMATIONS } from '../config/schema.js';
import { type JinjaState } from './jinja-state.js';

type IconAnimationViewDeps = {
  config: () => unknown;
  jinjaState: JinjaState;
  // The effect's own trigger, which reads the entity or its device.
  isTriggered: (effect: string) => boolean;
};

export class IconAnimationView {
  readonly #deps: IconAnimationViewDeps;

  constructor(deps: IconAnimationViewDeps) {
    this.#deps = deps;
  }

  // { effect, jinja } configured, pushed or not: iconAnimationActive === null
  // also means "no push yet".
  get hasJinja(): boolean {
    return is.nonEmptyString(iconAnimationOf(this.#deps.config()).jinja);
  }

  // The effect actually chosen: a Jinja-pushed { effect } (#155), else the
  // config's, in either icon_animation shape (schema.ts's enumOrJinjaTrigger).
  get effect(): string | null {
    const pushed = this.hasJinja ? this.#deps.jinjaState.iconAnimationEffect : null;
    if (pushed && ICON_ANIMATIONS.includes(pushed)) return pushed;
    return iconAnimationOf(this.#deps.config()).effect ?? null;
  }

  // A SPEED_ANIMATIONS effect's pace, from icon_animation.jinja's { speed }.
  get speed(): number {
    const { normal } = ICON_ANIMATION_SPEEDS;
    if (!SPEED_ANIMATIONS.includes(this.effect ?? '')) return normal;
    return ICON_ANIMATION_SPEEDS[this.#deps.jinjaState.iconAnimationSpeed ?? ''] ?? normal;
  }

  // The running animation: a configured Jinja decides alone, else the effect's
  // own trigger.
  get active(): string | null {
    const { effect } = this;
    if (!effect) return null;
    const running = this.hasJinja
      ? (this.#deps.jinjaState.iconAnimationActive ?? false)
      : this.#deps.isTriggered(effect);
    return running ? effect : null;
  }
}
