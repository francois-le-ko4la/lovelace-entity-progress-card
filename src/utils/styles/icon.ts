import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const ICON_CSS = css`
/* =============================================================================
   ICON SECTION (ICON, SHAPE, BADGE)
   ============================================================================= */

.${CARD.htmlStructure.sections.icon.class} {
  --current-shape-size: var(--shape-default-size);

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  width: var(--current-shape-size);
  height: var(--current-shape-size);
  flex-shrink: 0;
}

.type-entities .${CARD.htmlStructure.sections.icon.class} {
  --current-shape-size: var(--entities-shape-size);
}

/* === SHAPE & ICON === */
.${CARD.htmlStructure.elements.shape.class} {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--current-shape-size);
  height: var(--current-shape-size);
  border-radius: 50%;
  transition: transform 180ms ease-in-out;
}

/* box-shadow, not border: .shape has an explicit width/height (no border-box),
   so a border would grow it on focus. Same technique and color source as
   ha-tile-icon (verified against its own source). */
.${CARD.htmlStructure.elements.shape.class}:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--epb-icon-and-shape-color, var(${CARD.style.dynamic.iconAndShape.color.var}, ${CARD.style.dynamic.iconAndShape.color.default}));
}

/* Own layer for the tinted circle rather than background-color on .shape:
   opacity fades an element and its descendants as one flattened unit, so the
   icon glyph would fade with it. A childless ::before leaves the icon opaque -
   ha-tile-icon's own technique. Plain opacity is identical to a color-mix()
   toward transparent here, and cheaper for the :hover/:active transitions. */
/* On .shape, not :host: a card_mod value set on ha-card must reach it. */
.${CARD.htmlStructure.elements.shape.class} {
  --shape-opacity: var(--epb-icon-shape-opacity, 20%);
}
.${CARD.htmlStructure.elements.shape.class}::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  /* --shape-background-color: a project-namespaced override slot rather than a
     context redefining background-color directly - a bare property name is a
     far easier accidental collision target (a user's card_mod included). */
  background-color: var(--shape-hover-color, var(--shape-background-color, var(--epb-icon-shape-color, var(--epb-icon-and-shape-color, var(${CARD.style.dynamic.iconAndShape.color.var}, ${CARD.style.dynamic.iconAndShape.color.default})))));
  opacity: var(--shape-opacity);
}

/* The fill covers the whole card: the card color goes back under the icon at
   60%, its own layer since Chrome 92 has no color-mix(). */
.${CARD.htmlStructure.elements.shapeBackdrop.class} {
  display: none;
}
ha-card.background:not(.type-entities) .${CARD.htmlStructure.elements.shape.class} {
  isolation: isolate;
}
/* A see-through disc is always there to protect the icon, so it signals no
   action: no tint at rest, only the hover feedback. Opaque (segments, below),
   it keeps the usual tint of an icon with its own action. */
ha-card.background:not(.type-entities):not(.bar-segmented) .${CARD.htmlStructure.elements.shape.class} {
  --shape-opacity: 0%;
}
ha-card.background.${CARD.style.dynamic.clickable.icon}:not(.bar-segmented) .${CARD.htmlStructure.elements.shape.class}:hover {
  --shape-opacity: var(--epb-icon-shape-hover-opacity, var(--epb-icon-shape-opacity, 25%));
}
ha-card.background:not(.type-entities) .${CARD.htmlStructure.elements.shapeBackdrop.class} {
  display: block;
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 50%;
  /* card-background-color first: glass themes clear --ha-card-background. */
  background-color: var(--epb-icon-backdrop-color, var(--card-background-color, var(--ha-card-background)));
  opacity: var(--epb-icon-backdrop-opacity, 0.6);
  pointer-events: none;
}
/* Segment gaps would stripe the icon: opaque there. */
ha-card.background.bar-segmented:not(.type-entities) .${CARD.htmlStructure.elements.shapeBackdrop.class} {
  opacity: var(--epb-icon-backdrop-opacity, 1);
}

/* CSS-only click feedback (ha-tile-icon's technique) instead of a second
   <ha-ripple>, and only while the icon has an action of its own.
   pointer-events: auto opts back in from .container's blanket none - without
   it the icon would fall through to the card action like a non-interactive
   one. 20% -> 35% on hover are ha-tile-icon's numbers, inherited by ::before. */
.${CARD.style.dynamic.clickable.icon} .${CARD.htmlStructure.elements.shape.class} {
  pointer-events: auto;
}

/* No fallback here is deliberate - unset --epb-icon-shape-hover-color makes
   --shape-hover-color invalid, so ::before's chain falls through untouched. */
.${CARD.style.dynamic.clickable.icon} .${CARD.htmlStructure.elements.shape.class}:hover {
  --shape-opacity: var(--epb-icon-shape-hover-opacity, var(--epb-icon-shape-opacity, 35%));
  --shape-hover-color: var(--epb-icon-shape-hover-color);
}

.${CARD.style.dynamic.clickable.icon} .${CARD.htmlStructure.elements.shape.class}:active {
  transform: scale(1.2);
}

.type-entities .${CARD.htmlStructure.elements.shape.class}::before {
  --shape-background-color: transparent;
}

/* The tint signals an icon action: none on the disc only background mode asks for. */
ha-card.${CARD.style.dynamic.backgroundShape} .${CARD.htmlStructure.elements.shape.class}::before {
  --shape-background-color: transparent;
}

.${CARD.htmlStructure.elements.icon.class},
.custom-icon-img {
  --current-icon-size: var(--icon-default-size);
  /* The box below only frames the glyph - what actually sizes it is HA's own
     --mdc-icon-size on the inner ha-state-icon, which otherwise stays at its
     24px default however small this box gets. Invisible at our own default
     (the two match), immediately visible once --current-icon-size is derived
     from something else - a Multi row's slice, see multi.ts's #rowMetrics.
     A custom property, so it reaches the inner element on its own. */
  --mdc-icon-size: var(--current-icon-size);

  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--current-icon-size);
  height: var(--current-icon-size);
}

/* An entity's picture fills the shape, with no disc behind it, as on Tile. */
.${CARD.style.dynamic.hasPicture} :is(.${CARD.htmlStructure.elements.icon.class}, .custom-icon-img) {
  --current-icon-size: var(--epb-icon-size, var(--current-shape-size));
}
.${CARD.style.dynamic.hasPicture}::before {
  display: none;
}
/* Tile's corners, too: a round picture stays in a badge, inside the ring, and
   on a Home Assistant without --ha-picture-border-radius. */
ha-card:not(.progress-badge):not(.${CARD.style.dynamic.barAroundIcon}) .${CARD.style.dynamic.hasPicture} {
  border-radius: var(--ha-tile-icon-border-radius, var(--ha-picture-border-radius, 50%));
}
ha-card:not(.progress-badge):not(.${CARD.style.dynamic.barAroundIcon}) .${CARD.style.dynamic.hasPicture}[data-domain='update'] {
  border-radius: var(--ha-border-radius-square, 0);
}
ha-card:not(.progress-badge):not(.${CARD.style.dynamic.barAroundIcon}) .${CARD.style.dynamic.hasPicture}[data-domain='media_player'] {
  border-radius: min(var(--ha-tile-icon-border-radius, var(--ha-border-radius-sm, 4px)), var(--ha-border-radius-sm, 4px));
}
.${CARD.style.dynamic.hasPicture} .${CARD.htmlStructure.elements.icon.class} {
  border-radius: inherit;
}

.progress-badge .${CARD.htmlStructure.sections.icon.class},
.progress-badge .${CARD.htmlStructure.elements.icon.class},
.progress-badge .${CARD.htmlStructure.elements.shape.class},
.progress-badge .custom-icon-img {
  --current-icon-size: 18px;
  --current-shape-size: 18px;
}

.progress-badge .icon ha-state-icon {
  --ha-icon-display: flex;
  height: var(--current-icon-size);
  width: var(--current-icon-size);
  display: flex;
  align-items: center;
  justify-content: center;
}


.${CARD.htmlStructure.elements.icon.class} {
  color: var(--epb-icon-color, var(--epb-icon-and-shape-color, var(${CARD.style.dynamic.iconAndShape.color.var}, ${CARD.style.dynamic.iconAndShape.color.default})));
}

.custom-icon-img {
  border-radius: inherit;
  object-fit: cover;
}
`;

export { ICON_CSS };
