import { css } from './css-tag.js';
import { BAR, DYN, SECTION, SIZE } from './shared.js';
import { CARD } from '../parameters.js';

const BAR_CSS = css`
/* =============================================================================
   PROGRESS BAR
   ============================================================================= */

/* ==== CONTAINER === */

.${BAR.container.class} {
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

.overlay .${BAR.container.class} {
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

.${CARD.layout.orientations.horizontal.label}:is(.${SIZE.xsmall}, .${SIZE.small}, .${SIZE.medium}, .${SIZE.large}) .${BAR.container.class} {
  max-width: var(${DYN.progressBar.maxWidth.var}, ${DYN.progressBar.maxWidth.default});
}

.horizontal {
  --current-progress-container-height: var(--progress-container-height);
}
.vertical {
  --current-progress-container-height: var(--progress-size);
}

/* ==== BAR === */
.${BAR.bar.class} {
  --bar-radius: var(--ha-standard-border-radius);

  position: relative;
  height: var(--bar-height, var(--progress-size, 100%));
  max-height: var(--bar-max-height, var(--progress-size, 100%));
  width: 100%;
  overflow: hidden;
  background-color: var(${DYN.progressBar.background.var}, var(--divider-color));
  border-radius: var(--epb-progress-bar-radius, var(--bar-radius));
}

.overlay .${CARD.layout.orientations.vertical.label} .${BAR.bar.class} {
  --bar-height: 100%;
  --bar-max-height: 100%;
}

/* An upright bar in the vertical stack: overlay up's column, its texts outside
   it. It takes the height they leave; bar_size is inert here (HAS_EFFECT). */
ha-card.vertical.default.vertical-bar {
  --current-height-fallback: 100%;
}
ha-card.vertical.default.vertical-bar .${SECTION.container.class} {
  --current-container-padding-top: 0;
}
ha-card.vertical.default.vertical-bar .${SECTION.content.class} {
  --current-content-flex-grow: 1;
  --current-content-height: auto;
  --current-content-gap: calc(var(--spacing) / 2);
  align-items: center;
}
ha-card.vertical.default.vertical-bar .${BAR.container.class} {
  width: var(--epb-progress-bar-size, 50%);
  height: auto;
  min-height: var(--progress-size-xl, 42px);
}
ha-card.vertical.default.vertical-bar .${BAR.bar.class} {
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
.${BAR.half.class}.negative-zone {
  --fill-x: calc(var(--bar-x) * -1);
  --fill-y: calc(var(--bar-y) * -1);
  --fill-flow: var(--bar-flow-rev);
}
:is(.horizontal-bar, .vertical-bar),
.${BAR.half.class}.negative-zone {
  --to-top: max(0, var(--fill-y) * -1);
  --to-right: max(0, var(--fill-x));
  --to-bottom: max(0, var(--fill-y));
  --to-left: max(0, var(--fill-x) * -1);
}

/* ==== HALF ZONES (center-zero clipping containers) === */
.${BAR.half.class} {
  position: absolute;
  overflow: hidden;
  inset: calc(var(--to-bottom) * 50%) calc(var(--to-left) * 50%) calc(var(--to-top) * 50%) calc(var(--to-right) * 50%);
}

/* ==== INNER === */

/* --- Base ---*/
.${BAR.inner.class} {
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

/* timer-parts.ts: the theme's zones, held still while the fill moves. */
.${DYN.timerZones} {
  position: absolute;
  inset: 0;
  will-change: transform;
}

/* --- Animation ---*/
.transition-ready .${BAR.inner.class} {
  --inner-shown: var(--inner-size, 0);
  transition: transform var(--progress-transition);
}

/* Rounded at the end it grows to only. Spelled out per direction: computed from
   --to-*, it cost 4 to 9 % of each update. */
.center-zero .${BAR.inner.class}.positive {
  --inner-border-radius: 0 var(--_r) var(--_r) 0;
}
.center-zero .${BAR.inner.class}.negative {
  --inner-border-radius: var(--_r) 0 0 var(--_r);
}
.vertical-bar .${BAR.inner.class}.positive,
.down-bar .${BAR.inner.class}.negative {
  --inner-border-radius: var(--_r) var(--_r) 0 0;
}
.vertical-bar:not(.down-bar) .${BAR.inner.class}.negative,
.down-bar .${BAR.inner.class}.positive {
  --inner-border-radius: 0 0 var(--_r) var(--_r);
}

/* Here, not on .inner: a .segment-cell (bar_segments) inherits both too.
   --fill-size, 0 to 1: bar_stack's or a theme's own size, else the value. */
.${BAR.bar.class} {
  --fill-size: var(${DYN.progressBar.stackSizePos.var}, max(var(${DYN.progressBar.value.var}, 0), 0));
  --inner-background: var(--epb-progress-bar-color, var(--progress-effect, var(${DYN.progressBar.stackGradientPos.var}, var(${DYN.progressBar.color.var}, ${DYN.progressBar.color.default}))));
}
.${BAR.half.class}.negative-zone {
  --fill-size: var(${DYN.progressBar.stackSizeNeg.var}, max(calc(var(${DYN.progressBar.value.var}, 0) * -1), 0));
  --inner-background: var(--epb-progress-bar-color, var(--progress-effect-neg, var(${DYN.progressBar.stackGradientNeg.var}, var(${DYN.progressBar.color.var}, ${DYN.progressBar.color.default}))));
}

/* === ORIENTATION === */
/* On .bar-container, not .bar: .value-mark (rainbow_full's marker) sits in the
   container as .bar's sibling to escape .bar's own overflow: hidden, so
   flipping only .bar left the marker on the wrong side of the mirrored fill.
   .bar is flex-centered in the container, so its own pixels are unchanged. */
.${DYN.progressBar.orientation.rtl} .${BAR.container.class} {
  transform: scaleX(-1);
}
`;

export { BAR_CSS };
