// What the card finds in Home Assistant, at the YAML key that names it: each
// entity's state, each attribute, and every error. For the issue report alone:
// never audit() nor the cleanup button, since only the user can fix these. The
// schema's own errors are notesByPath's.

import { is, textOf } from '../../utils/common-checks.js';
import { HA_CONTEXT, SEV } from '../../utils/parameters.js';
import { HassProviderSingleton } from '../../utils/hass-provider.js';
import type { Config, LovelaceConfig } from '../../utils/types.js';
import type { EntityState } from '../../utils/hass-provider.js';
import { BaseConfigHelper } from '../config/config-helpers.js';
import { isTimerEntity, percentMappingOf } from '../values/ha-state.js';
import { addRowNotes, helperOfType, presentPathOf, rowsOf, type AddNote } from './card-audit.js';
import { errorNote, templateNote } from './error-notes.js';

type Node = Record<string, unknown>;
type JinjaFailure = { field: string; message: string };
type KeyNote = { key: string; note: string };

const MISSING_ATTRIBUTE = 'not on the entity right now';
// Its own entity gives an icon, a name and a state: percent is a template.
const TEMPLATE = /-template(?:-|$)/;

// The type, never the value: the report is public.
const typeOf = (value: unknown): string => {
  if (is.number(value) || is.strictNumericString(value)) return 'number';
  if (is.numericString(value)) return 'text read as a number';
  if (is.boolean(value)) return 'true/false';
  if (is.array(value)) return 'list';
  return is.plainObject(value) ? 'object' : 'text';
};

const DOWN: readonly unknown[] = [HA_CONTEXT.entity.state.unavailable, HA_CONTEXT.entity.state.unknown];

// What the card reads of an entity given no attribute: its domain's, from the
// table the negotiated config and EntityHelper share, else the state.
const ownReadingOf = (id: string, { state, attributes }: EntityState): string => {
  if (isTimerEntity(id)) return 'timer';
  const automatic = percentMappingOf(id)?.attribute;
  if (!automatic) return typeOf(state);
  const value = attributes?.[automatic];
  return `automatic attribute ${automatic} · ${is.nullish(value) ? MISSING_ATTRIBUTE : typeOf(value)}`;
};

// What is there; what is not is an error, and environmentIssuesOf's.
const readingsOf = (migrated: Node): { path: string; note: string }[] => {
  const provider = HassProviderSingleton.getInstance();
  return BaseConfigHelper.environmentProbesOf(migrated as Config).flatMap((probe) => {
    const id = probe.entity;
    const entity = is.nonEmptyString(id) ? provider.getEntityStateObj(id) : null;
    if (!is.nonEmptyString(id) || !entity) return [];
    const hasAttribute = is.nonEmptyString(probe.attribute);
    const value = is.nonEmptyString(probe.attribute) ? entity.attributes?.[probe.attribute] : null;
    const isForPercent = probe.entityPath !== 'entity' || !TEMPLATE.test(textOf(migrated.type));
    const isRead = !hasAttribute && isForPercent;
    const available = isRead ? `available · ${ownReadingOf(id, entity)}` : 'available';
    return [
      { path: probe.entityPath, note: DOWN.includes(entity.state) ? entity.state : available },
      ...(is.nullish(value) ? [] : [{ path: probe.attributePath, note: `present · ${typeOf(value)}` }]),
    ];
  });
};

// `written`: the level as the user wrote it, an old shape included.
const environmentNotes = (written: Node, migrated: Node): KeyNote[] => {
  const readings = readingsOf(migrated).flatMap(({ path, note }) => {
    const key = presentPathOf(written, path.split('.')).join('.');
    return key ? [{ key, note }] : [];
  });
  const issues = BaseConfigHelper.environmentIssuesOf(migrated as Config).map(({ path, errorCode, severity }) => {
    const segments = path.split('.');
    const present = presentPathOf(written, segments);
    const unwritten = present.length === segments.length ? null : path;
    const isError = severity !== SEV.warning;
    const note = errorCode === null ? MISSING_ATTRIBUTE : errorNote({ code: errorCode, isError, unwritten });
    return { key: present.join('.'), note };
  });
  return [...readings, ...issues];
};

const addKeyErrors = (card: Node, jinjaFailures: JinjaFailure[], add: AddNote) => {
  for (const { field, message } of jinjaFailures)
    add(presentPathOf(card, [...field.split('.'), 'jinja']).join('.'), templateNote(message));
  // No hass, no verdict: every entity would read as missing.
  const helper = helperOfType(card.type);
  if (!helper || !HassProviderSingleton.getInstance().hass) return;
  const migrated: Node = helper._customizeConfig(card as LovelaceConfig);
  if (!is.array(card.entities)) {
    for (const { key, note } of environmentNotes(card, migrated)) add(key, note);
    return;
  }
  const migratedRows = rowsOf(migrated);
  const findings = rowsOf(card).map((row, index) =>
    environmentNotes({ ...card, ...row }, { ...migrated, ...migratedRows[index] }),
  );
  addRowNotes(card.entities, findings, add);
};

export { addKeyErrors };
export type { JinjaFailure };
