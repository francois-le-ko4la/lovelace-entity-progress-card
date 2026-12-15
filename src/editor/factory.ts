import { hideChipsItems } from './groups/general.js';
import { applyDensityConstraints } from './groups/layout.js';
import { build, buildFeature, buildMulti, buildMultiRow } from './groups/build.js';

const EditorFactory = {
  hideChipsItems,
  applyDensityConstraints,
  build,
  buildFeature,
  buildMulti,
  buildMultiRow,
};

export { EditorFactory };
export { effectiveEntity, CONTEXT_ENTITY_KEY } from './fields/base.js';
