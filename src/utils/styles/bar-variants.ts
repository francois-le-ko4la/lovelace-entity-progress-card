import { css } from './css-tag.js';
import { CARD } from '../parameters.js';
import { BAR_EFFECT_GRADIENTS } from './shared.js';

// One period of a wave crest, 14px tall, filled below the line.
const waveCrest = (width: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='14'>` +
      `<path d='M0 7Q${width / 4} 1 ${width / 2} 7T${width} 7V14H0Z'/></svg>`,
  )}")`;
// Chrome < 120 and Safari only read the prefixed mask properties.
const mask = (property: string, value: string) => `-webkit-mask-${property}: ${value}; mask-${property}: ${value};`;
// Up only: down fills from the top, and its crest would hang upside down.
// center_zero excluded: only the positive half would turn to water.
const RISING_BAR = `.vertical-bar:not(.${CARD.style.dynamic.progressBar.orientation.down}):not(.${CARD.style.dynamic.progressBar.centerZero})`;
const { wave: WAVE, boil: BOIL } = CARD.style.dynamic.progressBar.effect;
const INNER = `.${CARD.htmlStructure.elements.progressBar.inner.class}.positive`;
const WAVE_INNER = `${RISING_BAR}:is(.${WAVE.class}, .${BOIL.class}) ${INNER}`;
const BOIL_INNER = `${RISING_BAR}.${BOIL.class} ${INNER}`;
const BOIL_BAR = `${RISING_BAR}.${BOIL.class} .${CARD.htmlStructure.elements.progressBar.bar.class}`;
// Left offset (%), size (px), rise time and delay (s) of each .wave-bubble;
// bar-effect.ts creates as many as boil uses, wave shows the first ones.
const WAVE_BUBBLES = [
  [12, 4, 4.2, 0],
  [38, 3, 3.4, -1.5],
  [63, 5, 4.8, -3],
  [86, 3, 3.8, -2.2],
];
const BOIL_BUBBLES = [
  [8, 4, 1.8, 0],
  [20, 3, 2.2, -0.7],
  [33, 5, 1.6, -1.3],
  [45, 2, 2.4, -0.4],
  [57, 4, 1.9, -1.6],
  [68, 3, 2.1, -1],
  [79, 5, 1.7, -0.2],
  [88, 2, 2.3, -1.9],
  [95, 4, 2, -0.9],
];
// Short selectors: .wave-bubbles only shows inside WAVE_INNER anyway.
const bubbleRules = (scope: string, bubbles: number[][]) =>
  bubbles
    .map(
      ([left, size, duration, delay], i) => `  ${scope}.wave-bubble:nth-child(${i + 1}) {
    display: block;
    left: ${left}%;
    width: ${size}px;
    height: ${size}px;
    --bubble-duration: ${duration}s;
    --bubble-delay: ${delay}s;
  }`,
    )
    .join('\n');
// Same fill height as .inner.positive's --inner-size, read from .bar.
const FILL_TOP = `calc(var(${CARD.style.dynamic.progressBar.stackSizePos.var}, max(var(${CARD.style.dynamic.progressBar.value.var}, 0), 0)) * 100%)`;
// Soft stops, not filter: blur(): the blur cost the most main thread at rest.
const STEAM_PUFF = (alpha: number) =>
  `radial-gradient(closest-side, ${[
    [1, 0],
    [0.8, 35],
    [0.45, 60],
    [0.15, 82],
  ]
    .map(([k, at]) => `rgba(var(--steam-rgb), ${Number((alpha * k).toFixed(3))}) ${at}%`)
    .join(', ')}, transparent) no-repeat`;

const BAR_VARIANTS_CSS = css`
/* === RADIUS EFFECT === */
/* positiveInner / negativeInner */
.entity-progress-feature
  :is(.${CARD.htmlStructure.elements.progressBar.bar.class},
    .${CARD.htmlStructure.elements.progressBar.inner.class}) {
  --bar-radius: var(--feature-border-radius);
  --inner-radius: var(--feature-border-radius);
}

/* positiveInner / negativeInner */
:is(.top-container, .bottom-container)
  :is(.${CARD.htmlStructure.elements.progressBar.bar.class},
    .${CARD.htmlStructure.elements.progressBar.inner.class}) {
  --bar-radius: 0;
  --inner-radius: 0;
}

/* positiveInner / negativeInner */
.${CARD.style.dynamic.progressBar.effect.radius.class}
  :is(.${CARD.htmlStructure.elements.progressBar.inner.class}) {
  --inner-radius: var(--ha-standard-border-radius);
}

/* === VARIANTS === */
/* The fill's direction (down: down-peak.ts), so glass and gradient are
   written once for every orientation. */
.horizontal-bar {
  --fx-dir: 90deg;
  --fx-dir-rev: 270deg;
}

.vertical-bar {
  --fx-dir: 0deg;
  --fx-dir-rev: 180deg;
}

/* ----- glass ----- */
.${CARD.style.dynamic.progressBar.effect.glass.class} {
  --progress-effect: linear-gradient(var(--fx-dir), rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.1));
  --progress-effect-neg: linear-gradient(var(--fx-dir-rev), rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.1));
}

/* ----- gradient / gradient-reverse ----- */
/* Fallback: a translucent white overlay (rgba, no color-mix()), same technique
   as .glass - painted on .inner's ::before over its real color, so compositing
   lightens it without color-mix(). Modern tier gated behind @supports below. */
.${CARD.style.dynamic.progressBar.effect.gradient.class},
.${CARD.style.dynamic.progressBar.effect.gradientReverse.class} {
  --progress-effect-gradient: var(--progress-effect-gradient-modern, linear-gradient(var(--fx-dir), rgba(255, 255, 255, 0.4), transparent));
  --progress-effect-gradient-rev: var(--progress-effect-gradient-rev-modern, linear-gradient(var(--fx-dir-rev), rgba(255, 255, 255, 0.4), transparent));
}

@supports (background: color-mix(in srgb, red, blue)) {
  .${CARD.style.dynamic.progressBar.effect.gradient.class},
  .${CARD.style.dynamic.progressBar.effect.gradientReverse.class} {
    --progress-effect-gradient-modern: linear-gradient(
      var(--fx-dir),
      color-mix(in srgb, white 40%, var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default})),
      var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default})
    );
    --progress-effect-gradient-rev-modern: linear-gradient(
      var(--fx-dir-rev),
      color-mix(in srgb, white 40%, var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default})),
      var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default})
    );
  }
}

.${CARD.style.dynamic.progressBar.effect.gradient.class} {
  --progress-effect: var(--progress-effect-gradient);
  --progress-effect-neg: var(--progress-effect-gradient-rev);
}

.${CARD.style.dynamic.progressBar.effect.gradientReverse.class} {
  --progress-effect: var(--progress-effect-gradient-rev);
  --progress-effect-neg: var(--progress-effect-gradient);
}

/* ----- gradient/glass: ::before compositor-only scale (no background-size repaint) -----
   .inner translates (GPU). ::before carries the gradient and scales via transform-origin,
   also GPU. Both share the same --progress-transition so they stay in perfect sync.
   .inner background is cleared to solid so the gradient doesn't double-render.          */

/* --- .inner background under the ::before layer ---
   gradient/gradient-reverse: opaque gradient on ::before → solid color underneath (no seams).
   glass: the effect IS a translucent white gradient over the track → .inner must stay
   transparent, otherwise the solid color underneath washes the effect out entirely. */
:is(
  .${CARD.style.dynamic.progressBar.effect.gradient.class},
  .${CARD.style.dynamic.progressBar.effect.gradientReverse.class}
) .${CARD.htmlStructure.elements.progressBar.inner.class}:is(.positive, .negative) {
  --inner-background: var(--epb-progress-bar-color, var(${CARD.style.dynamic.progressBar.color.var}, ${CARD.style.dynamic.progressBar.color.default}));
}

.${CARD.style.dynamic.progressBar.effect.glass.class} .${CARD.htmlStructure.elements.progressBar.inner.class}:is(.positive, .negative) {
  --inner-background: transparent;
}

/* --- The gradient layer itself: one box, four scale directions below --- */
${BAR_EFFECT_GRADIENTS} .${CARD.htmlStructure.elements.progressBar.inner.class}:is(.positive, .negative)::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--epb-progress-bar-color, var(--progress-effect));
  will-change: transform;
}

/* --- Horizontal positive: scaleX from right --- */
.horizontal-bar${BAR_EFFECT_GRADIENTS} .${CARD.htmlStructure.elements.progressBar.inner.class}.positive::before {
  transform-origin: right center;
  transform: scaleX(var(--inner-size, 0));
}

/* --- Horizontal center-zero negative: scaleX from left --- */
.horizontal-bar.center-zero${BAR_EFFECT_GRADIENTS} .${CARD.htmlStructure.elements.progressBar.inner.class}.negative::before {
  background: var(--epb-progress-bar-color, var(--progress-effect-neg));
  transform-origin: left center;
  transform: scaleX(var(--inner-size, 0));
}

/* --- Vertical positive: scaleY from top --- */
.vertical-bar${BAR_EFFECT_GRADIENTS} .${CARD.htmlStructure.elements.progressBar.inner.class}.positive::before {
  transform-origin: center top;
  transform: scaleY(var(--inner-size, 0));
}

/* --- Vertical center-zero negative: scaleY from bottom --- */
.vertical-bar.center-zero${BAR_EFFECT_GRADIENTS} .${CARD.htmlStructure.elements.progressBar.inner.class}.negative::before {
  background: var(--epb-progress-bar-color, var(--progress-effect-neg));
  transform-origin: center bottom;
  transform: scaleY(var(--inner-size, 0));
}

/* --- Transition: sync ::before scale with .inner translate (transition-ready only) --- */
.transition-ready${BAR_EFFECT_GRADIENTS} .${CARD.htmlStructure.elements.progressBar.inner.class}:is(.positive, .negative)::before {
  transition: transform var(--progress-transition);
}

/* ----- shimmer / shimmer-reverse ----- */
.${CARD.style.dynamic.progressBar.effect.shimmer.class} .${CARD.htmlStructure.elements.progressBar.inner.class},
.${CARD.style.dynamic.progressBar.effect.shimmerReverse.class} .${CARD.htmlStructure.elements.progressBar.inner.class} {
  overflow: hidden;
  position: absolute;
}

.${CARD.style.dynamic.progressBar.effect.shimmer.class} .${CARD.htmlStructure.elements.progressBar.inner.class}::after,
.${CARD.style.dynamic.progressBar.effect.shimmerReverse.class} .${CARD.htmlStructure.elements.progressBar.inner.class}::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(var(--shimmer-direction, 90deg), transparent, rgba(255, 255, 255, 0.4), transparent);
  animation: var(--shimmer-animation) 2s infinite;
  will-change: transform;
}

/* --- Horizontal --- */
.${CARD.style.dynamic.progressBar.effect.shimmer.class} {
  --shimmer-animation: shimmer-ltr;
}

.${CARD.style.dynamic.progressBar.effect.shimmerReverse.class} {
  --shimmer-animation: shimmer-rtl;
}

/* --- Vertical --- */
.vertical-bar.${CARD.style.dynamic.progressBar.effect.shimmer.class} {
  --shimmer-direction: 0deg;
  --shimmer-animation: shimmer-btt;
}

.vertical-bar.${CARD.style.dynamic.progressBar.effect.shimmerReverse.class} {
  --shimmer-direction: 0deg;
  --shimmer-animation: shimmer-ttb;
}

@keyframes shimmer-ltr {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

@keyframes shimmer-rtl {
  0% { transform: translateX(100%); }
  100% { transform: translateX(-100%); }
}

@keyframes shimmer-btt {
  0% { transform: translateY(100%); }
  100% { transform: translateY(-100%); }
}

@keyframes shimmer-ttb {
  0% { transform: translateY(-100%); }
  100% { transform: translateY(100%); }
}

/* ----- wave ----- */
/* Two crests drifting apart (the back one paler) over the fill's top edge,
   and bubbles rising through it. Each crest is one period wider than the fill
   and slides by it: a moving mask or background repaints every frame. */
.wave-bubbles,
.wave-bubble {
  display: none;
}

@supports ((mask-image: none) or (-webkit-mask-image: none)) {
  ${WAVE_INNER} {
    background: none;
    overflow: hidden;
  }

  ${WAVE_INNER}::before,
  ${WAVE_INNER}::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    will-change: transform;
    ${mask('repeat', 'repeat-x, no-repeat')}
  }

  ${WAVE_INNER}::before {
    left: -90px;
    background: var(--inner-background);
    opacity: 0.5;
    ${mask('image', `${waveCrest(90)}, linear-gradient(#000 0 0)`)}
    ${mask('size', '90px 14px, 100% 100%')}
    ${mask('position', '0 0, 0 13px')}
    animation: wave-back 4.5s linear infinite;
  }

  ${WAVE_INNER}::after {
    left: -120px;
    background:
      linear-gradient(to bottom, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0) 18%, rgba(0, 0, 0, 0.28)),
      var(--inner-background);
    ${mask('image', `${waveCrest(120)}, linear-gradient(#000 0 0)`)}
    ${mask('size', '120px 14px, 100% 100%')}
    ${mask('position', '0 7px, 0 20px')}
    animation: wave-front 3s linear infinite;
  }

  /* Starts below the front crest's troughs: bubbles burst under the surface.
     Ends at the bar's visible bottom: .inner is the bar's height, shifted down. */
  ${WAVE_INNER} .wave-bubbles {
    display: block;
    position: absolute;
    inset: 16px 0 calc(100% - ${FILL_TOP});
    z-index: 1;
    overflow: hidden;
    pointer-events: none;
  }

  ${WAVE_INNER} .wave-bubble {
    position: absolute;
    bottom: -8px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.55);
    animation: wave-bubble var(--bubble-duration) ease-in var(--bubble-delay) infinite;
  }

${bubbleRules('', WAVE_BUBBLES)}
}

@keyframes wave-back {
  from { transform: translateX(90px); }
  to { transform: none; }
}

@keyframes wave-front {
  to { transform: translateX(120px); }
}

@keyframes wave-bubble {
  0% { transform: translateY(0) scale(0.8); opacity: 0; }
  12%, 75% { opacity: 1; }
  100% { transform: translateY(-110px) scale(1.1); opacity: 0; }
}

/* ----- boil ----- */
/* wave, with a rolling boil under the surface and steam rising off it. */
@supports ((mask-image: none) or (-webkit-mask-image: none)) {
  ${BOIL_INNER}::after {
    animation-duration: 2s;
  }

${bubbleRules(`.${BOIL.class} `, BOIL_BUBBLES)}

  ${BOIL_BAR}::before,
  ${BOIL_BAR}::after {
    --steam-rgb: 110, 110, 110;
    content: '';
    position: absolute;
    left: 8%;
    right: 8%;
    bottom: calc(${FILL_TOP} - 11px);
    height: 40px;
    background: ${STEAM_PUFF(0.7)}, ${STEAM_PUFF(0.55)}, ${STEAM_PUFF(0.65)};
    background-size: max(30%, 22px) 55%, max(36%, 28px) 70%, max(26%, 20px) 50%;
    background-position: 12% 100%, 50% 100%, 88% 100%;
    opacity: 0;
    pointer-events: none;
    animation: boil-steam 3.2s ease-out infinite;
  }

  ${BOIL_BAR}::after {
    background-position: 30% 100%, 70% 100%, 95% 100%;
    animation-delay: -1.6s;
  }

  .dark-mode${BOIL_BAR}::before,
  .dark-mode${BOIL_BAR}::after {
    --steam-rgb: 170, 170, 170;
  }
}

@keyframes boil-steam {
  0% { transform: translateY(8px) scale(0.8, 0.6); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: translateY(-28px) scale(1.3, 1.5); opacity: 0; }
}
`;

export { BAR_VARIANTS_CSS };
