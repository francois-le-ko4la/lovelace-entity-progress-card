import { css } from './css-tag.js';
import { CARD } from '../parameters.js';

const PEAK_MARKER_CSS = css`
/* =============================================================================
   PEAK MARKER (peak_marker: min/max/average from HA history)
   Only the value/color inputs live here: the shapes are watermarks.ts's.
   ============================================================================= */

:is(.${CARD.htmlStructure.elements.progressBar.minMarker.class}, .${CARD.htmlStructure.elements.ringMarks.min.class}):where(.${CARD.style.dynamic.markShown}) {
  --wm-line-size: var(--epb-peak-marker-line-size, var(--peak-min-line-size, var(--peak-marker-line-size, var(--wm-line-default, 1px))));
  --wm-value-num: var(--peak-min-value);
  --wm-color: var(--epb-peak-min-color, var(--peak-min-color, ${CARD.style.dynamic.peakMarker.min.color.default}));
  opacity: var(--epb-peak-min-opacity, var(--peak-min-opacity-value, 0.8));
}
:is(.${CARD.htmlStructure.elements.progressBar.maxMarker.class}, .${CARD.htmlStructure.elements.ringMarks.max.class}):where(.${CARD.style.dynamic.markShown}) {
  --wm-line-size: var(--epb-peak-marker-line-size, var(--peak-max-line-size, var(--peak-marker-line-size, var(--wm-line-default, 1px))));
  --wm-value-num: var(--peak-max-value);
  --wm-color: var(--epb-peak-max-color, var(--peak-max-color, ${CARD.style.dynamic.peakMarker.max.color.default}));
  opacity: var(--epb-peak-max-opacity, var(--peak-max-opacity-value, 0.8));
}
:is(.${CARD.htmlStructure.elements.progressBar.averageMarker.class}, .${CARD.htmlStructure.elements.ringMarks.avg.class}):where(.${CARD.style.dynamic.markShown}) {
  --wm-line-size: var(--epb-peak-marker-line-size, var(--peak-average-line-size, var(--peak-marker-line-size, var(--wm-line-default, 1px))));
  --wm-value-num: var(--peak-average-value);
  --wm-color: var(--epb-peak-average-color, var(--peak-average-color, ${CARD.style.dynamic.peakMarker.average.color.default}));
  opacity: var(--epb-peak-average-opacity, var(--peak-average-opacity-value, 0.8));
}

:is(.${CARD.htmlStructure.elements.progressBar.rangeMarker.class}, .${CARD.htmlStructure.elements.ringMarks.range.class}):where(.${CARD.style.dynamic.markShown}) {
  --wm-color: var(--epb-peak-range-color, var(--peak-range-color, ${CARD.style.dynamic.peakMarker.range.color.default}));
  opacity: var(--epb-peak-range-opacity, var(--peak-range-opacity-value, 0.8));
}
`;

export { PEAK_MARKER_CSS };
