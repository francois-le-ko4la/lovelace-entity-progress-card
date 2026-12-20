import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const ALERT_CSS = css`
/* === ALERT (alert_when: {above/below, color, highlight, animation}) ===
   highlight: border colors the border, background tints the card instead.
   ping is border-only (AlertView.animation falls back for background).
   Under prefers-reduced-motion the base color stays, so the alert still reads. */
@keyframes epb-alert-border {
  0%, 100% { border-color: var(--alert-color-final); }
  50% { border-color: var(--alert-neutral-border); }
}

/* Base tier: an opacity-animated ::before overlay (background-color is not
   compositor-only), ha-card neutral meanwhile; the modern tier keeps color-mix(). */
@keyframes epb-alert-background {
  0%, 100% { opacity: 0.15; }
  50% { opacity: 0; }
}

@keyframes epb-alert-background-modern {
  0%, 100% { background-color: color-mix(in srgb, var(--alert-color-final) 15%, var(--alert-card-bg)); }
  50% { background-color: var(--alert-card-bg); }
}

/* highlight: label's own pill-scoped variant - the card-border modes above
   blink the border, this one blinks the pill instead. */
@keyframes epb-alert-label-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.alert-active {
  --alert-color-final: var(--alert-color, var(--error-color, #db4437));
  --alert-neutral-border: var(--epb-card-border-color, var(--ha-card-border-color, var(--divider-color, #e0e0e0)));
  --alert-card-bg: var(--ha-card-background, var(--card-background-color));
  border-color: var(--alert-color-final);
}

/* :not(.alert-label): that mode neutralizes border-color itself (see
   .alert-active.alert-label below) and animates .status-label instead -
   without this exclusion, the border would still blink/ping underneath a
   pill that's supposed to be carrying the alert on its own. */
.alert-active.alert-anim-blink:not(.alert-label) {
  animation: epb-alert-border calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
}

/* Color via a custom property: a color-mix() in a frame kills the animation on
   Chrome 92 (#128). A composited ring layer was measured: it repainted anyway. */
.alert-active.alert-anim-ping:not(.alert-label) {
  --epb-ping-color: var(--alert-color-final);

  animation: epb-ping-burst calc(1.5s / var(--epb-alert-animation-speed, 1)) cubic-bezier(0, 0, 0.2, 1) infinite;
}

@keyframes epb-ping-burst {
  0% { box-shadow: 0 0 0 0 var(--epb-ping-color); }
  75%, 100% { box-shadow: 0 0 0 var(--epb-ping-spread, 12px) transparent; }
}

.alert-active:is(.alert-background, .alert-label) {
  border-color: var(--alert-neutral-border);
}

/* Same overlay-vs-background-color reasoning as epb-alert-background's own
   comment above - old engines get this fixed-opacity tint instead. */
.alert-active.alert-background {
  background-color: var(--alert-card-bg);
}

.alert-active.alert-background::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-color: var(--alert-color-final);
  opacity: var(--epb-alert-background-opacity, 0.15);
  pointer-events: none;
}

/* Blink: the overlay above swaps its fixed opacity for the animated one
   instead of getting a whole separate layer. */
.alert-active.alert-background.alert-anim-blink::before {
  animation: epb-alert-background calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
}

/* highlight: label - the status pill carries the alert (border kept neutral
   above), --alert-color-final inherited from .alert-active. */
.alert-active.alert-label.alert-anim-blink .status-label {
  animation: epb-alert-label-blink calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
}

/* A scaled copy behind the pill rings outwards on transform and opacity alone,
   like the icon's; on the container, since the pill clips for its ellipsis. */
.alert-active.alert-label.alert-anim-ping .status-label-container::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: var(--alert-color-final);
  pointer-events: none;
  --ping-scale-to: 1.6;
  animation: epb-ping-layer calc(1.5s / var(--epb-alert-animation-speed, 1)) cubic-bezier(0, 0, 0.2, 1) infinite;
}

/* Modern tier: background tint as color-mix() on ha-card itself (overlay off),
   and every epb-ping ring at a 70% alpha (issue #128). */
@supports (background: color-mix(in srgb, red, blue)) {
  .alert-active.alert-background::before {
    content: none;
  }

  .alert-active.alert-background {
    background-color: color-mix(in srgb, var(--alert-color-final) 15%, var(--alert-card-bg));
  }

  .alert-active.alert-background.alert-anim-blink {
    animation: epb-alert-background-modern calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
  }

  .icon-anim-ping .${CARD.htmlStructure.elements.shape.class} {
    --epb-ping-color: color-mix(in srgb, var(--epb-icon-and-shape-color, var(${CARD.style.dynamic.iconAndShape.color.var}, ${CARD.style.dynamic.iconAndShape.color.default})) 70%, transparent);
  }

  .alert-active.alert-anim-ping:not(.alert-label) {
    --epb-ping-color: color-mix(in srgb, var(--alert-color-final) 70%, transparent);
  }
}
`;

export { ALERT_CSS };
