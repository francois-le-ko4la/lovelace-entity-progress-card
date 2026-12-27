import { CARD } from '../../../utils/parameters.js';
import { is, mapOf } from '../../../utils/common-checks.js';
import { YamlSchemaFactory, rawThemeRange, entityOf, attributeOf, type ValueConfig } from '../schema.js';
import type { LovelaceConfig } from '../../../utils/types.js';
import { BaseConfigHelper, type Schema } from './base.js';
import type { DeprecationScope } from '../deprecations.js';
import { percentMappingOf } from '../../values/ha-state.js';

/**
 * Config helper for the standard card/badge/feature types: negotiates the
 * YAML config against `YamlSchemaFactory.card`, migrates legacy option shapes
 * (bare `max_value` entity string, `disable_unit`, `additions`), and fills
 * computed defaults (center_zero's symmetric `min_value`, entity attribute
 * mapping).
 *
 * @extends BaseConfigHelper
 */
class CardConfigHelper extends BaseConfigHelper {
  // Explicit Schema (not inferred from the initializer) - BadgeConfigHelper/
  // FeatureConfigHelper below narrow this to their own schema, which now
  // that each YamlSchemaFactory getter has its own precise Infer<> shape,
  // needs the wider declared type to narrow from.
  override _yamlSchema: Schema = YamlSchemaFactory.card;
  static override _deprecationScope: DeprecationScope = 'card';

  // center_zero with no explicit min_value would otherwise default to 0,
  // making the negative half meaningless. Default it to the symmetric
  // negative of max_value instead - only when max_value is a plain number;
  // an entity/jinja-based max can't be mirrored at this stage. An explicit
  // min_value (even 0) is always left untouched.
  //
  // A built-in theme with real-world value zones (temperature, voc, pm25)
  // overrides the symmetric mirror with the theme's own lowest zone bound
  // instead (-50 for temperature, not -max_value) - it already defines how
  // far its negative branch realistically extends.
  static _applyCenterZeroMinDefault(config: LovelaceConfig): LovelaceConfig {
    if (!config?.center_zero || !is.nullish(config?.min_value)) return config;
    const bottom = rawThemeRange(config.theme)?.min;
    if (!is.nullish(bottom)) return { ...config, min_value: bottom };
    const maxForSymmetry = is.number(config?.max_value) ? config.max_value : CARD.config.value.max;
    return { ...config, min_value: -maxForSymmetry };
  }

  static override _applyDefaults(config: LovelaceConfig): LovelaceConfig {
    const normalized = CardConfigHelper._applyCenterZeroMinDefault(config);
    const maxEntity = entityOf(normalized?.max_value as ValueConfig);
    return {
      ...normalized,
      ...(is.nonEmptyString(normalized?.entity) && is.nullish(normalized?.attribute)
        ? { attribute: percentMappingOf(normalized.entity)?.attribute }
        : {}),
      ...(is.nonEmptyString(maxEntity) && is.nullish(attributeOf(normalized?.max_value as ValueConfig))
        ? { max_value: { ...mapOf(normalized.max_value), attribute: percentMappingOf(maxEntity)?.attribute } }
        : {}),
    };
  }
}

/**
 * CardConfigHelper variant for the Badge type — same negotiation logic,
 * `YamlSchemaFactory.badge` schema.
 *
 * @extends CardConfigHelper
 */
class BadgeConfigHelper extends CardConfigHelper {
  override _yamlSchema = YamlSchemaFactory.badge;
}

/**
 * CardConfigHelper variant for the Tile Feature type —
 * `YamlSchemaFactory.feature` schema.
 *
 * @extends CardConfigHelper
 */
class FeatureConfigHelper extends CardConfigHelper {
  override _yamlSchema = YamlSchemaFactory.feature;
}

/**
 * Config helper for the Jinja-driven Template card —
 * `YamlSchemaFactory.template` schema.
 *
 * @extends BaseConfigHelper
 */
class TemplateConfigHelper extends BaseConfigHelper {
  override _yamlSchema = YamlSchemaFactory.template;
}

/**
 * Config helper for the Jinja-driven Template badge —
 * `YamlSchemaFactory.badgeTemplate` schema.
 *
 * @extends BaseConfigHelper
 */
class BadgeTemplateConfigHelper extends BaseConfigHelper {
  override _yamlSchema = YamlSchemaFactory.badgeTemplate;
}

export { CardConfigHelper, BadgeConfigHelper, FeatureConfigHelper, TemplateConfigHelper, BadgeTemplateConfigHelper };
