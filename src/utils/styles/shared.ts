import { CARD } from '../parameters.js';

// glass/gradient/gradient_reverse paint the same ::before layer: one class set
// by applyBarEffects (SHEEN_EFFECTS), not a 3-class :is() list.
const BAR_EFFECT_GRADIENTS = `.${CARD.style.dynamic.progressBar.effectSheen}`;

// ViewCore.isDownBar, set by HACore with the base classes.
const DOWN_BAR = '.down-bar';

export { BAR_EFFECT_GRADIENTS, DOWN_BAR };
