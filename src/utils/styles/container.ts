import { css } from './css-tag.js';
import { BAR, DYN, EL, HIDDEN, SECTION } from './shared.js';

const CONTAINER_CSS = css`
/* =============================================================================
   MAIN CONTAINER
   ============================================================================= */

.${SECTION.container.class} {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--current-container-gap, var(--spacing));
  width: 100%;
  height: 100%;
  overflow: var(--current-container-overflow, visible);
  /* --current-specific-padding-top: a dedicated override slot (see
     .rainbow-full-bar below) - a name nothing else declares can't be shadowed
     by an intermediate element redeclaring the same variable. */
  padding-top: var(--current-specific-padding-top, var(--current-container-padding-top, 0));
  /* Transparent to clicks by default (ha-tile-container's .content does the
     same): anything not explicitly re-enabled falls through to .ripple-zone
     underneath instead of being captured here. Inherited by descendants. */
  pointer-events: none;
}

.horizontal {
  --current-container-padding-top: 0;
  --current-container-overflow: visible;
  --current-container-gap: var(--spacing);
}

.vertical {
  --current-container-overflow: hidden;
  --current-container-gap: var(--spacing);
}

.${SECTION.container.class}.vertical {
  flex-direction: column;
  box-sizing: border-box;
}

.vertical.default {
  --current-container-padding-top: var(--progress-size);
}

/* The badge sits --badge-offset outside the icon's own box, and vertical clips
   its container: since 1.6.1 a vertical card is exactly as tall as its parts,
   so only .vertical.default's own padding above still leaves the overhang any
   room - every other bar_position cut its top edge off. Written against the
   container and not ha-card, which carries .vertical too: the container
   redeclares the variable for itself, so a card-level rule never reaches it.
   ha-card's own overflow: hidden still holds the outer edge. */
.${DYN.show}-${EL.badge.container.class}
  .${SECTION.container.class}.vertical,
ha-card.${DYN.barAroundIcon} .${SECTION.container.class}.vertical {
  /* bar_position: icon's ring overhangs the icon's box the same way. */
  --current-container-overflow: visible;
}

.type-entities .${SECTION.container.class} {
  --current-container-gap: var(--gap-entities);
}

.${DYN.marginless} .${SECTION.container.class} {
  --current-container-padding-top: 0;
}

/* =============================================================================
   TOP, BELOW & BOTTOM
   ============================================================================= */

ha-card.below {
  --current-card-padding: var(--spacing);
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: var(--spacing);
}

ha-card.below > .container {
  flex: 1 1 auto;
  min-height: 0;
}

ha-card.below .${BAR.container.class} {
  --current-progress-container-height: var(--progress-size);
}

.below-container {
  width: 100%;
  display: flex;
  overflow: hidden;
  /* This box hard-codes the bar's row height independently of
     --current-progress-container-height, so the rainbow_full + vertical +
     below override further down needs its own fallback slot here too. */
  height: var(--current-specific-progress-container-height, var(--progress-size));
  flex-shrink: 0;
}
.${HIDDEN.progress_bar.class} .below-container {
  display: none;
}

.bottom-container, .top-container {
  position: absolute;
  width: 100%;
  left: 0;
}

.top-container {
  top: 0;
}

.bottom-container {
  bottom: 0;
}

.bottom-container .bar-container,
.top-container .bar-container {
  height: var(--progress-size);
}

ha-card.background {
  --progress-size: 100%;
  --progress-container-height: 100%;
}

.background-container {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  z-index: 0;
}

/* No position: the pill and the trend arrow would leave the card's corner for
   this box's. ha-card is a flex box, z-index needs none. */
.background .${SECTION.container.class} {
  z-index: 1;
}

/* The bar is appended after everything (see wrapWithBarPosition) and .container
   has a z-index here, so both painted over the card ripple and swallowed the
   hover feedback. Above both, which is where every other position has it: there
   .container is unpositioned, hence below the ripple to begin with. */
.background .${SECTION.rippleZone.class} {
  z-index: 2;
}

/* An icon with its own action must sit over the card's click target. */
.background.${DYN.clickable.icon} .${SECTION.container.class} {
  z-index: 3;
}

:is(.background-container)
  :is(.${BAR.bar.class},
    .${BAR.inner.class}) {
  --bar-radius: 0;
  --inner-radius: 0;
}
`;

export { CONTAINER_CSS };
