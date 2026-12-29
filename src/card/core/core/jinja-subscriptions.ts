import { is, jinjaKind, textOf } from '../../../utils/common-checks.js';
import { HA_CONTEXT, CARD } from '../../../utils/parameters.js';
import type { HomeAssistant } from '../../../utils/hass-provider.js';
import type { LoggerInstance } from '../../../utils/log.js';
import type { ViewCore } from '../../view/core.js';
import type { ViewBase } from '../../view/base.js';
import type { ResourceManager } from '../../dom/dom-helpers.js';
import { markInner, type WatermarkMark } from '../../config/schema.js';

type JinjaMessage = { result?: unknown; error?: unknown; level?: string; listeners?: { entities?: unknown } };

// Still rendered while the entity is unknown/unavailable: they can read another
// entity (a pump that is off) to say why the reading is missing (#154).
const FAULT_PROOF_FIELDS = new Set(['alert_when.jinja', 'custom_info', 'name_info', 'status_label.jinja', 'hide']);

// A field holding no template at all: applied as is, never sent to HA.
const PLAIN_TEXT = 'plain text';

// What the subscriptions need from the card that owns them.
interface JinjaSubscriptionsHost {
  hass: () => HomeAssistant | undefined | null;
  resourceManager: () => ResourceManager | null;
  isConnected: () => boolean;
  log: () => LoggerInstance | null;
  ensureResourceManager: () => void;
  view: () => Pick<ViewCore<ViewBase>, 'config' | 'entityView'>;
  handlers: (content?: unknown) => Record<string, () => void>;
  canProcess: () => boolean;
  onFailure: (key: string, message: string) => void;
  onEntitiesRead: () => void;
  report: (message: string, detail?: unknown) => void;
}

class JinjaSubscriptions {
  readonly #host: JinjaSubscriptionsHost;
  // CF5 - issue (perf) resolved - signature (template + entity) of each live or
  // in-flight subscription: skips the unsubscribe/resubscribe on every refresh.
  readonly #templateSignatures = new Map<string, string>();
  // Signatures HA rejected as un-renderable, one per field: any edit changes
  // the signature and retries by construction.
  readonly #failedSignatures = new Map<string, string>();
  // What HA last answered per field, for EPB.doctor.jinja().
  readonly #reported = new Map<string, string>();
  readonly #lastAnswers = new Map<string, { result?: unknown; error?: string; at: number }>();
  // The entities each template reads, as HA lists them beside its answer.
  readonly #entitiesRead = new Map<string, string[]>();
  #fields: { config: unknown; templates: Record<string, string> } | null = null;

  constructor(host: JinjaSubscriptionsHost) {
    this.#host = host;
  }

  get #context(): { entity?: string } {
    const entity = this.#host.view()?.config?.entity;
    return entity ? { entity } : {};
  }

  // Read on every refresh: built once per config.
  get validFields(): Record<string, string> {
    const config = this.#host.view().config;
    if (this.#fields?.config !== config) this.#fields = { config, templates: this.#templatesOf(config) };
    return this.#fields.templates;
  }

  get entitiesRead(): string[] {
    return [...this.#entitiesRead.values()].flat();
  }

  // Most Jinja options are flat strings; min_value and watermark.low/.high use
  // a { jinja } map (markInner); status_label's bare string IS the target.
  #templatesOf(config: Record<string, unknown>): Record<string, string> {
    const host = this.#host;
    const rawValueFor = (key: string) => {
      const raw = key.includes('.')
        ? key
            .split('.')
            .reduce<unknown>((obj, k) => (is.string(obj) ? obj : (obj as Record<string, unknown>)?.[k]), config)
        : config[key];
      const unwrapped = markInner(raw as WatermarkMark);
      return is.plainObject(unwrapped) ? (unwrapped.jinja ?? '') : unwrapped || '';
    };
    const handlers = host.handlers();
    const result = Object.fromEntries(
      Object.keys(handlers)
        .map((key) => [key, rawValueFor(key)] as const)
        .filter((entry): entry is readonly [string, string] => is.nonEmptyString(entry[1])),
    );
    host.log()?.debug('validJinjaFields: ', { handler: handlers, config, result });
    return result;
  }

  process() {
    const host = this.#host;
    const log = host.log();
    if (!host.canProcess()) {
      log?.debug('❌ Jinja processing skipped - validation failed');
      return;
    }

    // Nothing to subscribe nor to drop, plain text already shown: no timer to
    // arm on every refresh.
    const fields = Object.entries(this.validFields);
    const settled = fields.every(
      ([key, text]) => jinjaKind(text) === 'none' && this.#templateSignatures.get(`template-${key}`) === text,
    );
    if (settled && fields.length === this.#templateSignatures.size) return;

    log?.debug('✅ Processing Jinja fields');

    host.resourceManager()?.throttleDebounce(
      () => {
        if (!host.canProcess()) return;
        const templates = this.validFields;
        this.#cleanupOrphans(templates);
        this.#subscribeAll(templates, false);
      },
      300,
      'jinjaProcess',
    );
  }

  #subscribeAll(templates: Record<string, string>, force: boolean) {
    const view = this.#host.view();
    const faulty = Boolean(view.config?.entity && view.entityView?.status.fault);
    for (const [key, template] of Object.entries(templates)) {
      if (faulty && !FAULT_PROOF_FIELDS.has(key)) continue;
      this.#subscribe(key, template, force).catch((error: unknown) => {
        console.error(`[Entity Progress Card] Jinja field '${key}' failed:`, error);
      });
    }
  }

  // CF5 - issue (perf) resolved - a field removed from the config kept pushing
  // into a DOM that no longer expects it until disconnect.
  #cleanupOrphans(templates: Record<string, string>) {
    for (const subscriptionKey of [...this.#templateSignatures.keys()]) {
      const key = subscriptionKey.slice('template-'.length);
      if (!is.nonEmptyString(templates[key])) {
        this.#host.resourceManager()?.remove(subscriptionKey);
        this.#templateSignatures.delete(subscriptionKey);
      }
    }
  }

  #onMessage(key: string, msg: JinjaMessage) {
    if (is.nullish(msg.error)) {
      this.#lastAnswers.set(key, { result: msg.result, at: Date.now() });
      const entities = msg.listeners?.entities;
      this.#entitiesRead.set(key, is.array(entities) ? entities.filter(is.nonEmptyString) : []);
      this.#render(key, msg.result);
      this.#host.onEntitiesRead();
      return;
    }
    // A WARNING (an undefined variable) comes beside a result; an ERROR comes
    // twice.
    const error = textOf(msg.error);
    if (msg.level === 'WARNING' || this.#lastAnswers.get(key)?.error === error) return;
    this.#fail(key, error);
    // Once per template: an entity going up and down would repeat it.
    const template = this.validFields[key] ?? '';
    if (this.#reported.get(key) === template) return;
    this.#reported.set(key, template);
    this.#host.report(`${key}: the Jinja template failed in Home Assistant: ${error}`, template);
  }

  #fail(key: string, error: string) {
    this.#lastAnswers.set(key, { error, at: Date.now() });
    this.#host.onFailure(key, error);
  }

  // One row per Jinja field of the config: its template, whether a
  // subscription is live, and HA's last answer.
  diagnose(): Record<string, unknown>[] {
    const resourceManager = this.#host.resourceManager();
    return Object.entries(this.validFields).map(([key, template]) => {
      const answer = this.#lastAnswers.get(key);
      return {
        field: key,
        template,
        subscribed: jinjaKind(template) === 'none' ? PLAIN_TEXT : Boolean(resourceManager?.has(`template-${key}`)),
        result: answer && 'result' in answer ? answer.result : '',
        error: answer?.error ?? '',
        at: answer ? new Date(answer.at).toLocaleTimeString() : '',
      };
    });
  }

  // A multi-step script can push one intermediate result per entity change
  // (issue #135): debounced per key, the last push wins.
  #render(key: string, content: unknown) {
    const host = this.#host;
    host.log()?.debug('📎 JinjaSubscriptions.render():', { key, content });
    host.resourceManager()?.setTimeout(() => this.#apply(key, content), 80, `jinja-render-${key}`);
  }

  #apply(key: string, content: unknown) {
    const handler = this.#host.handlers(content)[key];

    if (handler) {
      // CF5 - issue (critical) resolved - a render handler exception must not
      // crash the card from the WebSocket callback.
      try {
        handler();
      } catch (error) {
        this.#host.log()?.error(`Jinja - render failed for ${key}:`, error);
      }
    } else {
      console.error(`Jinja - Unknown case: ${key}`);
    }
  }

  // Forces a fresh subscription per field: a now()/utcnow() template does not
  // re-evaluate by itself between HA's pushes.
  resubscribeAll() {
    if (!this.#host.canProcess()) return;
    this.#subscribeAll(this.validFields, true);
  }

  get watching(): boolean {
    const resourceManager = this.#host.resourceManager();
    return Boolean(resourceManager?.has(CARD.network.disconnected) && resourceManager?.has(CARD.network.ready));
  }

  watch() {
    const host = this.#host;
    const resourceManager = host.resourceManager();
    const hass = host.hass();
    // #87: conditionally hiding/re-showing the card (visibility + an
    // input_text helper) could leave resourceManager or hass momentarily null.
    if (!resourceManager || !hass) return;
    resourceManager.remove(CARD.network.disconnected);
    resourceManager.remove(CARD.network.ready);
    resourceManager.addEventListener(
      hass.connection,
      'disconnected',
      () => {
        host.log()?.debug('🔌 WebSocket disconnected');
        for (const key of Object.keys(this.validFields)) {
          host.resourceManager()?.remove(`template-${key}`);
        }
        // Every subscription is dead server-side, and a template that failed
        // while HA was going down deserves another try.
        this.clear();
      },
      { passive: true },
      CARD.network.disconnected,
    );

    resourceManager.addEventListener(
      hass.connection,
      'ready',
      () => {
        host.log()?.debug('🔁 WebSocket ready — reprocessing templates');
        host.ensureResourceManager();
        this.process();
      },
      { passive: true },
      CARD.network.ready,
    );
  }

  unsubscribeAll() {
    for (const key of [...this.#templateSignatures.keys()]) {
      this.#host.resourceManager()?.remove(key);
      this.#templateSignatures.delete(key);
    }
  }

  // A new config empties the views' pushed state: subscribe again so HA sends
  // it back. The keys stay, so a field the config dropped is still cleaned up.
  invalidate() {
    this.#entitiesRead.clear();
    for (const subscriptionKey of this.#templateSignatures.keys()) this.#templateSignatures.set(subscriptionKey, '');
  }

  clear() {
    this.#entitiesRead.clear();
    this.#templateSignatures.clear();
    this.#failedSignatures.clear();
    this.#lastAnswers.clear();
  }

  // HA's 'template_error' also covers a render that blew its time budget:
  // only a real TemplateError is deterministic, a timeout stays retryable.
  static #isTemplateError(error: unknown): boolean {
    const { code, message } = (error ?? {}) as { code?: string; message?: string };
    return code === 'template_error' && !String(message ?? '').includes('Exceeded maximum execution time');
  }

  async #subscribe(key: string, template: string, force: boolean) {
    this.#host.log()?.debug('📎 JinjaSubscriptions.subscribe:', { key, template });
    const subscriptionKey = `template-${key}`;
    if (jinjaKind(template) === 'none') {
      this.#applyPlainText(key, subscriptionKey, template);
      return;
    }
    const hass = this.#ready(key);
    if (!hass) return;

    const signature = `${template}\u0000${this.#context.entity ?? ''}`;
    if (this.#skip(key, subscriptionKey, template, signature, force)) return;
    this.#templateSignatures.set(subscriptionKey, signature);

    try {
      const unsub = await hass.connection.subscribeMessage(
        (msg: unknown) => this.#onMessage(key, msg as JinjaMessage),
        {
          type: HA_CONTEXT.ws.renderTemplate,
          template,
          variables: this.#context,
          // Left out, HA answers nothing at all to a faulty template.
          report_errors: true,
        },
      );
      this.#hold(subscriptionKey, signature, unsub);
    } catch (error) {
      this.#rejected(key, subscriptionKey, signature, error);
    }
  }

  // HA would render it as itself: one subscription per field and card saved.
  // The signature keeps it applied once, and lets clear()/invalidate()
  // re-apply.
  #applyPlainText(key: string, subscriptionKey: string, text: string) {
    if (this.#templateSignatures.get(subscriptionKey) === text) return;
    this.#templateSignatures.set(subscriptionKey, text);
    this.#lastAnswers.set(key, { result: text, at: Date.now() });
    this.#apply(key, text);
  }

  // A live WebSocket and a ResourceManager to track the subscription in.
  #ready(key: string): HomeAssistant | null {
    const log = this.#host.log();
    const hass = this.#host.hass();
    if (!hass?.connection?.connected) {
      log?.debug(`[Template ${key}] WebSocket not connected, skipping subscription.`);
      return null;
    }
    if (!this.#host.resourceManager()) {
      log?.debug(`[Template ${key}] ResourceManager is null, skipping subscription.`);
      return null;
    }
    return hass;
  }

  #skip(key: string, subscriptionKey: string, template: string, signature: string, force: boolean): boolean {
    const log = this.#host.log();
    // CF5 - issue (perf) resolved - skip an identical live or in-flight one;
    // reserving the signature before the await also avoids a duplicate.
    // `force` (_onAutoRefreshTick) bypasses it on purpose: a now() template
    // does not re-push by itself (issue #127).
    if (!force && this.#templateSignatures.get(subscriptionKey) === signature) {
      log?.debug(`[Template ${key}] Identical subscription live or in-flight, skipping.`);
      return true;
    }
    // HA already refused this exact template: editing it changes the signature
    // and lifts the block.
    if (this.#failedSignatures.get(subscriptionKey) === signature) {
      log?.debug(`[Template ${key}] Rejected by HA and unchanged since, skipping.`);
      return true;
    }
    // An unclosed delimiter can only be refused: recorded like an HA rejection.
    if (jinjaKind(template) === 'malformed') {
      this.#failedSignatures.set(subscriptionKey, signature);
      this.#fail(key, 'unclosed delimiter');
      this.#host.report(
        `${key}: the Jinja template has an unclosed delimiter and was not sent to Home Assistant. ` +
          'Please close it ({{ ... }}, {% ... %} or {# ... #}). This field stays empty until the template changes.',
        template,
      );
      return true;
    }
    return false;
  }

  #hold(subscriptionKey: string, signature: string, unsub: () => void) {
    if (this.#templateSignatures.get(subscriptionKey) !== signature) {
      // A newer subscription attempt superseded this one while we awaited.
      unsub();
      return;
    }
    // The card went away while we awaited: nothing to hold it for.
    const resourceManager = this.#host.resourceManager();
    if (!resourceManager || !this.#host.isConnected()) {
      unsub();
      this.#templateSignatures.delete(subscriptionKey);
      return;
    }
    resourceManager.remove(subscriptionKey);
    resourceManager.addSubscription(unsub, subscriptionKey);
  }

  #rejected(key: string, subscriptionKey: string, signature: string, error: unknown) {
    const message = (error as { message?: string })?.message ?? String(error);
    // Allow a retry on the next processing cycle.
    if (this.#templateSignatures.get(subscriptionKey) === signature) this.#templateSignatures.delete(subscriptionKey);
    // Only a template-level rejection is deterministic; a transport failure
    // must stay retryable, or a valid template dies for the session.
    if (JinjaSubscriptions.#isTemplateError(error)) {
      this.#failedSignatures.set(subscriptionKey, signature);
      this.#fail(key, message);
    }
    this.#host.report(
      `${key}: Home Assistant rejected the Jinja template (${message}). ` +
        'Please check its syntax. This field stays empty until the template changes.',
      error,
    );
  }
}

export { JinjaSubscriptions };
