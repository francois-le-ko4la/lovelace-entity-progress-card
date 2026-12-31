import { suffixedName } from '../../../utils/parameters.js';
import { is } from '../../../utils/common-checks.js';
import { MULTI_ROW_EDITOR_STYLE } from '../../../utils/styles/editor.js';
import { defineElement } from '../../../utils/register.js';
import { asRow } from '../../../card/config/multi-rows.js';
import { ListEditorBase, EDIT_ROW_EVENT } from './base.js';
import { fire } from '../fire.js';
import { buildIconButton, buildDeleteButton, EDIT_ICON_PATH } from './buttons.js';

// A row without its entity still holds what was written on it: only an empty
// one goes.
const hasContent = (item: Record<string, unknown>): boolean =>
  Object.values(item).some((value) => !is.nullishOrEmptyString(value));

/**
 * The Multi aggregators' `entities` list, one row per entity. Deliberately a
 * short field set: a row IS a whole card (see multi.ts), the rest is shared
 * defaults at the aggregator's top level.
 *
 * @extends ListEditorBase
 */
class EntityProgressMultiRowEditor extends ListEditorBase {
  static ELEMENT_NAME = suffixedName('entity-progress-multi-row-editor');
  override _addLabel = 'Add entity';
  override _asItem = asRow;
  override _isFilled = hasContent;
  _styleText = MULTI_ROW_EDITOR_STYLE;
  _rowClass = 'row-card';

  // The entity stays inline: a new row has no title to show behind a pencil.
  // The rest is edited in the sub-editor the host opens.
  _buildRow(item: Record<string, unknown>, index: number): Node[] {
    const main = document.createElement('div');
    main.className = 'row-main';
    main.appendChild(this._entityField(item, index));
    return [
      main,
      buildIconButton(EDIT_ICON_PATH, 'Edit', () => this.#requestEdit(index)),
      buildDeleteButton(() => this._deleteRow(index)),
    ];
  }

  // The host swaps the whole form: swapping in place would leave its panels
  // stacked under the row's.
  #requestEdit(index: number) {
    fire(this, EDIT_ROW_EVENT, { index });
  }
}

defineElement(EntityProgressMultiRowEditor.ELEMENT_NAME, EntityProgressMultiRowEditor);

export { EntityProgressMultiRowEditor };
