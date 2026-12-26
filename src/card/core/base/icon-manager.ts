import { CARD, HA_CONTEXT } from '../../../utils/parameters.js';
import { is } from '../../../utils/common-checks.js';
import { type HomeAssistant, type EntityState } from '../../../utils/hass-provider.js';
import { type LoggerInstance } from '../../../utils/log.js';
import { type CardDom } from '../../dom/dom-keys.js';

type StateIcon = HTMLElement & { hass: HomeAssistant | null; stateObj: unknown };
// Either a plain <img> (entity_picture) or a <ha-state-icon> (hass/stateObj).
type IconElement = HTMLImageElement | StateIcon;

type IconManagerDeps = {
  dom: () => CardDom;
  hass: () => HomeAssistant | null;
  isConnected: () => boolean;
  log: () => LoggerInstance | null;
  awaitHass: (ready: ((hass: HomeAssistant) => boolean) | null) => void;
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
  show(stateObj: EntityState | null, icon: string | null) {
    this.#deps.awaitHass(null);
    const picture = is.nonEmptyString(icon) ? '' : this.#pictureUrl(stateObj);
    this.#deps.log()?.debug('📎 IconManager.show():', { stateObj, icon, picture });
    const container = this.#deps.dom().get(CARD.htmlStructure.elements.icon.class);
    // Absent by design under a static hide: [icon] (StructureOptions.hideIcon).
    if (!container) return;
    const hasPicture = is.nonEmptyString(picture);
    const shapeKey = CARD.htmlStructure.elements.shape.class;
    this.#deps.dom().toggleClass(shapeKey, CARD.style.dynamic.hasPicture, hasPicture);
    if (hasPicture) {
      // Tile's own attribute: a picture's corners depend on the domain.
      this.#deps.dom().setAttribute(shapeKey, 'data-domain', stateObj?.entity_id.split('.')[0] ?? '');
      this.#showPicture(container, stateObj, picture);
      return;
    }
    const stateObjIcon = this.#stateObjFor(stateObj, icon);
    if (stateObjIcon) this.#showState(container, stateObjIcon);
  }

  // hassUrl signs what Home Assistant protects (the integrations' logos). It
  // throws on a malformed address.
  static #signed(hass: HomeAssistant | null, picture: string): string {
    try {
      return hass?.hassUrl?.(picture) ?? picture;
    } catch {
      return picture;
    }
  }

  // Tile's getTileImageUrl. '' until Home Assistant has its token: the icon
  // meanwhile, since the token comes with no change of the entity.
  #pictureUrl(stateObj: EntityState | null): string {
    const { entityPicture, entityPictureLocal } = HA_CONTEXT.attributes;
    const picture = stateObj?.attributes?.[entityPictureLocal] || stateObj?.attributes?.[entityPicture];
    if (!is.nonEmptyString(picture)) return '';
    const url = IconManager.#signed(this.#deps.hass(), picture);
    if (!url) this.#deps.awaitHass((hass) => IconManager.#signed(hass, picture) !== '');
    return url && stateObj?.entity_id.startsWith('camera.') ? `${url}&width=80&height=80` : url;
  }

  #showPicture(container: HTMLElement, stateObj: EntityState | null, src: string) {
    if (this.#icon?.tagName !== 'IMG') {
      this.#icon?.remove();
      const img = document.createElement('img');
      img.className = 'custom-icon-img';
      img.decoding = 'async';
      this.#icon = img;
      container.replaceChildren(img);
    }
    const img = this.#icon as HTMLImageElement;
    if (img.getAttribute('src') !== src) img.src = src;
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
