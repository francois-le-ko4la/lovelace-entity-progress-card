// The editor file's entry point, imported by HACore.getConfigElement the first
// time an editor opens: each card type's editor, under its META tag. The
// EPB.doctor commands ship here too: the bug icon shares their report.

import { META, suffixedName } from '../utils/parameters.js';
import { defineElement } from '../utils/register.js';
import type { CardTools } from '../utils/diagnostic.js';
import { audit } from '../card/diagnostics/card-audit.js';
import { cards, inspect, jinja, history, copy } from '../card/diagnostics/doctor.js';
import {
  EntityProgressCardEditor,
  EntityProgressBadgeEditor,
  EntityProgressTemplateEditor,
  EntityProgressBadgeTemplateEditor,
  EntityProgressFeatureEditor,
  EntityProgressMultiCardEditor,
  EntityProgressMultiFeatureEditor,
} from './elements/editors.js';

const EDITORS: Record<keyof typeof META.types, CustomElementConstructor> = {
  card: EntityProgressCardEditor,
  badge: EntityProgressBadgeEditor,
  template: EntityProgressTemplateEditor,
  badgeTemplate: EntityProgressBadgeTemplateEditor,
  feature: EntityProgressFeatureEditor,
  multiCard: EntityProgressMultiCardEditor,
  multiFeature: EntityProgressMultiFeatureEditor,
};

for (const [type, editor] of Object.entries(EDITORS)) {
  defineElement(suffixedName(META.types[type as keyof typeof META.types].editor), editor);
}

const doctor: CardTools = { audit, cards, inspect, jinja, history, copy };

export { doctor };
