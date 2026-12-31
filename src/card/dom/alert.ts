// alert_when on the card side: the alert classes, --alert-color and the pill
// the alert takes over with highlight: 'label'. The view resolves, this paints.

import { CARD } from '../../utils/parameters.js';
import { ThemeManager } from '../color/theme-manager.js';
import { offsetInHost } from './offset-in-host.js';
import type { CardDom } from './dom-keys.js';
import type { ResourceManager } from './dom-helpers.js';
import type { StatusLabel } from './status-label.js';
import type { AlertRuns } from '../view/alert-view.js';
import type { ViewCore } from '../view/core.js';

type AlertDeps = {
  view: () => ViewCore;
  dom: () => CardDom;
  toggleClasses: (style: Map<string, boolean>) => void;
  statusLabel: StatusLabel;
  resources: () => ResourceManager | null;
};

const LAYER_ID = 'alertLayer';
const NO_RUNS: AlertRuns = { ping: false, blink: false, pill: false };
const { alertPingRun: PING_RUN, alertBlinkRun: BLINK_RUN } = CARD.style.dynamic;
// Read on ha-card, where a theme or card_mod sets them: the layer sits beside.
const ALERT_VARS = CARD.style.dynamic.alert;
const LAYER_VARS = ['--epb-ping-color', '--epb-ping-spread', '--epb-alert-animation-speed'];
// --epb-ping-spread's defaults, in px.
const CARD_REACH = 12;
const PILL_REACH = 8;

const pillOf = (card: HTMLElement | undefined) =>
  card?.querySelector<HTMLElement>(`.${CARD.htmlStructure.elements.labelContainer.class}`) ?? null;

// Sized from what it copies: the layer is display: none until it runs.
const scalePing = (el: HTMLElement, size: HTMLElement, reach: number, wanted: () => boolean) => {
  const { offsetWidth: width, offsetHeight: height } = size;
  // Hidden (a background tab, a hidden view): keep the last scale.
  if (!width || !height) return;
  const sx = String(1 + (2 * reach) / width);
  const sy = String(1 + (2 * reach) / height);
  const { style, classList } = el;
  const same =
    style.getPropertyValue(ALERT_VARS.pingScaleX.var) === sx &&
    style.getPropertyValue(ALERT_VARS.pingScaleY.var) === sy;
  if (same && classList.contains(PING_RUN)) return;
  style.setProperty(ALERT_VARS.pingScaleX.var, sx);
  style.setProperty(ALERT_VARS.pingScaleY.var, sy);
  // Chrome 92 keeps a keyframe's var() from the animation start: restart.
  classList.remove(PING_RUN);
  requestAnimationFrame(() => classList.toggle(PING_RUN, wanted()));
};

class Alert {
  readonly #deps: AlertDeps;

  constructor(deps: AlertDeps) {
    this.#deps = deps;
  }

  apply() {
    const { alert } = this.#deps.view();
    const active = alert.isActive;
    this.#deps.toggleClasses(
      new Map([
        ['alert-active', active],
        ['alert-background', active && alert.highlight === 'background'],
        ['alert-label', active && alert.highlight === 'label'],
        ['alert-anim-blink', active && alert.animation === 'blink'],
        ['alert-anim-ping', active && alert.animation === 'ping'],
      ]),
    );
    this.#applyLabel(alert);
    this.#runLayer(active ? alert.runs : NO_RUNS);
    // On every push too: Advanced mode's color override reaches the border
    // and background, and leaves with its push.
    this.#deps
      .dom()
      .setOrRemoveStyle(CARD.htmlStructure.card.element, ALERT_VARS.color.var, ThemeManager.adaptColor(alert.color));
  }

  // Advanced mode's own trigger (schema.ts's alert_when.jinja), shared by every
  // variant, unlike above/below (Card-only).
  receiveJinja(content: unknown) {
    const view = this.#deps.view();
    if (!view.alert.hasJinja) return;
    view.jinjaState.setAlertResult(content);
    this.apply();
  }

  #layerCard: HTMLElement | null = null;
  #runs: AlertRuns = NO_RUNS;

  // The card's ping (scaled per axis, for an even reach) and blink (its
  // border) need the card's size, only known here: watched while one runs.
  // The pill's ping runs without the layer, built for the card's two only.
  #runLayer(runs: AlertRuns) {
    const dom = this.#deps.dom();
    const layer = dom.get(CARD.htmlStructure.sections.alertLayer.class);
    const card = dom.get(CARD.htmlStructure.card.element);
    const resources = this.#deps.resources();
    const idle = !(runs.ping || runs.blink || runs.pill);
    const wasIdle = !(this.#runs.ping || this.#runs.blink || this.#runs.pill);
    this.#runs = runs;
    if (idle && wasIdle) return;
    if (!runs.ping) layer?.classList.remove(PING_RUN);
    if (!runs.blink) layer?.classList.remove(BLINK_RUN);
    if (!runs.pill) pillOf(card)?.classList.remove(PING_RUN);
    if (idle || !card || !resources) {
      resources?.remove(LAYER_ID);
      return;
    }
    layer?.style.setProperty(ALERT_VARS.color.var, ThemeManager.adaptColor(this.#deps.view().alert.color) ?? '');
    if (resources.has(LAYER_ID) && this.#layerCard === card) {
      this.#fitLayer(layer, card);
      return;
    }
    resources.remove(LAYER_ID);
    this.#layerCard = card;
    const size = new ResizeObserver(() => this.#fitLayer(layer, card));
    size.observe(card);
    const container = pillOf(card);
    if (container) size.observe(container);
    resources.add(() => size.disconnect(), LAYER_ID);
  }

  #fitLayer(layer: HTMLElement | undefined, card: HTMLElement) {
    const style = getComputedStyle(card);
    const spread = parseFloat(style.getPropertyValue('--epb-ping-spread'));
    const { ping, blink, pill } = this.#runs;
    if (layer && (ping || blink) && card.offsetWidth && card.offsetHeight) {
      for (const name of LAYER_VARS) layer.style.setProperty(name, style.getPropertyValue(name).trim());
      const { offsetWidth: w, offsetHeight: h } = card;
      const { x, y } = offsetInHost(card, (layer.getRootNode() as ShadowRoot).host as HTMLElement);
      // Placed on ha-card itself: the host is inline, it gives inset nothing.
      Object.assign(layer.style, {
        left: `${x}px`,
        top: `${y}px`,
        width: `${w}px`,
        height: `${h}px`,
        borderRadius: style.borderRadius,
        borderWidth: style.borderTopWidth,
      });
      if (ping) scalePing(layer, card, spread || CARD_REACH, () => this.#runs.ping);
      layer.classList.toggle(BLINK_RUN, blink);
    }
    const container = pillOf(card);
    if (pill && container) scalePing(container, container, spread || PILL_REACH, () => this.#runs.pill);
  }

  // Inactive: hands the pill back to status_label instead of blanking it.
  #applyLabel(alert: ViewCore['alert']) {
    const { statusLabel } = this.#deps;
    if (alert.highlight !== 'label') {
      statusLabel.release();
      return;
    }
    if (!alert.isActive) {
      statusLabel.release();
      statusLabel.repaint();
      return;
    }
    statusLabel.claim(alert.label.trim(), ThemeManager.adaptColor(alert.color) ?? CARD.style.color.default);
  }
}

export { Alert };
