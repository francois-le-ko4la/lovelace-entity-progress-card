/*
 * Builds the card's raw HTML markup: reusable element templates
 * (StructureElements) and the full per-card-type structure templates
 * (StructureTemplates) assembled from them.
 */

import { BAR_AROUND_ICON, contentKeyLines, type ContentShape } from '../config/schema.js';
import { CARD, CARD_CONTEXT, CONTENT_SLOT, TEXT_HIDE_GROUP } from '../../utils/parameters.js';
import { traceInstance } from '../../utils/log.js';

// Shape of every CARD.htmlStructure.sections.*/elements.* entry actually
// passed to Element() below (sections.ripple, the one entry with no `class`,
// is never routed through here - StructureElements.ripple() is a hardcoded
// string instead).
type StructureElementSpec = {
  element: string;
  class: string;
  id?: string;
  extraAttr?: Record<string, string | number>;
};

// The options bag threaded through StructureElements/StructureTemplates -
// every call site only ever fills in a subset of these (layout, barPosition,
// barType, trendIndicator, hasLabel, multiline, barSingleLine), never all at
// once.
type MarkKey = keyof typeof CARD.htmlStructure.elements.ringMarks;

type StructureOptions = {
  // The watermark and peak_marker marks the config asks for: the others are not
  // built, a hidden one being restyled at every value like the rest of the bar.
  marks?: MarkKey[];
  // bar_color_mode rainbow_full/segment_full: a pill at the value.
  hasValueMarker?: boolean;
  // alert_when's own layers (AlertView.parts).
  hasAlertTint?: boolean;
  hasPillPing?: boolean;
  // Statically hidden subtrees, left out of the markup rather than built and
  // hidden. The matching hide-* class still goes on the card: it carries the
  // layout compensation (--name-height, --detail-height), not just the
  // display: none.
  hideIcon?: boolean;
  hideName?: boolean;
  hideSecondaryInfo?: boolean;
  singleLine?: boolean;
  layout?: string | undefined;
  barPosition?: string | undefined;
  barType?: string;
  trendIndicator?: boolean;
  hasLabel?: boolean;
  multiline?: boolean;
  barSingleLine?: boolean | undefined;
  // content_order as contentOrderKey reads it; absent in the default order.
  contentOrder?: string | undefined;
  // contentShape(config), the layout the order is read in.
  contentShape?: ContentShape | null;
};

const Element = (obj: StructureElementSpec, extraClass = '') => {
  const className = `${obj.class} ${extraClass}`.trim();
  const renderAttrs = (attrsObj: Record<string, string | number> = {}) =>
    Object.entries(attrsObj)
      .map(([key, value]) => `${key}="${value}"`)
      .join(' ');

  return {
    tag: obj.element,
    class: className,
    html: (content = '', attrs: Record<string, string | number> = {}) => {
      const allAttrs = { ...(obj.id ? { id: obj.id } : {}), ...(obj.extraAttr || {}), ...attrs };
      return `<${obj.element} class="${className}" ${renderAttrs(allAttrs)}>${content}</${obj.element}>`;
    },
  };
};

// The nesting every secondary-info variant shares: an ellipsis wrapper around
// the value, holding its own `extra` span plus the `main` one when the card
// type has a slot for it.
const infoLine = (extraEl: StructureElementSpec, showMain: boolean, extraClass = '') =>
  Element(CARD.htmlStructure.elements.ellipsisWrapper, extraClass).html(
    Element(CARD.htmlStructure.elements.secondaryInfoValue).html(
      Element(extraEl).html() + (showMain ? Element(CARD.htmlStructure.elements.secondaryInfoMain).html() : ''),
    ),
  );

// A signed value goes down to -100.
const valueMinOf = (isCenterZero: boolean): Record<string, string> => (isCenterZero ? { 'aria-valuemin': '-100' } : {});

// The arc twice: painted as is, and as the stencil of a painted disc. The
// stylesheet shows one of them. center_zero: an arc each way from the zero, and
// the disc that rounds its far end only.
const ringFillSvg = (isCenterZero: boolean) => {
  const { ringSvg, ringArc, ringCap, ringStroke, ringStencil, ringPaint } = CARD.htmlStructure.elements;
  const circle = (...classes: string[]) => `<circle class="${classes.join(' ')}"></circle>`;
  const arcs = isCenterZero
    ? ['positive', 'negative']
        .map((arm) => circle(ringArc.class, arm) + circle(ringArc.class, arm, ringCap.class))
        .join('')
    : circle(ringArc.class);
  return (
    `<svg class="${ringSvg.class}"><g class="${ringStroke.class}">${arcs}</g>` +
    `<mask id="${ringStencil.class}" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">` +
    `<g class="${ringStencil.class}">${arcs}</g></mask>` +
    `<g class="${ringPaint.class}" mask="url(#${ringStencil.class})"><foreignObject width="100%" height="100%">` +
    '<div xmlns="http://www.w3.org/1999/xhtml"></div></foreignObject></g></svg>'
  );
};

const { progressBar: barElements } = CARD.htmlStructure.elements;
const BAR_MARKS: Record<MarkKey, StructureElementSpec> = {
  low: barElements.lowWatermark,
  high: barElements.highWatermark,
  range: barElements.rangeMarker,
  min: barElements.minMarker,
  max: barElements.maxMarker,
  avg: barElements.averageMarker,
};
// In the table's own order, which is the painting order.
const marksHtml = (
  specs: Record<MarkKey, StructureElementSpec>,
  extraClass: string,
  { marks = [] }: StructureOptions,
) =>
  (Object.keys(specs) as MarkKey[])
    .filter((key) => marks.includes(key))
    .map((key) => Element(specs[key], extraClass).html())
    .join('');

const StructureElements = {
  ripple: () => '<ha-ripple></ha-ripple>',
  // A positional container holding nothing but the bar: the slot swap is the
  // same for every position, only which container differs.
  barContainer: (container: () => string, options: StructureOptions) =>
    container().replace(CONTENT_SLOT, StructureElements.progressBar(options)),
  // The card-level ripple lives in its own sibling div (see
  // CARD.htmlStructure.sections.rippleZone) rather than as a bare direct
  // child of .container - see that token's own comment for why.
  container: (options: StructureOptions) =>
    (options.hasAlertTint ? Element(CARD.htmlStructure.sections.alertTint).html() : '') +
    Element(CARD.htmlStructure.sections.rippleZone).html(StructureElements.ripple()) +
    Element(CARD.htmlStructure.sections.container, options.layout).html(CONTENT_SLOT),
  belowContainer: () => Element(CARD.htmlStructure.sections.belowContainer).html(CONTENT_SLOT),
  topContainer: () => Element(CARD.htmlStructure.sections.topContainer).html(CONTENT_SLOT),
  backgroundContainer: () => Element(CARD.htmlStructure.sections.backgroundContainer).html(CONTENT_SLOT),
  bottomContainer: () => Element(CARD.htmlStructure.sections.bottomContainer).html(CONTENT_SLOT),

  // No <ha-ripple>: icon click feedback is CSS (.clickable-icon), as in
  // ha-tile-icon; .shape re-enables pointer-events to get its own clicks.
  iconAndShape: (options: StructureOptions = {}) =>
    Element(CARD.htmlStructure.elements.shape).html(
      (options.barPosition === 'background' ? Element(CARD.htmlStructure.elements.shapeBackdrop).html() : '') +
        Element(CARD.htmlStructure.elements.icon).html() +
        (options.barPosition === BAR_AROUND_ICON ? StructureElements.ringLayers(options) : ''),
    ),
  badge: () =>
    Element(CARD.htmlStructure.elements.badge.container).html(Element(CARD.htmlStructure.elements.badge.icon).html()),
  // mini: the template variants, with no name_info and no value span.
  nameContent: (mini = false) =>
    Element(CARD.htmlStructure.elements.nameContent).html(
      Element(CARD.htmlStructure.elements.ellipsisWrapper).html(
        Element(CARD.htmlStructure.elements.nameValue).html(
          Element(CARD.htmlStructure.elements.nameMain).html() +
            (mini ? '' : Element(CARD.htmlStructure.elements.nameExtra).html()),
        ),
      ),
    ),
  // Line 1 is extra-only; line 2 adds main when the card type has one
  // (template has none).
  secondaryInfoLine: (index: 1 | 2, hasMain: boolean) =>
    infoLine(
      index === 1 ? CARD.htmlStructure.elements.secondaryInfoExtra : CARD.htmlStructure.elements.secondaryInfoExtra2,
      index === 2 && hasMain,
      `secondary-info-line-${index}`,
    ),

  secondaryInfoWrapperMultiline: (hasMain: boolean) =>
    Element(CARD.htmlStructure.elements.secondaryInfoWrapper).html(
      StructureElements.secondaryInfoLine(1, hasMain) + StructureElements.secondaryInfoLine(2, hasMain),
    ),

  secondaryInfoWrapperSingleLine: (hasMain: boolean) =>
    Element(CARD.htmlStructure.elements.secondaryInfoWrapper).html(
      infoLine(CARD.htmlStructure.elements.secondaryInfoExtra, hasMain),
    ),

  secondaryInfoWrapper: (options: StructureOptions, mini: boolean) =>
    options.multiline
      ? StructureElements.secondaryInfoWrapperMultiline(!mini)
      : StructureElements.secondaryInfoWrapperSingleLine(!mini),

  progressBar: (options: StructureOptions) => {
    const extraClass = options.barPosition === 'overlay' ? 'overlay' : '';
    const isCenterZero = options.barType === 'centerZero';
    // No segment cells: their count varies freely and this template is cached
    // per option set; buildSegmentCells adds them after the clone.
    const marks =
      marksHtml(BAR_MARKS, 'watermark mark', options) +
      (isCenterZero ? Element(CARD.htmlStructure.elements.progressBar.zeroMark, 'mark').html() : '');

    const innerHtml = isCenterZero
      ? Element(CARD.htmlStructure.elements.progressBar.half, 'negative-zone').html(
          Element(CARD.htmlStructure.elements.progressBar.inner, 'negative').html(),
        ) +
        Element(CARD.htmlStructure.elements.progressBar.half, 'positive-zone').html(
          Element(CARD.htmlStructure.elements.progressBar.inner, 'positive').html(),
        ) +
        marks
      : Element(CARD.htmlStructure.elements.progressBar.inner, 'positive').html() + marks;

    // valueMarker sits outside .bar: its overflow: hidden would clip the marker
    // to a thin bar's height.
    return Element(CARD.htmlStructure.elements.progressBar.container, extraClass).html(
      Element(
        CARD.htmlStructure.elements.progressBar.bar,
        isCenterZero ? CARD.style.dynamic.progressBar.centerZero : 'default',
      ).html(innerHtml) +
        (options.hasValueMarker
          ? Element(CARD.htmlStructure.elements.progressBar.markerTrack).html(
              Element(CARD.htmlStructure.elements.progressBar.valueMarker, 'mark').html(),
            )
          : ''),
      valueMinOf(isCenterZero),
    );
  },

  secondaryInfo: (options: StructureOptions, mini: boolean) => {
    const { layout = '', barPosition = '' } = options;
    // Only the default position nests the bar inside .secondary-info; the
    // other six used to be listed here, a copy of BAR_POSITIONS minus one.
    const nestsBar = !barPosition || barPosition === 'default';
    const excludedLayouts = ['vertical'];

    // In a single row the bar is a sibling, never nested here (see
    // createContent's `after` slot), so a statically hidden secondary-info has
    // nothing left to hold - the box goes with it. Standing empty, it still
    // took the row's gap next to the bar.
    if (options.singleLine && options.hideSecondaryInfo) return '';

    // Everywhere else only the wrapper goes: .secondary-info itself may be
    // holding the progress bar (see the barPosition/layout test just below),
    // and that is exactly what .hide-secondary-info targets in CSS too.
    let content = options.hideSecondaryInfo ? '' : StructureElements.secondaryInfoWrapper(options, mini);

    if (!options.singleLine && nestsBar && !excludedLayouts.includes(layout)) {
      content += StructureElements.progressBar(options);
    }

    return Element(CARD.htmlStructure.elements.secondaryInfo).html(content);
  },

  createContent: (options: StructureOptions, rightContent: string) => {
    const isOverlay = options.barPosition === 'overlay';
    const isSingleLine = options.barSingleLine;
    const isVertical = options.layout === 'vertical';
    const isSingleLineRow = Boolean(options.singleLine);
    const barElsewhere = ['below', 'top', 'bottom', 'background', BAR_AROUND_ICON].includes(options.barPosition ?? '');

    const extraClass =
      (isOverlay ? ' overlay' : '') +
      (isSingleLine ? ' single-line' : '') +
      (isSingleLineRow ? ' single-line-row' : '');
    const before = isOverlay ? StructureElements.progressBar(options) : '';
    // Same slot vertical already uses: the bar sits after the content instead
    // of inside secondary-info, which is what makes it a sibling on the row.
    const after =
      !isOverlay && !barElsewhere && !options.contentOrder && (isVertical || isSingleLineRow)
        ? StructureElements.progressBar(options)
        : '';
    const ringProgress =
      options.barPosition === BAR_AROUND_ICON
        ? Element(CARD.htmlStructure.elements.ringProgress).html('', valueMinOf(options.barType === 'centerZero'))
        : '';
    const content = before + rightContent + after + ringProgress;

    return Element(CARD.htmlStructure.sections.content, extraClass).html(content);
  },

  // bar_position: compact_below (#123) - name and secondary_info share one
  // row (their own wrapper, see CARD.htmlStructure.sections.nameSecondaryRow),
  // the bar becomes a separate sibling row below it - a real, explicit
  // structural difference (like below/top/bottom/overlay), not a CSS
  // rearrangement of the default DOM.
  createContentBody: (options: StructureOptions, mini: boolean) => {
    if (options.contentOrder) return StructureElements.createOrderedBody(options);
    const body =
      (options.hideName ? '' : StructureElements.nameContent(mini)) + StructureElements.secondaryInfo(options, mini);
    if (options.barPosition === 'compact_below') {
      return Element(CARD.htmlStructure.sections.nameSecondaryRow).html(body) + StructureElements.progressBar(options);
    }
    // density: single_line wraps the same two in one box instead, so the row
    // truncates once at its end rather than each group inside its own. With
    // both statically hidden there is nothing to wrap, and an empty box is not
    // free: it still claims its share of the row's gap.
    if (!options.singleLine || body === '') return body;
    return Element(CARD.htmlStructure.sections.infoRow).html(body);
  },

  // content_order: one .content-line per line, one leaf per token (the span the
  // text is written into, tagged data-block). A bar alone is a line of its own.
  createOrderedBody: (options: StructureOptions) => {
    const { elements } = CARD.htmlStructure;
    const leaf = (spec: StructureElementSpec, token: string) => Element(spec).html('', { 'data-block': token });
    const groupHidden: Record<string, boolean | undefined> = {
      name: options.hideName,
      secondary_info: options.hideSecondaryInfo,
    };
    const texts = (token: string, html: () => string) => (groupHidden[TEXT_HIDE_GROUP[token] ?? ''] ? '' : html());
    const bar = () => StructureElements.progressBar(options);
    const leaves: Record<string, () => string> = {
      name: () => texts('name', () => leaf(elements.nameMain, 'name')),
      name_info: () => texts('name_info', () => leaf(elements.nameExtra, 'name_info')),
      info: () =>
        texts('info', () =>
          options.multiline
            ? Element(elements.infoLines).html(
                Element(elements.secondaryInfoExtra).html() + Element(elements.secondaryInfoExtra2).html(),
                { 'data-block': 'info' },
              )
            : leaf(elements.secondaryInfoExtra, 'info'),
        ),
      state_content: () => texts('state_content', () => leaf(elements.secondaryInfoState, 'state_content')),
      value: () => texts('value', () => leaf(elements.secondaryInfoMain, 'value')),
      bar,
    };
    const group = (run: string[], extraClass = '') =>
      Element(CARD.htmlStructure.sections.contentGroup, extraClass).html(
        run.map((token) => leaves[token]?.() ?? '').join(''),
      );
    // Consecutive texts share a group (its width cap, its one ellipsis); the
    // bar splits them. A value closing the first horizontal line stands apart.
    const line = (tokens: string[], index: number) => {
      if (tokens.length === 1 && tokens[0] === 'bar') return bar();
      const hasBar = tokens.includes('bar');
      const valueEnd =
        options.contentShape !== 'stack' &&
        index === 0 &&
        (!hasBar || options.contentShape === 'row') &&
        tokens.length > 1 &&
        tokens[tokens.length - 1] === 'value';
      let texted: string[] = [];
      const runs = [texted];
      for (const token of valueEnd ? tokens.slice(0, -1) : tokens) {
        if (token === 'bar') {
          texted = [];
          runs.push(['bar'], texted);
        } else texted.push(token);
      }
      const html =
        runs
          .filter((run) => run.length > 0)
          .map((run) => (run[0] === 'bar' ? bar() : group(run)))
          .join('') + (valueEnd ? group(['value'], 'value-end') : '');
      // .lead, not :first-child: overlay's bar comes first in .content. A
      // single_line row has no title line.
      const lead = index === 0 && options.contentShape !== 'row';
      const classes = [lead ? 'lead' : '', hasBar ? 'with-bar' : ''].join(' ').trim();
      return Element(CARD.htmlStructure.sections.contentLine, classes).html(html);
    };
    const lines = contentKeyLines(options.contentOrder).filter((tokens) => tokens.length > 0);
    // An overlay's bar is already behind them (createContent).
    return lines.map(line).join('') + (options.barPosition === 'compact_below' ? bar() : '');
  },

  content: (options: StructureOptions, mini = false) =>
    StructureElements.createContent(options, StructureElements.createContentBody(options, mini)),

  ringLayers: (options: StructureOptions) =>
    Element(CARD.htmlStructure.elements.ringFill).html(ringFillSvg(options.barType === 'centerZero')) +
    marksHtml(CARD.htmlStructure.elements.ringMarks, CARD.htmlStructure.elements.ringLayer.class, options) +
    (options.hasValueMarker ? Element(CARD.htmlStructure.elements.ringMark).html() : '') +
    (options.barType === 'centerZero' ? Element(CARD.htmlStructure.elements.ringZero).html() : ''),

  iconSection: (options: StructureOptions = {}) =>
    Element(CARD.htmlStructure.sections.icon).html(StructureElements.iconAndShape(options) + StructureElements.badge()),
  iconSectionWoBadge: (options: StructureOptions = {}) =>
    Element(CARD.htmlStructure.sections.icon).html(StructureElements.iconAndShape(options)),

  trendIndicator: (options: StructureOptions) =>
    options.trendIndicator
      ? Element(CARD.htmlStructure.elements.trendIndicator.container).html(
          Element(CARD.htmlStructure.elements.trendIndicator.icon).html(),
        )
      : '',

  label: (options: StructureOptions) =>
    options.hasLabel
      ? Element(CARD.htmlStructure.elements.labelContainer).html(
          (options.hasPillPing ? Element(CARD.htmlStructure.elements.labelPing).html() : '') +
            Element(CARD.htmlStructure.elements.label).html(),
        )
      : '',

  wrapWithBarPosition: (content: string, options: StructureOptions) => {
    const { barPosition = '' } = options;
    const wrap: Record<string, () => { before: string; after: string }> = {
      top: () => ({ before: StructureElements.barContainer(StructureElements.topContainer, options), after: '' }),
      bottom: () => ({ before: '', after: StructureElements.barContainer(StructureElements.bottomContainer, options) }),
      below: () => ({ before: '', after: StructureElements.barContainer(StructureElements.belowContainer, options) }),
      background: () => ({
        before: '',
        after: StructureElements.barContainer(StructureElements.backgroundContainer, options),
      }),
    };

    const { before = '', after = '' } = wrap[barPosition]?.() ?? {};

    return before + content + after;
  },
};

const buildCardLike = (options: StructureOptions, mini: boolean) =>
  StructureElements.wrapWithBarPosition(
    StructureElements.container(options).replace(
      CONTENT_SLOT,
      StructureElements.trendIndicator(options) +
        StructureElements.label(options) +
        (options.hideIcon ? '' : StructureElements.iconSection(options)) +
        StructureElements.content(options, mini),
    ),
    options,
  );

const StructureTemplates = {
  card: (options: StructureOptions = {}) => buildCardLike(options, false),

  badge: (options: StructureOptions = {}) => {
    return StructureElements.container(options).replace(
      CONTENT_SLOT,
      (options.hideIcon ? '' : StructureElements.iconSectionWoBadge(options)) + StructureElements.content(options),
    );
  },

  template: (options: StructureOptions = {}) => buildCardLike(options, true),
  feature: (options: StructureOptions = {}) => {
    const { barPosition = '' } = options;
    const containers: Record<string, () => string> = {
      top: () => StructureElements.barContainer(StructureElements.topContainer, options),
      bottom: () => StructureElements.barContainer(StructureElements.bottomContainer, options),
    };

    return containers[barPosition]?.() ?? StructureElements.progressBar(options);
  },
};

/**
 * Builds and caches a card type's DOM structure (`StructureTemplates[
 * cardType]`) as a `<template>`, cloned on each `render()`/`clone()` call
 * instead of re-parsing `innerHTML` every time. Cached per unique structure
 * options (barType, barPosition, layout, ...), since the markup only depends
 * on those, not on the entity's live state.
 */
type StructureType = keyof typeof StructureTemplates;

class ObjStructure {
  // CF5 - issue (perf) resolved - innerHTML re-parsed on every render; one
  // cloned <template> per structure-option set (~5-10x faster).
  readonly #templates = new Map<string, HTMLTemplateElement>();
  _cardType: StructureType;

  constructor(cardType: StructureType) {
    this._cardType = cardType;
    traceInstance('ObjStructure', CARD_CONTEXT.debug.instances);
  }

  // One instance per cardType, built the first time that shape is actually
  // rendered - not eagerly per registered element class at module load, most
  // of which a given dashboard never instantiates. A card/badge/template
  // class only needs to say which shape it is; this resolves and caches the
  // instance that actually builds it.
  static readonly #instances = new Map<string, ObjStructure>();

  static forType(cardType: StructureType): ObjStructure {
    let instance = ObjStructure.#instances.get(cardType);
    if (!instance) {
      instance = new ObjStructure(cardType);
      ObjStructure.#instances.set(cardType, instance);
    }
    return instance;
  }

  render(options: StructureOptions = {}): string {
    return StructureTemplates[this._cardType](options);
  }

  clone(options: StructureOptions = {}): Node {
    // Options are small flat objects of primitives built in a fixed key order
    // by each class's _structureOptions getter -> JSON is a stable cache key.
    // Still bounded: only what changes the markup is encoded (the subtrees a
    // static hide drops, the marks asked for), and a dashboard uses a few of
    // those combinations.
    const key = JSON.stringify(options);
    let tpl = this.#templates.get(key);
    if (!tpl) {
      tpl = document.createElement('template');
      tpl.innerHTML = this.render(options);
      this.#templates.set(key, tpl);
    }
    return tpl.content.cloneNode(true);
  }
}

export { ObjStructure };
export type { MarkKey, StructureOptions, StructureType };
