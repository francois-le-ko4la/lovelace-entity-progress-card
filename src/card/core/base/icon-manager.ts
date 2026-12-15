import { CARD, HA_CONTEXT } from '../../../utils/parameters.js';
import { is } from '../../../utils/common-checks.js';
import { type HomeAssistant, type EntityState } from '../../../utils/hass-provider.js';
import { type LoggerInstance } from '../../../utils/log.js';
import { type DOMHelper } from '../../dom/dom-helpers.js';

type StateIcon = HTMLElement & { hass: HomeAssistant | null; stateObj: unknown };
// Either a plain <img> (entity_picture) or a <ha-state-icon> (hass/stateObj).
type IconElement = HTMLImageElement | StateIcon;

type IconManagerDeps = {
  dom: () => DOMHelper;
  hass: () => HomeAssistant | null;
  isConnected: () => boolean;
  log: () => LoggerInstance | null;
};

class IconManager {
  readonly #deps: IconManagerDeps;
  #icon: IconElement | null = null;

  constructor(deps: IconManagerDeps) {
    this.#deps = deps;
  }

  reset() {
    this.#icon = null;
  }

  // An icon override wins over entity_picture, as on Tile.
  show(stateObj: EntityState | null, icon: string | null, picture: unknown) {
    this.#deps.log()?.debug('📎 IconManager.show():', { stateObj, icon, picture });
    const container = this.#deps.dom().get(CARD.htmlStructure.elements.icon.class);
    // Absent by design under a static hide: [icon] (StructureOptions.hideIcon).
    if (!container) return;
    if (!is.nonEmptyString(icon) && is.nonEmptyString(picture)) {
      this.#showPicture(container, stateObj, picture);
      return;
    }
    const stateObjIcon = this.#stateObjFor(stateObj, icon);
    if (stateObjIcon) this.#showState(container, stateObjIcon);
  }

  #showPicture(container: HTMLElement, stateObj: EntityState | null, src: string) {
    if (this.#icon?.tagName !== 'IMG') {
      this.#icon?.remove();
      const img = document.createElement('img');
      img.className = 'custom-icon-img';
      img.decoding = 'async';
      this.#icon = img;
      container.replaceChildren(img);
      this.#deps.dom().setStyle(CARD.htmlStructure.card.element, CARD.style.dynamic.iconAndShape.icon.size.var, '36px');
    }
    const img = this.#icon as HTMLImageElement;
    img.src = src;
    img.alt = (stateObj?.attributes?.friendly_name as string) || 'Entity picture';
  }

  #stateObjFor(stateObj: EntityState | null, icon: string | null): unknown {
    if (!stateObj) {
      return this.#deps.isConnected()
        ? {
            entity_id: 'sensor.dummy',
            state: 'unknown',
            attributes: { icon: icon || HA_CONTEXT.icons.helpCircleOutline, friendly_name: 'Unknown Entity' },
          }
        : null;
    }
    return is.nonEmptyString(icon) ? { entity_id: 'sensor.for_picture', state: 'on', attributes: { icon } } : stateObj;
  }

  #showState(container: HTMLElement, stateObjIcon: unknown) {
    if (this.#icon?.tagName === 'IMG') {
      this.#icon.remove();
      this.#icon = null;
    }
    if (!this.#icon) {
      this.#icon = document.createElement('ha-state-icon') as StateIcon;
      container.replaceChildren(this.#icon);
    }
    const stateIcon = this.#icon as StateIcon;
    stateIcon.hass = this.#deps.hass();
    stateIcon.stateObj = stateObjIcon;
  }
}

export { IconManager };
