// The message drawn in place of the card: Tile's hui-warning for its entity,
// hui-card's hui-error-card for a config, hui-badge's hui-error-badge on a
// badge, hui-entity-badge's own for its missing entity; HABase decides when.

import { CARD, HA_CONTEXT, SEV } from '../../utils/parameters.js';
import { HassProviderSingleton, type HomeAssistant } from '../../utils/hass-provider.js';
import type { ConfigMessage } from '../../utils/types.js';

type Message = ConfigMessage & { tag?: string; label?: string | undefined };
type Shown = Message & { preview: boolean; badgeConfig: object | null };
type GridOptions = Record<string, unknown>;
type ErrorCard = Element & {
  hass?: unknown;
  preview?: boolean;
  label?: string | undefined;
  setConfig?: (config: object) => void;
  getGridOptions?: () => GridOptions;
};

// ha-alert while the HA element is not loaded (lazy since HA 2026.7).
const messageTag = (msg: Message, isBadge: boolean): string => {
  const { errorBadge, errorCard } = HA_CONTEXT.elements;
  const tag = msg.tag ?? (isBadge ? errorBadge : errorCard);
  return customElements.get(tag) ? tag : HA_CONTEXT.elements.alert;
};

class CardMessage {
  readonly #shadow: () => ParentNode;
  readonly #hass: () => HomeAssistant | null;
  readonly #isPreview: () => boolean;
  readonly #badgeConfig: () => object | null;
  #last: Shown | null = null;

  // badgeConfig: the user's own config on a badge, null on a card.
  constructor(deps: {
    shadow: () => ParentNode;
    hass: () => HomeAssistant | null;
    isPreview: () => boolean;
    badgeConfig: () => object | null;
  }) {
    this.#shadow = deps.shadow;
    this.#hass = deps.hass;
    this.#isPreview = deps.isPreview;
    this.#badgeConfig = deps.badgeConfig;
  }

  // As hui-card: a config error takes hui-error-card's own size.
  get gridOptions(): GridOptions | null {
    const shown: ErrorCard | null = this.#shadow().firstElementChild;
    if (shown?.localName !== HA_CONTEXT.elements.errorCard) return null;
    // HA asks right after it switches preview: the error card, whose size
    // depends on it, must know first.
    shown.preview = this.#isPreview();
    return shown.getGridOptions?.() ?? null;
  }

  // No entity is missing for good while HA loads, on a badge too, where
  // hui-entity-badge says "not found".
  starting(): Message | null {
    const { startingMessage, shortStartingMessage } = HassProviderSingleton.getInstance();
    const isBadge = this.#badgeConfig() !== null;
    const content = isBadge ? shortStartingMessage : startingMessage;
    const { badge, warning } = HA_CONTEXT.elements;
    return content ? { content, sev: SEV.warning, tag: isBadge ? badge : warning } : null;
  }

  // On a badge, as hui-entity-badge: a red alert named by the entity's id, if
  // any.
  entityNotFound(entityId?: string | null): Message {
    const isBadge = this.#badgeConfig() !== null;
    const content =
      (isBadge && this.#hass()?.localize?.(HA_CONTEXT.localizeKeys.badgeEntityNotFound)) ||
      HassProviderSingleton.getInstance().getMessage(CARD.config.entityNotFoundCode);
    return isBadge
      ? { content, sev: SEV.error, tag: HA_CONTEXT.elements.badge, label: entityId || undefined }
      : { content, sev: SEV.warning, tag: HA_CONTEXT.elements.warning };
  }

  static #fillBadge(badge: ErrorCard & HTMLElement, msg: Message) {
    const icon = document.createElement(HA_CONTEXT.elements.icon);
    icon.slot = 'icon';
    icon.setAttribute('icon', HA_CONTEXT.icons.alertCircle);
    badge.label = msg.label;
    const { error, warning } = CARD.style.color;
    badge.style.setProperty(CARD.style.dynamic.badge.color.var, msg.sev === SEV.warning ? warning : error);
    badge.replaceChildren(icon, msg.content);
  }

  get isShown(): boolean {
    return this.#last !== null;
  }

  // True when a message was shown: the card must be drawn again.
  clear(): boolean {
    const wasShown = this.#last !== null;
    this.#last = null;
    return wasShown;
  }

  show(msg: Message) {
    const badgeConfig = this.#badgeConfig();
    const tag = messageTag(msg, badgeConfig !== null);
    const shown = this.#shadow().firstElementChild;
    const last = this.#last;
    const preview = this.#isPreview();
    const same =
      last?.content === msg.content &&
      last.sev === msg.sev &&
      last.preview === preview &&
      last.badgeConfig === badgeConfig;
    if (shown?.localName === tag && same) return;
    this.#last = { ...msg, preview, badgeConfig };

    let element = shown;
    if (element?.localName !== tag) {
      element = document.createElement(tag);
      this.#shadow().replaceChildren(element);
    }

    const card = element as ErrorCard;
    if (tag === HA_CONTEXT.elements.alert) element.setAttribute('alert-type', msg.sev);
    // hui-warning/hui-error-card < 2026.7 hide the text from non-admins.
    else card.hass = this.#hass();
    if (tag === HA_CONTEXT.elements.badge) {
      CardMessage.#fillBadge(element as HTMLElement, msg);
      return;
    }
    if (tag === HA_CONTEXT.elements.errorBadge) {
      // As hui-badge: the message on the badge, the config in its dialog.
      card.setConfig?.({ type: 'error', error: msg.content, origConfig: badgeConfig });
      return;
    }
    if (tag !== HA_CONTEXT.elements.errorCard) {
      element.textContent = msg.content;
      return;
    }
    // HA's own translated title, the detail shown in edit mode only.
    card.setConfig?.({ type: 'error', severity: msg.sev, error: msg.title, message: msg.content });
    card.preview = preview;
  }
}

export { CardMessage };
export type { Message };
