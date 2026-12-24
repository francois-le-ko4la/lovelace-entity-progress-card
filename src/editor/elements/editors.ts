/*
 * The concrete per-card-type editor classes: pairs each ConfigHelper with the
 * field set EditorFactory builds for it.
 */

import { textOf } from '../../utils/common-checks.js';
import {
  CardConfigHelper,
  BadgeConfigHelper,
  TemplateConfigHelper,
  BadgeTemplateConfigHelper,
  FeatureConfigHelper,
  MultiCardConfigHelper,
  MultiFeatureConfigHelper,
  MultiRowConfigHelper,
  MultiFeatureRowConfigHelper,
} from '../../card/config/config-helpers.js';
import { HA_CONTEXT } from '../../utils/parameters.js';
import { EditorBase } from './base.js';
import { MULTI_CARD_ROW_EDITOR_NAME, MULTI_FEATURE_ROW_EDITOR_NAME, EDIT_ROW_EVENT } from './list-editors/base.js';
import { buildIconButton, BACK_ICON_PATH } from './list-editors/buttons.js';
import { cascade, sharedOf, rowsOf, isRowOption } from '../data/multi-cascade.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { defineElement } from '../../utils/register.js';
import { EditorFactory } from '../factory.js';

class EntityProgressCardEditor extends EditorBase {
  override _configHelper = new CardConfigHelper();
  static override _fields = EditorFactory.build({ template: false, badge: false });
}

class EntityProgressBadgeEditor extends EditorBase {
  override _configHelper = new BadgeConfigHelper();
  static override _fields = EditorFactory.build({ template: false, badge: true });
}

class EntityProgressTemplateEditor extends EditorBase {
  override _configHelper = new TemplateConfigHelper();
  static override _fields = EditorFactory.build({ template: true, badge: false });
}

class EntityProgressBadgeTemplateEditor extends EditorBase {
  override _configHelper = new BadgeTemplateConfigHelper();
  static override _fields = EditorFactory.build({ template: true, badge: true });
}

class EntityProgressFeatureEditor extends EditorBase {
  override _configHelper = new FeatureConfigHelper();
  static override _fields = EditorFactory.buildFeature();
}

type SubEditorElement = HTMLElement & {
  hass?: HomeAssistant | null;
  setConfig?: (config: LovelaceConfig) => void;
};

/**
 * Hosts the row list and, when a row is opened, its editor in place of its own
 * form (swapped here: the list is only one field of this form).
 *
 * @extends EditorBase
 */
class MultiEditorBase extends EditorBase {
  // Per-subclass like multi.ts's _forcedHide: Feature and Card rows differ
  // in schema.
  static _rowEditorTag: string = MULTI_CARD_ROW_EDITOR_NAME;
  #open: { sub: SubEditorElement; back: HTMLElement } | null = null;
  // Rows decide where a value belongs, so row changes settle the shared level
  // like edits do; parks nothing, a partial config can't tell where options
  // work.
  static override _parksInertOptions = false;

  override _settle(config: LovelaceConfig): LovelaceConfig {
    return cascade(config);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener(EDIT_ROW_EVENT, this.#onEditRow as EventListener);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener(EDIT_ROW_EVENT, this.#onEditRow as EventListener);
  }

  #onEditRow = (event: Event) => {
    event.stopPropagation();
    this.#openRow(((event as CustomEvent).detail as { index: number }).index);
  };

  #openRow(index: number) {
    const config = this._rawConfig;
    const shared = sharedOf(config);
    const row = rowsOf(config)[index];
    if (!row) return;

    const tag = (this.constructor as typeof MultiEditorBase)._rowEditorTag;
    const sub = document.createElement(tag) as SubEditorElement;
    sub.hass = this.hass as HomeAssistant;
    // The effective config, not the overrides: shows what the row renders.
    sub.setConfig?.({ ...shared, ...row } as unknown as LovelaceConfig);
    // Composed config-changed would reach HA, which reads one row as the card.
    sub.addEventListener(HA_CONTEXT.events.configChanged, (e: Event) => {
      e.stopPropagation();
      this.#writeRow(index, (e as CustomEvent).detail.config as LovelaceConfig);
    });

    const back = document.createElement('div');
    back.className = 'back-bar';
    const title = document.createElement('span');
    title.className = 'back-title';
    title.textContent = textOf(row.entity ?? `#${index + 1}`);
    back.append(
      buildIconButton(BACK_ICON_PATH, 'Back', () => this.#closeRow()),
      title,
    );

    const form = this._formEl;
    if (form) form.style.display = 'none';
    this.#open = { sub, back };
    this.shadowRoot?.append(back, sub);
  }

  #closeRow() {
    this.#open?.sub.remove();
    this.#open?.back.remove();
    this.#open = null;
    const form = this._formEl;
    if (form) form.style.display = '';
  }

  #writeRow(index: number, rowConfig: LovelaceConfig) {
    const config = this._rawConfig;
    const rows = rowsOf(config);
    rows[index] = Object.fromEntries(Object.entries(rowConfig).filter(([key]) => isRowOption(key) || key === 'entity'));
    const next = cascade({ ...config, entities: rows } as unknown as LovelaceConfig);
    this._replaceConfig(next);

    // HA's setConfig round trip never reaches a sub-editor whose event is
    // caught here: feed the row back so fields (and cascade moves) refresh.
    const written = rowsOf(next)[index];
    if (written) this.#open?.sub.setConfig?.({ ...sharedOf(next), ...written } as unknown as LovelaceConfig);
  }
}

class EntityProgressMultiCardEditor extends MultiEditorBase {
  override _configHelper = new MultiCardConfigHelper();
  static override _fields = EditorFactory.buildMulti(false);
}

class EntityProgressMultiFeatureEditor extends MultiEditorBase {
  static override _rowEditorTag = MULTI_FEATURE_ROW_EDITOR_NAME;
  override _configHelper = new MultiFeatureConfigHelper();
  static override _fields = EditorFactory.buildMulti(true);
}

/**
 * One Multi row, edited on its own behind the list's pencil. A plain
 * EditorBase like every other editor here - the row IS a card, so nothing
 * about it needs a second mechanism. Defined by hand rather than through
 * RegistrationHelper: HA never asks for it, its own list does.
 */
class EntityProgressMultiCardRowEditor extends EditorBase {
  static override _offersIssueReport = false;
  override _configHelper = new MultiRowConfigHelper();
  static override _fields = EditorFactory.buildMultiRow(false);
}

class EntityProgressMultiFeatureRowEditor extends EditorBase {
  static override _offersIssueReport = false;
  override _configHelper = new MultiFeatureRowConfigHelper();
  static override _fields = EditorFactory.buildMultiRow(true);
}

defineElement(MULTI_CARD_ROW_EDITOR_NAME, EntityProgressMultiCardRowEditor);
defineElement(MULTI_FEATURE_ROW_EDITOR_NAME, EntityProgressMultiFeatureRowEditor);

export { EntityProgressCardEditor };
export { EntityProgressBadgeEditor };
export { EntityProgressTemplateEditor };
export { EntityProgressBadgeTemplateEditor };
export { EntityProgressFeatureEditor };
export { EntityProgressMultiCardEditor };
export { EntityProgressMultiFeatureEditor };
