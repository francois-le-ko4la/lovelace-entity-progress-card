// The only place that reads offsetLeft/offsetTop (enforced by ESLint): Chrome
// 92 and 98 measure a shadow child from past its host (a stack, a grid), so the
// host's own offset comes off.
const offsetInHost = (child: HTMLElement, host: HTMLElement): { x: number; y: number } => {
  const isPastHost = child.offsetParent !== host;
  return {
    x: child.offsetLeft - (isPastHost ? host.offsetLeft : 0),
    y: child.offsetTop - (isPastHost ? host.offsetTop : 0),
  };
};

export { offsetInHost };
