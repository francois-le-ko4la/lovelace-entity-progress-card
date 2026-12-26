import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const BAR = CARD.style.dynamic.progressBar;

const BAR_SEGMENTS_CSS = css`
/* === SEGMENTED BAR (bar_segments: N, buildSegmentCells) ===
   N real cells with a real flex gap, not a divider painted over the fill (a
   divider landing on a marker hid it). border-radius forced to 0 on .bar:
   its rounded corner would round the first/last cell unevenly. */
.bar-segmented .${CARD.htmlStructure.elements.progressBar.bar.class} {
  border-radius: 0;
  /* Each cell paints its own share of the track, so .bar's own would only
     ever show through the gaps - which is what makes them real holes. */
  background-color: transparent;
}

/* Replaced by the cell row in segmented mode - left visible, its own
   continuous fill would show right through every gap. */
.bar-segmented .${CARD.htmlStructure.elements.progressBar.inner.class} {
  display: none;
}

/* --bar-segments/gap live on .bar itself, not .segments - a watermark/
   peak_marker mark sits alongside .segments as .bar's own child, never
   inside it, so it can only ever inherit what .bar itself carries (see the
   mark compensation rules further down). */
.bar-segmented .${CARD.htmlStructure.elements.progressBar.bar.class} {
  /* Fixed fallback tier, superseded by the length-relative one below
     wherever it resolves. */
  --bar-segment-gap: 3px;
  /* --epb-bar-segment-gap (theme.md) overrides the computed gap - read here
     too, or a themed gap would only move the real cells, not the marks. */
  --bar-segment-gap-effective: var(--epb-bar-segment-gap, var(--bar-segment-gap-modern, var(--bar-segment-gap)));
}

/* Modern tier, gated on round()/mod() (CSS Values 4), past the documented
   94+ floor. */
@supports (top: round(down, 1px, 1px)) {
  .bar-segmented .${CARD.htmlStructure.elements.progressBar.bar.class} {
    /* One segment's own share of the bar's length, clamped to [3px, 9px]. */
    --bar-segment-gap-floor: round(down, calc(100% / var(${BAR.segments.var}, 10) * 0.4), 1px);
    --bar-segment-gap-modern: clamp(
      3px,
      calc(var(--bar-segment-gap-floor) + 1px - mod(var(--bar-segment-gap-floor), 2px)),
      9px
    );
  }
}

:is(.${CARD.style.bar.sizeOptions.medium}, .${CARD.style.bar.sizeOptions.large}, .${CARD.style.bar.sizeOptions.xlarge}) .${CARD.htmlStructure.elements.progressBar.bar.class} {
  --bar-segment-gap: 5px;
}

/* top/bottom/overlay/background have no bar_size class to key off of above
   (schema.ts deletes it for these four) - fixed values instead. Plain
   descendant selectors, not compounded with .bar-segmented: .top-container/
   .bottom-container are a separate wrapper div, not a root class. */
:is(.top-container, .bottom-container) .${CARD.htmlStructure.elements.progressBar.bar.class} {
  --bar-segment-gap: 3px;
}

:is(.overlay, .background) .${CARD.htmlStructure.elements.progressBar.bar.class} {
  --bar-segment-gap: 5px;
}

.${CARD.htmlStructure.elements.progressBar.segments.class} {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: var(--fill-flow);
  pointer-events: none;
  gap: var(--bar-segment-gap-effective);
  /* Painted by nothing on purpose: copying the card color only reads as a cut
     while the card really is that color - frameless and any translucent card
     already make that false. Empty, the gap shows what is truly behind. */
}

/* --- Cell layout & windowing ---
   Fill lives on ::before: the cell's own background is the empty track. */
.${CARD.htmlStructure.elements.progressBar.segmentCell.class} {
  position: relative;
  flex: 1 1 0%;
  overflow: hidden;
  background-color: var(${CARD.style.dynamic.progressBar.background.var}, var(--divider-color));
}
/* background-size N cells long turns the whole row back into one window onto
   --inner-background; -position places each cell at its own --segment-index-th
   slice, counted from the end the fill starts at. */
.${CARD.htmlStructure.elements.progressBar.segmentCell.class}::before {
  --segment-at: calc((var(${BAR.segmentIndex.var}, 0) / (var(${BAR.segments.var}, 2) - 1) - 0.5) * 100%);
  /* Each cell shows its own share of the row's --fill-size (bar.ts). */
  --segment-empty: calc(
    100% - clamp(0%, (var(--fill-size) * var(${BAR.segments.var}, 2) - var(${BAR.segmentIndex.var}, 0)) * 100%, 100%)
  );
  content: '';
  position: absolute;
  inset: 0;
  background: var(--inner-background);
  background-size:
    calc((1 + var(--fill-x) * var(--fill-x) * (var(${BAR.segments.var}, 2) - 1)) * 100%)
    calc((1 + var(--fill-y) * var(--fill-y) * (var(${BAR.segments.var}, 2) - 1)) * 100%);
  background-position: calc(50% + var(--fill-x) * var(--segment-at)) calc(50% + var(--fill-y) * var(--segment-at));
  clip-path: inset(
    calc(var(--to-top) * var(--segment-empty)) calc(var(--to-right) * var(--segment-empty))
      calc(var(--to-bottom) * var(--segment-empty)) calc(var(--to-left) * var(--segment-empty))
  );
}

/* --- Zones under the gaps ---
   Marks sit over the cells: a zone spans the whole bar, clipped to its values
   and masked by the row's own cell/gap pattern (center_zero: once per arm). */
.bar-segmented .mark:where(.${CARD.style.dynamic.markShown}):is(.wm-area, .wm-blended, .wm-striped) {
  --zone-cell: calc(
    (100% - (var(${BAR.segments.var}, 2) - 1) * var(--bar-segment-gap-effective)) / var(${BAR.segments.var}, 2)
  );
  --zone-gaps: repeating-linear-gradient(
      var(--fx-dir),
      #000 0 var(--zone-cell),
      transparent 0 calc(var(--zone-cell) + var(--bar-segment-gap-effective))
    )
    0 0 / var(--zone-arm, 100% 100%);
  /* 0, but void with the rest on a gap without a unit: no zone, not a full one. */
  inset: calc(0 * var(--zone-cell));
  clip-path: inset(var(--zone-inset));
  -webkit-mask: var(--zone-gaps);
  mask: var(--zone-gaps);
}
.bar-segmented.${CARD.style.dynamic.progressBar.centerZero} .mark:where(.${CARD.style.dynamic.markShown}) {
  --zone-arm: calc(100% - var(--to-right) * 50%) calc(50% + var(--to-right) * 50%);
}

/* A mark follows the cells and gaps, not the raw %. Its 100% is the whole bar,
   a cell row's is its arm: center_zero's gap is computed on 50% for marks. */
@supports (top: round(down, 1px, 1px)) {
  .bar-segmented.${CARD.style.dynamic.progressBar.centerZero} .${CARD.htmlStructure.elements.progressBar.bar.class} {
    --bar-segment-gap-cz-floor: round(down, calc(50% / var(${BAR.segments.var}, 10) * 0.4), 1px);
    --bar-segment-gap-cz-modern: clamp(
      3px,
      calc(var(--bar-segment-gap-cz-floor) + 1px - mod(var(--bar-segment-gap-cz-floor), 2px)),
      9px
    );
    --bar-segment-gap-cz-effective: var(--epb-bar-segment-gap, var(--bar-segment-gap-cz-modern));
  }

  /* Counted from --arm-zero, both ways: the start of the bar, or center_zero's
     middle, whose arms are half as long. */
  .bar-segmented .mark:where(.${CARD.style.dynamic.markShown}) {
    --arm-zero: 0;
    --arm-length: 100;
    --arm-gap: var(--bar-segment-gap-effective);
    --arm-at: calc(var(--wm-value-num, 0) - var(--arm-zero));
    --arm-way: clamp(-1, calc(var(--arm-at) * 1000000), 1); /* sign() */
    --segment-slot: calc(var(--arm-at) * var(--arm-way) / var(--arm-length) * var(${BAR.segments.var}, 2));
    --segment-cell-index: clamp(0, round(down, var(--segment-slot), 1), calc(var(${BAR.segments.var}, 2) - 1));
    --segment-cell-width: calc((var(--arm-length) * 1% - (var(${BAR.segments.var}, 2) - 1) * var(--arm-gap)) / var(${BAR.segments.var}, 2));
    --wm-value: calc(
      var(--arm-zero) * 1% + var(--arm-way) *
        (var(--segment-slot) * var(--segment-cell-width) + var(--segment-cell-index) * var(--arm-gap))
    );
  }
  .bar-segmented.${CARD.style.dynamic.progressBar.centerZero} .mark:where(.${CARD.style.dynamic.markShown}) {
    --arm-zero: 50;
    --arm-length: 50;
    --arm-gap: var(--bar-segment-gap-cz-effective);
  }
}
`;

export { BAR_SEGMENTS_CSS };
