// The message drawn in place of the card: Tile's hui-warning for its entity,
// hui-card's hui-error-card for a config; HABase decides when.

import { CARD, HA_CONTEXT, SEV } from '../../utils/parameters.js';
import { HassProviderSingleton, type HomeAssistant } from '../../utils/hass-provider.js';
import type { ConfigMessage } from '../../utils/types.js';

type Message = ConfigMessage & { tag?: string; preview?: boolean };
type GridOptions = Record<string, unknown>;
type ErrorCard = Element & {
  hass?: unknown;
  preview?: boolean;
  setConfig?: (config: object) => void;
  getGridOptions?: () => GridOptions;
};

// ha-alert while neither HA element is loaded (lazy since HA 2026.7).
const messageTag = (msg: Message): string => {
  const tag = msg.tag ?? HA_CONTEXT.elements.errorCard;
  return customElements.get(tag) ? tag : HA_CONTEXT.elements.alert;
};

class CardMessage {
  readonly #shadow: () => ShadowRoot;
  readonly #hass: () => HomeAssistant | null;
  readonly #isPreview: () => boolean;
  #last: Message | null = null;

  constructor(deps: { shadow: () => ShadowRoot; hass: () => HomeAssistant | null; isPreview: () => boolean }) {
    this.#shadow = deps.shadow;
    this.#hass = deps.hass;
    this.#isPreview = deps.isPreview;
  }

  // As hui-card: a config error takes hui-error-card's own size.
  get gridOptions(): GridOptions | null {
    const shown = this.#shadow().firstElementChild as ErrorCard | null;
    return shown?.localName === HA_CONTEXT.elements.errorCard ? (shown.getGridOptions?.() ?? null) : null;
  }

  // As Tile (createEntityNotFoundWarning): "starting" while HA loads.
  entityNotFound(): Message {
    const hass = this.#hass();
    const isStarting = hass?.config.state === HA_CONTEXT.notRunning;
    const starting = isStarting ? hass?.localize?.(HA_CONTEXT.localizeKeys.starting) : null;
    const content = starting || HassProviderSingleton.getInstance().getMessage(CARD.config.entityNotFoundCode);
    return { content, sev: SEV.warning, tag: HA_CONTEXT.elements.warning };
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
    const tag = messageTag(msg);
    const shown = this.#shadow().firstElementChild;
    const last = this.#last;
    const preview = this.#isPreview();
    const same = last?.content === msg.content && last.sev === msg.sev && last.preview === preview;
    if (shown?.localName === tag && same) return;
    this.#last = { ...msg, preview };

    let element = shown;
    if (element?.localName !== tag) {
      element = document.createElement(tag);
      this.#shadow().replaceChildren(element);
    }

    const card = element as ErrorCard;
    if (tag === HA_CONTEXT.elements.alert) element.setAttribute('alert-type', msg.sev);
    // hui-warning/hui-error-card < 2026.7 hide the text from non-admins.
    else card.hass = this.#hass();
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
