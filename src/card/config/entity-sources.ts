// Every option that can point at another entity: the one list the card watches
// and checks, so a new one is refreshed and reported at once.

import {
  MIN_VALUE_ENTITY_PATH,
  MAX_VALUE_ENTITY_PATH,
  WATERMARK_ENTITY_PATHS,
  ALERT_ABOVE_ENTITY_PATH,
  ALERT_BELOW_ENTITY_PATH,
} from '../../utils/parameters.js';
import { is } from '../../utils/common-checks.js';
import type { Config } from '../../utils/types.js';
import { SCHEMA_DEFAULTS, isMarkOverride, markValue, type ValueConfig } from './schema.js';
import { WATERMARK_SIDES } from './deprecations.js';

type EntitySource = { value: ValueConfig; entityPath: string; attributePath: string };

// Read off the negotiated config, where every legacy shape is { entity,
// attribute }. In the order their errors are shown.
const entitySourcesOf = (config: Config): EntitySource[] => [
  { value: config.max_value, entityPath: MAX_VALUE_ENTITY_PATH, attributePath: 'max_value.attribute' },
  { value: config.min_value, entityPath: MIN_VALUE_ENTITY_PATH, attributePath: 'min_value.attribute' },
  // watermark.low/.high are unwrapped first (types.watermarkMark: false | value
  // | { value, as, opacity, color }): the path follows the form used.
  ...WATERMARK_SIDES.map((side) => {
    const mark = config.watermark?.[side];
    const nested = isMarkOverride(mark);
    return {
      value: markValue(mark, SCHEMA_DEFAULTS.watermark[side]),
      entityPath: nested ? WATERMARK_ENTITY_PATHS[side] : `watermark.${side}.entity`,
      attributePath: nested ? `watermark.${side}.value.attribute` : `watermark.${side}.attribute`,
    };
  }),
  {
    value: config.alert_when?.above,
    entityPath: ALERT_ABOVE_ENTITY_PATH,
    attributePath: 'alert_when.above.attribute',
  },
  {
    value: config.alert_when?.below,
    entityPath: ALERT_BELOW_ENTITY_PATH,
    attributePath: 'alert_when.below.attribute',
  },
  // CF5 - issue (major) resolved - these were not watched: one changing alone
  // left the total stale.
  ...(is.array(config.bar_stack?.entities) ? config.bar_stack.entities : []).map((item, index) => ({
    value: item as ValueConfig,
    entityPath: `bar_stack.entities.${index}.entity`,
    attributePath: `bar_stack.entities.${index}.attribute`,
  })),
];

export { entitySourcesOf };
