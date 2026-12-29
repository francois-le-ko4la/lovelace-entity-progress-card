import { css } from './css-tag.js';
import { BAR, DYN, HIDDEN, SECTION, SIZE } from './shared.js';

const RAINBOW_CSS = css`
/* =============================================================================
   RAINBOW FULL BAR (bar_color_mode: rainbow_full)
   The track shows the whole gradient and a .mark-based marker tracks the value
   off --progress-bar-value - no dedicated JS wiring, purely CSS.
   center_zero is wired differently: its per-arm gradients never reach .bar
   (they go through --stack-gradient-pos/-neg, read only by .inner.positive/
   .negative), so .inner can't be hidden here - its reveal is forced fully open
   instead and only the marker moves.
   ============================================================================= */

.rainbow-full-bar:not(.${DYN.progressBar.centerZero})
  .${BAR.inner.class} {
  display: none;
}

/* An unreadable entity has no gradient: it keeps the plain empty track, no marker (#154). */
.rainbow-full-bar:not(.${DYN.progressBar.centerZero}):not(.${DYN.progressBar.noValue})
  .${BAR.bar.class} {
  ${DYN.progressBar.background.var}: transparent;
  background-image: var(--epb-progress-bar-color, var(${DYN.progressBar.color.var}, none));
}

.${DYN.progressBar.centerZero}.rainbow-full-bar
  .${BAR.inner.class} {
  --inner-size: 1;
}

/* A narrow pill on the fill axis rather than a disc, centered by the shared
   point rule (not top: 0/height: 100%): it lives in .bar-container, which for
   the smallest bar_size is barely taller than the bar itself.
   Self-relative (100% minus 2x the ring, a box-shadow drawn outside the box),
   not a fixed px: .bar-container's height varies by more than bar_size alone,
   and --type-entities-combined-line-height lets a user pin it elsewhere again.
   Any fixed height clipped or shifted the moment one of those differed. */
:where(.rainbow-full-bar) .${BAR.markerTrack.class} {
  position: absolute;
  inset: 0;
  pointer-events: none;
  /* Internal, bar_size-scaled defaults - never set by JS, only the inner
     fallback of the public --epb-rainbow-marker-* var so a card_mod override
     wins regardless of bar_size. xsmall/small deliberately stay at 5px/1px. */
  --mark-width: var(--epb-rainbow-marker-size, var(--rainbow-marker-width, 5px));
  /* The ring is a box-shadow, outside box-sizing, so it isn't part of
     --mark-width - extracted here so --mark-shift's clamp can account for the
     footprint it adds. */
  --mark-border-width: var(--epb-rainbow-marker-border-width, var(--rainbow-marker-border-width, 1px));
  /* Clamped, not the raw position: centered via translate(-50%, -50%), a bare
     0%/100% pushed half the marker's footprint (--mark-width plus the ring)
     past the container's edge, clipped by .content-section's overflow: hidden.
     A no-op over most of the range - only the very ends freeze at the bound. */
  --mark-shift: clamp(
    calc(var(--mark-width) / 2 + var(--mark-border-width)),
    calc(var(${DYN.progressBar.value.var}, 0) * 100%),
    calc(100% - var(--mark-width) / 2 - var(--mark-border-width))
  );
  /* A transform, not left/top: the page has nothing to lay out again. */
  transform: translate(
    calc(var(--to-right) * var(--mark-shift)),
    calc((var(--to-bottom) - var(--to-top)) * var(--mark-shift))
  );
  will-change: transform;
}
.rainbow-full-bar.transition-ready .${BAR.markerTrack.class} {
  transition: transform var(--progress-transition);
}
:where(.rainbow-full-bar) .${BAR.valueMarker.class} {
  /* 2x the ring: a box-shadow outside the box, clipped by a 100% height. */
  --mark-height: calc(100% - 2 * var(--mark-border-width));
  /* Whatever color the icon currently shows (theme zone/custom_theme/color
     override - see ThemeManager#setStyle) rather than a flat neutral, same
     "current color" source label's own pill background already uses. */
  --mark-background: var(--epb-rainbow-marker-color, var(${DYN.iconAndShape.color.var}, white));
  border-radius: 999px;
  /* "Glass pin": a spread box-shadow ring (no layout impact) plus a soft
     shadow. Blur is tied to --mark-border-width, not a fixed offset: the
     margin reserved above is sized from that same variable, so a bigger or
     offset shadow overflowed and clipped at the bottom. */
  box-shadow:
    0 0 0 var(--mark-border-width) var(--epb-rainbow-marker-border-color, rgba(255, 255, 255, 0.9)),
    0 0 var(--mark-border-width) rgba(0, 0, 0, 0.35);
  /* Own dedicated var (matches --epb-rainbow-marker-size/-color/-border-*
     above) rather than a bare literal - full opacity by default, unlike the
     watermarks' translucent one, but still overridable without colliding
     with an unrelated rule targeting the bare opacity property. */
  opacity: var(--epb-rainbow-marker-opacity, 1);
}

.rainbow-full-bar:not(.${DYN.progressBar.noValue})
  .${BAR.valueMarker.class} {
  --mark-display: flex;
}

/* As the bar's .inner: from empty (the middle, with center_zero) at the first
   paint, then along with each value. */
.rainbow-full-bar:not(.transition-ready) .${BAR.markerTrack.class} {
  ${DYN.progressBar.value.var}: 0;
}

/* vertical gives the bar row only the bar's thickness: 16px here keeps the
   marker a pill. When: raisesRainbowFullRow (schema), and a bar shown;
   .vertical/.rainbow-full-bar, implied, keep the old size selectors' specificity. */
ha-card.vertical.default.rainbow-full-bar.rainbow-full-raised:not(.${HIDDEN.progress_bar.class}) {
  --current-specific-progress-container-height: 16px;
  --current-specific-padding-top: 16px;
}
ha-card.vertical.default.rainbow-full-bar.rainbow-full-raised:not(.${HIDDEN.progress_bar.class}) .${SECTION.content.class} {
  --current-content-height: calc(var(--name-height) + var(--detail-height) + 16px);
}

/* bar_position: below puts the bar in its own sibling (.below-container), so
   there's no padding-top/content-height sum to correct - just the same
   container-height forcing on both boxes that hard-code the bar's row height
   here. Neither inherits --current-progress-container-height the way .default's
   .container does, so .below-container needs its own fallback slot too. */
ha-card.vertical.below.rainbow-full-bar.rainbow-full-raised {
  --current-specific-progress-container-height: 16px;
}

/* top/bottom force a 6px bar (xsmall scale): a small fixed floor lets the
   marker overshoot it, readable on any gradient; the containers don't clip. */
.rainbow-full-bar .top-container .${BAR.valueMarker.class},
.rainbow-full-bar .bottom-container .${BAR.valueMarker.class} {
  --mark-height: max(calc(100% - 2 * var(--mark-border-width)), var(--rainbow-marker-floor, 10px));
}

/* From medium up the bar gets chunkier while the marker stayed at xsmall's scale. */
.rainbow-full-bar.${SIZE.medium} .${BAR.markerTrack.class} {
  --rainbow-marker-width: 7px;
  --rainbow-marker-border-width: 1.5px;
  --rainbow-marker-floor: 0px;
}
.rainbow-full-bar.${SIZE.large} .${BAR.markerTrack.class} {
  --rainbow-marker-width: 9px;
  --rainbow-marker-border-width: 2px;
  --rainbow-marker-floor: 0px;
}
.rainbow-full-bar.${SIZE.xlarge} .${BAR.markerTrack.class} {
  --rainbow-marker-width: 12px;
  --rainbow-marker-border-width: 3px;
  --rainbow-marker-floor: 0px;
}

/* Nothing around a Feature's bar clips: the track, moved past its end, would
   make the page scroll. Sideways only, the marker may stand taller than the bar. */
.entity-progress-feature.rainbow-full-bar .${BAR.container.class} {
  overflow: hidden;
}
@supports (overflow: clip) {
  .entity-progress-feature.rainbow-full-bar .${BAR.container.class} {
    overflow: clip visible;
  }
}

/* A Feature's row height is fixed regardless of bar_size (--feature-height):
   anchored to the per-size container height Card itself uses. */
.entity-progress-feature.rainbow-full-bar .${BAR.valueMarker.class} {
  --mark-height: calc(var(--progress-size-l) - 2 * var(--mark-border-width));
}
.entity-progress-feature.rainbow-full-bar.${SIZE.xlarge} .${BAR.valueMarker.class} {
  --mark-height: calc(var(--progress-size-xl) - 2 * var(--mark-border-width));
}

/* bar_position: top/bottom forces --progress-container-height back down to
   xs regardless of bar_size (.top-container/.bottom-container above) - same
   specificity as the per-size rules just above (so source order decides),
   restoring the same row-relative floor Card's own top/bottom rule uses. */
.entity-progress-feature.rainbow-full-bar .top-container .${BAR.valueMarker.class},
.entity-progress-feature.rainbow-full-bar .bottom-container .${BAR.valueMarker.class} {
  --mark-height: max(calc(100% - 2px), 10px);
}

/* Fixed at xlarge (12px, 3px ring) rather than graduated by bar_size: a
   vertical bar (overlay or background) is a full-height strip at every size, so a
   smaller marker would look undersized against it. -6px matches 2x the ring. */
.vertical-bar.rainbow-full-bar .${BAR.markerTrack.class} {
  --mark-width: calc(100% - 6px);
  --mark-shift: calc(var(${DYN.progressBar.value.var}, 0) * 100%);
  --rainbow-marker-border-width: 3px;
}
.vertical-bar.rainbow-full-bar .${BAR.valueMarker.class} {
  --mark-height: var(--epb-rainbow-marker-size, 12px);
}
/* center_zero's arms are a fixed 50/50 split of the bar, and
   --progress-bar-value is signed here (-1..1), so 0 always lands the marker at
   the visual center whatever min_value/max_value/center_zero_value say. */
.${DYN.progressBar.centerZero}.rainbow-full-bar .${BAR.markerTrack.class} {
  /* Same clamp reasoning as the base rule's own --mark-shift above (ring
     width included), just centered on 50% (signed -1..1 value) instead of
     running 0-100%. */
  --mark-shift: clamp(
    calc(var(--mark-width) / 2 + var(--mark-border-width)),
    calc(50% + (var(${DYN.progressBar.value.var}, 0) * 50%)),
    calc(100% - var(--mark-width) / 2 - var(--mark-border-width))
  );
}
.vertical-bar.${DYN.progressBar.centerZero}.rainbow-full-bar .${BAR.markerTrack.class} {
  --mark-shift: calc(50% + (var(${DYN.progressBar.value.var}, 0) * 50%));
}
`;

export { RAINBOW_CSS };
