// Composed and bubbling: editor events must cross shadow roots to reach HA.
const fire = (target: EventTarget, type: string, detail?: unknown) => {
  target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
};

export { fire };
