import { CARD } from '../parameters.js';

// glass/gradient/gradient_reverse paint the same ::before layer: one class set
// by applyBarEffects (SHEEN_EFFECTS), not a 3-class :is() list.
const BAR_EFFECT_GRADIENTS = `.${CARD.style.dynamic.progressBar.effectSheen}`;

// The class and variable names every stylesheet builds its selectors from: a
// typo in one is a compile error.
const { sections: SECTION, elements: EL } = CARD.htmlStructure;
const BAR = EL.progressBar;
const DYN = CARD.style.dynamic;
const HIDDEN = DYN.hiddenComponent;
const SIZE = CARD.style.bar.sizeOptions;

export { BAR, BAR_EFFECT_GRADIENTS, DYN, EL, HIDDEN, SECTION, SIZE };
