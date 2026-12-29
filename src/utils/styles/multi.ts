import { css } from './css-tag.js';
import { DYN } from './shared.js';
import { CARD } from '../parameters.js';

// Bare rules: the Feature's tile row already insets and measures. The
// ha-card.multi-card rules apply under MultiCard's _wrapFrame only.
const MULTI_CSS = css`
  /* An inline host leaves ha-card.multi-card's height: 100% resolving against
     nothing: the stack sat low in its grid item. */
  :host { display: block; height: 100%; }
  /* overflow: hidden keeps the Feature to the one row HA reserved
     (_applySizing): a taller child is clipped, never grows the tile. */
  .multi-container { display: flex; flex-direction: column; gap: 0; box-sizing: border-box; overflow: hidden; }
  /* Both variants: an equal slice per bar of the container (_applySizing). */
  .${DYN.multiItem} { flex: 1 1 0; min-height: 0; min-width: 0; overflow: hidden; }
  /* layout: vertical - the same equal split, across the width. */
  .multi-container.${CARD.layout.orientations.vertical.label} { flex-direction: row; gap: var(--epb-spacing, 10px); }
  /* display: block: an inline host ignores height: 100% and adds a baseline
     gap per row, until the stack outgrows its container. */
  .${DYN.multiItem} > * { display: block; height: 100%; }

  .${DYN.multiNotice} {
    display: none; height: 100%; overflow: hidden;
    border-radius: var(--feature-border-radius, var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px)));
  }
  /* HA's message is 56px at least: centered in a shorter Feature. */
  :host([${DYN.multiMessage}]) .${DYN.multiNotice} { display: flex; align-items: center; }
  :host([${DYN.multiMessage}]) .multi-container,
  :host([${DYN.multiMessage}]) .multi-card { display: none; }
  .${DYN.multiNotice} > * { display: block; flex: 1; min-width: 0; height: max(100%, 56px); }

  ha-card.multi-card {
    height: 100%; box-sizing: border-box; overflow: hidden;
    /* The card's own radius chain (base.ts): --ha-card-border-radius is often
       unset by the theme, and the frame would look square. */
    border-radius: var(--epb-card-border-radius, var(--ha-card-border-radius, var(--ha-border-radius-lg, 12px)));
  }
  ha-card.multi-card .multi-container {
    height: 100%;
    /* The feature rows have no padding: the frame supplies the side inset. */
    padding: 0 var(--epb-spacing, 10px);
  }
  /* Columns are marginless cards too: their bars would touch the frame. */
  ha-card.multi-card .multi-container.${CARD.layout.orientations.vertical.label} { padding: var(--epb-spacing, 10px); }
`;

export { MULTI_CSS };
