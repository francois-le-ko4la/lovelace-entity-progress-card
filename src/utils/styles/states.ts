import { css } from './css-tag.js';
import { BAR, DYN, EL, HIDDEN, SECTION } from './shared.js';
import { CARD } from '../parameters.js';

const STATES_CSS = css`
/* =============================================================================
   BADGE
   ============================================================================= */

.${EL.badge.container.class} {
  display: none;
  align-items: center;
  justify-content: center;
  position: absolute;
  z-index: 2;
  top: var(--badge-offset);
  inset-inline-end: var(--badge-offset);
  width: var(--badge-size);
  height: var(--badge-size);
  border-radius: 50%;
  background-color: var(${DYN.badge.backgroundColor.var}, ${DYN.badge.backgroundColor.default});
}

.${EL.badge.container.class} .${EL.badge.icon.class} {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--badge-icon-size);
  height: var(--badge-icon-size);
  color: var(${DYN.badge.color.var}, ${DYN.badge.color.default});
}

/* =============================================================================
   VISIBILITY CONTROLS
   ============================================================================= */

.${HIDDEN.icon.class} :is(.${SECTION.icon.class}, .${EL.shape.class}),
.${HIDDEN.name.class} .${EL.nameContent.class},
.${HIDDEN.secondary_info.class} .${EL.secondaryInfoWrapper.class},
.${HIDDEN.progress_bar.class} .${BAR.bar.class} {
  display: none;
}

/* Shape transparency when hidden */
.${HIDDEN.shape.class} .${EL.shape.class}::before {
  --shape-background-color: transparent;
}

/* hide: progress_bar only hides the fill: .bar-container, the flex item
   actually reserving height/min-width in the row, never collapsed on its own.
   --current-specific-progress-container-height is the top-priority slot
   .bar-container's height checks first, so this wins over any
   bar_position/bar_size rule. min-width/flex-grow reset alongside it so a
   shared row doesn't keep reserving width for an empty container. */
.${HIDDEN.progress_bar.class} .${BAR.container.class} {
  --current-specific-progress-container-height: 0px;
  min-width: 0;
  flex-grow: 0;
}

/* bar_position: icon draws the bar as a ring on the shape, not as .bar. */
ha-card.${DYN.barAroundIcon}.${HIDDEN.progress_bar.class} .${EL.shape.class}::after {
  content: none;
}
ha-card.${DYN.barAroundIcon}.${HIDDEN.progress_bar.class} .${EL.ringFill.class} {
  display: none;
}
ha-card.${DYN.barAroundIcon}.${HIDDEN.progress_bar.class}:not(.progress-badge) .${EL.shape.class} {
  --current-shape-size: var(--shape-default-size);
}

/* Show elements when needed */
.${DYN.show}-${EL.badge.container.class} .${EL.badge.container.class} {
  display: flex;
}

/* =============================================================================
   INTERACTIVE STATES
   ============================================================================= */
.${DYN.clickable.card}:hover,
.${DYN.clickable.icon} .${SECTION.icon.class}:hover {
  cursor: pointer;
}

/* Suppress card-level ripple when card has no action */
${CARD.htmlStructure.card.element}:not(.${DYN.clickable.card}) {
  --ha-ripple-hover-opacity: 0;
  --ha-ripple-pressed-opacity: 0;
}

/* =============================================================================
   single line
   ============================================================================= */
.overlay.single-line {
  --group-max-width: 100%;
  --group-width: 100%;
  justify-content: space-between;
  flex-direction: row;
  align-items: center;
}

.overlay.single-line .${EL.secondaryInfoWrapper.class} {
  --group-max-width: none;
  margin-inline-end: 7px;
}

/* === prefers-reduced-motion === */

@media (prefers-reduced-motion: reduce) {
  /* A ping at rest is a solid copy behind what it rings: hidden instead. */
  .icon-anim-ping .${EL.iconPing.class},
  .${DYN.alertPingRun} .${EL.labelPing.class},
  .${SECTION.alertLayer.class}.${DYN.alertPingRun} {
    display: none;
  }

  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0ms !important;
  }
}
`;

export { STATES_CSS };
