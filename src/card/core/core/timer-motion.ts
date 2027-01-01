import { CARD } from '../../../utils/parameters.js';
import { SHEEN_EFFECTS } from '../../config/schema.js';
import type { ViewBase } from '../../view/base.js';
import type { TimerRun } from '../../view/base/tick-schedule.js';
import { fillParts, markerParts, ringParts, type MovingPart } from './timer-parts.js';

type TimerBar = Pick<
  ViewBase,
  'timerRun' | 'percent' | 'isRing' | 'isVerticalBar' | 'isDownBar' | 'hasValueMarker' | 'trackZones' | 'config'
>;

const { wave, boil, radius, shimmer, shimmerReverse } = CARD.style.dynamic.progressBar.effect;
// A liquid's surface jumps to the value, away from a gliding fill.
const LIQUID = [wave.label, boil.label];
// What a stretched fill would distort.
const RIGID = [radius.label, shimmer.label, shimmerReverse.label];

// The move to where the timer is: --progress-transition's own.
const INTRO = { ms: 500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };

// HA counts a timer in whole seconds: a gap up to this is caught up by speed,
// never by a step back.
const MAX_DRIFT_MS = 2000;
const VISIBLE_DRIFT_MS = 250;
// Frames to wait for a first layout.
const MAX_RETRIES = 3;

const shareOf = (elapsed: number, { duration, isFilling }: TimerRun) => {
  const done = Math.max(0, Math.min(1, elapsed / duration));
  return isFilling ? done : 1 - done;
};

// A timer's bar is one animation, from where the bar is to the timer's end: the
// browser runs it, a busy page cannot hold it back. The card's ticks only check
// it. Never two on one element: Chromium would run both on the main thread.
class TimerMotion {
  readonly #card: () => HTMLElement | null | undefined;
  // bar_effect's, as applied: their classes reach the card a frame later.
  effects: string[] = [];
  #run: TimerRun | null = null;
  #parts: MovingPart[] = [];
  #animations: Animation[] = [];
  // What the parts were made for: another key makes them again.
  #key = '';
  #startedFrom = 0;
  #share = 0;
  #hasOwnTransition: boolean | null = null;
  #retries = 0;

  constructor(card: () => HTMLElement | null | undefined) {
    this.#card = card;
  }

  reset() {
    this.stop();
    this.effects = [];
    this.#share = 0;
    this.#retries = 0;
    this.#hasOwnTransition = null;
  }

  // On every paint. True when the bar moves on its own.
  follow(bar: TimerBar): boolean {
    const run = bar.timerRun(Date.now());
    const card = this.#card();
    if (!run || !card?.isConnected || !this.#isAllowed(card, bar) || !this.#keepOrStart(card, bar, run)) {
      this.stop();
      if (!this.#isWaiting) this.#share = bar.percent / 100;
      return false;
    }
    this.#run = run;
    this.#share = shareOf(this.#elapsed, run);
    return true;
  }

  #keepOrStart(card: HTMLElement, bar: TimerBar, run: TimerRun): boolean {
    const hasSheen = this.effects.some((label) => SHEEN_EFFECTS.includes(label));
    const made = TimerMotion.#partsOf(card, bar, hasSheen);
    if (!made) return false;
    const isStale = this.#parts.some((part) => part.isStale?.());
    if (this.#animations.length > 0 && !isStale && made.key === this.#key && this.#isOf(run)) {
      const isDrifting = run.isRunning && Math.abs(this.#elapsed - run.elapsed) > VISIBLE_DRIFT_MS;
      for (const part of this.#parts) part.repaint?.(bar.trackZones);
      if (isDrifting || run.isRunning !== this.#run?.isRunning) this.#keepPace(run);
      return true;
    }
    // Paused with nothing on the way: the usual transition takes it there.
    if (!run.isRunning || run.elapsed >= run.duration) return false;
    this.stop();
    this.#parts = made.parts();
    if (this.#parts.length === 0) {
      this.#retry(bar);
      return false;
    }
    this.#retries = 0;
    this.#key = made.key;
    this.#start(run);
    return true;
  }

  // Not laid out yet, at the first paint: on the next frame, still from empty.
  // A card that stays hidden waits for its next tick.
  #retry(bar: TimerBar) {
    if (this.#retries++ >= MAX_RETRIES) return;
    requestAnimationFrame(() => this.follow(bar));
  }

  get #isWaiting(): boolean {
    return this.#retries > 0 && this.#retries <= MAX_RETRIES;
  }

  static #partsOf(card: HTMLElement, bar: TimerBar, hasSheen: boolean) {
    if (bar.isRing) return ringParts(card);
    return bar.hasValueMarker ? markerParts(card, bar) : fillParts(card, bar, hasSheen);
  }

  // Whether the animation is still this timer's, close enough to go on.
  #isOf(run: TimerRun): boolean {
    const last = this.#run;
    return (
      last?.duration === run.duration &&
      last.isFilling === run.isFilling &&
      Math.abs(this.#elapsed - run.elapsed) <= MAX_DRIFT_MS
    );
  }

  get #elapsed(): number {
    return this.#startedFrom + Number(this.#animations[0]?.currentTime ?? 0);
  }

  // First to where the timer will be by then, as any bar moves, then with it.
  // Already there, as when the timer starts: one steady speed to the end.
  #start(run: TimerRun) {
    const duration = run.duration - run.elapsed;
    const from = this.#share;
    const isThere = Math.abs(from - shareOf(run.elapsed, run)) * run.duration <= MAX_DRIFT_MS;
    const joined = isThere ? 0 : Math.min(INTRO.ms, duration);
    const joint = isThere ? from : shareOf(run.elapsed + joined, run);
    const end = shareOf(run.duration, run);
    const steady = (share: number) => {
      const done = end === joint ? 1 : (share - joint) / (end - joint);
      return { share, offset: (joined + done * (duration - joined)) / duration, easing: 'linear' };
    };
    this.#animations = this.#parts.map(({ element, frameAt, stops = [], easing }) => {
      const between = stops
        .filter((share) => (share - joint) * (share - end) < 0)
        .sort((a, b) => (a - b) * (end - joint));
      const steps = [joint, ...between, end].map(steady);
      steps.forEach((step, index) => {
        const next = steps[index + 1];
        if (easing && next) step.easing = easing(step.share, next.share);
      });
      if (!isThere) steps.unshift({ share: from, offset: 0, easing: INTRO.easing });
      return element.animate(
        steps.map(({ share, ...step }) => ({ ...frameAt(share), ...step })),
        { duration, fill: 'both' },
      );
    });
    this.#startedFrom = run.elapsed;
  }

  // Ends with the timer, whatever the gap now.
  #keepPace({ isRunning, elapsed, duration }: TimerRun) {
    const left = duration - this.#elapsed;
    const rate = elapsed < duration && left > 0 ? left / (duration - elapsed) : 1;
    for (const animation of this.#animations) {
      animation.playbackRate = rate;
      if (!isRunning) animation.pause();
      // play() rewinds an animation that is over.
      else if (left > 0) animation.play();
    }
  }

  // Also when the card leaves the page: the browser would run it on, unseen.
  stop() {
    for (const animation of this.#animations) animation.cancel();
    for (const { undo } of this.#parts) undo?.();
    this.#animations = [];
    this.#parts = [];
    this.#run = null;
  }

  #isAllowed(card: HTMLElement, { isRing }: TimerBar): boolean {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return false;
    const hasAny = (labels: string[]) => this.effects.some((label) => labels.includes(label));
    if (hasAny(LIQUID) || (!isRing && hasAny(SHEEN_EFFECTS) && hasAny(RIGID))) return false;
    // The user's own timing stays. Read once: it forces a style pass.
    const { userTransition } = CARD.style.dynamic.progressBar;
    this.#hasOwnTransition ??= Boolean(getComputedStyle(card).getPropertyValue(userTransition.var));
    return !this.#hasOwnTransition;
  }
}

export { TimerMotion };
