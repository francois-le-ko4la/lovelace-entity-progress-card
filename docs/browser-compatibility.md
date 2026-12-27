# 🌐 Browser Compatibility

What the card needs from your browser, and what changes on an older one. Every
picture below is a real card, photographed in a real browser.

## Support levels

| Support level    | Chrome | Edge   | Firefox | Safari  | Opera  |
| ---------------- | ------ | ------ | ------- | ------- | ------ |
| **Best effort**  | `92+`  | —      | —       | —       | —      |
| **Supported**    | `98+`  | `98+`  | `94+`   | `15.4+` | `84+`  |
| **Full visuals** | `125+` | `125+` | `147+`  | `26+`   | `111+` |

- **Best effort**: it works today, thanks to extra checks on our side and
  simpler visual effects. We do it for devices that can't be updated ([issue
  #128]); if yours can, update it: an old browser gets no security fixes.
- **Supported**: the card is built to be compatible from these versions on; some
  effects are drawn more simply.
- **Full visuals**: everything as designed.

An older browser never loses a value, a bar or an option: only the looks below
change.

## What changes on an older browser

Chrome 92 and Chrome 98 draw these cards alike: one picture stands for both.

<!-- markdownlint-disable MD013 -->

### `interpolate`

The blend between two theme zones needs `color-mix()`. Without it, the bar and
the icon keep the color of the zone the value is in, as if `interpolate` was
off.

| Chrome 92 to 98                                                                                                                                                                                                               | Recent browser (Chrome 111+)                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-interpolate-old-dark-5197f8.png"><img src="images/compat-interpolate-old-light-be767d.png" alt="Plain orange bar at 42 %" width="308"/></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-interpolate-new-dark-d64cb8.png"><img src="images/compat-interpolate-new-light-508c55.png" alt="Olive bar at 42 %, between orange and green" width="308"/></picture> |

### `bar_stack` without colors

The shades given to entities without a `color` need `color-mix()`. Without it,
they all take the main color: the total is right, but the parts look like one.
Give each entity its own `color` and every browser draws the same bar.

| Chrome 92 to 98                                                                                                                                                                                                 | Recent browser (Chrome 111+)                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-stack-old-dark-56941b.png"><img src="images/compat-stack-old-light-2909d2.png" alt="Plain blue bar at 80 %" width="308"/></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-stack-new-dark-0aaf4e.png"><img src="images/compat-stack-new-light-0ec123.png" alt="Blue bar at 80 % in three parts, each darker than the one before" width="308"/></picture> |

### `bar_segments`

The exact gap needs `round()` and `mod()`. Without them, the gaps are narrower,
and a mark stays at its plain percentage instead of following the gaps, so it
can fall a few pixels off. The zones (`area`, `blended`, `striped`) are cut by
the gaps on every browser.

| Chrome 92 to 98                                                                                                                                                                                                                                             | Recent browser (Chrome 125+)                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-segments-marks-old-dark-32985c.png"><img src="images/compat-segments-marks-old-light-2c2e51.png" alt="Five segments with narrow gaps and two red marks" width="308"/></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-segments-marks-new-dark-38e70b.png"><img src="images/compat-segments-marks-new-light-8b22a0.png" alt="Five segments with wider gaps and two red marks" width="308"/></picture> |

### `text_effect: plate`

The see-through plate needs `color-mix()`. Without it, the plate is opaque; the
text is just as readable.

| Chrome 92 to 98                                                                                                                                                                                                  | Recent browser (Chrome 111+)                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-plate-old-dark-19b01e.png"><img src="images/compat-plate-old-light-62adb1.png" alt="Text on an opaque plate" width="308"/></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-plate-new-dark-4f709e.png"><img src="images/compat-plate-new-light-db65aa.png" alt="Text on a see-through plate" width="308"/></picture> |

### `alert_when` ping on the pill

Spreading past the card needs CSS anchor positioning. Without it, the ring stops
at the edge of the card. The card's own `ping` spreads everywhere.

| Chrome 92 to 98                                                                                                                                                                                                                                    | Recent browser (Chrome 125+)                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-pill-ping-old-dark-c34b02.png"><img src="images/compat-pill-ping-old-light-101e2d.png" alt="Ring around the pill, cut at the edge of the card" width="333"/></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-pill-ping-new-dark-fc27b8.png"><img src="images/compat-pill-ping-new-light-011f3b.png" alt="Ring around the pill, spreading past the card" width="333"/></picture> |

<!-- markdownlint-enable MD013 -->

### Too small to see

- **`bar_position: icon`**: on Firefox before 128 and Safari before 16.4, the
  `rainbow_full` marker jumps to its new value instead of gliding.
- **`bar_effect: radius`** with `bar_position: icon` and a `bar_ring` gap:
  before Chrome 111, Firefox 108 and Safari 15.4, the track behind the fill
  keeps flat ends.

## What is the same everywhere

Same look on Chrome 92, Chrome 98 and a recent browser, so each is pictured
once, in the recent one. Nothing moves when your device asks for reduced motion.

<!-- markdownlint-disable MD013 -->

**`bar_position`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-layout-dark-d60b61.png"><img src="images/compat-layout-light-8baeb9.png" alt="Cards showing default, top, bottom, overlay, background and icon" width="625"/></picture>

**Themes and `bar_color_mode`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-colors-dark-8b7a6b.png"><img src="images/compat-colors-light-390e8b.png" alt="Cards showing bar_color, theme, segment, rainbow, rainbow_full and segment_full" width="625"/></picture>

**`bar_effect`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-effects-dark-88e9e0.png"><img src="images/compat-effects-light-0f37ed.png" alt="Cards showing radius, glass, gradient and gradient_reverse" width="625"/></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-shimmer-dark-8e9604.png"><img src="images/compat-shimmer-light-97f101.png" alt="Cards showing shimmer and shimmer_reverse" width="625"/></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-wave-dark-045f0d.png"><img src="images/compat-wave-light-87b90a.png" alt="Water filling a card, waves drifting (wave)" width="308"/></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-boil-dark-c4a8c5.png"><img src="images/compat-boil-light-5afac5.png" alt="Water boiling, steam rising (boil)" width="308"/></picture>

**`watermark`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-marks-dark-0f22b2.png"><img src="images/compat-marks-light-fa0b10.png" alt="Cards showing line, round, area, striped, blended and triangle" width="625"/></picture>

**`text_effect`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-text-dark-2b143e.png"><img src="images/compat-text-light-e7b3d3.png" alt="Cards showing shadow, halo, outline and contrast" width="625"/></picture>

**`icon_animation`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-icons-2s-dark-e24a1b.png"><img src="images/compat-icons-2s-light-9e6019.png" alt="Moving icons: spin, ping, reveal and washing_machine" width="638"/></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-icons-3s-dark-8cde11.png"><img src="images/compat-icons-3s-light-5741fb.png" alt="Moving icons: bounce and battery_charging" width="625"/></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-icons-fast-dark-3e47a6.png"><img src="images/compat-icons-fast-light-c7d6d7.png" alt="Moving icons: pulse and shake" width="625"/></picture>

**`alert_when`**

<picture><source media="(prefers-color-scheme: dark)" srcset="images/compat-alerts-dark-26bea0.png"><img src="images/compat-alerts-light-b1f359.png" alt="Cards blinking and pinging, on the border and on the background" width="658"/></picture>

<!-- markdownlint-enable MD013 -->

## What each effect needs

| CSS feature                 | Used by                                            | Chrome, Edge | Firefox | Safari | Opera |
| --------------------------- | -------------------------------------------------- | ------------ | ------- | ------ | ----- |
| `color-mix()`               | `interpolate`, `bar_stack` without colors, `plate` | 111          | 113     | 16.2   | 97    |
| `round()`, `mod()`          | `bar_segments`                                     | 125          | 118     | 15.4   | 111   |
| `sin()`, `cos()`, `atan2()` | Round track ends of an open ring (`radius`)        | 111          | 108     | 15.4   | 97    |
| Anchor positioning          | `ping` on the alert pill                           | 125          | 147     | 26     | 111   |
| `CSS.registerProperty()`    | The `rainbow_full` marker on the ring              | 78           | 128     | 16.4   | 65    |

**Full visuals** is the highest version of each column.

## How we check

| Browser      | What we looked at                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------- |
| Chromium 92  | 49 cards on a test page, the pictures above and a dashboard of browser tests in Home Assistant |
| Chromium 98  | The same                                                                                       |
| Firefox 94   | 49 cards on a test page: no error, colors read by script                                       |
| Firefox 162  | The dashboard of browser tests, animations aside                                               |
| Chromium 160 | The reference                                                                                  |

Safari has not been photographed: its versions come from the published
compatibility data. If something looks wrong on yours, [open an issue][issues]
with a screenshot.

[issue #128]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/128
[issues]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues
