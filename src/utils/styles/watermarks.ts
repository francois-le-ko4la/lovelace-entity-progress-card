import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const WATERMARKS_CSS = css`
/* =============================================================================
   WATERMARKS
   ============================================================================= */

/* low, high, center. Every bar holds all of them, most of them hidden, and each
   value change restyles them (they inherit it): a hidden mark matches none of
   the rules resolving variables. :where() leaves their specificity alone. */
.mark {
  display: none;
}

.mark:where(.${CARD.style.dynamic.markShown}, .${CARD.htmlStructure.elements.progressBar.zeroMark.class}, .${CARD.htmlStructure.elements.progressBar.valueMarker.class}) {
  display: var(--mark-display, none);
  position: absolute;
  box-sizing: border-box;
  opacity: var(--epb-watermark-opacity, var(--watermark-opacity-value, 0.8));

  width: var(--mark-width, auto);
  height: var(--mark-height, auto);

  background: var(--mark-background);
}

/* A bar never runs to the left (rtl mirrors its container), so three --to-*
   flags place every mark: across the bar, at a point of it, over a zone. */

/* ---------- Across: zero mark, line ---------- */
.${CARD.htmlStructure.elements.progressBar.zeroMark.class},
.mark:where(.${CARD.style.dynamic.markShown}).wm-line {
  --mark-width: calc(var(--to-right) * var(--mark-size) + (1 - var(--to-right)) * 100%);
  --mark-height: calc(var(--to-right) * 100% + (1 - var(--to-right)) * var(--mark-size));
}
.${CARD.htmlStructure.elements.progressBar.zeroMark.class} {
  --mark-display: flex;
  --mark-size: var(--epb-zero-mark-width, 1px);
  --mark-background: var(--epb-zero-mark-color, white);
  left: calc(var(--to-right) * 50%);
  top: calc((1 - var(--to-right)) * 50%);
}
.mark:where(.${CARD.style.dynamic.markShown}).wm-line {
  --mark-size: var(--wm-line-size);
  --mark-at: calc(var(--wm-value) - var(--wm-line-size) / 2);
  left: calc(var(--to-right) * var(--mark-at));
  top: calc(var(--to-top) * (100% - var(--mark-at) - var(--mark-size)) + var(--to-bottom) * var(--mark-at));
}

/* ---------- Point: round, rainbow_full's marker ---------- */
/* Centered by translate: every bar height is even and the circle odd, so a
   whole-pixel offset can only floor - 1px more room above than below, flush
   with the edge at xsmall. A circle's edge is antialiased anyway, unlike
   wm-line's hard 1px one. */
.mark:where(.${CARD.style.dynamic.markShown}).wm-round,
.${CARD.htmlStructure.elements.progressBar.valueMarker.class} {
  left: calc(var(--to-right) * var(--mark-at) + (1 - var(--to-right)) * 50%);
  top: calc(var(--to-right) * 50% + var(--to-top) * (100% - var(--mark-at)) + var(--to-bottom) * var(--mark-at));
  transform: translate(-50%, -50%);
}

/* --- Base watermark styles ---*/
.watermark:where(.${CARD.style.dynamic.markShown}) {
  --wm-value: calc(var(--wm-value-num) * 1%);
  --wm-circle-size: var(--watermark-circle-size, 5px);
  --wm-tri-size: var(--watermark-triangle-size, 8px);
  --wm-half-tri: calc(var(--wm-tri-size) / 2);
  /* striped paints its own (.mark.wm-striped, more specific). */
  --mark-background: var(--wm-color);
}

/* top/bottom force a 6px bar, shorter than the default 8px triangle, whose tip
   .bar's overflow: hidden then clipped. 4px, not 5px: only half an even size
   puts the tip on a whole pixel. */
.top-container .watermark,
.bottom-container .watermark {
  --wm-tri-size: var(--watermark-triangle-size, 4px);
}

/* Each mark's inputs, the ring's twin included, which only draws them its own
   way (ring.ts). --wm-line-size: the mark's own, its family's, the default. */
:is(.${CARD.htmlStructure.elements.progressBar.lowWatermark.class}, .${CARD.htmlStructure.elements.ringMarks.low.class}):where(.${CARD.style.dynamic.markShown}) {
  --wm-line-size: var(--epb-watermark-line-size, var(--low-watermark-line-size, var(--watermark-line-size, var(--wm-line-default, 1px))));
  --wm-value-num: var(--low-watermark-value);
  --wm-color: var(--epb-low-watermark-color, var(--low-watermark-color, ${CARD.style.dynamic.watermark.low.color.default}));
  /* --epb-watermark-opacity (documented, shared) still overrides both sides
     when set; --epb-low-watermark-opacity is the new, more specific hook. */
  opacity: var(--epb-low-watermark-opacity, var(--epb-watermark-opacity, var(--low-watermark-opacity-value, 0.8)));
}
:is(.${CARD.htmlStructure.elements.progressBar.highWatermark.class}, .${CARD.htmlStructure.elements.ringMarks.high.class}):where(.${CARD.style.dynamic.markShown}) {
  --wm-line-size: var(--epb-watermark-line-size, var(--high-watermark-line-size, var(--watermark-line-size, var(--wm-line-default, 1px))));
  --wm-value-num: var(--high-watermark-value);
  --wm-color: var(--epb-high-watermark-color, var(--high-watermark-color, ${CARD.style.dynamic.watermark.high.color.default}));
  opacity: var(--epb-high-watermark-opacity, var(--epb-watermark-opacity, var(--high-watermark-opacity-value, 0.8)));
}

/* ---------- show ----------
   On the mark, like its shape class: one rule covers watermark, peak_marker
   and any future family. */
.mark.${CARD.style.dynamic.markShown} {
  --mark-display: flex;
}

/* ---------- Zone: area, blended, striped ----------
   From the start of the bar to a low, a minimum or an average, from a high or
   a maximum to its end, from one to the other for the range. */
.mark:where(.${CARD.style.dynamic.markShown}):is(.wm-area, .wm-blended, .wm-striped) {
  --zone-from: 0%;
  --zone-to: var(--wm-value);
  --zone-inset:
    calc(var(--to-top) * (100% - var(--zone-to)) + var(--to-bottom) * var(--zone-from))
    calc(var(--to-right) * (100% - var(--zone-to)))
    calc(var(--to-top) * var(--zone-from) + var(--to-bottom) * (100% - var(--zone-to)))
    calc(var(--to-right) * var(--zone-from));
  inset: var(--zone-inset);
}
:is(.${CARD.htmlStructure.elements.progressBar.highWatermark.class}, .${CARD.htmlStructure.elements.progressBar.maxMarker.class}):where(.${CARD.style.dynamic.markShown}):is(.wm-area, .wm-blended, .wm-striped) {
  --zone-from: var(--wm-value);
  --zone-to: 100%;
}
.${CARD.htmlStructure.elements.progressBar.rangeMarker.class}:where(.${CARD.style.dynamic.markShown}):is(.wm-area, .wm-blended, .wm-striped) {
  --zone-from: calc(var(--peak-min-value) * 1%);
  --zone-to: calc(var(--peak-max-value) * 1%);
}

/* ---------- Blended ---------- */
.mark.wm-blended {
  mix-blend-mode: hard-light;
}

/* ---------- Striped ---------- */
.mark.wm-striped {
  --mark-background: repeating-linear-gradient(-45deg,
    var(--wm-color) 0,
    var(--wm-color) 3px,
    transparent 3px, transparent 6px);
}

/* ---------- Round ---------- */
.mark:where(.${CARD.style.dynamic.markShown}).wm-round {
  --mark-at: var(--wm-value);
  --mark-width: var(--wm-circle-size);
  --mark-height: var(--wm-circle-size);
  border-radius: 50%;
}

/* ---------- Triangle ---------- */
/* Its base on the bar's edge, pointing across: the box is the two halves and
   one extra pixel long, past the tip, which therefore stays on the value. */
.mark:where(.${CARD.style.dynamic.markShown}).wm-triangle {
  --mark-at: calc(var(--wm-value) - var(--wm-half-tri));
  --mark-width: calc(var(--wm-tri-size) + var(--to-right) * 1px);
  --mark-height: calc(var(--wm-tri-size) + (1 - var(--to-right)) * 1px);
  left: calc(var(--to-right) * var(--mark-at));
  top: calc(var(--to-top) * (100% - var(--mark-at) - var(--mark-height)) + var(--to-bottom) * var(--mark-at));
  clip-path: polygon(
    0 0,
    calc(var(--to-right) * 100%) calc((1 - var(--to-right)) * 100%),
    calc(var(--to-right) * var(--wm-half-tri) + (1 - var(--to-right)) * 100%)
      calc(var(--to-right) * 100% + (1 - var(--to-right)) * (100% - var(--wm-half-tri)))
  );
}
`;

export { WATERMARKS_CSS };
