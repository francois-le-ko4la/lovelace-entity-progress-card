import { css } from './css-tag.js';
import { BAR, DYN, EL, HIDDEN, SECTION } from './shared.js';
import { CARD } from '../parameters.js';

const CONTENT_CSS = css`
/* =============================================================================
   CONTENT SECTION (TEXT CONTENT)
   ============================================================================= */

.${SECTION.content.class} {
  --current-content-height: calc(var(--name-height) + var(--detail-height));

  display: flex;
  flex-direction: column;
  justify-content: center;
  flex-grow: var(--current-content-flex-grow);
  flex-shrink: 1;
  width: var(--current-content-width);
  /* min-height, not height (issue #131): calibrated for the default font scale,
     so the look is unchanged; a scaled-up OS font size grows the box instead of
     clipping text mid-glyph. Excluded for .vertical-bar.overlay,
     which clears it back to auto - a re-declared height isn't enough, min-height
     keeps applying alongside it and measurably changed this item's size. */
  min-height: var(--current-content-height);
  gap: var(--current-content-gap, 0);
  min-width: 0;
  overflow: hidden;
  position: relative; /* overlay */
}

/* =============================================================================
   DENSITY: SINGLE_LINE
   ============================================================================= */

/* density: single_line lays icon, name, secondary and bar out as four siblings
   on one row. The class sits on .content-section itself (see
   StructureElements.createContent), and only its own direction has to flip -
   everything else is already driven by the vars the base rules read. The bar
   is a sibling of the groups here, not nested inside secondary-info. */
.${DYN.singleLineRow} {
  /* Same var, same meaning as in .secondary-info below (bar first, text
     second) - only the row it applies to moves up a level here. Its gating
     (horizontal + bar_position: default, see ViewCore#hasReversedSecondaryInfo
     Row) is what single_line forces anyway. */
  flex-direction: var(${DYN.card.infoRowReverse.var}, row);
  align-items: center;
  /* The stacked name+detail height means nothing on one row - let the row's
     own content decide, so a thin bar can shrink the card with it. */
  --current-content-height: auto;
}

/* Weighted past ha-card.horizontal's own .content-section rule, which zeroes
   the gap: nothing sits side by side in a column, so it had nothing to space.
   Here it is what keeps the bar off the text. */
ha-card.horizontal .${SECTION.content.class}.${DYN.singleLineRow} {
  --current-content-gap: var(--spacing);
}

/* On a single row the name is another info on the line, not a title above one:
   it takes .secondary-info-value's scale, weight and color so the row reads as
   one sentence. Its own --epb-name-* hooks still come first (theme.md), the
   detail values are only what they now fall back to. */
.${DYN.singleLineRow} .${EL.nameValue.class} {
  --text-color: var(--epb-name-color, var(--epb-detail-color, var(--primary-text-color)));
  --text-font-size: var(--epb-name-font-size, var(--epb-detail-font-size, var(${DYN.row.detailFontSize.var}, var(--ha-font-size-s))));
  --text-font-weight: var(--epb-name-font-weight, var(--epb-detail-font-weight, var(--ha-font-weight-body)));
  --text-height: var(--detail-height);
  --text-line-height: max(var(--detail-height), 1.2em);
  --text-letter-spacing: var(--epb-name-letter-spacing, var(--detail-letter-spacing));
}

/* The group box has to follow its text: a name box still reserving
   --name-height would keep the row taller than the line it holds. */
.${DYN.singleLineRow} .${EL.nameContent.class} {
  --group-height: var(--detail-height);
}

/* The same separator that joins infos inside secondary-info
   (CARD.config.separator), spaces included, now joining the name to it too.
   Carried by the wrapper, which is absent (static hide), display: none
   (dynamic hide) or collapsed (.secondary-info-blank) in every case where
   there is nothing to separate - except a Jinja-driven hide: name, which
   leaves .name in place as a sibling and so needs the override below. */
.${DYN.singleLineRow}
  .${EL.nameContent.class}
  + .${EL.secondaryInfo.class}
  .${EL.secondaryInfoWrapper.class}::before {
  /* Inline like everything else in .info-row: the row gap it used to sit next
     to is gone with the two boxes it separated. */
  content: var(--current-row-separator, '${CARD.config.separator}');
  white-space: pre;
  color: var(--epb-detail-color, var(--primary-text-color));
  font-size: var(--epb-detail-font-size, var(${DYN.row.detailFontSize.var}, var(--ha-font-size-s)));
}

ha-card.${HIDDEN.name.class} .${DYN.singleLineRow} {
  --current-row-separator: none;
}

/* .info-row is the row's single ellipsis context: every box under it drops to
   an inline run, so the whole "Name · 45 %" reads as one line truncated once at
   its end instead of each group ellipsing inside its own box. Their widths,
   floors, caps and overflow stop applying by construction - an inline box has
   none of them - which also retires the ones this shape would otherwise fight
   (.secondary-info's min-content, its wrapper's 60% cap). The bar keeps its
   own min(30px, 33%) floor: that coupling is what makes text give way first.
   Deliberately two classes and no .single-line-row scope: at that weight the
   VISIBILITY CONTROLS further down, and .secondary-info-blank, still win their
   display: none by source order. Tightening this selector re-shows every
   hidden box. */
.${SECTION.infoRow.class} :is(
    .${EL.nameContent.class},
    .ellipsis-wrapper,
    .${EL.secondaryInfo.class},
    .${EL.secondaryInfoWrapper.class},
    .${EL.secondaryInfoValue.class}
  ) {
  display: inline;
}

/* Nothing left to show is not the same as nothing left to build. With the name
   hidden and the value blanked - .secondary-info-blank, pushed by core.ts's
   _updateSecondaryInfoWrapperVisibility whenever every info line comes out
   empty - both boxes are invisible but .info-row is still a flex item, and
   still claims the row's gap. That gap is what reads as a margin to the left
   of a lone bar. The all-hidden case never gets here: it builds no .info-row
   at all (see StructureElements.createContentBody). */
ha-card.${HIDDEN.name.class}.secondary-info-blank
  .${SECTION.infoRow.class} {
  display: none;
}


/* .ellipsis-wrapper's own width: 100% would pin the text at whatever is left
   after the bar's floor, however short it is; here it is a flex item and the
   bar takes what the text doesn't. The line-height comes back from the
   detail's, since an inline box ignores the min-height its children carry. */
.${DYN.singleLineRow} .${SECTION.infoRow.class} {
  /* auto by default: the text asks for what it needs and the bar takes the
     rest, so a bar's left edge follows its own row's text. --epb-multi-value
     -width pins that column instead - the hook the Multi carried when it drew
     the value itself (1.6.1/1.6.2), kept under its own name: a stack whose
     bars are meant to be compared needs them to start at the same x. */
  width: var(--epb-multi-value-width, var(${DYN.alignWidth.var}, auto));
  /* Its own font-size, not the document one it would otherwise inherit: the
     block strut is what floors the line box, so 1.2em there measured ~16px of
     inherited body text and kept the row 8px taller than its slice, whatever
     the spans inside were set to. */
  font-size: var(--epb-detail-font-size, var(${DYN.row.detailFontSize.var}, var(--ha-font-size-s)));
  /* The 1.2em floor protects a standalone card from OS font scaling (#131).
     A host that imposes the row's height owns that trade instead: it can spend
     the leading on type size, since nothing it does can grow the box anyway. */
  line-height: var(${DYN.row.lineHeight.var}, max(var(--detail-height), 1.2em));
}

/* bar_max_width pins the bar, so the text is everything else - one option,
   both halves, and several rows' bars line up at the same x. The bar stops
   growing and takes the width as its basis instead: left growing, it would
   compete with the text for the free space and settle for its half of it,
   never reaching the width asked for. It doesn't shrink either: sharing the
   negative space of a text longer than its room had the bar giving pixels back
   every time the line ellipsed, which is the one thing a pinned width is asked
   to prevent. The text ellipses first, at every width.
   Nothing to do outside single_line, where the two are siblings on one row. */
ha-card.bar-max-width .${DYN.singleLineRow} .${SECTION.infoRow.class} {
  flex-grow: 1;
}

ha-card.bar-max-width
  .${DYN.singleLineRow}
  .${BAR.container.class} {
  flex: 0 0 var(${DYN.progressBar.maxWidth.var}, auto);
}

ha-card.horizontal .${SECTION.content.class} {
  /* Shrinks to what the icon leaves, whatever its size. */
  --current-content-width: 100%;
  --current-content-flex-grow: 1;
  --current-content-gap: 0;
  /* Cap the fixed name+detail height (36px) to the card so an explicit small
     card height shrinks the content-section instead of overflowing into the
     card's overflow:hidden and clipping the bar. justify-content:center then
     recenters the visible content (a lone bar) in the reduced box. */
  max-height: 100%;
}

/* --current-content-height sums --name-height + --detail-height
   unconditionally - with hide: name the row's DOM goes but its share of that
   height didn't, leaving the survivor centered in empty space (#129, #139). */
ha-card.${HIDDEN.name.class} .${SECTION.content.class} {
  --name-height: 0px;
}

/* --detail-height only when the row actually goes empty: a horizontal card
   with bar_position: default keeps its bar in that same row, and zeroing it
   made .content's flex-shrink eat --name-height too (#129). */
ha-card.${HIDDEN.secondary_info.class}:is(.vertical, :not(.default), .${HIDDEN.progress_bar.class}) .${SECTION.content.class} {
  --detail-height: 0px;
}

ha-card.vertical .${SECTION.content.class} {
  --current-content-width: 100%;
  --current-content-flex-grow: 0;
  --current-content-gap: 0;
}

ha-card.vertical.default .${SECTION.content.class} {
  --current-content-height: calc(
    var(--name-height) + var(--detail-height) + var(--progress-size)
  );
}

/* .content-empty (HABase, contentHostsBar): an empty .content still biases the
   centered icon off as a flex item (#139). */
ha-card.content-empty .${SECTION.content.class} {
  display: none;
}

/* .vertical only: minGridRows()'s 1-row floor (56px default) minus the
   default 36px shape leaves 20px for padding+border - 2px short of the
   usual 2x10px --spacing, so the icon-only row grows past its reserved row.
   9px (not 10px) makes it fit exactly, assuming the default shape size. */
ha-card.vertical.content-empty {
  --current-card-padding: 9px;
}

/* Zeroing --progress-size collapses the content-height formula's share,
   .bar-container's own height and the padding-top kept for it (.vertical.default,
   container.ts), which would otherwise sit there empty. */
ha-card.vertical.default.${HIDDEN.progress_bar.class} {
  --progress-size: 0px;
}

ha-card.type-entities .${SECTION.content.class},
.progress-badge .${SECTION.content.class} {
  --current-content-height: unset;
}

.overlay .${SECTION.content.class} {
  --current-content-height: var(--progress-size);
}

.vertical-bar.overlay .${SECTION.content.class} {
  --current-content-flex-grow: 1;
  --current-content-width: var(--epb-progress-bar-size, 50%);
  --current-content-height: 100%;
  /* Exclusion from the base rule's min-height (issue #131): the overlay bar
     here is position: absolute; height: 100%, which only resolves against a
     definite height. min-height: auto actually removes the constraint - leaving
     it alongside height measurably changed this item's size next to its
     non-shrinking icon sibling. */
  min-height: auto;
  height: var(--current-content-height);
}

/* === TEXT ELEMENTS === */

.${EL.nameContent.class},
.${EL.secondaryInfoWrapper.class} {
  /* flex layout, dimensions, overflow, alignment */
  display: flex;
  z-index: 1;
  align-items: var(--group-align-items, center);
  justify-content: var(--group-justify-content, flex-start);
  flex-grow: var(--group-flex-grow, initial);
  width: var(--group-width, auto);
  min-width: var(--group-min-width, 0);
  max-width: var(--group-max-width, none);
  /* min-height + a real line-height, not one pinned to it (issue #131, see
     .content): unchanged at the default font scale, grows only if a larger OS
     font size needs it. Not excluded for .vertical-bar.overlay
     unlike .content: this wrapper isn't a flex item competing with the icon. */
  min-height: var(--group-height);
  line-height: max(var(--group-height), 1.2em);
  overflow: var(--group-overflow, hidden);
  text-align: var(--group-text-align, start);
  box-sizing: var(--group-box-sizing, content-box);
  margin-inline-start: var(--group-margin-left);
  margin-inline-end: var(--group-margin-right);
}

.${EL.nameContent.class} {
  --group-height: var(--name-height);
}

.${EL.secondaryInfoWrapper.class} {
  --group-height: var(--detail-height);
  /* 45px, else a quarter - under the bar's 33%: text can ellipsis, a squeezed
     bar means nothing. Lifted on a bar_aligned row, whose column is measured. */
  --group-min-width: var(${DYN.alignTextFloor.var}, min(45px, 25%));
  --group-max-width: 60%;
}

/* bar_aligned outside single_line: the value beside a default-row bar is the
   column. Scoped to that row: elsewhere the group's 100% must stand. */
ha-card.horizontal.default:not(.xlarge)
  .${SECTION.content.class}:not(.${DYN.singleLineRow})
  .${EL.secondaryInfoWrapper.class} {
  --group-width: var(${DYN.alignWidth.var}, auto);
}

.progress-badge .${EL.nameContent.class} {
  --group-height: 10px;
  font-size: 10px;
}

.progress-badge .${EL.secondaryInfoWrapper.class},
ha-card.horizontal.compact_below .${EL.secondaryInfoWrapper.class} {
  --group-min-width: unset;
  --group-max-width: unset;
}

/* .bar-in-row: barSharesTextRow (schema); every other row gets the full width. */
ha-card:not(.bar-in-row) .${EL.secondaryInfoWrapper.class} {
  --group-min-width: 100%;
  --group-max-width: 100%;
}

.row-reverse .${EL.secondaryInfoWrapper.class} {
  --group-min-width: unset;
}

/* bar_position: compact_below (#123) is a real, separate DOM shape, not a CSS
   rearrangement (StructureElements.createContentBody): .name and
   .secondary-info share a wrapper row, the bar is a sibling row below.
   Horizontal-only (schema.ts's INERT_OPTIONS) - vertical already
   stacks the three narrowly, with no shared row to switch to. */
ha-card.horizontal.compact_below .${SECTION.content.class} {
  --current-content-height: calc(
    max(var(--name-height), var(--detail-height)) + var(--current-progress-container-height)
  );
}
ha-card.horizontal.compact_below .${SECTION.nameSecondaryRow.class} {
  display: flex;
  justify-content: space-between;
  gap: var(--spacing);
  /* baseline, not center: .name and .secondary-info-wrapper render at
     different font sizes (--ha-font-size-m vs -s) - centering each box
     still centers two differently-sized line boxes on their own midpoints,
     not on a shared text baseline, leaving the glyphs visibly offset. */
  align-items: baseline;
}
ha-card.horizontal.compact_below .${EL.nameContent.class} {
  --group-flex-grow: 1;
  --group-min-width: 0;
  --group-max-width: none;
}
ha-card.horizontal.compact_below .${BAR.container.class} {
  min-width: unset;
}

/* === CONTENT_ORDER === A line sets the text (the name's first, the detail's
   after); a group of texts (createOrderedBody) carries it, as the detail did. */
.${SECTION.contentLine.class} {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
/* Mixed font sizes on the name's line: baseline, as compact_below's row. */
.${SECTION.contentLine.class}.lead {
  align-items: baseline;
}
.${SECTION.contentLine.class} > .${BAR.container.class} {
  align-self: center;
}
.${SECTION.contentLine.class} > * + * {
  margin-inline-start: min(var(--spacing), 6%);
}
/* One run of text, one ellipsis at its end. */
.${SECTION.contentGroup.class} {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--text-color);
  font-size: var(--text-font-size);
  font-weight: var(--text-font-weight);
  line-height: var(--text-line-height);
  letter-spacing: var(--text-letter-spacing);
  text-shadow: var(--text-shadow);
}
/* Beside a bar, the texts leave it its share, as the detail did. */
ha-card.horizontal .${SECTION.contentLine.class}.with-bar > .${SECTION.contentGroup.class} {
  min-width: var(${DYN.alignTextFloor.var}, min(45px, 25%));
  max-width: 60%;
}
/* bar_aligned: the text block before the bar is the measured column. */
ha-card.horizontal .${SECTION.contentLine.class}.with-bar > .${SECTION.contentGroup.class}:first-child {
  width: var(${DYN.alignWidth.var}, auto);
}
/* single_line: the row is its one line. bar_max_width pins the bar, the text
   takes the rest (as .info-row). */
.${DYN.singleLineRow} > .${SECTION.contentLine.class} {
  flex: 1 1 auto;
}
ha-card.bar-max-width .${DYN.singleLineRow} .${SECTION.contentLine.class} > .${SECTION.contentGroup.class}:first-child {
  flex-grow: 1;
  max-width: none;
}
/* After the bar, texts hug the right edge: no floor to leave a gap behind. */
ha-card.horizontal .${SECTION.contentLine.class}.with-bar > .${BAR.container.class} ~ .${SECTION.contentGroup.class} {
  min-width: 0;
  text-align: end;
}
/* A value closing the first line: at its right end, never cut. */
.${SECTION.contentGroup.class}.value-end {
  flex-shrink: 0;
}
ha-card.horizontal .${SECTION.contentGroup.class}.value-end {
  margin-inline-start: auto;
  padding-inline-start: min(var(--spacing), 6%);
}
/* A blank text, or a group left with none, takes no room. */
.${SECTION.contentLine.class} :is([data-block], .${SECTION.contentGroup.class}):empty {
  display: none;
}
.${SECTION.contentGroup.class} > [data-block]:not(:empty) ~ [data-block]:not(:empty)::before {
  content: '${CARD.config.separator}';
  white-space: pre;
}
/* Over the bar (z-index, as the groups have) and clear of its rounded ends. */
.overlay .${SECTION.contentLine.class} {
  z-index: 1;
  padding-inline: 7px 10px;
}
.vertical-bar.overlay .${SECTION.contentLine.class} {
  padding-inline: 0;
}
ha-card.vertical .${SECTION.contentLine.class} {
  justify-content: center;
}
.${EL.infoLines.class} {
  display: inline-flex;
  flex-direction: column;
  vertical-align: middle;
}
.${EL.infoLines.class} > span {
  overflow: hidden;
  text-overflow: ellipsis;
}
ha-card.info-multiline .${EL.infoLines.class} > span {
  height: 10px;
  font-size: 10px;
  line-height: 0.95;
}

.${CARD.layout.orientations.vertical.label} {
  --group-justify-content: center;
  --group-width: 100%;
  --group-max-width: 100%;
  --group-flex-grow: 0;
  --group-text-align: center;
  --group-box-sizing: border-box;
  --current-secondary-info-flex-direction: column;
  --current-secondary-info-align-items: center;
  --current-secondary-info-gap: unset;
  --current-secondary-info-width: 100%;
  --current-secondary-info-min-width: 0;
}

.overlay :is(.${EL.nameContent.class}, .${EL.secondaryInfoWrapper.class}) {
  --group-margin-left: 7px;
  --group-margin-right: 10px;
}
.vertical-bar.overlay :is(.${EL.nameContent.class}, .${EL.secondaryInfoWrapper.class}) {
  --group-margin-left: 0;
  --group-margin-right: 0;
}

.ellipsis-wrapper,
.${SECTION.infoRow.class} {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  line-height: 100%;
  width: 100%;
}

/* " · " between two texts of a line, a blank one skipped (:empty): name and
   name_info, custom_info and the value. */
.${EL.nameMain.class}:not(:empty) + .${EL.nameExtra.class}:not(:empty)::before,
:is(.${EL.secondaryInfoExtra.class}, .${EL.secondaryInfoExtra2.class}):not(:empty)
  + .${EL.secondaryInfoMain.class}:not(:empty)::before {
  content: '${CARD.config.separator}';
  white-space: pre;
}

.${EL.nameValue.class},
.${EL.secondaryInfoValue.class} {
  color: var(--text-color);
  font-size: var(--text-font-size);
  font-weight: var(--text-font-weight);
  /* min-height, not height (issue #131, see .content): --text-height stays the
     floor at the default font scale, a larger OS font size grows this box
     instead of clipping text mid-glyph. Not excluded for vertical+up+overlay -
     see .name-content's comment on why this level has no flex conflict. */
  min-height: var(--text-height);
  line-height: var(--text-line-height);
  letter-spacing: var(--text-letter-spacing);
  margin-inline-end: var(--text-margin-right);
  text-shadow: var(--text-shadow);
}

.${EL.nameValue.class},
.${SECTION.contentLine.class}.lead {
  --text-color: var(--epb-name-color, var(--primary-text-color));
  --text-font-size: var(--epb-name-font-size, var(--ha-font-size-m));
  --text-font-weight: var(--epb-name-font-weight, var(--ha-font-weight-medium));
  --text-height: var(--name-height);
  /* max(), not a straight swap to another token (issue #131): pinning
     line-height to the box's own px floor clips the text as soon as OS font
     scaling needs a taller line. max() keeps --name-height as the floor and
     only grows past it via the em term, which tracks the real font-size. */
  --text-line-height: max(var(--name-height), 1.2em);
  --text-letter-spacing: var(--epb-name-letter-spacing, var(--name-letter-spacing));
}

.${EL.secondaryInfoValue.class} {
  /* Now a div (see EL.secondaryInfoValue): it's the direct
     block-level parent of the extra/main spans, so it - not just the outer
     .ellipsis-wrapper - needs its own single-line ellipsis truncation. */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.${EL.secondaryInfoValue.class},
.${SECTION.contentLine.class} {
  --text-color: var(--epb-detail-color, var(--primary-text-color));
  --text-font-size: var(--epb-detail-font-size, var(${DYN.row.detailFontSize.var}, var(--ha-font-size-s)));
  --text-font-weight: var(--epb-detail-font-weight, var(--ha-font-weight-body));
  --text-height: var(--detail-height);
  /* See .name-value's own --text-line-height comment (issue #131) - same
     max(fixed-floor, em-term) reasoning. */
  --text-line-height: max(var(--detail-height), 1.2em);
  --text-letter-spacing: var(--epb-detail-letter-spacing, var(--detail-letter-spacing));
}

.progress-badge .${EL.nameValue.class} {
  --text-color: var(--epb-name-color, var(--secondary-text-color));
  --text-font-size: var(--epb-name-font-size, 10px);
  --text-font-weight: var(--ha-font-weight-medium);
  --text-height: 10px;
  --text-line-height: max(10px, 1.2em);
  --text-margin-right: 5px;
  --text-letter-spacing: var(--name-letter-spacing);
}

.progress-badge .${EL.secondaryInfoValue.class} {
  --text-color: var(--primary-text-color);
  --text-font-size: var(--ha-badge-font-size, var(--ha-font-size-s));
  --text-font-weight: var(--ha-font-weight-medium);
  --text-height: var(--text-font-size);
  --text-line-height: var(--ha-line-height-condensed);
  --text-letter-spacing: var(--name-letter-spacing);
}

.type-entities :is(.${EL.nameValue.class}, 
                    .${EL.secondaryInfoValue.class}) {
  --text-height: var(--entities-height);
  --text-font-weight: var(--ha-font-weight-normal);
  --text-line-height: var(--ha-line-height-normal);
}

.type-entities .${EL.secondaryInfoValue.class} {
  --text-color: var(--secondary-text-color);
  --text-font-size: var(--ha-font-size-m);
}

/* text_effect: postProcess resets it to none where HAS_EFFECT.textEffect says it
   has no effect, so its class alone scopes these rules.
   Hooks: --epb-text-effect-color / -size / -blur. */
:is(.text-effect-shadow, .text-effect-halo, .text-effect-outline, .text-effect-plate)
  :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
  --text-effect-color: var(--epb-text-effect-color, var(--card-background-color));
  --text-effect-size: var(--epb-text-effect-size, 1px);
}

.text-effect-shadow
  :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
  --text-shadow: 1px 1px var(--epb-text-effect-blur, 2px) var(--text-effect-color);
}

/* outline is the halo with no blur: -webkit-text-stroke needs paint-order to
   stay under the glyph, which HTML text lacks before Chrome 123. */
:is(.text-effect-halo, .text-effect-outline)
  :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
  --halo-blur: var(--epb-text-effect-blur, 1px);
  --halo-tail: var(--halo-blur) var(--text-effect-color);
  --halo-neg: calc(var(--text-effect-size) * -1);
  --text-shadow:
    var(--text-effect-size) 0 var(--halo-tail),
    var(--halo-neg) 0 var(--halo-tail),
    0 var(--text-effect-size) var(--halo-tail),
    0 var(--halo-neg) var(--halo-tail),
    var(--text-effect-size) var(--text-effect-size) var(--halo-tail),
    var(--halo-neg) var(--halo-neg) var(--halo-tail),
    var(--text-effect-size) var(--halo-neg) var(--halo-tail),
    var(--halo-neg) var(--text-effect-size) var(--halo-tail);
}

.text-effect-outline
  :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
  --halo-blur: 0px;
}

.text-effect-plate
  :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
  background: var(--text-effect-color);
  border-radius: 999px;
  box-sizing: border-box;
  max-width: 100%;
  padding-inline: 0.5em;
  width: fit-content;
}

@supports (background: color-mix(in srgb, red, blue)) {
  .text-effect-plate
    :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
    background: color-mix(in srgb, var(--text-effect-color) 70%, transparent);
  }
}

/* The pill hugs its text, so a centred layout has to centre the pill itself. */
.${CARD.layout.orientations.vertical.label}.text-effect-plate
  :is(.${EL.nameValue.class}, .${EL.secondaryInfoValue.class}, .${SECTION.contentGroup.class}) {
  margin-inline: auto;
}

/* contrast: TextContrast lays the inks out as the bar is, clipped to the glyphs.
   Past the fill, the text's own colour shows through. */
.text-effect-contrast {
  --ink-dir: var(--fx-dir);
}
.text-effect-contrast.${DYN.progressBar.orientation.rtl} {
  --ink-dir: var(--fx-dir-rev);
}
.text-effect-contrast .${DYN.ink.class} {
  ${DYN.ink.shown.var}: 0;
  ${DYN.ink.shownNeg.var}: 0;

  background: var(${DYN.ink.fill.var}) var(${DYN.ink.place.var}) / var(${DYN.ink.area.var}) no-repeat var(--ink-base);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.text-effect-contrast.transition-ready .${DYN.ink.class} {
  ${DYN.ink.shown.var}: var(${DYN.ink.size.var}, 0);
  ${DYN.ink.shownNeg.var}: var(${DYN.ink.sizeNeg.var}, 0);
  transition:
    ${DYN.ink.shown.var} var(--progress-transition),
    ${DYN.ink.shownNeg.var} var(--progress-transition);
}
/* The wrapper paints for the text inside: it takes that text's colour. */
.text-effect-contrast :is(.${EL.nameContent.class}, .${SECTION.contentLine.class}.lead) {
  --ink-base: var(--epb-name-color, var(--primary-text-color));
}
.text-effect-contrast :is(.${EL.secondaryInfoWrapper.class}, .${SECTION.contentLine.class}:not(.lead)) {
  --ink-base: var(--epb-detail-color, var(--primary-text-color));
}
.text-effect-contrast.type-entities .${EL.secondaryInfoWrapper.class} {
  --ink-base: var(--secondary-text-color);
}
/* glass lets the track through: the text's own colour is made for it. */
.text-effect-contrast.${DYN.progressBar.effect.glass.class} .${DYN.ink.class} {
  background: none;
  -webkit-text-fill-color: currentColor;
}

/* === SECONDARY INFO === */
.${EL.secondaryInfo.class} {
  display: flex;
  flex-direction: var(--current-secondary-info-flex-direction);
  align-items: var(--current-secondary-info-align-items);
  /* Same shrink-under-pressure idea as the text/bar min-width coupling above:
     the gap gives up a few px once the row gets tight. */
  gap: min(var(--current-secondary-info-gap, var(--spacing)), 6%);
  width: var(--current-secondary-info-width, auto);
  min-width: var(--current-secondary-info-min-width, auto);
  justify-content: space-between;
}

/* .secondary-info-blank is pushed by
   HABase#_updateSecondaryInfoWrapperVisibility (core.ts) whenever every info
   line is empty, single or multiline - one rule instead of two. Class-based on
   purpose: :has() needs Firefox 121+, past this card's documented 94+ floor. */
.secondary-info-blank .secondary-info-wrapper {
  display: none;
}

.${CARD.layout.orientations.horizontal.label} {
  --current-secondary-info-flex-direction: var(${DYN.card.infoRowReverse.var}, row);
  --current-secondary-info-align-items: stretch;
  --current-secondary-info-gap: var(--spacing);
  --current-secondary-info-width: auto;
  --current-secondary-info-min-width: auto;
}

/* === MULTILINE SECONDARY INFO ===
   Two stacked single-line boxes (StructureElements.secondaryInfoLine), each
   with its own ellipsis. --name-height gives its spare 4px to --detail-height
   so the card's total height doesn't change. */
ha-card.info-multiline {
  --name-height: 16px;
  --detail-height: 20px;
}

.info-multiline .secondary-info-wrapper {
  flex-direction: column;
  /* The --group-* indirection .secondary-info-wrapper's base rule already
     reads - keeps this a one-line diff instead of a competing source. */
  --group-justify-content: center;
  --group-align-items: stretch;
  /* Without this, mobile/Chromium font-boosting (text autosizing) bumps a small
     declared size up to whatever it judges "readable" for the container width -
     seen in the wild inflating 8px to ~10.5px, which no longer fits the budget. */
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

.info-multiline .secondary-info-wrapper > .ellipsis-wrapper {
  height: 10px;
  line-height: 0.95;
}

.info-multiline .secondary-info-wrapper .secondary-info-value {
  --text-height: 10px;
  --text-line-height: 0.95;
  --text-font-size: 10px;
}

.info-multiline .secondary-info .bar-container {
  /* .secondary-info stretches its children by default (see --current-secondary-info-align-items
     above) so the bar would otherwise be pulled to the 2-line wrapper's height. */
  align-self: center;
}
`;

export { CONTENT_CSS };
