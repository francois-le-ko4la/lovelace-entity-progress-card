// The one rule for every field that pairs an entity with one of its attributes.

import { has, is } from '../../utils/common-checks.js';
import { HassProviderSingleton } from '../../utils/hass-provider.js';
import { assignOrUnset } from './config-flow.js';

// By key, not by value: a light turned off still has its brightness, null.
const hasAttribute = (entity: unknown, attribute: string): boolean =>
  is.nonEmptyString(entity) &&
  has.own(HassProviderSingleton.getInstance().getEntityStateObj(entity)?.attributes ?? {}, attribute);

// The attribute stays only where the entity has it: HA's attribute selector
// does not clear itself when it is given an entity_id.
const keepOwnAttribute = <T extends Record<string, unknown>>(config: T, entity: unknown = config.entity): T => {
  if (!is.nonEmptyString(config.attribute) || hasAttribute(entity, config.attribute)) return config;
  const next = { ...config };
  Reflect.deleteProperty(next, 'attribute');
  return next;
};

const withEntity = (value: object, entity: string): Record<string, unknown> =>
  keepOwnAttribute(assignOrUnset(value as Record<string, unknown>, 'entity', entity));

export { keepOwnAttribute, withEntity };
