import { css } from './css-tag.js';
import { DYN, EL, SECTION } from './shared.js';
import { CARD } from '../parameters.js';

const { ring: RING, barAroundIcon, markShown } = CARD.style.dynamic;
const { shape, ringFill, ringArc, ringCap, ringStroke, ringStencil, ringPaint, ringMark, ringZero, ringLayer } =
  CARD.htmlStructure.elements;

const HOST = `ha-card.${barAroundIcon}`;
const SHAPE = `.${shape.class}`;
const FILL = `.${ringFill.class}`;
// The filled arc, an SVG stroke whose length is the value: the browser animates
// that length by itself, no custom property to resolve at each step.
const ARC = `.${ringArc.class}`;
const CAP = `.${ringCap.class}`;
const STROKE = `.${ringStroke.class}`;
const STENCIL = `.${ringStencil.class}`;
const PAINT = `.${ringPaint.class}`;
const DISC = `${PAINT} div`;
// What a stroke cannot be: a gradient round the circle, or a veil over one.
const PAINTED = `${HOST}:is(.${DYN.ringGradient}, .${DYN.progressBar.effectSheen})`;
// rainbow_full's pill at the value.
const VALUE = `.${ringMark.class}`;
const ZERO = `.${ringZero.class}`;
// A watermark or peak_marker mark.
const LAYER = `.${ringLayer.class}`;
const SHOWN_LAYER = `.${markShown}${LAYER}`;
const ZONE = `${LAYER}:is(.wm-area, .wm-blended, .wm-striped)`;

// A round end is a disc on the ring's mid-line, at an angle from the top.
const discAt = (angle: string) =>
  `radial-gradient(circle at calc(50% + var(--cap-line) * sin(${angle})) calc(50% - var(--cap-line) * cos(${angle})), #000 calc(var(--cap-radius) - 0.5px), transparent var(--cap-radius))`;
const ROUND_ARC = `conic-gradient(from var(--cap-from), #000 calc(var(--cap-to) - var(--cap-from)), transparent 0), ${discAt('var(--cap-from)')}, ${discAt('var(--cap-to)')}`;

const RING_CSS = css`
/* =============================================================================
   RING (bar_position: icon)
   The bar drawn around the icon: the track a masked disc, the fill an SVG stroke,
   off the same --progress-bar-value as the bar.
   ============================================================================= */

/* Outside the shape, 2px off it: inside, the ring ate into the icon's room. */
${HOST} {
  --ring-width: var(--epb-progress-bar-size, 3px);
  --ring-offset: calc(var(--ring-width) + 2px);
}
${HOST}.xsmall { --ring-width: var(--epb-progress-bar-size, 2px); }
${HOST}.medium { --ring-width: var(--epb-progress-bar-size, 4px); }
${HOST}.large { --ring-width: var(--epb-progress-bar-size, 6px); }
${HOST}.xlarge { --ring-width: var(--epb-progress-bar-size, 8px); }
/* The ring is 44px across, wider than the 36px section: without the card's
   padding to spill into, ha-card's overflow: hidden cut its edge. */
${HOST}.${DYN.marginless}:not(.progress-badge) .${SECTION.icon.class} {
  --current-shape-size: max(var(--shape-default-size), 44px);
}
/* A card's ring keeps one outer size whatever its width: the shape gives way
   inside it, so the icon section - and the card - never move. */
${HOST}:not(.progress-badge) ${SHAPE} {
  --current-shape-size: calc(44px - 2 * var(--ring-offset));
}
${HOST}.progress-badge {
  --ring-width: var(--epb-progress-bar-size, 4px);
}
/* Around a badge's 18px icon, each size reads one step thicker than a card's. */
${HOST}.progress-badge.xsmall { --ring-width: var(--epb-progress-bar-size, 3px); }
${HOST}.progress-badge.medium { --ring-width: var(--epb-progress-bar-size, 5px); }
${HOST}.progress-badge.large { --ring-width: var(--epb-progress-bar-size, 6px); }
/* The ring's geometry, on .shape: its ::after (the track) and .ring-fill (the
   value) inherit it. */
${HOST} ${SHAPE} {
  /* A colour, or a theme's zones as a conic gradient (ThemeManager, isRing). */
  --ring-paint: var(--epb-progress-bar-color, var(${DYN.progressBar.color.var}, ${DYN.progressBar.color.default}));
  --ring-track: var(${DYN.progressBar.background.var}, var(--divider-color));
  --ring-cut: calc(100% - var(--ring-width));
  /* bar_ring: the arc starts at --ring-start and spans --ring-span-ratio of the
     circle; the gap is masked out, not painted over: a frameless card has no
     background to paint it with (#149). */
  --ring-span: calc(var(${RING.spanRatio.var}, 1) * 360deg);
  --ring-arc: conic-gradient(from var(${RING.start.var}, 0deg), #000 var(--ring-span), transparent 0);
  /* The inner edge: bar_ring.softness (--ring-softness), else the theme's. */
  --ring-edge: radial-gradient(farthest-side, transparent var(--ring-cut), #000 calc(var(--ring-cut) + var(${RING.softness.var}, var(--epb-ring-softness, 1px))));
  --ring-mask: var(--ring-edge), var(--ring-arc), var(--ring-gaps, linear-gradient(#000 0 0));
}
${HOST} ${SHAPE}::after,
${HOST} ${FILL} {
  position: absolute;
  inset: calc(-1 * var(--ring-offset));
  border-radius: 50%;
  pointer-events: none;
}
${HOST} ${SHAPE}::after {
  content: '';
  background: var(--ring-track);
  -webkit-mask: var(--ring-mask);
  -webkit-mask-composite: source-in;
  mask: var(--ring-mask);
  mask-composite: intersect;
}
/* The value on a layer of its own over the track, never under it: a translucent
   track showed the paint through, and no background is sure to be opaque. */
${HOST} ${FILL} {
  z-index: 1;
  /* A stroke's edges are sharp: masked only when a softness is asked for. With
     none, --fill-edge is invalid and the mask reads its fallback. */
  --fill-softness: var(${RING.softness.var}, var(--epb-ring-softness));
  --fill-edge: radial-gradient(farthest-side, transparent var(--ring-cut), #000 calc(var(--ring-cut) + var(--fill-softness)));
  -webkit-mask: var(--fill-edge, none);
  mask: var(--fill-edge, none);
  /* Half a pixel off the inner edge, where the track's own 1px blend fades: at
     full width the fill looked thicker than it. Not under a mask of its own. */
  --arc-masked: calc(0 * var(--fill-softness));
  --arc-width: calc(var(--ring-width) - var(--arc-masked, 0.5px));
  --arc-radius: calc(var(--current-shape-size) / 2 + var(--ring-offset) - var(--arc-width) / 2);
}
${FILL} svg {
  display: block;
  width: 100%;
  height: 100%;
}
${DISC} {
  width: 100%;
  height: 100%;
  background: var(--ring-effect, none), var(--ring-paint);
}
${HOST}:not(.${DYN.ringGradient}, .${DYN.progressBar.effectSheen}) :is(${STENCIL}, ${PAINT}),
${PAINTED} ${STROKE} {
  display: none;
}
${ARC} {
  /* 0 until the first paint, like the bar's .inner: transition-ready then
     releases the value, and the ring fills from empty. */
  --arc-value: 0;
  --arc-length: calc(var(--arc-value) * var(${RING.spanRatio.var}, 1) * 6.28319 * var(--arc-radius));
  cx: 50%;
  cy: 50%;
  r: var(--arc-radius);
  fill: none;
  stroke: var(--ring-paint);
  stroke-width: var(--arc-width);
  stroke-dasharray: var(--arc-length) 9999px;
  /* From the top: a circle's own path starts on the right. */
  transform: rotate(calc(var(${RING.start.var}, 0deg) - 90deg));
  transform-origin: 50% 50%;
}
${STENCIL} ${ARC} {
  stroke: white;
}
${CAP} {
  display: none;
}
${HOST}.transition-ready ${ARC} {
  --arc-value: max(var(${DYN.progressBar.value.var}, 0), 0);
  transition: stroke-dasharray var(--progress-transition);
}
${FILL} {
  display: none;
}
${HOST} ${FILL} {
  display: block;
}
/* bar_segments: the arc cut into --ring-segments blocks, each gap a wedge masked
   out of fill and track alike (center_zero: N per arm). */
${HOST}.bar-segmented ${SHAPE} {
  --ring-segment: calc(var(--ring-span) / var(${RING.segments.var}, 1));
  --ring-half-gap: calc(var(--ring-segment) * 0.1);
  --ring-gaps: repeating-conic-gradient(
    from var(${RING.start.var}, 0deg),
    transparent 0 var(--ring-half-gap),
    #000 0 calc(var(--ring-segment) - var(--ring-half-gap)),
    transparent 0 var(--ring-segment)
  );
}
${HOST}.bar-segmented ${FILL} {
  --fill-mask: var(--fill-edge), var(--ring-gaps);
  -webkit-mask: var(--fill-mask, var(--ring-gaps));
  -webkit-mask-composite: source-in;
  mask: var(--fill-mask, var(--ring-gaps));
  mask-composite: intersect;
}
/* bar_effect: a white sweep along the filled arc, from --ring-from to
   --ring-to, at the new value at once: the arc over it does the moving. glass
   lets the track below show through, like the bar's transparent .inner. */
${HOST}.${DYN.progressBar.effectSheen} ${DISC} {
  --ring-from: 0deg;
  --ring-to: calc(var(${DYN.progressBar.value.var}, 0) * var(--ring-span));
}
${HOST}.${DYN.progressBar.effect.glass.class} ${DISC} {
  --ring-paint: transparent;
  --ring-effect: conic-gradient(from var(${RING.start.var}, 0deg), rgba(255, 255, 255, 0.3) var(--ring-from), rgba(255, 255, 255, 0.1) var(--ring-to), transparent 0);
}
${HOST}.${DYN.progressBar.effect.gradient.class} ${DISC} {
  --ring-effect: conic-gradient(from var(${RING.start.var}, 0deg), rgba(255, 255, 255, 0.4) var(--ring-from), transparent var(--ring-to));
}
${HOST}.${DYN.progressBar.effect.gradientReverse.class} ${DISC} {
  --ring-effect: conic-gradient(from var(${RING.start.var}, 0deg), transparent var(--ring-from), rgba(255, 255, 255, 0.4) var(--ring-to));
}
/* center_zero: the zero sits mid-arc, an arc grows each way from it by up to
   half the span, the negative one mirrored. */
${HOST}.center-zero.${DYN.progressBar.effectSheen} ${DISC} {
  --ring-half: calc(var(--ring-span) / 2);
  --ring-from: calc(var(--ring-half) - max(var(${DYN.progressBar.value.var}, 0) * -1, 0) * var(--ring-half));
  --ring-to: calc(var(--ring-half) + max(var(${DYN.progressBar.value.var}, 0), 0) * var(--ring-half));
}
${HOST}.center-zero ${ARC} {
  --arc-length: calc(var(--arc-value) * var(${RING.spanRatio.var}, 1) * 3.14159 * var(--arc-radius));
  --arc-zero: rotate(calc(var(${RING.start.var}, 0deg) + var(--ring-span) / 2 - 90deg));
  transform: var(--arc-zero);
}
${HOST}.center-zero ${ARC}.negative {
  transform: var(--arc-zero) scaleY(-1);
}
${HOST}.center-zero.transition-ready ${ARC}.negative {
  --arc-value: max(var(${DYN.progressBar.value.var}, 0) * -1, 0);
}
${HOST}.center-zero {
  --ring-center: 1;
}
${ZERO} {
  display: none;
}
/* Anything at one point of the ring - the zero, rainbow_full's value, a mark
   that is not a zone: a pill across it, turned to --ring-at (0 to 1). */
${HOST} :is(${ZERO}, ${VALUE}, ${LAYER}:is(.wm-line, .wm-triangle, .wm-round)) {
  /* Mid-ring: the shape's half, out to the ring, back by half its width. */
  --ring-radius: calc(var(--current-shape-size) / 2 + var(--ring-offset) - var(--ring-width) / 2);
  position: absolute;
  z-index: 1;
  left: 50%;
  top: 50%;
  height: calc(var(--ring-width) + 4px);
  pointer-events: none;
  transform: translate(-50%, -50%)
    rotate(calc(var(--ring-turn) + var(--ring-flip) * (var(${RING.start.var}, 0deg) + var(--ring-at) * var(${RING.spanRatio.var}, 1) * 360deg)))
    translateY(calc(-1 * var(--ring-radius)));
}
/* The middle of the arc, like the bar's zero line. */
${HOST}.center-zero ${ZERO} {
  --ring-at: 0.5;
  display: block;
  width: var(--epb-zero-mark-width, 1px);
  background: var(--epb-zero-mark-color, white);
}
/* rainbow_full's pill: the value as a typed number (bootstrap.ts), so that its
   angle can move. Held at 0 until the first paint, same timing as the bar. */
${HOST} ${VALUE} {
  ${DYN.ringValue.var}: 0;
}
${HOST}.transition-ready ${VALUE} {
  ${DYN.ringValue.var}: var(${DYN.progressBar.value.var}, 0);
  transition: ${DYN.ringValue.var} var(--progress-transition);
}
/* rainbow_full around the icon: every zone, all the way round, and a pill at
   the value instead of a fill - the bar's own value mark, bent onto the ring. */
${HOST}.rainbow-full-bar ${SHAPE}::after {
  background: var(--ring-paint);
}
${HOST}.rainbow-full-bar ${FILL} {
  display: none;
}
${VALUE} {
  display: none;
}
${HOST}.rainbow-full-bar ${VALUE} {
  --ring-at: calc(var(--ring-center, 0) * 0.5 + var(${DYN.ringValue.var}, 0) * (1 - var(--ring-center, 0) * 0.5));
  --mark-border-width: var(--epb-rainbow-marker-border-width, 1px);
  display: block;
  width: var(--epb-rainbow-marker-size, 4px);
  box-sizing: border-box;
  border-radius: 999px;
  background: var(--epb-rainbow-marker-color, var(${DYN.iconAndShape.color.var}, white));
  box-shadow:
    0 0 0 var(--mark-border-width) var(--epb-rainbow-marker-border-color, rgba(255, 255, 255, 0.9)),
    0 0 var(--mark-border-width) rgba(0, 0, 0, 0.35);
  opacity: var(--epb-rainbow-marker-opacity, 1);
}
/* counterclockwise: the ring is mirrored about its start axis - a flip, then
   the turn that brings the axis back. */
${HOST} {
  --ring-flip: 1;
  --ring-turn: calc((1 - var(--ring-flip)) * var(${RING.axis.var}, 0deg));
}
${HOST}.${DYN.progressBar.orientation.counterclockwise} {
  --ring-flip: -1;
}
/* bar_position: icon - the bar's marks, a layer each round the ring, carrying
   the bar's own shown/wm-* classes (core.ts). Zones are arcs, points pills. */
${LAYER} {
  display: none;
}
${HOST} ${SHOWN_LAYER} {
  display: block;
  position: absolute;
  z-index: 1;
  pointer-events: none;
  --wm-line-default: 2px;
  /* As on the bar: everything below a low, a minimum or an average, everything
     above a high or a maximum, the band between the two for the range. */
  --zone-from: 0%;
  --zone-to: calc(var(--wm-value-num) * 1%);
}
${HOST} :is(.${EL.ringMarks.high.class}, .${EL.ringMarks.max.class}):where(.${DYN.markShown})${LAYER} {
  --zone-from: calc(var(--wm-value-num) * 1%);
  --zone-to: 100%;
}
${HOST} .${EL.ringMarks.range.class}:where(.${DYN.markShown})${LAYER} {
  --zone-from: calc(var(--peak-min-value) * 1%);
  --zone-to: calc(var(--peak-max-value) * 1%);
}
/* A zone: the same ring, cut by the same mask, painted over its own arc. */
${HOST} ${ZONE} {
  inset: calc(-1 * var(--ring-offset));
  border-radius: 50%;
  background: conic-gradient(
    from var(${RING.start.var}, 0deg),
    transparent 0 calc(var(--zone-from) * var(${RING.spanRatio.var}, 1)),
    var(--wm-color) 0 calc(var(--zone-to) * var(${RING.spanRatio.var}, 1)),
    transparent 0
  );
  -webkit-mask: var(--ring-edge), var(--ring-gaps, linear-gradient(#000 0 0));
  -webkit-mask-composite: source-in;
  mask: var(--ring-edge), var(--ring-gaps, linear-gradient(#000 0 0));
  mask-composite: intersect;
}
/* A point: a line keeps its own width, triangle and round become the
   rainbow_full marker's pin. */
${HOST} ${LAYER}:is(.wm-line, .wm-triangle, .wm-round) {
  --ring-at: calc(var(--wm-value-num) / 100);
  width: var(--wm-line-size);
  border-radius: 999px;
  background: var(--wm-color);
}
${HOST} ${LAYER}:is(.wm-triangle, .wm-round) {
  width: 4px;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.9),
    0 0 1px rgba(0, 0, 0, 0.35);
}
/* Read out, never seen: the ring's progressbar for a screen reader. */
.${EL.ringProgress.class} {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
${HOST} ${SHAPE}::after,
${HOST} ${FILL},
${HOST} ${ZONE} {
  transform: rotate(var(--ring-turn)) scaleX(var(--ring-flip));
}
/* bar_effect: radius - a round cap adds half the stroke's width at each end: the
   arc is shortened by as much, to end at its value. Too short for its caps, it is
   a dot that shrinks to nothing at 0. */
${HOST}.${DYN.progressBar.effect.radius.class} ${ARC} {
  --cap-width: min(var(--arc-width), 2 * var(--arc-length));
  /* 1 on a full circle, 0 below: its ends meet instead of leaving a notch. */
  --cap-closed: clamp(0, (var(--arc-value) * var(${RING.spanRatio.var}, 1) - 0.998) * 9999, 1);
  stroke-linecap: round;
  stroke-width: var(--cap-width);
  stroke-dasharray: max(0px, var(--arc-length) - var(--cap-width) * (1 - var(--cap-closed))) 9999px;
  stroke-dashoffset: calc(var(--cap-width) / -2);
}
${HOST}.${DYN.progressBar.effect.radius.class}.transition-ready ${ARC} {
  transition: stroke-dasharray var(--progress-transition), stroke-dashoffset var(--progress-transition), stroke-width var(--progress-transition);
}
/* Only the end it grows to, as on the bar: a flat arc from the zero, and a disc
   over its end, a dash of no length with round caps. Not one round stroke cut at
   the zero: Firefox draws nothing for a mask holding a clip-path. Up to its own
   width, the arc is that disc alone. */
${HOST}.center-zero.${DYN.progressBar.effect.radius.class} ${ARC} {
  --cap-width: min(var(--arc-width), 2 * var(--arc-length));
  stroke-linecap: butt;
  stroke-width: var(--arc-width);
  stroke-dasharray: max(0px, min(var(--arc-length) - var(--arc-width) / 2, (var(--arc-length) - var(--arc-width)) * 99)) 9999px;
  stroke-dashoffset: 0;
}
${HOST}.center-zero.${DYN.progressBar.effect.radius.class} ${CAP} {
  display: inline;
  stroke-linecap: round;
  stroke-width: var(--cap-width);
  stroke-dasharray: 0px 9999px;
  stroke-dashoffset: calc(-1 * max(var(--cap-width) / 2, var(--arc-length) - var(--cap-width) / 2));
}
/* The track, and the zones over it: round where bar_ring opens the circle. */
@supports (transform: rotate(atan2(1px, 1px))) {
  ${HOST}.${DYN.progressBar.effect.radius.class} ${SHAPE} {
    --cap-radius: calc(var(--ring-width) / 2);
    --cap-line: calc(50% - var(--cap-radius));
    --cap-angle: atan2(var(--cap-radius), calc(var(--current-shape-size) / 2 + var(--ring-offset) - var(--cap-radius)));
    --cap-inset: min(var(--cap-angle), calc((360deg - var(--ring-span)) / 2));
    --cap-from: calc(var(${RING.start.var}, 0deg) + var(--cap-inset));
    --cap-to: calc(var(${RING.start.var}, 0deg) + var(--ring-span) - var(--cap-inset));
  }
  ${HOST}.${DYN.progressBar.effect.radius.class} ${SHAPE}::after,
  ${HOST}.${DYN.progressBar.effect.radius.class} ${ZONE} {
    -webkit-mask: var(--ring-edge), var(--ring-arc), ${ROUND_ARC};
    -webkit-mask-composite: source-in, source-in, source-over, source-over, source-over;
    mask: var(--ring-edge), var(--ring-arc), ${ROUND_ARC};
    mask-composite: intersect, intersect, add, add, add;
  }
}
`;

export { RING_CSS };
