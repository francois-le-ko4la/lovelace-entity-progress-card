/*
 * Shared "phantom brand" types: zero-shape markers that make TypeScript reject
 * one bag of options in the slot of another (argument-order swaps), without
 * forcing a full interface onto a genuinely dynamic runtime shape. Same pattern
 * as `EntityState` in hass-provider.ts, whose per-domain `attributes` vary too
 * much to model. Their values are `unknown`: checked before use.
 */

// Type-only, erased at compile time - the one exception to utils/ never
// importing from card/.
import type { Infer, YamlSchemaFactory } from '../card/config/schema.js';

declare const lovelaceConfigBrand: unique symbol;
// The config exactly as Lovelace hands it over - setConfig()'s own argument,
// before YamlSchemaFactory validation: may still hold deprecated shapes, and
// in the editor is merged with `_`-prefixed ephemeral UI state that never
// gets sent back to HA. Distinct from `Config` below so the two pipeline
// stages can't be swapped positionally. Hand-written YAML: every value is to be
// checked before use.
type LovelaceConfig = { readonly [lovelaceConfigBrand]: true } & Record<string, unknown>;

declare const configBrand: unique symbol;
// Negotiated config, derived from YamlSchemaFactory - see development.md's
// Configuration validation section for why intersection, not union.
type Config = { readonly [configBrand]: true } & Partial<
  Infer<typeof YamlSchemaFactory.card> &
    Infer<typeof YamlSchemaFactory.badge> &
    Infer<typeof YamlSchemaFactory.template> &
    Infer<typeof YamlSchemaFactory.badgeTemplate> &
    Infer<typeof YamlSchemaFactory.feature>
> & {
    // center_zero, whichever way it was written (BaseConfigHelper).
    centerZero: { enabled: boolean; zeroValue: number; growthPercent: boolean };
  };

declare const fieldDefBrand: unique symbol;
// An editor field definition (EditorFactory's field-tree nodes) - distinct
// from Config/LovelaceConfig so none of the three can be swapped positionally,
// e.g. in EditorDOMHelper#_updateField(name, def, config, ...).
type FieldDef = {
  readonly [fieldDefBrand]: true;
  name: string;
  // A function where the type follows the config (bar_orientation).
  type: string | ((config: LovelaceConfig) => unknown);
  // The config key written, when it is not the name.
  target?: string;
  width?: string;
  default?: unknown;
  invert?: boolean;
  required?: boolean;
  isInGroup?: string;
  noLabel?: boolean;
  labelKey?: string;
  helper?: boolean;
  helperKey?: string;
  selectorOf?: string;
  items?: string[];
  context?: Record<string, string>;
  modes?: (config: LovelaceConfig) => string[];
  placeholder?: (config: LovelaceConfig, negotiated: Config | null) => unknown;
  showIf?: (config: LovelaceConfig, negotiated: Config | null) => boolean;
  // No value of its own in the config: read and written by these two.
  virtual?: boolean;
  resolveVirtual?: (config: LovelaceConfig) => unknown;
  onVirtualChange?: (value: unknown, config: LovelaceConfig) => LovelaceConfig | null;
  onChange?: (value: unknown, config: LovelaceConfig) => LovelaceConfig;
  onClear?: (config: LovelaceConfig) => LovelaceConfig;
  // A value it refuses is not written: half typed (the 1 of 12), out of range.
  accepts?: (value: unknown) => boolean;
};

// title: the message card's own title, HA's generic one when absent.
type ConfigMessage = { content: string; sev: string; title?: string | undefined; isEntityMissing?: boolean };

export type { LovelaceConfig, Config, FieldDef, ConfigMessage };
