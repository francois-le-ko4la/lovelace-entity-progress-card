// Every error the card meets in Home Assistant, at the YAML key at fault, for
// the issue report alone: never audit() nor the cleanup button, since only the
// user can fix these. The schema's own errors are notesByPath's.

import { is } from '../../utils/common-checks.js';
import { SEV } from '../../utils/parameters.js';
import { HassProviderSingleton } from '../../utils/hass-provider.js';
import type { Config, LovelaceConfig } from '../../utils/types.js';
import { BaseConfigHelper } from '../config/config-helpers.js';
import { addRowNotes, helperOfType, presentPathOf, rowsOf, type AddNote } from './card-audit.js';
import { errorNote, templateNote } from './error-notes.js';

type Node = Record<string, unknown>;
type JinjaFailure = { field: string; message: string };
type KeyNote = { key: string; note: string };

const MISSING_ATTRIBUTE = 'not on the entity right now';

// `written`: the level as the user wrote it, an old shape included.
const environmentNotes = (written: Node, migrated: Node): KeyNote[] => {
  return BaseConfigHelper.environmentIssuesOf(migrated as Config).map(({ path, errorCode, severity }) => {
    const segments = path.split('.');
    const present = presentPathOf(written, segments);
    const unwritten = present.length === segments.length ? null : path;
    const isError = severity !== SEV.warning;
    const note = errorCode === null ? MISSING_ATTRIBUTE : errorNote({ code: errorCode, isError, unwritten });
    return { key: present.join('.'), note };
  });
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
