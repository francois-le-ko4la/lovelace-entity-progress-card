import { CARD } from '../../../utils/parameters.js';
import { is, textOf } from '../../../utils/common-checks.js';
import { SHEEN_EFFECTS, resolveBarEffects } from '../../config/schema.js';
import type { ViewCore } from '../../view/core.js';
import type { CardDom } from '../../dom/dom-keys.js';

const { wave: WAVE, boil: BOIL } = CARD.style.dynamic.progressBar.effect;
// boil's count (bar-variants.ts BOIL_BUBBLES); wave shows the first four.
const BUBBLE_COUNT = 9;

// Created once, the first time wave or boil applies: no node on other bars.
const addBubbles = (card: HTMLElement | undefined) => {
  const inner = card?.querySelector(`.${CARD.htmlStructure.elements.progressBar.inner.class}.positive`);
  if (!inner || inner.querySelector('.wave-bubbles')) return;
  const bubbles = document.createElement('span');
  bubbles.className = 'wave-bubbles';
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const bubble = document.createElement('span');
    bubble.className = 'wave-bubble';
    bubbles.append(bubble);
  }
  inner.append(bubbles);
};

// The effects now on the bar; null when nothing was decided.
const applyBarEffects = (
  { view, dom }: { view: ViewCore; dom: CardDom },
  jinjaEffect: string[] | null,
): string[] | null => {
  if (!view.barEffectsEnabled) return null;
  const isJinja = is.jinja(view.config.bar_effect);
  if (isJinja && !jinjaEffect) return null;

  const requested = isJinja ? (jinjaEffect ?? []) : is.array(view.config.bar_effect) ? view.config.bar_effect : [];
  const resolved = resolveBarEffects(view.config, requested);
  if (resolved.includes(WAVE.label) || resolved.includes(BOIL.label))
    addBubbles(dom.get(CARD.htmlStructure.card.element));

  Object.values(CARD.style.dynamic.progressBar.effect).forEach((effect) => {
    dom.toggleClass(CARD.htmlStructure.card.element, effect.class, resolved.includes(effect.label));
  });
  dom.toggleClass(
    CARD.htmlStructure.card.element,
    CARD.style.dynamic.progressBar.effectSheen,
    resolved.some((label) => SHEEN_EFFECTS.includes(label)),
  );
  return resolved;
};

// CF5 - issue (critical) resolved - render_template returns native types: a
// template yielding a list (e.g. {{ ['glass'] }}) crashed on .split()
const barEffectsOf = (content: unknown): string[] =>
  (is.array(content) ? content : textOf(content).split(',')).map((s: unknown) => textOf(s).trim());

export { applyBarEffects, barEffectsOf };
