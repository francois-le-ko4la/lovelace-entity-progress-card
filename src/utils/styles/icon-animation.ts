import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

// The bolt hidden down to y1 + drop. Vertices come from the --charge-* vars
// set on the animated icon below; drop 0 is the whole icon.
const chargeClip = (drop: string) =>
  `polygon(var(--charge-head), var(--charge-x2) calc(var(--charge-y1) + ${drop}),
      var(--charge-x1) calc(var(--charge-y1) + ${drop}), var(--charge-tail))`;

const ICON_ANIMATION_CSS = css`
/**
 * === ICON ANIMATION (icon_animation:
 * spin|pulse|bounce|shake|ping|reveal|washing_machine|battery_charging;
 * battery_charging triggers on a charging attribute, the rest on active
 * state) ===
 */
@keyframes epb-icon-spin {
  to { transform: rotate(360deg); }
}

@keyframes epb-icon-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.15); opacity: 0.7; }
}

@keyframes epb-icon-bounce {
  0% { transform: scale3d(1, 1, 1); }
  7% { transform: scale3d(1.25, 0.75, 1); }
  10% { transform: scale3d(0.75, 1.25, 1); }
  12% { transform: scale3d(1.15, 0.85, 1); }
  16% { transform: scale3d(0.95, 1.05, 1); }
  19% { transform: scale3d(1.05, 0.95, 1); }
  25% { transform: scale3d(1, 1, 1); }
}

@keyframes epb-icon-shake {
  0%, 100% { transform: translate(0, 0) rotate(0); }
  20% { transform: translate(0.4px, -0.4px) rotate(-4deg); }
  40% { transform: translate(-0.4px, 0.4px) rotate(4deg); }
  60% { transform: translate(0.4px, 0.4px) rotate(-4deg); }
  80% { transform: translate(-0.4px, -0.4px) rotate(4deg); }
}

/* circle() in every frame, 100% included: a frame of another shape (or none)
   keeps a clip-path animation off the compositor - same for drum and charge. */
@keyframes epb-icon-reveal {
  0% { clip-path: circle(0% at 50% 85%); }
  20% { clip-path: circle(30% at 50% 85%); }
  40% { clip-path: circle(55% at 50% 85%); }
  60%, 100% { clip-path: circle(80% at 50% 85%); }
}

/* porthole wipe, mid-cycle only, paired with epb-icon-shake on
   .icon-anim-washing-machine for the drum-spin look. The resting frame is the
   same polygon with the porthole collapsed. Run with step-end: an easing
   between two frames made Chromium redraw the icon on every one. */
@keyframes epb-icon-drum {
  0%, 64.666%, 100% {
    clip-path: polygon(0 0, 0 100%, 35% 100%, 35% 100%, 35% 100%, 35% 100%, 35% 100%, 35% 100%, 35% 100%, 35% 100%, 100% 100%, 100% 0);
  }
  14.666% {
    clip-path: polygon(0 0, 0 100%, 35% 100%, 34% 68%, 60% 41%, 71% 56%, 65% 74%, 47% 79%, 32% 69%, 35% 100%, 100% 100%, 100% 0);
  }
}

/* battery-bolt fill wipe: hidden at 5%, refilled 10%-70%, then held. The
   bolt's edges are vars (--epb-charge-x1/x2/y1) so .icon-anim-battery-charging-
   shifted can compensate off-center glyph variants - see ViewCore
   .isBatteryIconShifted. Polygons only: Chromium composites a clip-path
   animation whose frames are all the same shape, never inset() to polygon().
   step-end where the shape holds still: no redraw there. */
@keyframes epb-icon-charge {
  0%, 5% { clip-path: ${chargeClip('0%')}; animation-timing-function: step-end; }
  5.001%, 10% { clip-path: ${chargeClip('var(--charge-drop)')}; }
  70%, 100% { clip-path: ${chargeClip('0%')}; animation-timing-function: step-end; }
}

/* Every duration divides by the card_mod --epb-icon-animation-speed; spin and pulse
   also by the Jinja-pushed speed (#155). */
.icon-anim-spin .${CARD.htmlStructure.elements.icon.class} {
  animation: epb-icon-spin calc(2s / var(--epb-icon-animation-speed, var(${CARD.style.dynamic.iconAndShape.animationSpeed.var}, 1))) linear infinite;
}

.icon-anim-pulse .${CARD.htmlStructure.elements.icon.class} {
  animation: epb-icon-pulse calc(1.6s / var(--epb-icon-animation-speed, var(${CARD.style.dynamic.iconAndShape.animationSpeed.var}, 1))) ease-in-out infinite;
}

.icon-anim-bounce .${CARD.htmlStructure.elements.icon.class} {
  animation: epb-icon-bounce calc(3s / var(--epb-icon-animation-speed, 1)) ease infinite;
  transform-origin: 50% 90%;
}

.icon-anim-shake .${CARD.htmlStructure.elements.icon.class} {
  animation: epb-icon-shake calc(800ms / var(--epb-icon-animation-speed, 1)) ease-in-out infinite;
  transform-origin: 50% 110%;
}

.icon-anim-ping .${CARD.htmlStructure.elements.shape.class} {
  isolation: isolate;
}

/* transform + opacity stay on the compositor: the box-shadow ring repainted
   every frame, about 20 ms/s of main thread per icon on a Raspberry Pi. */
.${CARD.htmlStructure.elements.iconPing.class} {
  display: none;
}

.icon-anim-ping .${CARD.htmlStructure.elements.iconPing.class} {
  display: block;
  position: absolute;
  inset: calc(-1 * var(--epb-ping-spread, 15px));
  z-index: -1;
  border-radius: 50%;
  background: var(--epb-ping-color, var(--epb-icon-and-shape-color, var(${CARD.style.dynamic.iconAndShape.color.var}, ${CARD.style.dynamic.iconAndShape.color.default})));
  /* A plain opacity, not a color-mix() alpha: the same ring on every engine. */
  opacity: 0.7;
  /* Drawn at its final reach: Chrome 92 cannot divide lengths for the start
     scale, so 0.55 matches the 36px shape and 15px spread defaults. */
  transform: scale(0.55);
  --ping-sx: 1;
  --ping-sy: 1;
  pointer-events: none;
  /* alert.ts' ring, from its own transform to scale 1. */
  animation: epb-ping-ring calc(2s / var(--epb-icon-animation-speed, 1)) cubic-bezier(0, 0, 0.2, 1) infinite;
}

/* One animation per element: shake and drum on one box tripled the cost of an
   own-entity update in Chromium (Pi). */
.icon-anim-washing-machine .${CARD.htmlStructure.elements.icon.class} {
  animation: epb-icon-shake calc(400ms / var(--epb-icon-animation-speed, 1)) ease-in-out infinite;
  transform-origin: 50% 110%;
}

.icon-anim-washing-machine .${CARD.htmlStructure.elements.icon.class} > ha-state-icon {
  animation: epb-icon-drum calc(2s / var(--epb-icon-animation-speed, 1)) step-end infinite;
}

.icon-anim-reveal .${CARD.htmlStructure.elements.icon.class} {
  animation: epb-icon-reveal calc(2s / var(--epb-icon-animation-speed, 1)) steps(1) infinite;
}

.icon-anim-battery-charging .${CARD.htmlStructure.elements.icon.class} {
  /* mdi:battery-charging's inside: x 8-16 and y 7-21 on mdi's 24-unit grid. */
  --charge-x1: var(--epb-charge-x1, 33.333%);
  --charge-x2: var(--epb-charge-x2, 66.667%);
  --charge-y1: var(--epb-charge-y1, 29.167%);
  --charge-drop: var(--epb-charge-drop, 58.333%);
  --charge-head: 0% 0%, 0% 100%, var(--charge-x1) 100%, var(--charge-x1) var(--charge-y1), var(--charge-x2) var(--charge-y1);
  --charge-tail: var(--charge-x1) 100%, 100% 100%, 100% 0%;
  animation: epb-icon-charge calc(3s / var(--epb-icon-animation-speed, 1)) linear infinite;
}

/* battery-charging-N / -bluetooth glyphs (ViewCore.isBatteryIconShifted): the
   body's inside, x 4-12 and y 6-20 on mdi's 24-unit grid. */
.icon-anim-battery-charging-shifted .${CARD.htmlStructure.elements.icon.class} {
  --epb-charge-x1: 16.667%;
  --epb-charge-x2: 50%;
  --epb-charge-y1: 25%;
}
`;

export { ICON_ANIMATION_CSS };
