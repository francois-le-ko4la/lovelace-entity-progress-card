// alert_when on the card side: the alert classes, --alert-color and the pill
// the alert takes over with highlight: 'label'. The view resolves, this paints.

import { CARD } from '../../utils/parameters.js';
import { ThemeManager } from '../color/theme-manager.js';
import type { DOMHelper } from './dom-helpers.js';
import type { StatusLabel } from './status-label.js';
import type { ViewCore } from '../view/core.js';

type AlertDeps = {
  view: () => ViewCore;
  dom: () => DOMHelper;
  toggleClasses: (style: Map<string, boolean>) => void;
  statusLabel: StatusLabel;
};

export class Alert {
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
    // On every push too: Advanced mode's color override reaches the border
    // and background.
    this.#deps.dom().setStyle(CARD.htmlStructure.card.element, '--alert-color', ThemeManager.adaptColor(alert.color));
  }

  // Advanced mode's own trigger (schema.ts's alert_when.jinja), shared by every
  // variant, unlike above/below (Card-only).
  receiveJinja(content: unknown) {
    const view = this.#deps.view();
    if (!view.alert.hasJinja) return;
    view.jinjaState.setAlertResult(content);
    this.apply();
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
