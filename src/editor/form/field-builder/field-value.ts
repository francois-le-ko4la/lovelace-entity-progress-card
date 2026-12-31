import { is, mapOf } from '../../../utils/common-checks.js';
import type { LovelaceConfig, Config, FieldDef } from '../../../utils/types.js';

// What an unset field hands its element: an empty string, except where the
// element reads its default from a nullish value (ha-color-picker's `??`).
const EMPTY_IS_UNDEFINED = new Set(['toggle', 'number', 'decimal', 'color_state_default']);

// A half-typed text or row must not vanish, and a list is written back whole:
// negotiating drops the invalid rows.
const READS_RAW = new Set(['template', 'action', 'custom_theme_editor', 'multi_row_editor', 'bar_stack_editor']);

// A dot-path field name ('watermark.low') addresses a nested config key.
function splitFieldName(name: string): { parentKey: string; childKey: string | null } {
  const [parentKey, childKey] = name.includes('.') ? name.split('.') : [name, null];
  return { parentKey, childKey };
}

function resolveValue(def: FieldDef, rawConfig: LovelaceConfig, negotiated: Config | null = null): unknown {
  const empty = EMPTY_IS_UNDEFINED.has(def.type as string) ? undefined : '';
  if (!rawConfig) return empty;

  // Virtual fields derive their value from raw config (explicit user state).
  if (def.virtual && def.resolveVirtual) return def.resolveVirtual(rawConfig);

  // The old `additions` is a stack only once negotiated.
  const isOldStack = def.type === 'bar_stack_editor' && rawConfig.bar_stack === undefined;
  // Entity too: a feature's negotiated one may be its tile's.
  const readsRaw = def.name === 'entity' || (READS_RAW.has(def.type as string) && !isOldStack);
  const config = negotiated && !readsRaw ? negotiated : rawConfig;

  const { parentKey, childKey } = splitFieldName(def.name);
  const key = def.target ?? def.name;
  let fallback: unknown = empty;
  if (def.default !== undefined) fallback = is.func(def.default) ? def.default(config) : def.default;

  const val = childKey !== null ? mapOf(config[parentKey])[childKey] : config[key];
  return val !== undefined ? val : fallback;
}

export { resolveValue, splitFieldName };
