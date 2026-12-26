import { CARD } from '../parameters.js';

// glass/gradient/gradient_reverse paint the same ::before layer: one class set
// by applyBarEffects (SHEEN_EFFECTS), not a 3-class :is() list.
const BAR_EFFECT_GRADIENTS = `.${CARD.style.dynamic.progressBar.effectSheen}`;

export { BAR_EFFECT_GRADIENTS };
