import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const ALERT_CSS = css`
/* === ALERT (alert_when: {above/below, color, highlight, animation}) ===
   highlight: border colors the border, background tints the card instead.
   ping is border or label (AlertView.animation falls back for background).
   Under prefers-reduced-motion the base color stays, so the alert still reads. */
/* 0% and 100% left out: the element's own opacity (1, or the tint's). */
@keyframes epb-alert-blink {
  50% { opacity: 0; }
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

/* Blink: the border stays neutral, the layer above draws it in the alert color
   and fades on opacity alone. */
.alert-active.alert-anim-blink {
  border-color: var(--alert-neutral-border);
}

/* ha-card's sibling, so its overflow does not clip it: under the card, a copy
   that grows by the reach on each side (ping); over it, its border (blink). */
:host {
  position: relative;
}

.${CARD.htmlStructure.sections.alertLayer.class} {
  display: none;
}

.${CARD.htmlStructure.sections.alertLayer.class}:is(.${CARD.style.dynamic.alertPingRun}, .${CARD.style.dynamic.alertBlinkRun}) {
  display: block;
  position: absolute;
  box-sizing: border-box;
  pointer-events: none;
}

.${CARD.htmlStructure.sections.alertLayer.class}.${CARD.style.dynamic.alertPingRun} {
  background: var(--epb-ping-color, var(--alert-color, var(--error-color, #db4437)));
  opacity: 0.7;
}

.${CARD.htmlStructure.sections.alertLayer.class}.${CARD.style.dynamic.alertPingRun},
.alert-active.alert-label.alert-anim-ping .status-label-container.${CARD.style.dynamic.alertPingRun}::after {
  animation: epb-ping-ring calc(1.5s / var(--epb-alert-animation-speed, 1)) cubic-bezier(0, 0, 0.2, 1) infinite;
}

/* Also the icon ping's (icon-animation.ts), at scale 1. */
@keyframes epb-ping-ring {
  75%, 100% { transform: scale(var(--ping-sx, 1), var(--ping-sy, 1)); opacity: 0; }
}

.${CARD.htmlStructure.sections.alertLayer.class}.${CARD.style.dynamic.alertBlinkRun} {
  z-index: 1;
  border-style: solid;
  border-color: var(--alert-color, var(--error-color, #db4437));
  animation: epb-alert-blink calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
}

.alert-active:is(.alert-background, .alert-label) {
  border-color: var(--alert-neutral-border);
}

/* The tint is its own layer, not a color-mix() background: its blink runs on
   opacity alone, the same on every engine. isolation keeps it over the card's
   background, under the content; not ::before, which glass themes decorate. */
.${CARD.htmlStructure.sections.alertTint.class} {
  display: none;
}

.alert-active.alert-background {
  background-color: var(--alert-card-bg);
  isolation: isolate;
}

.alert-active.alert-background .${CARD.htmlStructure.sections.alertTint.class} {
  display: block;
  position: absolute;
  inset: 0;
  /* ha-card's inner curve; inherit would follow the slot (flat tree): 0. */
  border-radius: calc(
    var(--epb-card-border-radius, var(--current-card-border-radius)) -
      var(--epb-card-border-width, var(--ha-card-border-width, 1px))
  );
  z-index: -1;
  background-color: var(--alert-color-final);
  opacity: var(--epb-alert-background-opacity, 0.15);
  pointer-events: none;
}

.alert-active.alert-background.alert-anim-blink .${CARD.htmlStructure.sections.alertTint.class} {
  animation: epb-alert-blink calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
}

/* highlight: label - the status pill carries the alert (border kept neutral
   above), --alert-color-final inherited from .alert-active. */
.alert-active.alert-label.alert-anim-blink .status-label {
  animation: epb-alert-label-blink calc(1.5s / var(--epb-alert-animation-speed, 1)) ease-in-out infinite;
}

/* A copy behind the pill rings outwards like the card's (see Alert); on the
   container, since the pill clips for its ellipsis. */
.alert-active.alert-label.alert-anim-ping .status-label-container.${CARD.style.dynamic.alertPingRun}::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: var(--epb-ping-color, var(--alert-color-final));
  pointer-events: none;
}

/* Fixed escapes ha-card's clip; the anchor keeps it on the pill. Elsewhere,
   the ping stays clipped at the card's edge. */
@supports (anchor-name: --epb-pill) {
  .status-label-container {
    anchor-name: --epb-pill;
  }

  .alert-active.alert-label.alert-anim-ping .status-label-container.${CARD.style.dynamic.alertPingRun}::after {
    position: fixed;
    position-anchor: --epb-pill;
    inset: auto;
    top: anchor(top);
    left: anchor(left);
    width: anchor-size(width);
    height: anchor-size(height);
  }
}

`;

export { ALERT_CSS };
