/*
 * CARD: the assembled card config tree - base config/defaults, the HTML
 * structure (element tags + class names), style tokens (colors, icons, dynamic
 * CSS-variable names), layout/grid options, network event ids, and the console
 * banner text. No logic, just data. Built from local consts and assembled last
 * (see CARD below) so TypeScript sees the final shape from the start.
 */

import { HA_CONTEXT, haColor, haStateColor } from './ha-context.js';
import { META, VERSION } from './meta.js';

// Shared by every purely decorative element below (progress bar internals,
// marks, icon/badge wrappers) - hidden from the accessibility tree.
const ARIA_HIDDEN = { 'aria-hidden': 'true' } as const;
// The name's element, which names the progressbar for a screen reader.
const NAME_ID = 'entity-name';

// Split out of the final CARD object (below) purely so `configDefaults`
// can reference `layout`/`style`/`configBase` by local binding instead of
// `CARD.xxx` - CARD doesn't exist yet while its own literal is being built.
// Same end result once assembled, just checkable by a static type system
// (no post-construction mutation adding keys TS can't see coming).
const configBase = {
  language: 'en',
  value: { min: 0, max: 100 },
  unit: {
    default: '%',
    fahrenheit: '°F',
    timer: 'timer',
    flexTimer: 'flextimer',
    second: 's',
    disable: '',
    space: ' ', // HA doesn't use '\u202F'
    unitSpacing: { auto: 'auto', space: 'space', noSpace: 'no-space' },
    unitPosition: { after: 'after', before: 'before' },
  },
  reverse: false,
  decimal: { percentage: 0, timer: 0, counter: 0, duration: 0, other: 2 },
  // trend_indicator: true's dead zone (percentage points).
  trendIndicator: { defaultThreshold: 1 },
  // How far back trend_indicator.window/peak_marker.window may seed from HA
  // history (7 days) - shared cap, both read the same recorder data.
  history: { maxWindowSeconds: 604800 },
  // Seconds per duration unit - the single source for both parsing a duration
  // string and deriving each unit's slider bound from maxWindowSeconds above.
  duration: {
    secondsPerUnit: { d: 86400, h: 3600, min: 60, s: 1, ms: 0.001, μs: 0.000001 } as Record<string, number> &
      Record<'d' | 'h' | 'min' | 's', number>,
  },
  msFactor: 1000,
  shadowMode: 'open',
  stub: {
    template: {
      icon: HA_CONTEXT.icons.washingMachine,
      name: META.types.card.name,
      secondary: 'Template',
      badge_icon: HA_CONTEXT.icons.update,
      badge_color: 'green',
      percent: '{{ 50 }}',
      force_circular_background: true,
    },
  },
  separator: ' · ',
  configError: 'Invalid config',
  // State the card gives a missing entity; Home Assistant never reports it.
  entityNotFound: 'notFound',
  // Its message code (card.msg.entityNotFound).
  entityNotFoundCode: 'entityNotFound',
  // What integrations publish in place of a missing reading (lower case).
  attributePlaceholders: ['', 'unknown', 'unavailable', 'none', 'n/a'],
};

const htmlStructure = {
  card: {
    element: 'ha-card',
    // No role/tabindex/aria-label here anymore - that's .ripple-zone's job
    // now. ha-card is a plain structural wrapper - putting the interactive
    // role on it would nest it around .shape's role="button" (interactive
    // controls must not be nested). ha-tile-icon/ha-tile-container avoid
    // this the same way: .background and .content are siblings, never one
    // inside the other.
  },
  sections: {
    container: { element: 'div', class: 'container' },
    ripple: { element: 'ha-ripple' },
    // Card-level ripple's own control (Nested Ripple mode - the <ha-ripple>'s
    // parentElement). Sibling of .container, not an ancestor of .shape -
    // .container goes pointer-events: none, so a click that isn't over an
    // interactive descendant falls straight through to this div - same
    // shape as ha-tile-container's .background/.content split.
    // aria-hidden here is the safe default - _createCardElements removes it
    // and adds role="button"/tabindex/aria-label/aria-describedby instead
    // whenever hasClickableCard, precisely so the interactive target stays a
    // sibling of .container/.shape instead of an ancestor.
    rippleZone: { element: 'div', class: 'ripple-zone', extraAttr: ARIA_HIDDEN },
    // highlight: background's tint, under the content; fades on opacity alone.
    alertTint: { element: 'div', class: 'alert-tint', extraAttr: ARIA_HIDDEN },
    // ha-card's sibling: the card's ping and blink, outside its clip.
    alertLayer: { element: 'div', class: 'alert-layer', extraAttr: ARIA_HIDDEN },
    belowContainer: { element: 'div', class: 'below-container' },
    topContainer: { element: 'div', class: 'top-container' },
    bottomContainer: { element: 'div', class: 'bottom-container' },
    backgroundContainer: { element: 'div', class: 'background-container' },
    icon: { element: 'div', class: 'icon-section', extraAttr: ARIA_HIDDEN },
    content: { element: 'div', class: 'content-section' },
    // bar_position: compact_below (#123) only - wraps name+secondary_info so
    // they can share one row, with the bar as a separate sibling row below
    // (see StructureElements.createContentBody).
    nameSecondaryRow: { element: 'div', class: 'name-secondary-row' },
    // One of content_order's horizontal lines (createOrderedBody).
    contentLine: { element: 'div', class: 'content-line' },
    // Its run of consecutive texts: one width cap, one ellipsis.
    contentGroup: { element: 'div', class: 'content-group' },
    // density: single_line only - wraps name+secondary_info so the whole row
    // truncates once, at its end, instead of each box ellipsing on its own
    // (see StructureElements.createContentBody and styles.ts's DENSITY block).
    infoRow: { element: 'div', class: 'info-row' },
  },
  elements: {
    icon: { element: 'div', class: 'icon' },
    shape: { element: 'shape', class: 'shape' },
    // bar_position: background, icon with a disc: card color under the tint.
    shapeBackdrop: { element: 'div', class: 'shape-backdrop', extraAttr: ARIA_HIDDEN },
    iconPing: { element: 'div', class: 'icon-ping', extraAttr: ARIA_HIDDEN },
    // rainbow_full's value pill on the ring (bar_position: icon).
    // The ring's filled arc, over the track drawn by .shape::after: an SVG
    // stroke, or a painted disc seen through that stroke (ring.ts).
    ringFill: { element: 'div', class: 'ring-fill', extraAttr: ARIA_HIDDEN },
    ringSvg: { class: 'ring-svg' },
    ringArc: { class: 'ring-arc' },
    ringCap: { class: 'ring-cap' },
    ringStroke: { class: 'ring-stroke' },
    ringStencil: { class: 'ring-stencil' },
    ringPaint: { class: 'ring-paint' },
    ringMark: { element: 'div', class: 'ring-mark', extraAttr: ARIA_HIDDEN },
    ringZero: { element: 'div', class: 'ring-zero', extraAttr: ARIA_HIDDEN },
    // What a screen reader reads in place of the bar: the ring sits in the
    // icon section, which is aria-hidden. Seen by nobody else (styles.ts).
    ringProgress: {
      element: 'div',
      class: 'ring-progress',
      extraAttr: {
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': 0,
        'aria-labelledby': NAME_ID,
      },
    },
    // Class every ring mark layer carries on top of its own.
    ringLayer: { class: 'ring-layer' },
    // The bar's marks, one layer each round the ring: same shown/wm-* classes.
    ringMarks: {
      low: { element: 'div', class: 'ring-low', extraAttr: ARIA_HIDDEN },
      high: { element: 'div', class: 'ring-high', extraAttr: ARIA_HIDDEN },
      range: { element: 'div', class: 'ring-range', extraAttr: ARIA_HIDDEN },
      min: { element: 'div', class: 'ring-min', extraAttr: ARIA_HIDDEN },
      max: { element: 'div', class: 'ring-max', extraAttr: ARIA_HIDDEN },
      avg: { element: 'div', class: 'ring-avg', extraAttr: ARIA_HIDDEN },
    },
    ellipsisWrapper: { element: 'div', class: 'ellipsis-wrapper' },
    nameContent: { element: 'div', class: 'name' },
    nameValue: { element: 'span', class: 'name-value' },
    nameMain: { element: 'span', class: 'name-main', id: NAME_ID },
    nameExtra: { element: 'span', class: 'name-extra' },
    trendIndicator: {
      container: { element: 'div', class: 'trend-indicator' },
      icon: { element: 'ha-icon', class: 'trend-icon' },
    },
    // GitHub-label-style status pill (status_label option) - same corner as
    // trendIndicator, mutually exclusive with it (HAS_EFFECT.trendIndicator).
    // Not aria-hidden: unlike trendIndicator's bare arrow icon, this is real
    // status text (e.g. "hot") worth announcing.
    label: { element: 'div', class: 'status-label' },
    // Places the pill and carries alert ping's ring: the pill clips itself for
    // its ellipsis (ha-tile-container's .background split).
    labelContainer: { element: 'div', class: 'status-label-container' },
    labelPing: { element: 'div', class: 'status-label-ping', extraAttr: ARIA_HIDDEN },
    secondaryInfo: { element: 'div', class: 'secondary-info' },
    secondaryInfoWrapper: { element: 'div', class: 'secondary-info-wrapper' },
    // div, not span: a span here is forced `display: inline` by the
    // `.ellipsis-wrapper span` rule below, and inline boxes are
    // baseline-aligned rather than top-aligned - in the 8px-tall multiline
    // lines that pushed the text down and truncated it against the line's own
    // overflow:hidden. A div lays out from the top like every other block.
    secondaryInfoValue: { element: 'div', class: 'secondary-info-value' },
    secondaryInfoMain: { element: 'span', class: 'secondary-info-main', id: 'entity-value' },
    // content_order's own leaves: state_content's text, multiline info's lines.
    secondaryInfoState: { element: 'span', class: 'secondary-info-state' },
    infoLines: { element: 'div', class: 'info-lines' }, // secondaryInfoExtra is "line 1": in single-line mode it's the only extra
    // span; in multiline mode it's always the first of the two stacked lines
    // (see StructureElements.secondaryInfoLine, which never gives line 1 a
    // main).
    secondaryInfoExtra: { element: 'span', class: 'secondary-info-extra-1' },
    secondaryInfoExtra2: { element: 'span', class: 'secondary-info-extra-2' },
    progressBar: {
      container: {
        element: 'div',
        class: 'bar-container',
        extraAttr: {
          role: 'progressbar',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': 0,
          'aria-labelledby': NAME_ID,
          'aria-describedby': 'entity-value',
        },
      },
      bar: { element: 'div', class: 'progress-bar', extraAttr: ARIA_HIDDEN },
      half: { element: 'div', class: 'bar-half', extraAttr: ARIA_HIDDEN },
      inner: { element: 'div', class: 'inner', extraAttr: ARIA_HIDDEN },
      // Built in JS (buildSegmentCells), not the static template.
      // segments: one flex row per fillable half; segmentCell: its N cells.
      segments: { element: 'div', class: 'bar-segments', extraAttr: ARIA_HIDDEN },
      segmentCell: { element: 'div', class: 'segment-cell', extraAttr: ARIA_HIDDEN },
      zeroMark: { element: 'div', class: 'zero', extraAttr: ARIA_HIDDEN },
      lowWatermark: { element: 'div', class: 'low', extraAttr: ARIA_HIDDEN },
      highWatermark: { element: 'div', class: 'high', extraAttr: ARIA_HIDDEN },
      // peak_marker's marks - same 'watermark mark' base class as low/high
      // above, so they share the same size tokens for free. rangeMarker is the
      // band between min and max; it reads their positions rather than one of
      // its own.
      rangeMarker: { element: 'div', class: 'peak-range', extraAttr: ARIA_HIDDEN },
      minMarker: { element: 'div', class: 'peak-min', extraAttr: ARIA_HIDDEN },
      maxMarker: { element: 'div', class: 'peak-max', extraAttr: ARIA_HIDDEN },
      averageMarker: { element: 'div', class: 'peak-avg', extraAttr: ARIA_HIDDEN },
      // bar_color_mode: rainbow_full's own moving cursor (see .value-mark in
      // styles.ts) - built on the same .mark mechanism as the watermarks
      // above, shown/positioned purely via CSS (--progress-bar-value is
      // already set every render), no dedicated JS wiring needed.
      valueMarker: { element: 'div', class: 'value-mark', extraAttr: ARIA_HIDDEN },
      // As wide and tall as the bar: moved by a share of itself, it takes the
      // marker to that share of the bar.
      markerTrack: { element: 'div', class: 'value-mark-track', extraAttr: ARIA_HIDDEN },
      watermark: { class: 'progress-bar-wm' },
    },
    badge: {
      container: { element: 'div', class: 'badge', extraAttr: ARIA_HIDDEN },
      icon: { element: 'ha-icon', class: 'badge-icon' },
    },
  },
} as const;

// The parts of a card `hide` can remove. Every table keyed by a hide target -
// hiddenComponent below, the schema's allowed values, the editor's per-target
// field list and chip order - is typed off this one list, so adding a target
// is a compile error wherever it isn't wired.
const HIDE_TARGETS = [
  'icon',
  'name',
  'value',
  'unit',
  'secondary_info',
  'progress_bar',
  'shape',
  'name_info',
  'info',
  'state_content',
] as const;
type HideTarget = (typeof HIDE_TARGETS)[number];

// The group target that also hides each content_order text: the schema, the
// ordered markup and its CSS all read this one table.
const TEXT_HIDE_GROUP: Readonly<Record<string, Extract<HideTarget, 'name' | 'secondary_info'>>> = {
  name: 'name',
  name_info: 'name',
  info: 'secondary_info',
  state_content: 'secondary_info',
  value: 'secondary_info',
};

// Every mark's CSS variables follow one naming scheme.
const STATE_ICON_COLOR = haColor('state-icon');
const INACTIVE_COLOR = haStateColor('inactive');

const markVars = (prefix: string, color: string) => ({
  value: { var: `--${prefix}-value` },
  color: { var: `--${prefix}-color`, default: color },
  opacity: { var: `--${prefix}-opacity-value` },
  lineSize: { var: `--${prefix}-line-size` },
});

const style = {
  element: 'style',

  color: {
    default: STATE_ICON_COLOR,
    disabled: haColor('dark-grey'),
    unavailable: haStateColor('unavailable'),
    inactive: INACTIVE_COLOR,
    notFound: INACTIVE_COLOR,
    error: haColor('red'),
    warning: haColor('orange'),
  },
  icon: {
    notFound: { icon: HA_CONTEXT.icons.help },
    badge: {
      default: { attribute: 'icon' },
      unavailable: {
        icon: HA_CONTEXT.icons.exclamationThick,
        color: 'white',
        backgroundColor: haColor('orange'),
        attribute: 'icon',
      },
      notFound: {
        icon: HA_CONTEXT.icons.exclamationThick,
        color: 'white',
        backgroundColor: haColor('red'),
        attribute: 'icon',
      },
      timer: {
        active: {
          icon: HA_CONTEXT.icons.play,
          color: 'white',
          backgroundColor: haColor('success'),
          attribute: 'icon',
        },
        paused: {
          icon: HA_CONTEXT.icons.pause,
          color: 'white',
          backgroundColor: STATE_ICON_COLOR,
          attribute: 'icon',
        },
      },
    },
  },
  bar: {
    sizeOptions: {
      xsmall: 'xsmall',
      small: 'small',
      medium: 'medium',
      large: 'large',
      xlarge: 'xlarge',
    },
  },
  dynamic: {
    card: {
      minWidth: { var: '--card-min-width' },
      height: { var: '--card-height' },
      minGridRows: { var: '--min-grid-rows' },
      infoRowReverse: { var: '--secondary-info-row-reverse' },
    },
    // A Multi row's imposed height, cut into its parts (multi.ts rowMetrics).
    row: {
      shapeSize: { var: '--current-row-shape-size' },
      iconSize: { var: '--current-row-icon-size' },
      detailHeight: { var: '--current-row-detail-height' },
      barBox: { var: '--current-row-bar-box' },
      overlayBar: { var: '--current-row-overlay-bar' },
      lineHeight: { var: '--current-row-line-height' },
      detailFontSize: { var: '--current-row-detail-font-size' },
    },
    alert: {
      color: { var: '--alert-color' },
      pingScaleX: { var: '--ping-sx' },
      pingScaleY: { var: '--ping-sy' },
    },
    ring: {
      segments: { var: '--ring-segments' },
      start: { var: '--ring-start' },
      axis: { var: '--ring-axis' },
      spanRatio: { var: '--ring-span-ratio' },
      softness: { var: '--ring-softness' },
    },
    badge: {
      color: { var: '--badge-color', default: haColor('orange') },
      backgroundColor: { var: '--badge-bgcolor', default: 'transparent' },
    },
    // Internal vars only - JS (the status_label renderer) sets these, never the
    // public --epb-label-*/--epb-label-background-*/--epb-label-border-*
    // ones directly, so a card_mod override of any of the three public vars
    // always wins over the GitHub-Primer-style auto-derived color (see
    // .status-label's own var() fallback chain in styles.ts, and
    // ThemeManager.labelColorComponents for where r/g/b/h/s/l come from).
    label: {
      r: { var: '--label-r', default: '153' },
      g: { var: '--label-g', default: '153' },
      b: { var: '--label-b', default: '153' },
      h: { var: '--label-h', default: '0' },
      s: { var: '--label-s', default: '0' },
      l: { var: '--label-l', default: '60' },
    },
    iconAndShape: {
      color: { var: '--icon-and-shape-color', default: STATE_ICON_COLOR },
      // Internal: a card_mod --epb-icon-animation-speed wins over it.
      animationSpeed: { var: '--icon-animation-speed' },
    },
    trendIndicator: {
      color: { var: '--trend-icon-color' },
    },
    // text_effect: contrast. fill: the inks over the bar, area and place: the
    // bar's box from the text's. shown follows size, in time with the fill.
    ink: {
      class: 'inked',
      fill: { var: '--ink-fill' },
      area: { var: '--ink-area' },
      place: { var: '--ink-place' },
      size: { var: '--ink-size' },
      sizeNeg: { var: '--ink-size-neg' },
      cell: { var: '--ink-cell' },
      gap: { var: '--ink-gap' },
      shown: { var: '--ink-shown' },
      shownNeg: { var: '--ink-shown-neg' },
    },
    progressBar: {
      color: { var: '--progress-bar-color', default: STATE_ICON_COLOR },
      value: { var: '--progress-bar-value' },
      transition: { var: '--progress-transition' },
      userTransition: { var: '--epb-progress-transition' },
      maxWidth: { var: '--progress-bar-max-width', default: 'unset' },
      segments: { var: '--bar-segments' },
      segmentIndex: { var: '--segment-index' },
      background: { var: '--epb-progress-bar-background-color' },
      // bar_stack 'stacked'/'proportional' + center_zero only: independent
      // per-arm fill size/gradient, layered above the normal single-value
      // derivation (see #9999-10006-ish CSS) but below
      // --epb-progress-bar-color and bar_effect's --progress-effect(-neg).
      stackGradientPos: { var: '--stack-gradient-pos' },
      stackGradientNeg: { var: '--stack-gradient-neg' },
      stackSizePos: { var: '--stack-size-pos' },
      stackSizeNeg: { var: '--stack-size-neg' },
      orientation: {
        rtl: 'rtl-orientation',
        ltr: 'ltr-orientation',
        up: 'up-orientation',
        down: 'down-orientation',
        clockwise: 'clockwise-orientation',
        counterclockwise: 'counterclockwise-orientation',
      },
      effect: {
        radius: { label: 'radius', class: 'progress-bar-effect-radius' },
        glass: { label: 'glass', class: 'progress-bar-effect-glass' },
        gradient: { label: 'gradient', class: 'progress-bar-effect-gradient' },
        gradientReverse: { label: 'gradient_reverse', class: 'progress-bar-effect-gradient-reverse' },
        shimmer: { label: 'shimmer', class: 'progress-bar-effect-shimmer' },
        shimmerReverse: { label: 'shimmer_reverse', class: 'progress-bar-effect-shimmer-reverse' },
        wave: { label: 'wave', class: 'progress-bar-effect-wave' },
        boil: { label: 'boil', class: 'progress-bar-effect-boil' },
      },
      // Set beside glass/gradient/gradient_reverse (SHEEN_EFFECTS).
      effectSheen: 'progress-bar-effect-sheen',
      centerZero: 'center-zero',
      noValue: 'no-value',
    },
    watermark: {
      low: markVars('low-watermark', haColor('red')),
      high: markVars('high-watermark', haColor('red')),
      // Still written, still the fallback each side reads when it has no
      // line_size of its own - it is no longer the only value there is.
      lineSize: { var: '--watermark-line-size' },
      // Still the base .mark opacity (zeroMark/valueMarker, and low/high's
      // own fallback when a side doesn't override it) - see styles.ts.
      opacity: { var: '--watermark-opacity-value' },
    },
    peakMarker: {
      min: markVars('peak-min', STATE_ICON_COLOR),
      max: markVars('peak-max', STATE_ICON_COLOR),
      average: markVars('peak-average', STATE_ICON_COLOR),
      // No value/lineSize: the band spans --peak-min-value to --peak-max-value
      // (set for all three marks whether they are drawn or not), and a zone has
      // no line to size.
      range: {
        color: { var: '--peak-range-color', default: STATE_ICON_COLOR },
        opacity: { var: '--peak-range-opacity-value' },
      },
      // The family's shared thickness, read by a mark that has none of its
      // own - watermark's own twin, and what stops a peak line from borrowing
      // watermark's.
      lineSize: { var: '--peak-marker-line-size' },
    },
    secondaryInfoError: 'secondary-info-error',
    show: 'show',
    // On the mark itself (like its wm-* shape class), not a card-level relay.
    markShown: 'shown',
    clickable: { card: 'clickable-card', icon: 'clickable-icon' },
    // The disc bar_position: background adds on its own - a disc that was asked
    // for keeps its usual tint, see ViewCore#hasBackgroundOnlyShape.
    backgroundShape: 'background-shape',
    hiddenComponent: {
      icon: { label: 'icon', class: 'hide-icon' },
      shape: { label: 'shape', class: 'hide-shape' },
      name: { label: 'name', class: 'hide-name' },
      secondary_info: { label: 'secondary_info', class: 'hide-secondary-info' },
      value: { label: 'value' },
      unit: { label: 'unit' },
      progress_bar: { label: 'progress_bar', class: 'hide-progress-bar' },
      name_info: { label: 'name_info' },
      info: { label: 'info' },
      state_content: { label: 'state_content' },
    } satisfies Record<HideTarget, { label: HideTarget; class?: string }>,
    // density: single_line - set on .content-section itself by
    // StructureElements.createContent, not on the card.
    singleLineRow: 'single-line-row',
    // bar_position: icon - not 'icon' itself, the icon element's own class.
    barAroundIcon: 'bar-around-icon',
    // Registered as a <number> (bootstrap.ts), so the ring's fill animates.
    ringValue: { var: '--entity-progress-ring-value' },
    // The fill's color is a gradient, which an SVG stroke cannot take.
    ringGradient: 'ring-gradient',
    // bar_aligned's shared text column (aligned-bars.ts).
    alignWidth: { var: '--current-align-width' },
    // Lifts the text's own floor while aligned: the column is measured instead.
    alignTextFloor: { var: '--current-align-text-floor' },
    // A Multi's wrapper around each row: what tells a row it is one.
    timerZones: 'timer-zones',
    multiItem: 'multi-item',
    multiNotice: 'multi-notice',
    multiMessage: 'has-message',
    // The shape holds the entity's picture instead of an icon.
    hasPicture: 'has-picture',
    alertPingRun: 'alert-ping-run',
    alertBlinkRun: 'alert-blink-run',
    frameless: 'frameless',
    marginless: 'marginless',
  },
};

// grid_max_rows/grid_max_columns start undefined (no ceiling) for both
// orientations - typed in from the start (rather than left absent) so
// GridLayout.layoutOptions can assign a real number into them for
// density: compact (pins the card's size outright, not just its floor)
// without TypeScript narrowing the property away entirely.
const layout = {
  orientations: {
    horizontal: {
      label: 'horizontal',
      grid: {
        grid_rows: 1,
        grid_min_rows: 1,
        grid_max_rows: undefined as number | undefined,
        grid_columns: 2,
        grid_min_columns: 2,
        grid_max_columns: undefined as number | undefined,
      },
    },
    vertical: {
      label: 'vertical',
      grid: {
        grid_rows: 2,
        grid_min_rows: 2,
        grid_max_rows: undefined as number | undefined,
        grid_columns: 1,
        grid_min_columns: 1,
        grid_max_columns: undefined as number | undefined,
      },
    },
  },
  // HA's own getGridOptions() uses a 12-column grid; getLayoutOptions()
  // (grid_columns above) uses the older 4-column one. HA's own migration
  // helper (migrateLayoutToGridOptions, compute-card-grid-size.ts)
  // multiplies by this same factor - kept here so our own getGridOptions()
  // mirrors it instead of guessing.
  gridColumnMultiplier: 3,
  // The stack's px, for content_order's extra rows; params.ts declares the bar
  // sizes and text lines from here, the sums below mirror its rules.
  stackHeights: {
    frame: 22, // card padding and border
    defaultPaddingTop: 8, // .vertical.default's container
    belowGap: 10, // between the text and a below bar
    overlayBar: 36, // whatever bar_size
    uprightBar: 42, // an upright bar's floor in the stack
    uprightGap: 5, // between the rows of a stack with an upright bar
    icon: 46, // shape and the gap under it
    nameLine: 20,
    detailLine: 16,
    bar: { xsmall: 6, small: 8, medium: 12, large: 16, xlarge: 42 } as Record<string, number> &
      Record<'xsmall' | 'small' | 'medium' | 'large' | 'xlarge', number>,
  },
  // A Sections row and the gap between two.
  rowPitch: { row: 56, gap: 8 },
};

const theme = {
  default: '**CUSTOM**',
};

const network = {
  ready: 'ws-ready',
  disconnected: 'ws-disconnected',
};

const CONSOLE_TAG = META.types.card.typeName.toUpperCase();
const WARNING_PREFIX = `%c⚠️ ${CONSOLE_TAG} ${VERSION} — `;

const consoleInfo = {
  tag: CONSOLE_TAG,
  message: `%c✨${CONSOLE_TAG} ${VERSION} IS INSTALLED.`,
  css: 'color:orange; background-color:black; font-weight: bold;',
  link: `      For more details, check the README: ${META.documentation}`,
  // Emitted after the banner (see index.ts) only when the URL-derived dev/
  // debug modes are active, so a non-shipped configuration is never silent.
  warnCss: 'color:black; background-color:orange; font-weight:bold;',
  devWarning: `${WARNING_PREFIX}DEV MODE: elements registered under "…-dev" type names, console helper EPB_DEV. Not for production dashboards. (this is the _dev.js build, or ?dev=true is set)`,
  debugWarning: `${WARNING_PREFIX}DEBUG logging ON for: `,
  debugWarningHint: ' — drop the ?debug query param to silence it.',
  debugStoredHint: ' — saved in this browser; clear it with ',
  suffixWarning: `${WARNING_PREFIX}SIDE-BY-SIDE COPY: every element registered under the suffix `,
  noRegistrationWarning: `${WARNING_PREFIX}NO-REGISTRATION MODE: no custom element defined, cards of this type will NOT render. Diagnostic only (issue #108). Drop the ?noRegistration query param to restore.`,
  classicResourceWarning: `${WARNING_PREFIX}this resource is registered as a classic "JavaScript" type, deprecated by Home Assistant. Switch it to "JavaScript Module" (Settings → Dashboards → Resources): the classic type can freeze pop-ups such as browser_mod and is being phased out. See the troubleshooting guide.`,
};

// Assembled last so every sub-object above (already fully resolved local
// consts, including configDefaults which needed layout/style/configBase to
// exist first) is simply referenced here - no post-construction mutation,
// so the shape TypeScript sees matches the real one from the start.
const CARD = {
  config: configBase,
  htmlStructure,
  style,
  layout,
  theme,
  network,
  console: consoleInfo,
};

export { CARD, HIDE_TARGETS, TEXT_HIDE_GROUP };
export type { HideTarget };
