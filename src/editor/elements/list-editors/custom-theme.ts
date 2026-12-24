import { suffixedName } from '../../../utils/parameters.js';
import { CUSTOM_THEME_EDITOR_STYLE } from '../../../utils/styles/editor.js';
import { is } from '../../../utils/common-checks.js';
import { defineElement } from '../../../utils/register.js';
import { ListEditorBase, type HaSelectorElement } from './base.js';

// One custom_theme zone; may be partially filled while editing.
type CustomThemeZone = {
  min?: number;
  max?: number;
  color?: string;
  icon_color?: string;
  bar_color?: string;
  icon?: string;
};

const isZoneFilled = (item: Record<string, unknown>): boolean =>
  is.number(item.min) || is.number(item.max) || Boolean(item.color || item.icon_color || item.bar_color || item.icon);

/**
 * Editable list of custom_theme zones, each a contiguous
 * { min, max, color?, icon_color?, bar_color?, icon? } range.
 *
 * @extends ListEditorBase
 */
class EntityProgressCustomThemeEditor extends ListEditorBase {
  static ELEMENT_NAME = suffixedName('entity-progress-custom-theme-editor');
  override _addLabel = 'Add zone';
  _styleText = CUSTOM_THEME_EDITOR_STYLE;
  override _isFilled = isZoneFilled;

  #numberField(item: CustomThemeZone, index: number, key: 'min' | 'max'): HaSelectorElement {
    return this._buildSelectorField({
      selector: { number: {} },
      label: key === 'min' ? 'Min' : 'Max',
      value: is.number(item[key]) ? item[key] : undefined,
      onChange: (value) => this._updateItem(index, { [key]: is.number(value) ? value : undefined }),
    });
  }

  #iconField(item: CustomThemeZone, index: number): HaSelectorElement {
    return this._buildSelectorField({
      selector: { icon: { icon_set: ['mdi'] } },
      label: 'Icon',
      fullWidth: true,
      value: item.icon ?? '',
      onChange: (value) => this._updateItem(index, { icon: (value as string) || undefined }),
    });
  }

  _rowClass = 'zone';

  _buildRow(item: Record<string, unknown>, index: number): Node[] {
    const numbers = document.createElement('div');
    numbers.className = 'numbers-row';
    numbers.append(this.#numberField(item, index, 'min'), this.#numberField(item, index, 'max'));

    return [
      this._buildRowHeader('zone-header', 'zone-title', `Zone ${index + 1}`, index),
      numbers,
      this.#iconField(item, index),
      this._colorField(index, 'color', 'Icon & bar color', item.color),
      this._colorField(index, 'icon_color', 'Icon color', item.icon_color),
      this._colorField(index, 'bar_color', 'Bar color', item.bar_color),
    ];
  }
}

defineElement(EntityProgressCustomThemeEditor.ELEMENT_NAME, EntityProgressCustomThemeEditor);

export { EntityProgressCustomThemeEditor };
