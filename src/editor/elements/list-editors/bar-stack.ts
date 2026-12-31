import { suffixedName } from '../../../utils/parameters.js';
import { BAR_STACK_EDITOR_STYLE } from '../../../utils/styles/editor.js';
import { defineElement } from '../../../utils/register.js';
import { asRow } from '../../../card/config/multi-rows.js';
import { ListEditorBase, type HaSelectorElement } from './base.js';

// One bar_stack.entities row; may be partially empty while being filled in.
type BarStackRow = { entity?: string; attribute?: string; color?: string; subtract?: boolean };

/**
 * ListEditorBase for `bar_stack.entities`: extra entities aggregated into the
 * bar alongside the card's main entity.
 *
 * @extends ListEditorBase
 */
class EntityProgressBarStackEditor extends ListEditorBase {
  static ELEMENT_NAME = suffixedName('entity-progress-bar-stack-editor');
  override _addLabel = 'Add entity';
  override _asItem = asRow;
  _styleText = BAR_STACK_EDITOR_STYLE;

  #attributeField(item: BarStackRow, index: number): HaSelectorElement {
    return this._buildSelectorField({
      selector: { attribute: { entity_id: item.entity ?? '' } },
      value: item.attribute ?? '',
      required: false,
      fullWidth: true,
      onChange: (value) => this._updateItem(index, { attribute: value || undefined }),
    });
  }

  // Only acts in 'net' and 'stacked'/'proportional' + center_zero; always shown
  // so the row need not know its sibling fields.
  #subtractField(item: BarStackRow, index: number): HaSelectorElement {
    return this._buildSelectorField({
      selector: { boolean: {} },
      label: 'Subtract / negative side',
      fullWidth: true,
      value: item.subtract ?? false,
      onChange: (value) => this._updateItem(index, { subtract: value || undefined }),
    });
  }

  _rowClass = 'row-card';

  _buildRow(item: Record<string, unknown>, index: number): Node[] {
    return [
      this._buildRowHeader('row-header', 'row-title', `#${index + 1}`, index),
      this._entityField(item, index),
      // Nothing to pick an attribute on until an entity is chosen.
      ...(item.entity ? [this.#attributeField(item, index)] : []),
      this._colorField(index, 'color', 'Color', item.color),
      this.#subtractField(item, index),
    ];
  }
}

defineElement(EntityProgressBarStackEditor.ELEMENT_NAME, EntityProgressBarStackEditor);

export { EntityProgressBarStackEditor };
