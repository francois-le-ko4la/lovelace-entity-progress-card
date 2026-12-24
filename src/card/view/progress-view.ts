import { HA_CONTEXT, CARD } from '../../utils/parameters.js';
import { resolveDisplayUnit, resolveDisplayDecimal } from '../../utils/display-defaults.js';
import { type Config } from '../../utils/types.js';
import { ProgressMath, resolveProgressInput, type ProgressSettings, type RawProgress } from './progress-math.js';
import { type Progress, type ProgressDisplay } from './progress-display.js';
import { UnitHelper } from '../values/unit-helper.js';
import { type EntityHelper, type Reading } from '../values/entity-helper.js';
import { type RangeBounds } from './range-bounds.js';

type ProgressConfig = Omit<ProgressDisplay, 'unit' | 'isTimer'> & {
  settings: ProgressSettings;
  hasDisabledUnit: boolean;
};

type ProgressResolved = { raw: RawProgress; unit: string; isTimer: boolean };

type ProgressViewDeps = {
  config: () => Config;
  reading: () => EntityHelper;
  range: RangeBounds;
  // The plain value: the bar_stack total when there is one.
  current: () => unknown;
  isUnitHidden: () => boolean;
  isAvailable: () => boolean;
  wasSetByUser: (key: string) => boolean;
};

const buildProgress = (
  { settings, hasDisabledUnit, ...display }: ProgressConfig,
  { raw, unit, isTimer }: ProgressResolved,
): Progress => {
  const input = resolveProgressInput(raw, settings);
  const unitHelper = new UnitHelper();
  unitHelper.value = unit;
  unitHelper.isDisabled = hasDisabledUnit;
  return { input, math: new ProgressMath(input), display: { ...display, unit: unitHelper, isTimer } };
};

// The bar's value, range and percent: a config half and a per-refresh half,
// `current` rebuilt from both whenever either changes.
export class ProgressView {
  readonly #deps: ProgressViewDeps;
  #config: ProgressConfig = {
    settings: { scale: undefined, centerZero: null },
    hasDisabledUnit: false,
    unitSpacing: CARD.config.unit.unitSpacing.auto,
    unitPosition: CARD.config.unit.unitPosition.after,
    compact: false,
    sign: false,
  };
  #resolved: ProgressResolved = {
    raw: { current: undefined, min: undefined, max: undefined, decimal: undefined, reversed: CARD.config.reverse },
    unit: CARD.config.unit.default,
    isTimer: false,
  };
  #current = buildProgress(this.#config, this.#resolved);

  constructor(deps: ProgressViewDeps) {
    this.#deps = deps;
  }

  get current(): Progress {
    return this.#current;
  }

  // On `set config`, once hide is settled: the resolved half is kept.
  configure() {
    const cfg = this.#deps.config();
    const { centerZero } = cfg;
    this.#config = {
      settings: {
        scale: cfg.bar_scale,
        centerZero: centerZero.enabled
          ? { zeroValue: centerZero.zeroValue, growthPercent: centerZero.growthPercent }
          : null,
      },
      // disable_unit is folded into hide by _customizeConfig, except when hide
      // is a Jinja template.
      hasDisabledUnit: Boolean(cfg.disable_unit || this.#deps.isUnitHidden()),
      unitSpacing: cfg.unit_spacing ?? CARD.config.unit.unitSpacing.auto,
      unitPosition: cfg.unit_position ?? CARD.config.unit.unitPosition.after,
      compact: cfg.value_compact ?? false,
      sign: cfg.value_sign ?? false,
    };
    this.#current = buildProgress(this.#config, this.#resolved);
  }

  update() {
    const reading = this.#deps.reading();
    const unit = this.#unit();
    const { reversed, ...values } = this.#values();
    this.#resolved = {
      raw: {
        ...values,
        decimal: this.#decimal(unit),
        // No `reversed` this time: the last one stands.
        reversed: reversed ?? this.#resolved.raw.reversed,
      },
      unit,
      isTimer: reading.isTimer || reading.isDuration,
    };
    this.#current = buildProgress(this.#config, this.#resolved);
  }

  get percent(): number {
    if (!this.#deps.isAvailable()) return 0;
    const percent = this.#current.math.percent ?? 0;
    return this.#deps.config().centerZero.enabled
      ? ProgressMath.clampCenteredPercent(percent)
      : ProgressMath.clampPercent(percent);
  }

  // Unclamped: trend detection wants the true delta.
  get rawPercent(): number {
    return this.#current.math.percent ?? 0;
  }

  // The live percent's math on any raw value: trend history seeding.
  percentFor(value: number | null): number {
    return this.#current.math.watermarkFor(value ?? 0);
  }

  // Which value/min/max the bar runs on, by entity kind.
  #values(): { current: unknown; min: unknown; max: unknown; reversed?: boolean } {
    const { reading } = this.#deps.reading();
    if (reading.kind === 'timer') return this.#timerValues(reading);
    if (reading.kind === 'ranged') return this.#counterValues(reading);
    const { range } = this.#deps;
    return { current: this.#deps.current(), min: range.min, max: range.max };
  }

  #timerValues({ current, min, max, state }: Extract<Reading, { kind: 'timer' }>) {
    const reversed = this.#deps.config().reverse !== false && state !== HA_CONTEXT.entity.state.idle;
    return { reversed, current, min, max };
  }

  // A counter and a number carry their own min/max, and those are the right
  // default - but only a default: an explicit min_value/max_value wins (#143).
  #counterValues(reading: Extract<Reading, { kind: 'ranged' }>) {
    const { range, wasSetByUser } = this.#deps;
    const max = wasSetByUser('max_value') ? range.max : reading.max;
    return {
      current: this.#deps.current(),
      min: wasSetByUser('min_value')
        ? range.min
        : ProgressMath.ownRangeMin(reading.min, max, this.#deps.config().centerZero),
      max,
    };
  }

  #unit(): string {
    return resolveDisplayUnit(this.#deps.config().unit, this.#deps.range.isMaxEntity, this.#deps.reading().unit);
  }

  #decimal(unit: string): number {
    const cfg = this.#deps.config();
    const reading = this.#deps.reading();
    return resolveDisplayDecimal(cfg.decimal, {
      configUnit: cfg.unit,
      resolvedUnit: unit,
      entityPrecision: reading.precision,
      valueKind: reading.valueKind,
      entityUnit: reading.unit,
    });
  }
}
