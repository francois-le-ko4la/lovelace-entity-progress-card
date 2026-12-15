import { type ThemeManager } from './theme-manager.js';

// center_zero's two arms: a gradient and a fill size each.
type DivergingGradients = {
  posGradient: string | null;
  negGradient: string | null;
  posSize: number;
  negSize: number;
};

// center_zero's per-arm theme gradients, for BarColors.themeDivergingGradient
// and the template views' divergingGradient.
const buildDivergingGradient = (params: {
  theme: ThemeManager;
  signedPercent: number;
  mode: string;
  defaultColor: string | null;
  isVertical: boolean;
  isSegmented: boolean;
  posWindow: [number, number];
  negWindow: [number, number];
  valueRange: { min: number; max: number } | null;
}): DivergingGradients | null => {
  const { theme, signedPercent, mode, defaultColor, isVertical, isSegmented, posWindow, negWindow, valueRange } =
    params;
  // Capped too: a raw/Jinja percent is unbounded, and a size above 1 pushes
  // the fill past .half's overflow: hidden.
  const posFill = Math.min(100, Math.max(0, signedPercent));
  const negFill = Math.min(100, Math.max(0, -signedPercent));
  // A percent-scaled theme reads each arm's own 0-100%: the positive arm shows
  // its zones as they are, the negative one sits below the first zone.
  const perArm = theme.isPercentScaled;
  const posGradient = theme.buildGradient(posFill, mode, {
    defaultColor,
    isVertical,
    window: perArm ? [0, 100] : posWindow,
    valueRange,
    isSegmented,
  });
  const negGradient = perArm
    ? theme.buildFloorGradient(negFill, mode, defaultColor)
    : theme.buildGradient(negFill, mode, { defaultColor, isVertical, window: negWindow, valueRange, isSegmented });
  if (!posGradient && !negGradient) return null;
  return { posGradient, negGradient, posSize: posFill / 100, negSize: negFill / 100 };
};

type ArmWindows = [[number, number], [number, number]];

// A signed theme already spans -100..100; a regular one mirrors its zones onto
// each arm, from the zero.
const armWindows = (isSigned: boolean, zeroPercent: number): ArmWindows =>
  isSigned
    ? [
        [0, 100],
        [0, -100],
      ]
    : [
        [zeroPercent, 100],
        [zeroPercent, 0],
      ];

export { armWindows, buildDivergingGradient, type ArmWindows, type DivergingGradients };
