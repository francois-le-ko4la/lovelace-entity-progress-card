import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const BAR_CSS = css`
/* =============================================================================
   PROGRESS BAR
   ============================================================================= */

/* ==== CONTAINER === */

.${CARD.htmlStructure.elements.progressBar.container.class} {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-grow: 1;
  /* Positioning context for .value-mark (rainbow_full's marker) - it sits
     here rather than inside .bar precisely so it isn't clipped by .bar's own
     overflow: hidden (see StructureElements.progressBar). */
  position: relative;
  /* Without a floor the bar absorbed 100% of the horizontal squeeze while its
     row sibling already had one, shrinking to a sliver before the text gave up
     anything. min(X, 33%) couples the two floors (text caps lower at 25%: a
     squeezed bar loses its purpose, a label still has its ellipsis); 33%+25%
     leaves room for the row's own gap, which percentages don't account for. */
  min-width: min(var(--epb-progress-bar-min-width, 30px), 33%);
  /* A dedicated override slot, same idea as --current-specific-padding-top:
     --current-progress-container-height is *inherited*, and .container (an
     ancestor) carries the same 'vertical' class its generic rule keys off, so
     .container's own declaration always beat anything set further up. Still
     behind --type-entities-combined-line-height, the user's own override. */
  height: var(
    --type-entities-combined-line-height,
    var(--current-specific-progress-container-height, var(--current-progress-container-height))
  );
}

.overlay .${CARD.htmlStructure.elements.progressBar.container.class} {
  position: absolute;
  width: 100%;
  height: 100%;
}

/* .bar-container is absolutely positioned, so it never contributes to
   ha-card's own auto-height - fine for ltr/rtl, where the bar lies over content
   that already sizes the card. .vertical-bar.overlay needs real vertical
   room, so it falls back to 100% instead of shrinking to content. */
.vertical-bar.overlay {
  --current-height-fallback: 100%;
}

.${CARD.layout.orientations.horizontal.label}:is(.${CARD.style.bar.sizeOptions.xsmall}, .${CARD.style.bar.sizeOptions.small}, .${CARD.style.bar.sizeOptions.medium}, .${CARD.style.bar.sizeOptions.large}) .${CARD.htmlStructure.elements.progressBar.container.class} {
  max-width: var(${CARD.style.dynamic.progressBar.maxWidth.var}, ${CARD.style.dynamic.progressBar.maxWidth.default});
}

.horizontal {
  --current-progress-container-height: var(--progress-container-height);
}
.vertical {
  --current-progress-container-height: var(--progress-size);
}

/* ==== BAR === */
.${CARD.htmlStructure.elements.progressBar.bar.class} {
  --bar-radius: var(--ha-standard-border-radius);

  position: relative;
  height: var(--bar-height, var(--progress-size, 100%));
  max-height: var(--bar-max-height, var(--progress-size, 100%));
  width: 100%;
  overflow: hidden;
  background-color: var(${CARD.style.dynamic.progressBar.background.var}, var(--divider-color));
  border-radius: var(--epb-progress-bar-radius, var(--bar-radius));
}

.overlay .${CARD.layout.orientations.vertical.label} .${CARD.htmlStructure.elements.progressBar.bar.class} {
  --bar-height: 100%;
  --bar-max-height: 100%;
}

/* An upright bar in the vertical stack: overlay up's column, its texts outside
   it. It takes the height they leave; bar_size is inert here (HAS_EFFECT). */
ha-card.vertical.default.vertical-bar {
  --current-height-fallback: 100%;
}
ha-card.vertical.default.vertical-bar .${CARD.htmlStructure.sections.container.class} {
  --current-container-padding-top: 0;
}
ha-card.vertical.default.vertical-bar .${CARD.htmlStructure.sections.content.class} {
  --current-content-flex-grow: 1;
  --current-content-height: auto;
  --current-content-gap: calc(var(--spacing) / 2);
  align-items: center;
}
ha-card.vertical.default.vertical-bar .${CARD.htmlStructure.elements.progressBar.container.class} {
  width: var(--epb-progress-bar-size, 50%);
  height: auto;
  min-height: var(--progress-size-xl, 42px);
}
ha-card.vertical.default.vertical-bar .${CARD.htmlStructure.elements.progressBar.bar.class} {
  --bar-height: 100%;
  --bar-max-height: 100%;
}

/* ==== DIRECTION ====
   The one place that knows which way the bar grows: --bar-x/--bar-y is the
   direction as a vector (y down, as on screen), --fx-dir the same as an angle.
   Every rule but .inner's corners multiplies by it; rtl mirrors the whole container. */
.horizontal-bar {
  --bar-x: 1;
  --bar-y: 0;
  --bar-flow: row;
  --bar-flow-rev: row-reverse;
  --fx-dir: 90deg;
  --fx-dir-rev: 270deg;
}
.vertical-bar {
  --bar-x: 0;
  --bar-y: -1;
  --bar-flow: column-reverse;
  --bar-flow-rev: column;
  --fx-dir: 0deg;
  --fx-dir-rev: 180deg;
}
.down-bar {
  --bar-y: 1;
  --bar-flow: column;
  --bar-flow-rev: column-reverse;
  --fx-dir: 180deg;
  --fx-dir-rev: 0deg;
}

/* The fill's own direction: the bar's, reversed in center_zero's negative arm.
   --to-*: 1 on the side it grows to, 0 on the three others. On the root, not
   .bar-container: that one restyles on every value. */
:is(.horizontal-bar, .vertical-bar) {
  --fill-x: var(--bar-x);
  --fill-y: var(--bar-y);
  --fill-flow: var(--bar-flow);
}
.${CARD.htmlStructure.elements.progressBar.half.class}.negative-zone {
  --fill-x: calc(var(--bar-x) * -1);
  --fill-y: calc(var(--bar-y) * -1);
  --fill-flow: var(--bar-flow-rev);
}
:is(.horizontal-bar, .vertical-bar),
.${CARD.htmlStructure.elements.progressBar.half.class}.negative-zone {
  --to-top: max(0, var(--fill-y) * -1);
  --to-right: max(0, var(--fill-x));
  --to-bottom: max(0, var(--fill-y));
  --to-left: max(0, var(--fill-x) * -1);
}

/* ==== HALF ZONES (center-zero clipping containers) === */
.${CARD.htmlStructure.elements.progressBar.half.class} {
  position: absolute;
  overflow: hidden;
  inset: calc(var(--to-bottom) * 50%) calc(var(--to-left) * 50%) calc(var(--to-top) * 50%) calc(var(--to-right) * 50%);
}

/* ==== INNER === */

/* --- Base ---*/
.${CARD.htmlStructure.elements.progressBar.inner.class} {
  --inner-size: var(--fill-size);
  --inner-radius: 0px; /* radius value */
  --_r: var(--epb-progress-inner-radius, var(--inner-radius)); /* user choice Vs system value */
  /* How far back the fill sits: all the way until .transition-ready. */
  --inner-away: calc((var(--inner-shown, 0) - 1) * 100%);

  position: absolute;
  inset: 0;

  background: var(--inner-background);
  border-radius: var(--inner-border-radius, var(--_r));

  transform: translate(calc(var(--fill-x) * var(--inner-away)), calc(var(--fill-y) * var(--inner-away)));
  will-change: transform;
  backface-visibility: hidden;
  contain: layout paint;
}

/* --- Animation ---*/
.transition-ready .${CARD.htmlStructure.elements.progressBar.inner.class} {
  --inner-shown: var(--inner-size, 0);
  transition: transform var(--progress-transition);
}

/* Rounded at the end it grows to only. Spelled out per direction: computed from
   --to-*, it cost 4 to 9 % of each update. */
.center-zero .${CARD.htmlStructure.elements.progressBar.inner.class}.positive {
  --inner-border-radius: 0 var(--_r) var(--_r) 0;
}
.center-zero .${CARD.htmlStructure.elements.progressBar.inner.class}.negative {
  --inner-border-radius: var(--_r) 0 0 var(--_r);
}
.vertical-bar .${CARD.htmlStructure.elements.progressBar.inner.class}.positive,
.down-bar .${CARD.htmlStructure.elements.progressBar.inner.class}.negative {
  --inner-border-radius: var(--_r) var(--_r) 0 0;
}
.vertical-bar:not(.down-bar) .${CARD.htmlStructure.elements.progressBar.inner.class}.negative,
.down-bar .${CARD.htmlStructure.elements.progressBar.inner.class}.positive {
  --inner-border-radius: 0 0 var(--_r) var(--_r);
}

/* Here, not on .inner: a .segment-cell (bar_segments) inherits both too.
   --fill-size, 0 to 1: bar_stack's or a theme's own size, else the value. */
.${CARD.htmlStructure.elements.progressBar.bar.class} {
  --fill-size: var(${CARD.style.dynamic.progressBar.stackSizePos.var}, max(var(${CARD.style.dynamic.progressBar.value.var}, 0), 0));
  --inner-background: var(--epb-progress-bar-color, var(--progress-effect, var(${CARD.style.dynamic.progressBar.stackGradientPos.var}, var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default}))));
}
.${CARD.htmlStructure.elements.progressBar.half.class}.negative-zone {
  --fill-size: var(${CARD.style.dynamic.progressBar.stackSizeNeg.var}, max(calc(var(${CARD.style.dynamic.progressBar.value.var}, 0) * -1), 0));
  --inner-background: var(--epb-progress-bar-color, var(--progress-effect-neg, var(${CARD.style.dynamic.progressBar.stackGradientNeg.var}, var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default}))));
}

/* === ORIENTATION === */
/* On .bar-container, not .bar: .value-mark (rainbow_full's marker) sits in the
   container as .bar's sibling to escape .bar's own overflow: hidden, so
   flipping only .bar left the marker on the wrong side of the mirrored fill.
   .bar is flex-centered in the container, so its own pixels are unchanged. */
.${CARD.style.dynamic.progressBar.orientation.rtl} .${CARD.htmlStructure.elements.progressBar.container.class} {
  transform: scaleX(-1);
}
`;

export { BAR_CSS };
