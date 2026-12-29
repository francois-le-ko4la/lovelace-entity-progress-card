import {
  SEV,
  CARD,
  MIN_VALUE_ENTITY_PATH,
  MAX_VALUE_ENTITY_PATH,
  WATERMARK_ENTITY_PATHS,
  ALERT_ABOVE_ENTITY_PATH,
  ALERT_BELOW_ENTITY_PATH,
} from '../../../utils/parameters.js';
import { is, assertDefined, mapOf } from '../../../utils/common-checks.js';
import { initLogger, cardNotice, type LoggerInstance } from '../../../utils/log.js';
import { HassProviderSingleton } from '../../../utils/hass-provider.js';
import {
  type YamlSchemaFactory,
  markValue,
  isMarkOverride,
  SCHEMA_DEFAULTS,
  entityOf,
  attributeOf,
  type ValueConfig,
} from '../schema.js';
import { EntityHelper } from '../../values/entity-helper.js';
import { isTimerEntity } from '../../values/ha-state.js';
import {
  type DeprecationScope,
  WATERMARK_SIDES,
  deprecatedOptionsOf,
  deprecationNoticesOf,
  migrateDeprecated,
} from '../deprecations.js';
import { ERROR_CODES } from '../schema/errors.js';
import { attributeStateOf } from '../../values/attribute-state.js';
import { resolveDisplayUnit, resolveDisplayDecimal } from '../../../utils/display-defaults.js';
import type { LovelaceConfig, Config, ConfigMessage } from '../../../utils/types.js';

// Each YamlSchemaFactory getter (card/badge/feature/template/badgeTemplate)
// now returns its own precisely-typed struct(...) (see schema.ts's Infer<>)
// - a union of all five, not just .card's, since each concrete subclass
// below assigns a different one to its own _yamlSchema.
// The option first: HA's message card cuts its one-line title with an ellipsis.
// Not a colon: messages may hold one of their own.
const withPath = (message: string, path: string | null): string =>
  path ? `${path}${CARD.config.separator}${message}` : message;

type Schema =
  | typeof YamlSchemaFactory.card
  | typeof YamlSchemaFactory.badge
  | typeof YamlSchemaFactory.template
  | typeof YamlSchemaFactory.badgeTemplate
  | typeof YamlSchemaFactory.feature;

// Each holds an action *type* string ('navigate', 'toggle', 'none'...) - see
// #getAction, which reads only the `.action` sub-property of a validated
// tap_action/hold_action/double_tap_action config value, not the whole object.
type ActionBag = { tap: string | null; doubleTap: string | null; hold: string | null };

type HAError = { path: string; errorCode: string | null; severity: string } | null;
// One { entity, attribute } pair the config points at; entityPath null: the
// entity's existence is not checked here.
type EnvProbe = { entity: unknown; attribute: unknown; entityPath: string; attributePath: string };
// errorCode null: an attribute not there now, a state for the card, no error.
type EnvIssue = { path: string; errorCode: string | null; severity: string };
const OWN_ENTITY_PATH = 'entity';

// The shape schema.ts's struct(...).parse() actually returns (see schema.ts)
// - written out explicitly rather than via ReturnType<Schema['parse']>: an
// empty `errors: []` in one of parse()'s own return branches infers as
// `never[]` with nothing else in schema.ts yet forcing it wider.
type ParsedConfig = {
  isValid: boolean;
  config: Record<string, unknown> | null;
  path: (string | number)[] | null;
  errorCode: string | null;
  severity: string | null;
  errors: { path: (string | number)[]; errorCode: string | null; severity: string }[];
};

// Also drives the editor's "Migrate config" button - see
// docs/troubleshooting.md#deprecated-options.
const hasDeprecatedOptions = (config: LovelaceConfig, scope: DeprecationScope): boolean =>
  deprecatedOptionsOf(config, scope).length > 0;

const resolveCenterZero = (centerZero: unknown): { enabled: boolean; zeroValue: number; growthPercent: boolean } => {
  if (!is.plainObject(centerZero)) return { enabled: Boolean(centerZero), zeroValue: 0, growthPercent: false };
  return {
    enabled: true,
    zeroValue: is.number(centerZero.value) ? centerZero.value : 0,
    growthPercent: Boolean(centerZero.growth_percent),
  };
};

class BaseConfigHelper {
  readonly #hassProvider = HassProviderSingleton.getInstance();
  #HAError: HAError = null;
  #lastMsgConsole: string | null = null;
  readonly #log: LoggerInstance | null = null;
  #actions: { card: ActionBag; icon: ActionBag } = {
    card: { tap: null, doubleTap: null, hold: null },
    icon: { tap: null, doubleTap: null, hold: null },
  };
  #actionsReady = false;
  _isDefined = false;
  _configParsed: ParsedConfig = {
    isValid: false,
    config: null,
    path: null,
    errorCode: null,
    severity: null,
    errors: [],
  };
  _configResolved: Config = {} as Config; // derived from config, computed once per set config()
  // The real shape comes from YamlSchemaFactory (see schema.ts) - subclasses
  // assign a concrete schema here (see CardConfigHelper etc. below).
  _yamlSchema: Schema | null = null;
  // Which deprecation notices apply: Template has only the shared options.
  static _deprecationScope: DeprecationScope = 'all';
  // Reused across #resolveDisplayDefaults calls (one per hass update in the
  // editor) instead of a fresh one each time.
  #entity: EntityHelper | null = null;
  // What the user actually wrote, once the legacy shapes are migrated and the
  // known-bad ones dropped - see wasSetByUser.
  #userKeys: ReadonlySet<string> = new Set();
  #envProbes: EnvProbe[] = [];

  constructor() {
    this.#log = initLogger(this, 'BaseConfigHelper', false);
  }

  // ─── PUBLIC GETTERS / SETTERS ─────────────────────────────────────────────

  get config(): Config {
    return this._configResolved;
  }

  set config(config: LovelaceConfig) {
    this.#actionsReady = false;
    this._isDefined = true;
    const helperClass = this.constructor as typeof BaseConfigHelper;
    deprecationNoticesOf(config, helperClass._deprecationScope).forEach((notice) => cardNotice(notice));
    const yamlSchema = assertDefined(
      this._yamlSchema,
      `${this.constructor.name}: set config called with no _yamlSchema (only concrete subclasses define one)`,
    );
    const customized = helperClass._customizeConfig(config);
    // Captured here because this is the last point where it exists: the schema
    // fills an absent max_value with its own default (types.fallbackTo), and
    // the raw config is not kept. Values, not keys - _customizeConfig drops a
    // max_value repeating a native scale by setting it to undefined, and that
    // one is precisely not a user request to honour.
    this.#userKeys = new Set(
      Object.entries(customized)
        .filter(([, value]) => value !== undefined)
        .map(([key]) => key),
    );
    this._configParsed = yamlSchema.parse(helperClass._applyDefaults(customized));
    this._configResolved = BaseConfigHelper.#resolveConfig(this._configParsed?.config);
    this.#resolveDisplayDefaults();
    this.#envProbes = BaseConfigHelper.#envProbesOf(this._configResolved);

    this.#lastMsgConsole = null;
  }

  /**
   * Whether `key` came from the user's own YAML rather than from a schema
   * default. The negotiated config cannot say: a defaulted field and an
   * explicitly written one look identical once parsed.
   */
  wasSetByUser(key: string): boolean {
    return this.#userKeys.has(key);
  }

  // resolvedUnit/resolvedDecimal: the effective unit/decimal a card shows
  // when unset (entity-derived, see display-defaults.ts). Added to the
  // negotiated config so the editor can offer them as a greyed placeholder
  // without writing a YAML key. Needs live entity data (instance, not static
  // #resolveConfig); the card recomputes these live at render and ignores
  // these copies.
  // Re-run the entity-derived resolution against the current hass without
  // re-parsing the schema - the editor calls this on `set hass` since
  // negotiation runs hass-independently, or the defaults would stay stale.
  refreshDisplayDefaults() {
    this.#resolveDisplayDefaults();
  }

  #resolveDisplayDefaults() {
    const config = this._configResolved;
    if (!is.nonEmptyString(config.entity)) return;

    this.#entity ??= new EntityHelper();
    const entity = this.#entity;
    entity.entityId = config.entity;
    entity.attribute = is.nonEmptyString(config.attribute) ? config.attribute : null;

    const maxIsEntity = is.nonEmptyString(entityOf(config.max_value));
    const resolvedUnit = resolveDisplayUnit(config.unit, maxIsEntity, entity.unit);
    config.resolvedUnit = resolvedUnit;
    config.resolvedDecimal = resolveDisplayDecimal(config.decimal, {
      configUnit: config.unit,
      resolvedUnit,
      entityPrecision: entity.precision,
      valueKind: entity.valueKind,
      entityUnit: entity.unit,
    });
  }

  // Computed once from the validated config - raw config + derived values
  // consumed elsewhere - avoids recomputing on every access.
  static #resolveConfig(config: Record<string, unknown> | null | undefined): Config {
    return {
      ...config,
      centerZero: resolveCenterZero(config?.center_zero),
    } as unknown as Config;
  }

  // Migrations only - each class's own _migrateLegacyOptions: what the user
  // wrote, in today's spelling.
  static _customizeConfig(config: LovelaceConfig): LovelaceConfig {
    return this._migrateLegacyOptions(config);
  }

  // What the card fills in where the user wrote nothing. Applied after the
  // wasSetByUser snapshot, so none of it ever reads as theirs.
  static _applyDefaults(config: LovelaceConfig): LovelaceConfig {
    return config;
  }

  static _migrateLegacyOptions(config: LovelaceConfig): LovelaceConfig {
    return migrateDeprecated(config, this._deprecationScope);
  }

  get isValid(): boolean {
    return this._isDefined ? this._configParsed.isValid && this.#HAError === null : false;
  }

  // One wording for the card and the console. HAError carries a ready-made
  // "a.b" string, the schema a Path array (interpolated raw, it came out
  // comma-joined).
  #describeError(errorCode: string | null, path: unknown): { message: string; line: string } {
    const message = this.#hassProvider.getMessage(errorCode);
    const flatPath = is.array(path) ? path.join('.') : ((path as string | null | undefined) ?? null);
    return { message, line: withPath(message, flatPath) };
  }

  get _errorMessage(): ConfigMessage {
    const errorSrc = this.#HAError ? this.#HAError : this._configParsed;
    const { message, line } = this.#describeError(errorSrc.errorCode, errorSrc.path);
    const isEntityMissing = this.#HAError?.errorCode === CARD.config.entityNotFoundCode;
    return {
      content: line,
      // As Tile, a missing entity names itself; any other error keeps HA's own
      // title.
      title: isEntityMissing ? message : undefined,
      isEntityMissing,
      sev: errorSrc.severity ?? SEV.error,
    };
  }

  get msg(): ConfigMessage | null {
    return this._isDefined && (this._configParsed.errorCode || this.#HAError) ? this._errorMessage : null;
  }

  get action(): { card: ActionBag; icon: ActionBag } {
    if (!this.#actionsReady) {
      this.#actions = { card: this.#actionBag(''), icon: this.#actionBag('icon_') };
      this.#actionsReady = true;
    }
    return this.#actions;
  }

  // The card's three gestures and the icon's are the same three, one prefix
  // apart - a fourth one HA adds tomorrow can't land on one side only.
  #actionBag(prefix: '' | 'icon_'): ActionBag {
    return {
      tap: this.#getAction(`${prefix}tap_action`),
      doubleTap: this.#getAction(`${prefix}double_tap_action`),
      hold: this.#getAction(`${prefix}hold_action`),
    };
  }

  #getAction(action: string): string | null {
    const { action: kind } = mapOf(this.config?.[action]);
    return this.isValid && is.string(kind) ? kind : null;
  }

  checkConfig() {
    this._checkHAEnvironment(); // ha env: entity, attribute ...
    this._showConfigErrorConsole();
  }

  // The schema's first error, info included (a negotiated value the card does
  // not block on), else the HA environment's (missing entity, text attribute).
  _showConfigErrorConsole() {
    const schemaError = is.nonEmptyArray(this._configParsed.errors) ? this._configParsed.errors[0] : null;
    const error = schemaError ?? this.#HAError;
    if (!error) return;
    const msgConsole = this.#describeError(error.errorCode, error.path).line;
    if (this.#lastMsgConsole === msgConsole) return;
    this.#lastMsgConsole = msgConsole;
    const logMethod = this.#log?.[error.severity as 'error' | 'warning' | 'info' | 'debug'];
    logMethod?.(msgConsole);
    logMethod?.('config: ', this.config);
  }

  // In error priority order; a pair with nothing to check is dropped, so most
  // configs check one attribute at most on each refresh.
  static #envProbesOf(config: Config): EnvProbe[] {
    const probe = (valueCfg: unknown, entityPath: string, attributePath: string): EnvProbe => ({
      entity: entityOf(valueCfg as ValueConfig) ?? null,
      attribute: attributeOf(valueCfg as ValueConfig) ?? null,
      entityPath,
      attributePath,
    });
    const probes: EnvProbe[] = [
      // A timer ignores attribute.
      {
        entity: config.entity,
        attribute: isTimerEntity(config.entity) ? null : config.attribute,
        entityPath: OWN_ENTITY_PATH,
        attributePath: 'attribute',
      },
      probe(config.max_value, MAX_VALUE_ENTITY_PATH, 'max_value.attribute'),
      probe(config.min_value, MIN_VALUE_ENTITY_PATH, 'min_value.attribute'),
      // watermark.low/.high are unwrapped first (types.watermarkMark: false |
      // value | { value, as, opacity, color }): the path follows the form used.
      ...WATERMARK_SIDES.map((side) => {
        const mark = config.watermark?.[side];
        const nested = isMarkOverride(mark);
        return probe(
          markValue(mark, SCHEMA_DEFAULTS.watermark[side]),
          nested ? WATERMARK_ENTITY_PATHS[side] : `watermark.${side}.entity`,
          nested ? `watermark.${side}.value.attribute` : `watermark.${side}.attribute`,
        );
      }),
      probe(config.alert_when?.above, ALERT_ABOVE_ENTITY_PATH, 'alert_when.above.attribute'),
      probe(config.alert_when?.below, ALERT_BELOW_ENTITY_PATH, 'alert_when.below.attribute'),
      // An unknown bar_stack entity used to be silently dropped from the total.
      ...(is.array(config.bar_stack?.entities) ? config.bar_stack.entities : []).map((item, index) =>
        probe(item, `bar_stack.entities.${index}.entity`, `bar_stack.entities.${index}.attribute`),
      ),
    ];
    return probes.filter(({ entity, attribute }) => is.nonEmptyString(attribute) || is.nonEmptyString(entity));
  }

  // All that Home Assistant contradicts in a config, in error priority order:
  // the card stops at the first error, the issue report reads them all.
  static *#issuesOf(probes: EnvProbe[]): Generator<EnvIssue> {
    const provider = HassProviderSingleton.getInstance();
    for (const { entity, attribute, entityPath, attributePath } of probes) {
      const state = is.nonEmptyString(entity) ? provider.getEntityStateObj(entity) : null;
      if (is.nonEmptyString(entity) && !state) {
        // A missing entity is a warning, as Tile shows it.
        yield { path: entityPath, errorCode: CARD.config.entityNotFoundCode, severity: SEV.warning };
      } else if (state && is.nonEmptyString(attribute)) {
        const value = state.attributes?.[attribute];
        // Only real text is an error (attributeStateOf).
        if (attributeStateOf(value) === 'invalid')
          yield { path: attributePath, errorCode: ERROR_CODES.invalidTypeNumber.code, severity: SEV.error };
        else if (is.nullish(value)) yield { path: attributePath, errorCode: null, severity: SEV.info };
      }
    }
  }

  static environmentIssuesOf(config: Config): EnvIssue[] {
    return [...BaseConfigHelper.#issuesOf(BaseConfigHelper.#envProbesOf(config))];
  }

  // The card's own missing entity is no config error: HABase replaces the card.
  _checkHAEnvironment() {
    this.#HAError = null;
    for (const { path, errorCode, severity } of BaseConfigHelper.#issuesOf(this.#envProbes)) {
      if (errorCode === null || path === OWN_ENTITY_PATH) continue;
      this.#HAError = { path, errorCode, severity };
      return;
    }
  }

  get _hassProvider(): HassProviderSingleton {
    return this.#hassProvider;
  }

  // Only CardConfigHelper (and its Badge/Feature subclasses) override this -
  // Template schemas have no state_content key: [] there too.
  get stateContent(): string[] {
    return this.config?.state_content ?? [];
  }
}

export { deprecatedOptionsOf, hasDeprecatedOptions, resolveCenterZero, BaseConfigHelper };
export type { Schema, ActionBag };
