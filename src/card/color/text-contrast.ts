// text_effect: contrast - black or white text, whichever reads on the bar
// colour under each point of it.

const BLACK = '#000';

const WHITE = '#fff';

// Relative luminance where black and white text contrast equally with the bar.
const LUMINANCE_THRESHOLD = 0.179;

type Rgb = { r: number; g: number; b: number };

const linear = (channel: number): number => {
  const unit = channel / 255;
  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = ({ r, g, b }: Rgb): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

const contrastTextColor = (rgb: Rgb): string => (relativeLuminance(rgb) > LUMINANCE_THRESHOLD ? BLACK : WHITE);

// Top-level comma split: stops such as color-mix(in srgb, a, b) hold commas.
const topLevelParts = (inner: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '(') depth += 1;
    else if (inner[i] === ')') depth -= 1;
    else if (inner[i] === ',' && depth === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(inner.slice(start));
  return parts;
};

type Stop = { color: string; at: number };
type InkRun = { ink: string; from: number; to: number };

const IS_DIRECTION = /^(var\(--fx-dir|to |-?[\d.]+(deg|turn|rad))/;

// A fill's colours and their places, in percent of it: a linear-gradient's, or
// a plain colour's own.
const fillStops = (fill: string): Stop[] => {
  if (!fill.startsWith('linear-gradient(')) return [{ color: fill, at: 0 }];
  const inner = fill.slice(fill.indexOf('(') + 1, fill.lastIndexOf(')'));
  const colors = topLevelParts(inner)
    .map((part) => part.trim())
    .filter((part) => !IS_DIRECTION.test(part));
  return colors.map((part, index) => {
    const placed = part.match(/^(.*\S)\s+(-?[\d.]+)%$/s);
    if (placed) return { color: placed[1] ?? part, at: Number(placed[2]) };
    return { color: part, at: colors.length > 1 ? (index / (colors.length - 1)) * 100 : 0 };
  });
};

const between = (a: Rgb, b: Rgb, share: number): Rgb => ({
  r: a.r + (b.r - a.r) * share,
  g: a.g + (b.g - a.g) * share,
  b: a.b + (b.b - a.b) * share,
});

// Which ink reads along the stops: one run per change, to the nearest percent.
// null while the page cannot compute one of the colours.
const inkRuns = (stops: Stop[], rgbOf: (color: string) => Rgb | null): InkRun[] | null => {
  const placed: { rgb: Rgb; at: number }[] = [];
  for (const { color, at } of stops) {
    const rgb = rgbOf(color);
    if (!rgb) return null;
    placed.push({ rgb, at });
  }
  const [first] = placed;
  if (!first) return null;
  const runs: InkRun[] = [{ ink: contrastTextColor(first.rgb), from: 0, to: 100 }];
  const add = (rgb: Rgb, at: number) => {
    const ink = contrastTextColor(rgb);
    const last = runs[runs.length - 1] as InkRun;
    if (last.ink === ink) return;
    last.to = at;
    runs.push({ ink, from: at, to: 100 });
  };
  placed.slice(1).forEach((stop, index) => {
    const previous = placed[index] as { rgb: Rgb; at: number };
    const steps = Math.max(1, Math.ceil(stop.at - previous.at));
    for (let step = 1; step <= steps; step += 1) {
      const share = step / steps;
      add(between(previous.rgb, stop.rgb, share), previous.at + (stop.at - previous.at) * share);
    }
  });
  return runs;
};

// size: how much of the bar, or of its half with center_zero, the fill covers.
// isStill: the zones stand on the track, the fill only uncovers them; else they
// move with it, as .inner does. cells: bar_segments', whose gaps show the card.
type Arm = { runs: InkRun[]; size: string; isStill?: boolean; cells?: number };
type InkStop = { ink: string; at: string };

const CLEAR = 'transparent';
const round = (value: number) => Math.round(value * 1000) / 1000;

// One cell after the other, each filled by its own share: --ink-cell and
// --ink-gap are measured on the bar.
const cellStops = ({ runs, size }: Arm, cells: number): InkStop[] =>
  Array.from({ length: cells }, (_, cell) => {
    const place = (share: string | number) =>
      `calc(${share} * var(--ink-cell) + ${cell} * (var(--ink-cell) + var(--ink-gap)))`;
    const filled = `clamp(0, ${size} * ${cells} - ${cell}, 1)`;
    const shareOf = (at: number) => round(Math.min(1, Math.max(0, (at / 100) * cells - cell)));
    const inside = runs.filter(({ from, to }) => shareOf(from) < shareOf(to));
    return [
      { ink: CLEAR, at: place(0) },
      ...inside.flatMap(({ ink, from, to }) =>
        [from, to].map((at) => ({ ink, at: place(`min(${shareOf(at)}, ${filled})`) })),
      ),
      { ink: CLEAR, at: place(filled) },
    ];
  }).flat();

// From where the fill starts, over `span` of the bar.
const armStops = (arm: Arm, span: number): InkStop[] => {
  const { runs, size, isStill, cells } = arm;
  if (cells) return cellStops(arm, cells);
  const place = (at: number) =>
    isStill
      ? `min(${at * span}%, ${size} * ${span * 100}%)`
      : `max(0%, ${at * span}% + (${size} - 1) * ${span * 100}%)`;
  return [
    ...runs.flatMap(({ ink, from, to }) => [from, to].map((at) => ({ ink, at: place(at) }))),
    { ink: CLEAR, at: place(100) },
  ];
};

// The inks laid over the whole bar. Nothing past the fill: the text keeps its
// own colour there.
const inkGradient = (pos: Arm, neg: Arm | null = null): string => {
  const ahead = armStops(pos, neg ? 0.5 : 1).map(({ ink, at }) => `${ink} calc(${neg ? '50% + ' : ''}${at})`);
  const behind = neg
    ? armStops(neg, 0.5)
        .reverse()
        .map(({ ink, at }) => `${ink} calc(50% - ${at})`)
    : [];
  return `linear-gradient(var(--ink-dir), ${[...behind, ...ahead].join(', ')})`;
};

export { contrastTextColor, relativeLuminance, fillStops, inkRuns, inkGradient };
export type { Arm, Rgb };
