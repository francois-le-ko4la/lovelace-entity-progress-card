/*
 * EntityCollectionHelper: aggregates multiple entities (bar_stack) into
 * stacked/proportional/net magnitudes and diverging gradients.
 */

import { CARD_CONTEXT } from '../../utils/parameters.js';
import { traceInstance } from '../../utils/log.js';
import { mixColors } from './mix-colors.js';
import { ThemeManager } from './theme-manager.js';
import { EntityHelper } from '../values/entity-helper.js';
import type { Config } from '../../utils/types.js';
import { assertDefined } from '../../utils/common-checks.js';
import { hasBarStack } from '../config/schema.js';

type EntityCollectionAddEntityOptions = {
  attribute?: string | null | undefined;
  color?: string | null | undefined;
  subtract?: boolean;
  isMain?: boolean;
};

class EntityCollectionHelper {
  #entities: EntityHelper[] = [];
  #mode = 'stacked';

  constructor() {
    traceInstance('EntityCollectionHelper', CARD_CONTEXT.debug.instances);
  }

  static #numericValue(helper: EntityHelper): number {
    return helper.current ?? 0;
  }

  static #magnitude(helper: EntityHelper): number {
    return Math.abs(EntityCollectionHelper.#numericValue(helper));
  }

  // Not a negation: `subtract` on an already-negative sensor (grid power)
  // must not flip it back to positive.
  static #isNegative(helper: EntityHelper): boolean {
    return helper.subtract || EntityCollectionHelper.#numericValue(helper) < 0;
  }

  static #magnitudeSum(entities: EntityHelper[]): number {
    return entities.reduce((sum, helper) => sum + EntityCollectionHelper.#magnitude(helper), 0);
  }

  static #splitByNegative(entities: EntityHelper[]): { positive: EntityHelper[]; negative: EntityHelper[] } {
    return {
      positive: entities.filter((helper) => !EntityCollectionHelper.#isNegative(helper)),
      negative: entities.filter((helper) => EntityCollectionHelper.#isNegative(helper)),
    };
  }

  set mode(newMode: string) {
    this.#mode = ['proportional', 'net'].includes(newMode) ? newMode : 'stacked';
  }

  get mode(): string {
    return this.#mode;
  }

  #addEntity(
    entityId: string,
    { attribute = null, color = null, subtract = false, isMain = false }: EntityCollectionAddEntityOptions = {},
  ) {
    const helper = new EntityHelper();
    helper.entityId = entityId;
    if (attribute) helper.attribute = attribute;
    if (color) helper.color = color;
    helper.subtract = subtract;
    helper.isMain = isMain;
    this.#entities.push(helper);
  }

  refreshAll(durationUnit: string | null) {
    this.#entities.forEach((helper) => {
      helper.durationUnit = durationUnit;
      helper.refresh();
    });
  }

  #available(): EntityHelper[] {
    return this.#entities.filter((helper) => helper.isValid && helper.isAvailable);
  }

  // An entity of the list, the main one apart, brings something to draw.
  get hasListedValue(): boolean {
    return this.#available().some((helper) => !helper.isMain && helper.attributeState !== 'missing');
  }

  // Shaded by rank among uncoloured non-main entities: the main one keeps
  // curColor wherever the mode puts it.
  static #entityColor(helper: EntityHelper, index: number, total: number, curColor: string): string {
    if (helper.isMain) return curColor;
    if (helper.color) return ThemeManager.adaptColor(helper.color) ?? curColor;
    // Darker one after the other, from the main entity's own color.
    const blackPercent = Math.round(((index + 1) / total) * 50);
    return mixColors(curColor, 'black', blackPercent);
  }

  getEntitiesColor(curColor: string | null, progressRatio = 1, range = 0): string | null {
    const available = this.#available();
    if (!available.length || !curColor) return null;
    return this.#builder()(available, curColor, progressRatio, range);
  }

  #builder() {
    return this.#mode === 'stacked'
      ? EntityCollectionHelper.#stackedGradient
      : EntityCollectionHelper.#proportionalGradient;
  }

  // center_zero, not 'net' (one flat segment, BarColors.barColor): each arm
  // runs the mode's own layout on its half-range.
  getDivergingGradients(
    curColor: string | null,
    { min, max, zeroValue }: { min: number; max: number; zeroValue: number },
  ) {
    const available = this.#available();
    if (!available.length || !curColor) return null;

    const build = this.#builder();
    const arm = (entities: EntityHelper[], range: number, reversed = false) => {
      if (!entities.length || range <= 0) return { gradient: null, size: 0 };
      const size = Math.min(1, Math.max(0, EntityCollectionHelper.#magnitudeSum(entities) / range));
      return { gradient: build(entities, curColor, size, range, reversed), size };
    };

    const { positive, negative } = EntityCollectionHelper.#splitByNegative(available);
    const pos = arm(positive, max - zeroValue);
    const neg = arm(negative, zeroValue - min, true);
    return { posGradient: pos.gradient, negGradient: neg.gradient, posSize: pos.size, negSize: neg.size };
  }

  // Stops past 100%: a no-op for proportional, clips stacked's absolute widths.
  static #buildGradientStops(
    available: EntityHelper[],
    curColor: string,
    offset: number,
    widthOf: (helper: EntityHelper) => number,
  ): string[] {
    const shadeTotal = available.filter((helper) => !helper.isMain).length;
    let shadeIndex = 0;
    const gradientStops: string[] = [];
    let currentPosition = offset;

    for (const helper of available) {
      if (currentPosition >= 100) break;
      const color = EntityCollectionHelper.#entityColor(helper, shadeIndex, shadeTotal, curColor);
      if (!helper.isMain) shadeIndex++;
      const end = Math.min(100, currentPosition + widthOf(helper));

      gradientStops.push(`${color} ${currentPosition.toFixed(2)}%`, `${color} ${end.toFixed(2)}%`);
      currentPosition = end;
    }

    return gradientStops;
  }

  // .inner is 100% wide, shifted by translate: only its last progressRatio
  // shows.
  static #revealOffset(progressRatio: number): number {
    return (1 - progressRatio) * 100;
  }

  // 'proportional' (legacy `additions`): shares of the combined total.
  static #proportionalGradient(
    available: EntityHelper[],
    curColor: string,
    progressRatio: number,
    _range: number,
    reversed = false,
  ): string | null {
    const total = EntityCollectionHelper.#magnitudeSum(available);
    if (total === 0) return null;

    const gradientStops = EntityCollectionHelper.#buildGradientStops(
      available,
      curColor,
      EntityCollectionHelper.#revealOffset(progressRatio),
      (helper) => (EntityCollectionHelper.#magnitude(helper) / total) * 100 * progressRatio,
    );

    return `linear-gradient(${ThemeManager.gradientDirection(reversed)}, ${gradientStops.join(', ')})`;
  }

  // 'stacked': each entity's own width on the min/max scale; past 100% is
  // clipped, never shrunk to fit.
  static #stackedGradient(
    available: EntityHelper[],
    curColor: string,
    progressRatio: number,
    range: number,
    reversed = false,
  ): string | null {
    if (!range) return null;

    const gradientStops = EntityCollectionHelper.#buildGradientStops(
      available,
      curColor,
      EntityCollectionHelper.#revealOffset(progressRatio),
      (helper) => (EntityCollectionHelper.#magnitude(helper) / range) * 100,
    );

    return gradientStops.length
      ? `linear-gradient(${ThemeManager.gradientDirection(reversed)}, ${gradientStops.join(', ')})`
      : null;
  }

  // bar_stack's entities, the main one included.
  configure(config: Config) {
    // CF5 - issue (major) resolved - cleared, or each setConfig re-adds all.
    this.#entities = [];
    if (!hasBarStack(config)) return;
    const { mode, entities } = config.bar_stack;
    this.mode = mode;
    const addMain = () =>
      this.#addEntity(assertDefined(config.entity, 'bar_stack main entity requires config.entity'), {
        attribute: config.attribute ?? null,
        isMain: true,
      });
    const addOne = ({ entity, attribute, color, subtract }: (typeof entities)[number]) =>
      this.#addEntity(entity, { attribute, color, subtract });
    // Main first, then the list; without center_zero, `subtract` has no arm
    // to go to, so those entities come before the main one as a tell.
    if (!config.centerZero.enabled) {
      entities.filter((e) => e.subtract).forEach(addOne);
      addMain();
      entities.filter((e) => !e.subtract).forEach(addOne);
    } else {
      addMain();
      entities.forEach(addOne);
    }
  }

  // Two opposing arms (center_zero) make a magnitude sum meaningless: the
  // algebraic total, as 'net' always uses.
  value(isCenterZero: boolean): number {
    const available = this.#available();
    if (this.#mode !== 'net' && !isCenterZero) return EntityCollectionHelper.#magnitudeSum(available);
    const { positive, negative } = EntityCollectionHelper.#splitByNegative(available);
    return EntityCollectionHelper.#magnitudeSum(positive) - EntityCollectionHelper.#magnitudeSum(negative);
  }
}

export { EntityCollectionHelper };
