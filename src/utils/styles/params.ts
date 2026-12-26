import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const px = CARD.layout.stackHeights;

const PARAMS_CSS = css`
/* =============================================================================
   PARAMS
   ============================================================================= */

:host {
  /* === SPACING VARIABLES === */
  --spacing: var(--epb-spacing, 10px);
  --gap-entities: 16px;

  /* === SIZE VARIABLES === */
  --shape-default-size: var(--epb-shape-size, var(${CARD.style.dynamic.row.shapeSize.var}, 36px));
  --icon-default-size: var(--epb-icon-size, var(${CARD.style.dynamic.row.iconSize.var}, 24px));
  --entities-shape-size: 40px;
  --badge-size: 16px;
  --badge-icon-size: 12px;
  --badge-offset: -3px;
  --progress-size-l: ${px.bar.large}px;
  --progress-size-xl: ${px.bar.xlarge}px;

  /* === HEIGHT VARIABLES === */
  --name-height: ${px.nameLine}px;
  /* --current-row-* is the slot a host that owns its children's box writes
     into (EntityProgressMultiBase._distributeHeight, multi.ts): a Multi row
     gets its whole height imposed, so the icon, its shape and the text line
     have to be derived from it rather than standing at the card's own
     defaults. Behind --epb-*, never in front: a user override still wins. */
  --detail-height: var(${CARD.style.dynamic.row.detailHeight.var}, ${px.detailLine}px);
  --entities-height: 22.4px;
  /* The row the bar is centred in, fixed in horizontal whatever bar_size is -
     so it needs the same --current-row-* slot as the text box above, or it
     alone overflows a row shorter than itself. */
  --progress-container-height: var(${CARD.style.dynamic.row.barBox.var}, 16px);

  /* === TRANSITION VARIABLES === */
  --progress-transition: var(--epb-progress-transition, 0.5s cubic-bezier(0.4, 0, 0.2, 1));

  /* === TYPOGRAPHY VARIABLES === */
  --name-letter-spacing: 0.1px;
  --detail-letter-spacing: 0.4px;

  /* === LAYOUT VARIABLES === */
  --vertical-gap: 0px;

  /* === HA RIPPLE === */
  --ha-ripple-hover-opacity: 0.04;
  --ha-ripple-pressed-opacity: 0.12;

  /* === BORDER RADIUS === */
  --ha-standard-border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px));
  /* CF5 - issue (medium) resolved - --feature-border-radius was referenced by
     the RADIUS EFFECT rule (bar-variants.ts) but never defined, so a Feature's bar radius
     resolved invalid and fell back to 0 (always square, whatever the theme).
     Same theme chain as the card's own bar, still overridable by card_mod. */
  --feature-border-radius: var(--ha-standard-border-radius);
}

.${CARD.style.bar.sizeOptions.xsmall} {
  --progress-size: var(--epb-progress-bar-size, ${px.bar.xsmall}px);
}

.${CARD.style.bar.sizeOptions.small} {
  --progress-size: var(--epb-progress-bar-size, ${px.bar.small}px);
}

.${CARD.style.bar.sizeOptions.medium} {
  --progress-size: var(--epb-progress-bar-size, ${px.bar.medium}px);
}

.${CARD.style.bar.sizeOptions.large} {
  --progress-size: var(--epb-progress-bar-size, var(--progress-size-l));
}

.${CARD.style.bar.sizeOptions.xlarge} {
  --progress-size: var(--epb-progress-bar-size, var(--progress-size-xl));
}

ha-card.overlay {
  --progress-size: var(--epb-progress-bar-size, ${px.overlayBar}px);
}

.bottom-container, .top-container {
  --progress-size: var(--epb-progress-bar-size, ${px.bar.xsmall}px);
}

/* A Feature's row height must not shrink to the bar's thickness: HA reserves a
   fixed row and .progress-container already centers the bar inside it.
   --feature-height is HA's own card-feature variable (hui-card-features.ts),
   read live so theme overrides follow. top/bottom re-declare it themselves. */
.entity-progress-feature {
  --progress-container-height: var(--feature-height, 42px);
}
`;

export { PARAMS_CSS };
