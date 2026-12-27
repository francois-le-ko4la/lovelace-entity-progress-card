import { HA_CONTEXT, EDITOR_FIELD_NS } from '../../../utils/parameters.js';
import type { HassProviderSingleton } from '../../../utils/hass-provider.js';
import type { LovelaceConfig, FieldDef } from '../../../utils/types.js';
import { type BaseConfigHelper, hasDeprecatedOptions } from '../../../card/config/config-helpers.js';
import { OPTIONS_WITHOUT_EFFECT, droppedBarEffects } from '../../../card/config/schema.js';
import type { EditorDOMHelper } from '../../form/dom-helper.js';
import type { EditorFieldElement } from '../../form/field-builder/field-element.js';
import { BUG_ICON_PATH, issueReport, copyText } from '../../data/issue-report.js';
import { CLEANUP_BUTTON_LABELS, cleanupButtonKey } from '../../../card/diagnostics/doctor.js';
import { dropBarEffects, isInert, migrateDeprecatedConfig } from '../../data/config-flow.js';
import { buildIconButton } from '../list-editors/buttons.js';
import { fire } from '../fire.js';

type HeaderDeps = {
  host: HTMLElement;
  shadow: ShadowRoot;
  dom: EditorDOMHelper;
  hassProvider: HassProviderSingleton;
  configHelper: () => BaseConfigHelper;
  lastConfig: () => LovelaceConfig;
  offersIssueReport: boolean;
  parksInertOptions: boolean;
};

// What Home Assistant holds, not the form's state: the YAML the user has.
const copyIssueReport = ({ host, shadow, hassProvider, lastConfig }: HeaderDeps): void => {
  const texts = hassProvider.localizeGroup(EDITOR_FIELD_NS);
  const notify = (message: string) => fire(host, HA_CONTEXT.events.notification, { message });
  const notifyFailed = () => notify(texts?.issue_report_failed ?? 'Could not copy to clipboard');
  // In the chain: building the report may throw too.
  Promise.resolve()
    .then(() => copyText(issueReport(lastConfig(), host), shadow))
    .then((copied) => (copied ? notify(texts?.issue_report_copied ?? 'Copied to clipboard') : notifyFailed()))
    .catch((error: unknown) => {
      console.error('[Entity Progress Card] Issue report failed:', error);
      notifyFailed();
    });
};

const buildMigrateButton = (deps: HeaderDeps): HTMLElement => {
  const { dom, hassProvider, configHelper, parksInertOptions } = deps;
  // The field is a plain wrapper: ha-button's own Lit `value` would drop a
  // setter defined on it when the element upgrades after creation.
  const wrapper = document.createElement('span') as unknown as EditorFieldElement;
  const button = document.createElement('ha-button');
  const fieldName = '_migrate_config';
  wrapper.id = fieldName;
  wrapper.className = 'cleanup-button';
  wrapper.append(button);
  button.addEventListener('click', () => fire(wrapper, HA_CONTEXT.events.valueChanged, { value: true }));
  // The dom helper writes resolveVirtual's label key here on every pass; no
  // getter, so its equality check never skips a relabel.
  // eslint-disable-next-line accessor-pairs -- write-only on purpose
  Object.defineProperty(wrapper, 'value', {
    set: (key: keyof typeof CLEANUP_BUTTON_LABELS) => {
      button.textContent = hassProvider.localizeGroup(EDITOR_FIELD_NS)?.[key] ?? CLEANUP_BUTTON_LABELS[key];
    },
  });

  const keyOf = (config: LovelaceConfig) =>
    cleanupButtonKey(
      hasDeprecatedOptions(config, (configHelper().constructor as typeof BaseConfigHelper)._deprecationScope),
      // Options without effect leave with the click's own write; not on a
      // Multi, whose rows decide.
      parksInertOptions &&
        (OPTIONS_WITHOUT_EFFECT.some((option) => isInert(config, option)) || droppedBarEffects(config).length > 0),
    );
  const field = {
    name: fieldName,
    virtual: true,
    showIf: (config: LovelaceConfig) => keyOf(config) !== null,
    resolveVirtual: keyOf,
    onVirtualChange: (_value: unknown, config: LovelaceConfig) => {
      const migrated = migrateDeprecatedConfig(config, configHelper());
      return parksInertOptions ? dropBarEffects(migrated) : migrated;
    },
  } as unknown as FieldDef;
  dom.registerField(fieldName, wrapper, field);
  return wrapper;
};

const buildEditorHeader = (deps: HeaderDeps): HTMLElement => {
  const header = document.createElement('div');
  header.className = 'editor-header';
  if (deps.offersIssueReport) {
    const label = deps.hassProvider.localizeGroup(EDITOR_FIELD_NS)?.issue_report ?? 'Copy to clipboard';
    header.appendChild(buildIconButton(BUG_ICON_PATH, label, () => copyIssueReport(deps)));
  }
  header.appendChild(buildMigrateButton(deps));
  return header;
};

export { buildEditorHeader };
