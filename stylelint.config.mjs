// What a stylesheet gets wrong without any browser complaining: run on the CSS
// the build ships, by scripts/lint-css.js. No rule of style, and
// no-duplicate-selectors is left out: our sections group rules by subject.
export default {
  rules: {
    'at-rule-no-unknown': true,
    'block-no-empty': true,
    'custom-property-no-missing-var-function': true,
    'declaration-block-no-duplicate-custom-properties': true,
    'declaration-block-no-duplicate-properties': true,
    'declaration-block-no-shorthand-property-overrides': true,
    'declaration-property-value-no-unknown': true,
    'font-family-no-duplicate-names': true,
    'function-calc-no-unspaced-operator': true,
    'function-linear-gradient-no-nonstandard-direction': true,
    'function-no-unknown': true,
    'keyframe-block-no-duplicate-selectors': true,
    'keyframe-declaration-no-important': true,
    'media-feature-name-no-unknown': true,
    'named-grid-areas-no-invalid': true,
    'no-invalid-position-declaration': true,
    'no-irregular-whitespace': true,
    'no-unknown-animations': true,
    'property-no-unknown': true,
    'selector-pseudo-class-no-unknown': true,
    'selector-pseudo-element-no-unknown': true,
    'selector-type-no-unknown': [true, { ignore: ['custom-elements'] }],
    'string-no-newline': true,
    'unit-no-unknown': true,

    // Newer than Chrome 92, the floor. color-mix(), round() and anchors are not
    // listed: they ship behind @supports, which these rules cannot see.
    'at-rule-disallowed-list': ['container', 'layer', 'property', 'scope', 'starting-style'],
    'max-nesting-depth': [0, { ignoreAtRules: ['supports', 'media'] }],
    'property-disallowed-list': ['translate', 'rotate', 'scale'],
    'selector-pseudo-class-disallowed-list': ['has', 'host-context', 'popover-open'],
  },
};
