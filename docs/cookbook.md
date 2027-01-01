<a id="top"></a>

# Cookbook

Full options, every variant, and the longer real-world recipes — more depth than
the [README](../README.md)'s quickstart calls for, but useful once you're past
the basics. See [`configuration.md`](configuration.md) if you want the
authoritative reference instead (every option, every type, every default,
cross-variant compatibility badges).

> [!NOTE]
>
> New here? Install the card first: see
> [Installation](../README.md#installation). To use a YAML below, edit your
> dashboard, add a card, choose **Manual**, paste the YAML, then **Save**:
> nothing changes until you save. Something shows an error? See
> [Troubleshooting](troubleshooting.md). Time left on an appliance? See
> [Appliance progress](configuration.md#appliance-progress).

> [!IMPORTANT]
>
> Every entity ID on this page (`sensor.phone_battery`, `light.living_room`…) is
> an example: replace it with one of yours, listed in **Settings** ➡️ **Devices
> & services** ➡️ **Entities**. `Entity not found` on a card often means an
> example is still there.

## Variant reference

Which one to use, and how to configure it once you've picked: an overview to
help you decide, then options, defaults, and quick examples. One chapter per
variant after the overview (Multi-Card and Multi-Feature share one), same
structure throughout: `Options`, `Getting Started`, and for the Card and the
Card Template, `Recipes` linking out to the walkthroughs below.

<a id="components"></a>

### Entity Progress Components

<a id="components-overview"></a>

#### Component Overview

| Component                                      | Description                                                      |
| ---------------------------------------------- | ---------------------------------------------------------------- |
| **Entity Progress Card**                       | A simple card displaying a progress bar for a single entity.     |
| **Entity Progress Card Template**              | A more advanced version with full Jinja templating support.      |
| **Entity Progress Badge**                      | A compact badge with a mini progress bar.                        |
| **Entity Progress Badge Template**             | A templatable badge version for advanced use cases.              |
| **Entity Progress Tile Feature**               | A native tile feature embedding a progress bar in a Tile card.   |
| **Entity Progress Multi-Card / Multi-Feature** | Stacks several progress bars into a single card or Tile feature. |

Each component is suited for different use cases, depending on display needs,
complexity, and UI layout.

[🔼 Back to top]

<a id="purpose"></a>

#### Purpose & Use Cases

<a id="purpose-progress-card"></a>

##### Entity Progress Card

This card is ideal when:

- You want to display the progress of a single entity (e.g., battery level,
  completion percentage, charging status).
- You want easy visual representation with minimal configuration.
- You want to enable quick interactions via tap_action, hold_action, or
  double_tap_action.

_Examples_:

- Show a vacuum cleaner's cleaning progress.
- Display remaining battery percentage for a device.
- Monitor the progress of a running script or automation.

[🔼 Back to top]

<a id="purpose-template"></a>

##### When to Use the Template Version?

Use the Template version (card or badge) when:

- You need to calculate the percentage manually from multiple sensor values
  (e.g., water tank level from height readings).
- Your use case involves conditional logic, math, or non-linear scales.
- You want to use Jinja2 templates (Home Assistant's template language, the one
  of **Settings** ➡️ **Tools** ➡️ **Template**) directly in the YAML, without
  creating extra helpers (**Settings** ➡️ **Devices & services** ➡️ **Helpers**)
  or sensors. For a `color` or a `bar_color` in Jinja, stack Template cards
  rather than rows of a Multi-Card.
- You need maximum flexibility without being restricted by the standard options.

If you don't write templates, use the standard card.

_Examples_:

- Calculate energy usage progress from a total daily quota.
- Dynamically adjust color or shape based on a formula.
- Show remaining laundry time based on a template sensor.

[🔼 Back to top]

<a id="purpose-badge"></a>

##### Badge vs. Card – Which One?

| Use a **Card** when…                         | Use a **Badge** when…                      |
| -------------------------------------------- | ------------------------------------------ |
| You want rich layout and interactivity       | Space is limited (e.g., header views)      |
| You need to show actions, icons, and text    | You just need quick-glance visuals         |
| You rely on theme integration and animations | You want to embed progress in compact form |

[🔼 Back to top]

<a id="card"></a>

### Entity Progress Card

The one you'll reach for by default: one entity, one bar. The unit and the icon
come from the entity. Timers, counters and numbers bring their own scale, and a
percentage needs none. For any other sensor (watts, liters, minutes…), set
[`max_value`](configuration.md#max_value).

Best for: tap/hold/double-tap actions, theme-driven colors, and every
[visual effect](#visual-effects) (shimmer, rainbow, alerts, watermarks…) without
touching a template. Use it for a vacuum's cleaning progress, a device's
remaining battery, or any value that has a maximum.

<a id="card-options"></a>

#### Options

<details>
<summary>Show options</summary>

| **Option**                   | **Type**                  | **Default**               | **Description**                       | **Link**                                         |
| :--------------------------- | :------------------------ | :------------------------ | :------------------------------------ | :----------------------------------------------- |
| **Data Options**             |                           |                           |                                       |                                                  |
| `entity`                     | string (required)         | —                         | Main entity ID                        | [Config Ref.][config-entity]                     |
| `attribute`                  | string (optional)         | depends on entity         | Attribute to use as value             | [Config Ref.][config-attribute]                  |
| `name`                       | string (optional)         | entity name               | Custom name to show                   | [Config Ref.][config-name]                       |
| `unit`                       | string (optional)         | `auto`                    | Unit displayed                        | [Config Ref.][config-unit]                       |
| `decimal`                    | integer (optional)        | context-based             | Number of decimal places              | [Config Ref.][config-decimal]                    |
| `min_value`                  | float/Map (optional)      | `0` or `-100`             | Min for progress calculation          | [Config Ref.][config-min_value]                  |
| `max_value`                  | float/Map (optional)      | `100`                     | Max for progress calculation          | [Config Ref.][config-max_value]                  |
| `reverse`                    | boolean (optional)        | depends on entity         | Countdown-style behavior              | [Config Ref.][config-reverse]                    |
| `state_content`              | string/list (optional)    | depends on domain         | Attribute to show near value          | [Config Ref.][config-state_content]              |
| `custom_info`                | Jinja (optional)          | —                         | Extra info near value                 | [Config Ref.][config-custom_info]                |
| `multiline`                  | boolean (optional)        | `false`                   | Split secondary text on 2 lines       | [Config Ref.][config-multiline]                  |
| `content_order`              | list (optional)           | layout's own              | Order of name, infos, value and bar   | [Config Ref.][config-content_order]              |
| `name_info`                  | Jinja (optional)          | —                         | Extra info near name                  | [Config Ref.][config-name_info]                  |
| `bar_stack`                  | Map (optional)            | —                         | Combine several entities in one bar   | [Config Ref.][config-bar_stack]                  |
| **Styling Options**          |                           |                           |                                       |                                                  |
| `icon`                       | string (optional)         | —                         | Icon override                         | [Config Ref.][config-icon]                       |
| `color`                      | string (optional)         | based on entity           | Icon color                            | [Config Ref.][config-color]                      |
| `icon_animation`             | string/Map (optional)     | `none`                    | Animate icon on active state          | [Config Ref.][config-icon_animation]             |
| `badge_icon`                 | Jinja (optional)          | —                         | Dynamic badge icon                    | [Config Ref.][config-badge_icon]                 |
| `badge_color`                | Jinja (optional)          | —                         | Dynamic badge color                   | [Config Ref.][config-badge_color]                |
| `bar_color`                  | string (optional)         | `var(--state-icon-color)` | Color of progress bar                 | [Config Ref.][config-bar_color]                  |
| `bar_size`                   | string (optional)         | `small`                   | Size of the progress bar              | [Config Ref.][config-bar_size]                   |
| `bar_position`               | string (optional)         | `default`                 | Position of the progress bar          | [Config Ref.][config-bar_position]               |
| `bar_single_line`            | boolean (optional)        | `false`                   | single-line mode for overlay bars     | [Config Ref.][config-bar_single_line]            |
| `bar_segments`               | integer ≥ 2 (optional)    | —                         | Render bar as discrete segments       | [Config Ref.][config-bar_segments]               |
| `bar_ring`                   | object (optional)         | —                         | Start, gap and edge of the ring       | [Config Ref.][config-bar_ring]                   |
| `bar_effect`                 | string/list/jinja         | —                         | Visual effects for the bar            | [Config Ref.][config-bar_effect]                 |
| `bar_color_mode`             | string (optional)         | `auto`                    | Bar fill color rendering mode         | [Config Ref.][config-bar_color_mode]             |
| `bar_scale`                  | string (optional)         | `linear`                  | Value-to-width mapping (linear/log)   | [Config Ref.][config-bar_scale]                  |
| `bar_max_width`              | string (optional)         | -                         | Limits the maximum width of the bar   | [Config Ref.][config-bar_max_width]              |
| `bar_aligned`                | boolean/string (optional) | `false`                   | Bars start at the same x              | [Config Ref.][config-bar_aligned]                |
| `bar_orientation`            | string (optional)         | `ltr`                     | Bar direction                         | [Config Ref.][config-bar_orientation]            |
| `force_circular_background`  | boolean (optional)        | `false`                   | Force icon circle background          | [Config Ref.][config-force_circular_background]  |
| `trend_indicator`            | string (optional)         | `false`                   | Displays trend icons.                 | [Config Ref.][config-trend_indicator]            |
| `peak_marker`                | Map (optional)            | —                         | Min/max/average marks from history    | [Config Ref.][config-peak_marker]                |
| `status_label`               | string/Map (optional)     | —                         | Status pill on the card               | [Config Ref.][config-status_label]               |
| `text_effect`                | string (optional)         | `none`                    | Text readability effect (overlay)     | [Config Ref.][config-text_effect]                |
| `density`                    | string (optional)         | `default`                 | Smaller footprint preset              | [Config Ref.][config-density]                    |
| `layout`                     | string (optional)         | `horizontal`              | Layout direction                      | [Config Ref.][config-layout]                     |
| `frameless`                  | boolean (optional)        | `false`                   | Remove card frame                     | [Config Ref.][config-frameless]                  |
| `marginless`                 | boolean (optional)        | `false`                   | Remove top/bottom margin              | [Config Ref.][config-marginless]                 |
| `height`                     | string (optional)         | —                         | Card height                           | [Config Ref.][config-height]                     |
| `min_width`                  | string (optional)         | —                         | Minimum width                         | [Config Ref.][config-min_width]                  |
| `reverse_secondary_info_row` | boolean (optional)        | `false`                   | Flip info bar layout                  | [Config Ref.][config-reverse_secondary_info_row] |
| `unit_spacing`               | string (optional)         | `auto`                    | Controls space between value and unit | [Config Ref.][config-unit_spacing]               |
| `unit_position`              | string (optional)         | `after`                   | Unit before or after the value        | [Config Ref.][config-unit_position]              |
| `value_compact`              | boolean (optional)        | `false`                   | Shorten large values (1.2 kW)         | [Config Ref.][config-value_compact]              |
| `value_sign`                 | boolean (optional)        | `false`                   | Always show the +/- sign              | [Config Ref.][config-value_sign]                 |
| `center_zero`                | boolean (optional)        | `false`                   | Center the bar on 0                   | [Config Ref.][config-center_zero]                |
| `theme`                      | string (optional)         | —                         | Applies a preset theme                | [Config Ref.][config-theme]                      |
| `custom_theme`               | list (optional)           | —                         | Define color thresholds               | [Config Ref.][config-custom_theme]               |
| `interpolate`                | boolean (optional)        | `false`                   | Enables smooth color transition       | [Config Ref.][config-interpolate]                |
| `hide`                       | list (optional)           | —                         | Hide parts of the card                | [Config Ref.][config-hide]                       |
| `watermark`                  | map (optional)            | —                         | Adds min/max overlays                 | [Config Ref.][config-watermark]                  |
| `alert_when`                 | map (optional)            | —                         | Highlight card on threshold crossing  | [Config Ref.][config-alert_when]                 |
| **Behavior And Actions**     |                           |                           |                                       |                                                  |
| `xyz_action`                 | map (optional)            | see defaults              | Tap/double/hold actions               | [Config Ref.][config-xyz_action]                 |

</details>
<br />

See [Full Configuration Reference][FCR].

**Percentage calculation**: Timer entities take min/max/current directly from
the timer (no `attribute`). Counter/Number entities use the entity's own
value/min/max (`max_value` can still override). Any other numeric entity is
treated as the current value, with min/max from `0`/`100`, config, or an
external entity via `max_value`.

[🔼 Back to top]

<a id="card-getting-started"></a>

#### Getting Started

> [!TIP]
>
> Use Material Design Icons (MDI) for a consistent look. Browse available icons
> at Material Design Icons. Experiment with color codes like HEX or RGB for
> precise customization. Combine with other Lovelace cards to create a visually
> cohesive dashboard.

> [!IMPORTANT]
>
> Some examples below highlight interoperability with other popular Home
> Assistant projects. To replicate them, install these custom cards from HACS
> (only for the examples that use them):
>
> - [vertical-stack-in-card](https://github.com/ofekashery/vertical-stack-in-card)
> - [auto-entities](https://github.com/thomasloven/lovelace-auto-entities)
> - [Mushroom](https://github.com/piitaya/lovelace-mushroom)
> - [card-mod](https://github.com/thomasloven/lovelace-card-mod)/[UIX](https://github.com/Lint-Free-Technology/uix)

**Basic usage**:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/rgb-dark-6333fb.png">
  <img src="images/rgb-light-fe5a2f.png"
    alt="A card in a custom RGB purple, icon and bar"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.hp_envy_6400_series_tri_color_cartridge
name: RVB
icon: mdi:grain
color: rgb(110, 65, 171)
bar_color: rgb(110, 65, 171)
icon_tap_action:
  action: more-info
```

</details>
<br />

**A pulsing alert on threshold** — the card reacts on its own, no template
needed:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/alert-pulsing-dark-7e8bdd.png">
  <img src="images/alert-pulsing-light-51bb08.png"
    alt="A pulsing alert on threshold"
    width="338"/>
</picture>

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.disk_usage
name: Disk Usage
icon: mdi:harddisk
theme: critical_when_high
alert_when:
  above: 80
  color: red
  highlight: border
  animation: ping
```

</details>
<br />

**Three circuits, one bar** — combine several sensors toward one shared target
with [`bar_stack`](configuration.md#bar_stack):

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/bar-stack-circuits-dark-f058b8.png">
  <img src="images/bar-stack-circuits-light-e9742c.png"
    alt="Three circuits, one bar"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.circuit_kitchen_power
name: Total Load
max_value: 3000
decimal: 0
bar_color: "#FF4D6D"
bar_stack:
  mode: proportional
  entities:
    - entity: sensor.circuit_living_room_power
      color: "#FFB703"
    - entity: sensor.circuit_garage_power
      color: "#06D6A0"
```

</details>
<br />

**Grid option and vertical layout**:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/rgb-vertical-dark-62f252.png">
  <img src="images/rgb-vertical-light-260a94.png"
    alt="Example vertical"
    width="149"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.hp_envy_6400_series_tri_color_cartridge
name: RVB
icon: mdi:grain
color: yellow
bar_color: green
icon_tap_action:
  action: more-info
layout: vertical
grid_options:
  columns: 3
  rows: 2
```

</details>
<br />

**Battery dashboard**, leveraging theme capabilities and `auto-entities`:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/battery-dashboard-dark-a2e32b.png">
  <img src="images/battery-dashboard-light-462c48.png"
    alt="battery dashboard"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:auto-entities
filter:
  include:
    - attributes:
        device_class: battery
      options:
        type: custom:entity-progress-card
        entity: this.entity_id # remove this line with auto-entities v1.14.1+
        theme: optimal_when_high
        icon_tap_action:
          action: more-info
card:
  square: false
  type: grid
  columns: 2
show_empty: true
card_param: cards
sort:
  method: state
  numeric: true
  ignore_case: false
```

</details>
<br />

**Litter box** — a percentage based on a minimum and maximum quantity:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/litter-box-dark-31d741.png">
  <img src="images/litter-box-light-325102.png"
    alt="Litter box"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.petkit_puramax_2_poids_litiere
min_value: 6
max_value: 12
name: Litter
theme: optimal_when_high
grid_options:
  columns: 6
  rows: 1
```

</details>
<br />

**card-mod/UIX animation** — dynamic animations on the icon:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/rgb-loop-dark-0e323e.png">
  <img src="images/rgb-loop-light-f1da66.png"
    alt="The same card, its icon bouncing (card-mod/UIX)"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.hp_envy_6400_series_tri_color_cartridge
name: RVB
icon: mdi:grain
color: rgb(110, 65, 171)
bar_color: rgb(110, 65, 171)
card_mod:
  style: |-
    .icon {
      animation: boing 3s ease infinite;
      transform-origin: 50% 90%;
    }
    @keyframes boing {
      0% { transform: scale3d(1, 1, 1); }
      7% { transform: scale3d(1.25, 0.75, 1); }
      10% { transform: scale3d(0.75, 1.25, 1); }
      12% { transform: scale3d(1.15, 0.85, 1); }
      16% { transform: scale3d(0.95, 1.05, 1); }
      19% { transform: scale3d(1.05, 0.95, 1); }
      25% { transform: scale3d(1, 1, 1); }
    }
```

</details>
<br />

> [!TIP]
>
> We expose the `.icon` and `.shape` to properly animate the card.

**`vertical-stack-in-card`** — group multiple cards into a cohesive layout,
combined with `auto-entities` for dynamic listing and
[`frameless`](configuration.md#frameless) to strip borders and shadows:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/stack-dark-93a08d.png">
  <img src="images/stack-light-7ecee4.png"
    alt="Eight battery cards in a stack, red when low, green when charged"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:vertical-stack-in-card
cards:
  - type: custom:auto-entities
    filter:
      include:
        - attributes:
            device_class: battery
          options:
            type: custom:entity-progress-card
            entity: this.entity_id # remove this line with auto-entities v1.14.1+
            theme: battery_adaptive
            bar_color_mode: rainbow
            icon_animation: battery_charging
            icon_tap_action:
              action: more-info
            frameless: true
    sort:
      method: state
      numeric: true
      ignore_case: false
    card:
      square: false
      type: grid
      columns: 2
    card_param: cards
```

</details>
<br />

**Native `vertical-stack`** - no custom card needed, just a `tile` and an
`entity-progress-card` on the same entity in one block:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/vertical-stack-dark-01e7c0.png">
  <img src="images/vertical-stack-light-a96601.png"
    alt="Native vertical-stack"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: vertical-stack
cards:
  - type: tile
    entity: sensor.xyz
    name: Tile
    vertical: false
    features_position: bottom
  - type: custom:entity-progress-card
    entity: sensor.xyz
    layout: horizontal
    bar_size: small
```

</details>
<br />

**Native `entities`** - drop it in as one row among regular entities, no wrapper
needed:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/native-entities-dark-df506c.png">
  <img src="images/native-entities-light-ceaee5.png"
    alt="Native entities"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: entities
title: entities
entities:
  - type: custom:entity-progress-card
    entity: sensor.xyz
    layout: horizontal
    bar_size: small
  - entity: sensor.abc
```

</details>
<br />

> [!TIP]
>
> `height` wins outright inside any of these containers - set it explicitly
> (e.g. `height: 100px`) to break out of the container's own sizing.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/native-height-override-dark-708f79.png">
  <img src="images/native-height-override-light-007f89.png"
    alt="height override"
    width="625"/>
</picture>
<br />
<br />

**Native `grid`** - `marginless`/`frameless` fuse the cells into a single
seamless block:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/native-grid-dark-f3c8b9.png">
  <img src="images/native-grid-light-3aac7e.png"
    alt="Native grid"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: grid
square: false
columns: 2
title: Grid Card
cards:
  - type: custom:entity-progress-card
    entity: sensor.ink_black
    bar_color: black
    hide:
      - name
      - icon
    marginless: true
    frameless: true
    height: auto
  - type: custom:entity-progress-card
    entity: sensor.ink_cyan
    bar_color: cyan
    hide:
      - name
      - icon
    marginless: true
    frameless: true
    height: auto
```

</details>
<br />

[🔼 Back to top]

<a id="card-power-features"></a>

#### Recipes

Real-world setups that go beyond a quick config — washing machines brand by
brand, deriving a percentage from a start/end time via a Helper, an SSL
certificate expiry countdown:

- 🧺
  [The Laundry Mystery: Decoding Washer Entities Across Brands](#laundry-mystery)
- 🌀
  [Washing Machine Progress: Three Brands, Three Approaches](#washing-machine-three-brands)
- 🧮 [Cracking a Complex Case with a Simple Helper](#simple-helper)
- 🔒 [Don't Let It Expire! (SSL Certificate Countdown)](#ssl-expiry)
- 🧩 [One base shared by several cards](#one-base-shared-by-several-cards)

[🔼 Back to top]

<a id="card-template"></a>

### Entity Progress Card Template

When the base Card's math doesn't cover your case — multi-sensor formulas,
non-linear scales, conditional colors — this is where you drop into Jinja and
take over.

Best for: every field (`name`, `percent`, `bar_color`, `icon`…) becomes its own
template, so nothing is off-limits. Use it for a water tank's level computed
from a height sensor, a laundry cycle's remaining time derived from a template
sensor, or any percentage that needs conditional logic instead of a fixed
min/max.

> [!NOTE]
>
> The keyword `entity` can be used in Jinja to represent the entity defined at
> the card level.

<a id="card-template-options"></a>

#### Options

<details>
<summary>Show options</summary>

| **Option**                   | **Type**                     | **Default**  | **Description**                                                                | **Link**                                         |
| :--------------------------- | :--------------------------- | :----------- | :----------------------------------------------------------------------------- | :----------------------------------------------- |
| **Data Options**             |                              |              |                                                                                |                                                  |
| `entity`                     | string (optional)            | —            | Entity ID.                                                                     | [Config Ref.][config-entity]                     |
| `fast_refresh`               | boolean (optional)           | `false`      | Refresh `now()` templates every second                                         | [Config Ref.][config-fast_refresh]               |
| **Jinja Options**            |                              |              |                                                                                |                                                  |
| `name`                       | Jinja (optional)             | —            | Renders the customized entity name                                             | [Config Ref.][name-jinja]                        |
| `icon`                       | Jinja (optional)             | —            | Main icon shown on the card                                                    | [Config Ref.][icon-jinja]                        |
| `secondary`                  | Jinja (optional)             | —            | Renders the secondary content (e.g., unit, status, additional info)            | [Config Ref.][secondary-jinja]                   |
| `percent`                    | Jinja (optional)             | —            | Numerical value representing progress (0–100%), affects progress bar width     | [Config Ref.][percent-jinja]                     |
| `color`                      | Jinja (optional)             | —            | Dynamic color for the icon and shape: a color name or any CSS color            | [Config Ref.][color-jinja]                       |
| `bar_color`                  | Jinja (optional)             | —            | Dynamic progress bar color: a color name or any CSS color                      | [Config Ref.][bar_color-jinja]                   |
| **Styling Options**          |                              |              |                                                                                |                                                  |
| `badge_icon`                 | Jinja (optional)             | —            | Dynamic badge icon                                                             | [Config Ref.][config-badge_icon]                 |
| `badge_color`                | Jinja (optional)             | —            | Dynamic badge color                                                            | [Config Ref.][config-badge_color]                |
| `bar_size`                   | string (optional)            | `small`      | Customize the size or thickness of the progress bar.                           | [Config Ref.][config-bar_size]                   |
| `bar_position`               | string (optional)            | `default`    | Position of the progress bar                                                   | [Config Ref.][config-bar_position]               |
| `bar_single_line`            | boolean (optional)           | `false`      | single-line mode for overlay bars                                              | [Config Ref.][config-bar_single_line]            |
| `bar_segments`               | integer ≥ 2 (optional)       | —            | Render bar as discrete segments                                                | [Config Ref.][config-bar_segments]               |
| `bar_ring`                   | object (optional)            | —            | Start, gap and edge of the ring                                                | [Config Ref.][config-bar_ring]                   |
| `bar_effect`                 | string/list/Jinja (optional) | —            | Visual effects for the bar                                                     | [Config Ref.][config-bar_effect]                 |
| `bar_color_mode`             | string (optional)            | `auto`       | Bar fill color rendering mode                                                  | [Config Ref.][config-bar_color_mode]             |
| `bar_max_width`              | string (optional)            | -            | Limits the maximum width of the bar                                            | [Config Ref.][config-bar_max_width]              |
| `bar_aligned`                | boolean/string (optional)    | `false`      | Lines the bar up with the cards sharing its group name                         | [Config Ref.][config-bar_aligned]                |
| `bar_orientation`            | string (optional)            | `ltr`        | Define the direction of the progress bar (e.g., `ltr`, `rtl`).                 | [Config Ref.][config-bar_orientation]            |
| `icon_animation`             | string/Map (optional)        | `none`       | Animate icon on active state                                                   | [Config Ref.][config-icon_animation]             |
| `force_circular_background`  | boolean (optional)           | `false`      | Force icon circle background.                                                  | [Config Ref.][config-force_circular_background]  |
| `trend_indicator`            | string (optional)            | `false`      | Displays trend icons.                                                          | [Config Ref.][config-trend_indicator]            |
| `status_label`               | string/Map (optional)        | —            | Status pill on the card                                                        | [Config Ref.][config-status_label]               |
| `text_effect`                | string (optional)            | `none`       | Text readability effect (`shadow`, `halo`, `outline`, `plate`, `contrast`).    | [Config Ref.][config-text_effect]                |
| `density`                    | string (optional)            | `default`    | Shape preset (`default`, `compact`, `single_line`, `single_column`).           | [Config Ref.][config-density]                    |
| `layout`                     | string (optional)            | `horizontal` | Adjust the overall layout (e.g., `horizontal`, `vertical`).                    | [Config Ref.][config-layout]                     |
| `frameless`                  | boolean (optional)           | `false`      | Remove the default card border and background for a seamless, flat appearance. | [Config Ref.][config-frameless]                  |
| `marginless`                 | boolean (optional)           | `false`      | Remove vertical margin for a more compact template display.                    | [Config Ref.][config-marginless]                 |
| `height`                     | string (optional)            | —            | Card height                                                                    | [Config Ref.][config-height]                     |
| `min_width`                  | string (optional)            | —            | Set a minimum width for the template to ensure consistent layout.              | [Config Ref.][config-min_width]                  |
| `reverse_secondary_info_row` | boolean (optional)           | `false`      | Flip info bar layout.                                                          | [Config Ref.][config-reverse_secondary_info_row] |
| `multiline`                  | boolean (optional)           | `false`      | Split secondary text on 2 lines.                                               | [Config Ref.][config-multiline]                  |
| `content_order`              | list (optional)              | layout's own | Place name, name_info, info, state_content, value and bar on lines.            | [Config Ref.][config-content_order]              |
| `center_zero`                | boolean (optional)           | `false`      | Center the bar on 0.                                                           | [Config Ref.][config-center_zero]                |
| `theme`                      | string (optional)            | —            | Applies a preset theme                                                         | [Config Ref.][config-theme]                      |
| `hide`                       | list (optional)              | —            | Hide parts of the card.                                                        | [Config Ref.][config-hide]                       |
| `watermark`                  | map (optional)               | —            | Adds min/max overlays.                                                         | [Config Ref.][config-watermark]                  |
| `alert_when`                 | map (optional)               | —            | Highlight card on threshold crossing                                           | [Config Ref.][config-alert_when]                 |
| **Behavior & Actions**       |                              |              |                                                                                |                                                  |
| `xyz_action`                 | map (optional)               | see defaults | Configure custom actions (e.g., `tap`, `hold`, etc.).                          | [Config Ref.][config-xyz_action]                 |

</details>
<br />

See [Full Configuration Reference][FCR].

[🔼 Back to top]

<a id="card-template-getting-started"></a>

#### Getting Started

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/template-card-simple-dark-24df96.png">
  <img src="images/template-card-simple-light-3090b8.png"
    alt="Template Card simple example"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card-template
entity: light.led0
icon: |-
  {% if states('light.led0') == 'on' %}
    mdi:ab-testing
  {% else %}
    mdi:abacus
  {% endif %}
name: "{{ state_attr('light.led0', 'friendly_name') }}"
secondary: "{{ states('light.led0') }}"
badge_icon: |-
  {% if states('light.led0') == 'on' %}
    mdi:ab-testing
  {% else %}
    mdi:library
  {% endif %}
badge_color: |-
  {% if states('light.led0') == 'on' %}
    green
  {% else %}
    grey
  {% endif %}
percent: |-
  {% if states('light.led0') == 'on' %}
    {{ (state_attr('light.led0', 'brightness') | float * 100 / 255) | round(2) }}
  {% else %}
    0
  {% endif %}
color: |-
  {% if states('light.led0') == 'on' %}
    orange
  {% else %}
    grey
  {% endif %}
bar_color: |-
  {% if states('light.led0') == 'on' %}
    yellow
  {% else %}
    red
  {% endif %}
watermark:
  low: 10
tap_action:
  action: navigate
  navigation_path: /config
```

</details>
<br />

[🔼 Back to top]

<a id="card-template-power-features"></a>

#### Recipes

A dynamic sun-tracking bar — progress toward the next sunrise/sunset, live
countdown, color that flips with the horizon — entirely computed in Jinja:

- 🌅 [Follow the Sun](#follow-the-sun)

[🔼 Back to top]

<a id="badge"></a>

### Entity Progress Badge

The Card, shrunk to fit a header row — same read at a glance, a fraction of the
space.

Best for: dashboard headers, sidebars, and anywhere a full card would crowd the
layout. Use it for a quick battery or Wi-Fi glance sitting next to your view's
other badges, not as the dashboard's main focus.

<a id="badge-options"></a>

#### Options

<details>
<summary>Show options</summary>

| **Option**                   | **Type**               | **Default**               | **Description**                       | **Link**                                         |
| :--------------------------- | :--------------------- | :------------------------ | :------------------------------------ | :----------------------------------------------- |
| **Data Options**             |                        |                           |                                       |                                                  |
| `entity`                     | string (required)      | —                         | Main entity ID                        | [Config Ref.][config-entity]                     |
| `attribute`                  | string (optional)      | depends on entity         | Attribute to use as value             | [Config Ref.][config-attribute]                  |
| `name`                       | string (optional)      | entity name               | Custom name to show                   | [Config Ref.][config-name]                       |
| `unit`                       | string (optional)      | `auto`                    | Unit displayed                        | [Config Ref.][config-unit]                       |
| `decimal`                    | integer (optional)     | context-based             | Number of decimal places              | [Config Ref.][config-decimal]                    |
| `min_value`                  | float/Map (optional)   | `0` or `-100`             | Min for progress calculation          | [Config Ref.][config-min_value]                  |
| `max_value`                  | float/Map (optional)   | `100`                     | Max for progress calculation          | [Config Ref.][config-max_value]                  |
| `reverse`                    | boolean (optional)     | depends on entity         | Countdown-style behavior              | [Config Ref.][config-reverse]                    |
| `state_content`              | string/list (optional) | depends on domain         | Attribute to show near value          | [Config Ref.][config-state_content]              |
| `custom_info`                | Jinja (optional)       | —                         | Extra info near value                 | [Config Ref.][config-custom_info]                |
| `name_info`                  | Jinja (optional)       | —                         | Extra info near name                  | [Config Ref.][config-name_info]                  |
| `bar_stack`                  | Map (optional)         | —                         | Combine several entities in one bar   | [Config Ref.][config-bar_stack]                  |
| **Styling Options**          |                        |                           |                                       |                                                  |
| `icon`                       | string (optional)      | —                         | Icon override                         | [Config Ref.][config-icon]                       |
| `color`                      | string (optional)      | based on entity           | Icon color                            | [Config Ref.][config-color]                      |
| `bar_color`                  | string (optional)      | `var(--state-icon-color)` | Color of progress bar                 | [Config Ref.][config-bar_color]                  |
| `bar_size`                   | string (optional)      | `small`                   | Size of the progress bar              | [Config Ref.][config-bar_size]                   |
| `bar_position`               | string (optional)      | `default`                 | Bar under the text or around the icon | [Config Ref.][config-bar_position]               |
| `bar_segments`               | integer ≥ 2 (optional) | —                         | Render bar as discrete segments       | [Config Ref.][config-bar_segments]               |
| `bar_ring`                   | object (optional)      | —                         | Start, gap and edge of the ring       | [Config Ref.][config-bar_ring]                   |
| `bar_effect`                 | string/list/jinja      | —                         | Visual effects for the bar            | [Config Ref.][config-bar_effect]                 |
| `bar_color_mode`             | string (optional)      | `auto`                    | Bar fill color rendering mode         | [Config Ref.][config-bar_color_mode]             |
| `bar_scale`                  | string (optional)      | `linear`                  | Value-to-width mapping (linear/log)   | [Config Ref.][config-bar_scale]                  |
| `bar_orientation`            | string (optional)      | `ltr`                     | Bar direction                         | [Config Ref.][config-bar_orientation]            |
| `frameless`                  | boolean (optional)     | `false`                   | Remove card frame                     | [Config Ref.][config-frameless]                  |
| `marginless`                 | boolean (optional)     | `false`                   | Remove top/bottom margin              | [Config Ref.][config-marginless]                 |
| `min_width`                  | string (optional)      | —                         | Minimum width                         | [Config Ref.][config-min_width]                  |
| `reverse_secondary_info_row` | boolean (optional)     | `false`                   | Flip info bar layout                  | [Config Ref.][config-reverse_secondary_info_row] |
| `unit_spacing`               | string (optional)      | `auto`                    | Controls space between value and unit | [Config Ref.][config-unit_spacing]               |
| `unit_position`              | string (optional)      | `after`                   | Unit before or after the value        | [Config Ref.][config-unit_position]              |
| `value_compact`              | boolean (optional)     | `false`                   | Shorten large values (1.2 kW)         | [Config Ref.][config-value_compact]              |
| `value_sign`                 | boolean (optional)     | `false`                   | Always show the +/- sign              | [Config Ref.][config-value_sign]                 |
| `center_zero`                | boolean (optional)     | `false`                   | Center the bar on 0                   | [Config Ref.][config-center_zero]                |
| `theme`                      | string (optional)      | —                         | Applies a preset theme                | [Config Ref.][config-theme]                      |
| `custom_theme`               | list (optional)        | —                         | Define color thresholds               | [Config Ref.][config-custom_theme]               |
| `interpolate`                | boolean (optional)     | `false`                   | Enables smooth color transition       | [Config Ref.][config-interpolate]                |
| `hide`                       | list (optional)        | —                         | Hide parts of the card                | [Config Ref.][config-hide]                       |
| `watermark`                  | map (optional)         | —                         | Adds min/max overlays                 | [Config Ref.][config-watermark]                  |
| `alert_when`                 | map (optional)         | —                         | Highlight card on threshold crossing  | [Config Ref.][config-alert_when]                 |
| **Behavior And Actions**     |                        |                           |                                       |                                                  |
| `xyz_action`                 | map (optional)         | see defaults              | Tap/double/hold actions               | [Config Ref.][config-xyz_action]                 |

</details>
<br />

See [Full Configuration Reference][FCR]. We use the same syntax as the card.

[🔼 Back to top]

<a id="badge-getting-started"></a>

#### Getting Started

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/kitchen-fan-dark-8d4006.png">
  <img src="images/kitchen-fan-light-95093c.png"
    alt="Badge simple example"
    width="162"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-badge
entity: sensor.xyz
name: Kitchen
decimal: 1
icon: mdi:air-conditioner
```

</details>
<br />

**With a theme and a bar effect** — same idea, dressed up for a header view:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/badge-shimmer-dark-56539b.png">
  <img src="images/badge-shimmer-light-a7b2b5.png"
    alt="Badge with theme and bar effect"
    width="178"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-badge
entity: sensor.living_room_battery
theme: optimal_when_high
bar_effect: shimmer
```

</details>
<br />

[🔼 Back to top]

<a id="badge-template"></a>

### Entity Progress Badge Template

Same shrink, but Jinja-powered end to end — for when a badge needs the same
custom math as the Card Template.

Best for: the same conditional logic and multi-sensor formulas as the Card
Template, at badge size. Use it when a header row needs a computed percentage —
a tank level, a custom quota — instead of a value Home Assistant already exposes
directly.

> [!NOTE]
>
> The keyword `entity` can be used in Jinja to represent the entity defined at
> the card level.

<a id="badge-template-options"></a>

#### Options

<details>
<summary>Show options</summary>

| **Option**                   | **Type**                     | **Default**  | **Description**                                                                | **Link**                                         |
| :--------------------------- | :--------------------------- | :----------- | :----------------------------------------------------------------------------- | :----------------------------------------------- |
| **Data Options**             |                              |              |                                                                                |                                                  |
| `entity`                     | string (optional)            | —            | Entity ID.                                                                     | [Config Ref.][config-entity]                     |
| `fast_refresh`               | boolean (optional)           | `false`      | Refresh `now()` templates every second                                         | [Config Ref.][config-fast_refresh]               |
| **Jinja Options**            |                              |              |                                                                                |                                                  |
| `name`                       | Jinja (optional)             | —            | Renders the customized entity name                                             | [Config Ref.][name-jinja]                        |
| `icon`                       | Jinja (optional)             | —            | Main icon shown on the card                                                    | [Config Ref.][icon-jinja]                        |
| `secondary`                  | Jinja (optional)             | —            | Renders the secondary content (e.g., unit, status, additional info)            | [Config Ref.][secondary-jinja]                   |
| `percent`                    | Jinja (optional)             | —            | Numerical value representing progress (0–100%), affects progress bar width     | [Config Ref.][percent-jinja]                     |
| `color`                      | Jinja (optional)             | —            | Dynamic color for the icon and shape: a color name or any CSS color            | [Config Ref.][color-jinja]                       |
| `bar_color`                  | Jinja (optional)             | —            | Dynamic progress bar color: a color name or any CSS color                      | [Config Ref.][bar_color-jinja]                   |
| **Styling Options**          |                              |              |                                                                                |                                                  |
| `bar_size`                   | string (optional)            | `small`      | Customize the size or thickness of the progress bar.                           | [Config Ref.][config-bar_size]                   |
| `bar_position`               | string (optional)            | `default`    | Bar under the text or around the icon                                          | [Config Ref.][config-bar_position]               |
| `bar_segments`               | integer ≥ 2 (optional)       | —            | Render bar as discrete segments                                                | [Config Ref.][config-bar_segments]               |
| `bar_ring`                   | object (optional)            | —            | Start, gap and edge of the ring                                                | [Config Ref.][config-bar_ring]                   |
| `bar_effect`                 | string/list/Jinja (optional) | —            | Visual effects for the bar                                                     | [Config Ref.][config-bar_effect]                 |
| `bar_color_mode`             | string (optional)            | `auto`       | Bar fill color rendering mode                                                  | [Config Ref.][config-bar_color_mode]             |
| `bar_orientation`            | string (optional)            | `ltr`        | Define the direction of the progress bar (e.g., `ltr`, `rtl`).                 | [Config Ref.][config-bar_orientation]            |
| `frameless`                  | boolean (optional)           | `false`      | Remove the default card border and background for a seamless, flat appearance. | [Config Ref.][config-frameless]                  |
| `marginless`                 | boolean (optional)           | `false`      | Remove vertical margin for a more compact template display.                    | [Config Ref.][config-marginless]                 |
| `min_width`                  | string (optional)            | —            | Set a minimum width for the template to ensure consistent layout.              | [Config Ref.][config-min_width]                  |
| `reverse_secondary_info_row` | boolean (optional)           | `false`      | Flip info bar layout.                                                          | [Config Ref.][config-reverse_secondary_info_row] |
| `center_zero`                | boolean (optional)           | `false`      | Center the bar on 0.                                                           | [Config Ref.][config-center_zero]                |
| `theme`                      | string (optional)            | —            | Applies a preset theme                                                         | [Config Ref.][config-theme]                      |
| `hide`                       | list (optional)              | —            | Hide parts of the card.                                                        | [Config Ref.][config-hide]                       |
| `watermark`                  | map (optional)               | —            | Adds min/max overlays.                                                         | [Config Ref.][config-watermark]                  |
| `alert_when`                 | map (optional)               | —            | Highlight card on threshold crossing                                           | [Config Ref.][config-alert_when]                 |
| **Behavior & Actions**       |                              |              |                                                                                |                                                  |
| `xyz_action`                 | map (optional)               | see defaults | Configure custom actions (e.g., `tap`, `hold`, etc.).                          | [Config Ref.][config-xyz_action]                 |

</details>
<br />

See [Full Configuration Reference][FCR].

[🔼 Back to top]

<a id="badge-template-getting-started"></a>

#### Getting Started

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/demo-light-dark-f90346.png">
  <img src="images/demo-light-light-355d4b.png"
    alt="Badge Template simple example"
    width="162"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-badge-template
entity: light.led0
icon: |-
  {% if states('light.led0') == 'on' %}
    mdi:ab-testing
  {% else %}
    mdi:abacus
  {% endif %}
name: "{{ state_attr('light.led0', 'friendly_name') }}"
secondary: "{{ states('light.led0') }}"
percent: |-
  {% if states('light.led0') == 'on' %}
    {{ (state_attr('light.led0', 'brightness') | float * 100 / 255) | round(2) }}
  {% else %}
    0
  {% endif %}
```

</details>
<br />

**Color escalation** — three-way severity, computed entirely in Jinja:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/disk-usage-dark-53ff18.png">
  <img src="images/disk-usage-light-6b1be5.png"
    alt="Badge Template color escalation"
    width="192"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-badge-template
entity: sensor.disk_usage
icon: mdi:harddisk
name: "{{ state_attr('sensor.disk_usage', 'friendly_name') }}"
secondary: "{{ states('sensor.disk_usage') }}%"
percent: "{{ states('sensor.disk_usage') | float(0) }}"
color: |-
  {% set v = states('sensor.disk_usage') | float(0) %}
  {% if v > 90 %}
    red
  {% elif v > 75 %}
    orange
  {% else %}
    green
  {% endif %}
```

</details>
<br />

[🔼 Back to top]

<a id="tile-feature"></a>

### Entity Progress Tile Feature

The **Entity Progress Tile Feature** (`entity-progress-feature`) embeds a
progress bar directly inside a standard Home Assistant **Tile** card. It renders
as a native feature row and supports overlay positions (`top`, `bottom`) that
anchor the bar to the card edge without increasing the tile height.

Best for: staying inside the Tile card's own layout — its icon, its name, its
tap actions — instead of adding a second card next to it. Use it when a Tile
already shows the entity you care about and just needs a progress row bolted on,
not a replacement.

<a id="tile-feature-options"></a>

#### Options

<details>
<summary>Show options</summary>

| **Option**          | **Type**               | **Default**               | **Description**                     | **Link**                              |
| :------------------ | :--------------------- | :------------------------ | :---------------------------------- | :------------------------------------ |
| **Data Options**    |                        |                           |                                     |                                       |
| `entity`            | string (optional)      | the Tile's entity         | Main entity ID                      | [Config Ref.][config-entity]          |
| `attribute`         | string (optional)      | depends on entity         | Attribute to use as value           | [Config Ref.][config-attribute]       |
| `min_value`         | float/Map (optional)   | `0`                       | Min for progress calculation        | [Config Ref.][config-min_value]       |
| `max_value`         | float/Map (optional)   | `100`                     | Max for progress calculation        | [Config Ref.][config-max_value]       |
| **Styling Options** |                        |                           |                                     |                                       |
| `bar_color`         | string (optional)      | `var(--state-icon-color)` | Color of progress bar               | [Config Ref.][config-bar_color]       |
| `bar_size`          | string (optional)      | `xlarge`                  | Size of the progress bar            | [Config Ref.][config-bar_size]        |
| `bar_orientation`   | string (optional)      | `ltr`                     | Bar direction                       | [Config Ref.][config-bar_orientation] |
| `bar_color_mode`    | string (optional)      | `auto`                    | Bar fill color rendering mode       | [Config Ref.][config-bar_color_mode]  |
| `bar_scale`         | string (optional)      | `linear`                  | Value-to-width mapping (linear/log) | [Config Ref.][config-bar_scale]       |
| `bar_effect`        | string/list/jinja      | —                         | Visual effects for the bar          | [Config Ref.][config-bar_effect]      |
| `bar_position`      | string (optional)      | `default`                 | Position of the bar inside the tile | [Config Ref.][config-bar_position]    |
| `bar_segments`      | integer ≥ 2 (optional) | —                         | Render bar as discrete segments     | [Config Ref.][config-bar_segments]    |
| `center_zero`       | boolean/map (optional) | `false`                   | Center the bar on 0                 | [Config Ref.][config-center_zero]     |
| `theme`             | string (optional)      | —                         | Applies a preset theme              | [Config Ref.][config-theme]           |
| `custom_theme`      | list (optional)        | —                         | Define color thresholds             | [Config Ref.][config-custom_theme]    |
| `interpolate`       | boolean (optional)     | `false`                   | Enables smooth color transition     | [Config Ref.][config-interpolate]     |
| `watermark`         | map (optional)         | —                         | Adds min/max overlays               | [Config Ref.][config-watermark]       |
| `peak_marker`       | Map (optional)         | —                         | Min/max/average marks from history  | [Config Ref.][config-peak_marker]     |
| **Bar Stack**       |                        |                           |                                     |                                       |
| `bar_stack`         | Map (optional)         | —                         | Combine several entities in one bar | [Config Ref.][config-bar_stack]       |

</details>
<br />

See [Full Configuration Reference][FCR].

[🔼 Back to top]

<a id="tile-feature-getting-started"></a>

#### Getting Started

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/tile-feature-simple-dark-afbffe.png">
  <img src="images/tile-feature-simple-light-074ff9.png"
    alt="Tile Feature simple example"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: tile
entity: sensor.battery_level
features:
  - type: custom:entity-progress-feature
    entity: sensor.battery_level
```

</details>
<br />

**Overlay mode** — anchor the bar to the top or bottom of the tile without
increasing the card height:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/tile-feature-overlay-dark-b70696.png">
  <img src="images/tile-feature-overlay-light-3e3795.png"
    alt="Tile Feature overlay mode"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: tile
entity: sensor.battery_level
features:
  - type: custom:entity-progress-feature
    entity: sensor.battery_level
    bar_position: bottom
    theme: optimal_when_high
    bar_color_mode: segment
    watermark:
      type: striped
      opacity: 0.4
      low:
        value: 20
        color: white
      high:
        value: 80
        color: white
```

</details>
<br />

[🔼 Back to top]

<a id="multi"></a>

### Entity Progress Multi-Card / Multi-Feature

Several entities, one card: instead of a wall of individual bars, stack them
under a single header.

Best for: keeping a related group visually together without eating a grid cell
per entity. Use it for a room's three window sensors, a car's tire pressures, or
any small cluster of bars that only makes sense read side by side.

`entity-progress-multi-card` and `entity-progress-multi-feature` stack several
progress bars into a single card or a single Tile feature, instead of one bar
per entity/feature. Each bar is a real `entity-progress-card` in
`density: single_line` (`single_column` with `layout: vertical`), so it keeps
its own colors, its own state and its own scale: a `number` row without
`max_value` fills its bar on the entity's own range. A tap on a row's icon acts
as on a single card, and can toggle a light; `icon_tap_action: { action: none }`
turns that off.

<a id="multi-options"></a>

#### Options

<details>
<summary>Show options</summary>

| **Option**                   | **Type**                  | **Default**                                   | **Description**                                                          | **Link**                                         |
| :--------------------------- | :------------------------ | :-------------------------------------------- | :----------------------------------------------------------------------- | :----------------------------------------------- |
| `entities`                   | list (required)           | —                                             | List of row configs, at minimum an `entity` each                         | [Config Ref.][config-entities]                   |
| `reverse_secondary_info_row` | boolean (optional)        | `false`                                       | Puts the bar before the text instead of after it                         | [Config Ref.][config-reverse_secondary_info_row] |
| `bar_aligned`                | boolean/string (optional) | `true`                                        | Every row's bar starts at the same x                                     | [Config Ref.][config-bar_aligned]                |
| `rows`                       | integer (optional)        | one row per entity, `3` in `layout: vertical` | `entity-progress-multi-card` only — Sections grid row span               | [Config Ref.][config-rows]                       |
| `layout` / `bar_position`    | string (optional)         | `horizontal` / `default`                      | `entity-progress-multi-card` only — rows as columns, bar behind the text | [Config Ref.][config-multi-layout]               |

</details>
<br />

Any option set at the top level (outside `entities`) applies to every item as a
shared default; a row can override it individually. `bar_size` defaults to
`small` for every row — pick `xsmall` to fit more rows in the same space.

Each row is a whole [`entity-progress-card`](configuration.md#standard) in
[`density: single_line`](configuration.md#density), so it shows its value by
default and takes the card's own options. Use `hide: ['value']` to turn the
value off, and `hide: ['icon', 'name']` for bars and values alone. A row takes
every [Card option](#card-options) except `layout`, `bar_position`,
`bar_single_line`, `density`, `frameless`, `marginless`, `multiline`, `height`
and `min_width`: the multi-card sets those for all its rows. A Multi-Feature row
also goes without the icon actions, `force_circular_background`,
`trend_indicator`, `status_label`, `badge_icon`, `badge_color` and `alert_when`,
and hides its icon and name unless you set `hide: []`.

Rows are plain cards, not Template cards: `color` and `bar_color` take fixed
values, not Jinja. For a color that follows the value, use
[`theme`](configuration.md#theme) or
[`custom_theme`](configuration.md#custom_theme); for a color that depends on a
condition, stack Template cards instead of a Multi-Card (see
[One base shared by several cards](#one-base-shared-by-several-cards)). The
other Jinja options of a row, such as `name_info`, work as on a single card.

**Lining the bars up.** A Multi does it on its own:
[`bar_aligned`](configuration.md#bar_aligned), on by default, gives every row
the text column of the widest, so `9%` and `78%` leave their bars starting at
the same x. [`bar_max_width`](configuration.md#bar_max_width) pins the **bar**
instead, and the text takes what is left. `bar_aligned: false` lets each row
size its own text.

See [Full Configuration Reference][FCR].

[🔼 Back to top]

<a id="multi-getting-started"></a>

#### Getting Started

**Standalone card**:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/multi-card-standalone-dark-bca4bc.png">
  <img src="images/multi-card-standalone-light-beebee.png"
    alt="Multi-Card standalone"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-multi-card
bar_size: small
decimal: 0
hide:
  - icon
  - name
entities:
  - entity: sensor.printer_black_cartridge
    bar_color: black
  - entity: sensor.printer_cyan_cartridge
    bar_color: cyan
  - entity: sensor.printer_magenta_cartridge
    bar_color: magenta
  - entity: sensor.printer_yellow_cartridge
    bar_color: yellow
```

</details>
<br />

**The bar behind the text**: `bar_position: overlay` fills each row with its
bar, the name on the left and the value on the right. `text_effect: outline`
keeps them readable over the fill:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/multi-card-overlay-dark-e3dc2e.png">
  <img src="images/multi-card-overlay-light-7480b8.png"
    alt="Multi-Card with each bar behind its name and value"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-multi-card
bar_position: overlay
theme: optimal_when_high
text_effect: outline
decimal: 0
entities:
  - entity: sensor.doorbell_battery
    name: Doorbell
    icon: mdi:doorbell
  - entity: sensor.thermostat_battery
    name: Thermostat
    icon: mdi:thermostat
  - entity: sensor.remote_battery
    name: Remote
    icon: mdi:remote
  - entity: sensor.vacuum_battery
    name: Vacuum
    icon: mdi:robot-vacuum
grid_options:
  rows: 3
```

A single card does the same with `density: single_line` and
`bar_position: overlay`.

</details>
<br />

**Inside a Tile card**:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/multi-feature-tile-dark-d6bcb5.png">
  <img src="images/multi-feature-tile-light-6cae22.png"
    alt="Multi-Feature inside a Tile card"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: tile
entity: sensor.printer
name: Printer
features:
  - type: custom:entity-progress-multi-feature
    bar_size: xsmall
    hide:
      - icon
      - name
      - secondary_info
    entities:
      - entity: sensor.printer_black_cartridge
        bar_color: black
      - entity: sensor.printer_cyan_cartridge
        bar_color: cyan
      - entity: sensor.printer_magenta_cartridge
        bar_color: magenta
      - entity: sensor.printer_yellow_cartridge
        bar_color: yellow
grid_options:
  columns: 4
  rows: 1
```

</details>
<br />

[🔼 Back to top]

<a id="effects-formatting"></a>

## Effects & formatting

Shown here on the Card. Most of these options work on other variants too: the
[option map](option-map.md) says which.

### Visual Effects

Most of what makes this card feel alive doesn't show up in a static screenshot.
Each animation below is captured straight from
[`docs/demo-dashboard.yaml`](demo-dashboard.yaml) — the card's own showroom — so
what you see is exactly what you get, at real speed.

With a capture below: [`bar_effect`](#effect-bar-effects),
[`bar_segments`](#effect-bar-segments), [`bar_ring`](#effect-bar-ring),
[`interpolate`](#effect-interpolate),
[`force_circular_background`](#effect-force-circular-background),
[`icon_animation`](#effect-icon-animation), [`alert_when`](#effect-alert-when),
[`watermark`](#effect-watermark), [`bar_color_mode`](#effect-segment),
[`status_label`](#effect-status-label),
[`trend_indicator`](#effect-trend-indicator),
[`peak_marker`](#effect-peak-marker), [`custom_theme`](#effect-custom-theme),
[`bar_stack`](#effect-bar-stack), [`center_zero`](#effect-center-zero),
[`hide: [shape]`](#effect-hide-shape) and
[`density: compact`](#effect-density-compact). Every other option, such as
[`bar_orientation`](configuration.md#bar_orientation) or
[`layout`](configuration.md#layout), is documented in
[`configuration.md`](configuration.md).

<a id="effect-bar-effects"></a>

#### `bar_effect`: shimmer, wave, boil, gradient, glass, radius

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-shimmer-dark-650810.png">
  <img src="images/effect-shimmer-light-bb0bd8.png"
    alt="A light sweep looping across a battery bar (shimmer)"
    width="308"/>
</picture>

A light sweep loops continuously across the bar — the "still working" cue for
anything long-running. Combinable (`[radius, shimmer]`), reversible
(`shimmer_reverse`, `gradient_reverse`).

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.phone_battery
theme: critical_when_low
bar_effect:
  - shimmer
```

</details>

`critical_when_low` turns red under 10 %; for another limit, e.g. 20 %, see
[`custom_theme`](#effect-custom-theme).

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-wave-dark-08a7f2.png">
  <img src="images/effect-wave-light-0eac6e.png"
    alt="Water filling a battery card, waves drifting on top (wave)"
    width="308"/>
</picture>

`wave` turns an upright fill into water: two drifting crests, bubbles rising
through it.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.phone_battery
bar_position: background
bar_orientation: up
bar_effect:
  - wave
grid_options:
  columns: 6
  rows: 2
```

</details>

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-boil-dark-1592a5.png">
  <img src="images/effect-boil-light-a2f359.png"
    alt="A kettle card: water at the boil, steam rising off it (boil)"
    width="308"/>
</picture>

`boil` brings that water to the boil: it rolls under the surface and steam rises
off it — for a kettle, a water heater or a sauna. A `max_value` above the
boiling point leaves room for the steam.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.kettle_temperature
name: Kettle
icon: mdi:kettle
max_value: 150
bar_position: background
bar_orientation: up
bar_effect:
  - boil
grid_options:
  columns: 6
  rows: 2
```

With a template, the water only boils once it is hot:

```yaml
bar_effect: >-
  {{ 'boil' if states('sensor.kettle_temperature') | float(0) > 90 else 'wave' }}
```

</details>

See [`bar_effect`](configuration.md#bar_effect) for the full list.

[🔼 Back to top]

<a id="effect-bar-segments"></a>

#### `bar_segments`: discrete blocks instead of a continuous fill

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-bar-segments-dark-57a697.png">
  <img src="images/effect-bar-segments-light-bcb482.png"
    alt="A battery bar at 42 % split into ten blocks"
    width="308"/>
</picture>

Battery-cell style — both the track and the fill are split into blocks, gaps
visible on both the empty and filled portions:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.battery
bar_segments: 10
```

</details>

Works with any orientation, size and effect, and with every color mode but
`rainbow_full` and `segment_full`. It has no effect with
[`bar_stack`](#effect-bar-stack).

[🔼 Back to top]

<a id="effect-bar-ring"></a>

#### `bar_ring`: shape the ring around the icon

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-bar-ring-dark-94518c.png">
  <img src="images/effect-bar-ring-light-4b3285.png"
    alt="Four rings around a battery icon: dial, segments, hard and soft edge"
    width="625"/>
</picture>

With [`bar_position: icon`][config-bar_position], the bar is a ring around the
icon. `bar_ring` opens it like a dial, and `softness` sets how its inner edge
blends: `0` for a crisp edge, a few pixels for a glow:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.battery
bar_position: icon
bar_ring:
  start: 225
  gap: 90
```

```yaml
type: custom:entity-progress-card
entity: sensor.battery
bar_position: icon
bar_size: xlarge
bar_ring:
  softness: 0
```

</details>

[`bar_segments`](#effect-bar-segments) cuts the ring into blocks too.
[`bar_effect: radius`][config-bar_effect] rounds its ends. `--epb-ring-softness`
sets the softness for a whole theme.

[🔼 Back to top]

<a id="effect-interpolate"></a>

#### `interpolate`: smooth color transitions between zones

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-interpolate-dark-58644a.png">
  <img src="images/effect-interpolate-light-132ff7.png"
    alt="A litter level at 20 %, its color blended between two zones"
    width="308"/>
</picture>

Without it, `custom_theme` zones cut sharply from one color to the next. With
it, the color blends smoothly as the value crosses each boundary:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.tank_level
interpolate: true
custom_theme:
  - min: 0
    max: 50
    color: red
  - min: 50
    max: 100
    color: green
```

</details>

[🔼 Back to top]

<a id="effect-force-circular-background"></a>

#### `force_circular_background`: the icon's circle, always on

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-force-circular-background-dark-71f31a.png">
  <img src="images/effect-force-circular-background-light-3bd067.png"
    alt="An idle timer whose icon keeps its round grey disc"
    width="308"/>
</picture>

The opposite of [`hide: [shape]`](#effect-hide-shape) — forces the circular
background behind the icon regardless of HA version, entity domain, or action
configured, for a consistent Mushroom-style look everywhere:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: timer.living_room
force_circular_background: true
```

</details>

[🔼 Back to top]

<a id="effect-icon-animation"></a>

#### `icon_animation`: washing_machine, battery_charging, spin, ping

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-icon-animation-dark-068fd2.png">
  <img src="images/effect-icon-animation-light-a3c384.png"
    alt="Animated icons: a washing machine, a charging battery, a fan, a light"
    width="638"/>
</picture>

The icon itself reacts to what the entity is actually doing. `washing_machine`
and `battery_charging` check the entity's own domain-specific status, no config
needed beyond the name; the rest (`spin`, `pulse`, `bounce`, `shake`, `ping`,
`reveal`) play on any entity with a genuine active/inactive state — see
[`icon_animation`](configuration.md#icon_animation) for exactly how each one is
detected. In the capture, top row: washing machine, EV; bottom row: fan, light,
in the order of the code blocks below.

<br />
<details>
<summary>Washing Machine - Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.washing_machine_progress
icon_animation: washing_machine
```

</details>

<details>
<summary>EV - Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.ev_battery
icon_animation: battery_charging
```

</details>

<details>
<summary>Fan - Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: fan.living_room
icon_animation: spin
```

</details>

`ping` sends a wave out of the icon every 2 seconds, over and over:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-icon-ping-dark-2d13b3.png">
  <img src="images/effect-icon-ping-light-99f82e.png"
    alt="A light card, a wave bursting out of its icon again and again (ping)"
    width="308"/>
</picture>

<details>
<summary>Light - Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: light.living_room
icon_animation: ping
```

</details>
<br />

The animation can also follow the device: with `jinja` returning a `speed`
(`slow`, `normal` or `fast`, for `spin` and `pulse`), the icon of a fan with a
speed turns faster when it blows harder. On the Card, the Template Card and the
rows of a Multi:
<details>
<summary>Fan speed - Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: fan.living_room
icon_animation:
  effect: spin
  jinja: >-
    {% set speed = state_attr('fan.living_room', 'percentage') | int(0) %}
    {{ {'speed': 'slow' if speed < 34 else 'normal' if speed < 67 else 'fast'}
       if speed > 0 else false }}
```

</details>
<br />

Pair `icon_animation: battery_charging` with
[`theme: battery_adaptive`](configuration.md#theme) and the **bar** reacts too,
not just the icon: both use the same charging detection:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/battery-charging-dark-41439e.png">
  <img src="images/battery-charging-light-4e6f2e.png"
    alt="theme: battery_adaptive"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.ev_battery
theme: battery_adaptive
bar_color_mode: rainbow_full
icon_animation: battery_charging
```

</details>
<br />

[🔼 Back to top]

<a id="effect-alert-when"></a>

#### `alert_when`: the card reacts on its own

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/alert-pulsing-dark-7e8bdd.png">
  <img src="images/alert-pulsing-light-51bb08.png"
    alt="A ring bursting around the card when the value crosses a threshold"
    width="358"/>
</picture>

A ring bursts around the card the moment a threshold is crossed — impossible to
miss on a wall-mounted dashboard.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.disk_usage
name: Disk Usage
icon: mdi:harddisk
theme: critical_when_high
alert_when:
  above: 80
  color: red
  highlight: border
  animation: ping
```

</details>
<br />

`highlight: label` reuses the [`status_label`](configuration.md#status_label)
pill instead of touching the border/background — a fixed piece of text that only
shows up while the alert is actually active:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-alert-label-dark-41dacb.png">
  <img src="images/effect-alert-label-light-b46c79.png"
    alt="alert_when highlight: label"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.server_disk_usage
alert_when:
  above: 90
  color: red
  highlight: label
  label: "HIGH"
```

</details>
<br />

<details>
<summary>
  The threshold itself doesn't have to be a fixed number either — an entity:
  Show YAML
</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.cpu_temperature
alert_when:
  above:
    entity: sensor.cpu_temperature_limit
  color: red
```

</details>

<details>
<summary>
  or a full Jinja condition, returning an object to override just that push
  (anything left out falls back to the static value below):
  Show YAML
</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.cpu_temperature
alert_when:
  jinja: >-
    {% set t = states('sensor.cpu_temperature') | float(0) %}
    {% if t > 90 %}{{ {'color': 'red', 'animation': 'ping'} }}
    {% elif t > 80 %}{{ {'color': 'orange'} }}
    {% else %}false{% endif %}
  color: red
  animation: static
```

</details>
<br />

`highlight: background` paints the whole card instead of just the border -
`animation: blink` toggles it on and off instead of a single pulse:

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.cpu_temperature
alert_when:
  below: 10
  color: orange
  highlight: background
  animation: blink
```

</details>
<br />

See [`alert_when`](configuration.md#alert_when) for every
`highlight`/`animation` combination, and `watermark`/`min_value`/`max_value` for
the same entity-or-Jinja pattern applied to thresholds that don't alert.

[🔼 Back to top]

<a id="effect-watermark"></a>

#### `watermark`: markers without leaving the bar

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-watermark-dark-68f3ff.png">
  <img src="images/effect-watermark-light-d3101b.png"
    alt="watermark types"
    width="308"/>
</picture>

Low/high reference lines drawn directly on the bar — six styles
(`blended`/`area`/`striped`/`triangle`/`round`/`line`), each reading differently
at a glance:

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/all-watermark-dark-94af50.png">
  <img src="images/all-watermark-light-8c880c.png"
    alt="all watermark types"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.water_tank_level
watermark:
  low:
    value: 20
    color: red
  high:
    value: 80
    color: green
  type: striped
```

</details>
<br />

That's `type: striped` - see [`watermark`](configuration.md#watermark) for what
the other five (`blended`, `area`, `triangle`, `round`, `line`) each look like.

[🔼 Back to top]

<a id="effect-segment"></a>

#### `bar_color_mode: segment`: theme zones as distinct blocks

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-segment-dark-7e699d.png">
  <img src="images/effect-segment-light-74b70a.png"
    alt="A temperature bar drawn in the theme's color blocks"
    width="308"/>
</picture>

Each theme zone renders as its own colored block, visible up to the current
value — useful to see at a glance how far through each zone the entity has
progressed, instead of one flat fill color.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.outdoor_temperature
theme: temperature
max_value: 40
bar_color_mode: segment
```

</details>
<br />

[🔼 Back to top]

<a id="effect-segment-full"></a>

#### `bar_color_mode: segment_full`: every zone, always visible

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-segment-full-dark-920458.png">
  <img src="images/effect-segment-full-light-fec3cb.png"
    alt="A battery bar showing all its color zones, a marker at 42 %"
    width="308"/>
</picture>

Every theme zone stays on the bar, end to end, and a marker shows the value:
good or bad, at a glance. Unlike `segment`, the zones ahead are visible too.
[`bar_segments`](#effect-bar-segments) has no effect here.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.phone_battery
theme: optimal_when_high
bar_color_mode: segment_full
```

</details>
<br />

[🔼 Back to top]

<a id="effect-rainbow"></a>

#### `bar_color_mode: rainbow_full`: the whole theme, always visible

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-rainbow-full-dark-332f3c.png">
  <img src="images/effect-rainbow-full-light-1052d3.png"
    alt="bar_color_mode: rainbow_full"
    width="308"/>
</picture>

The track shows the theme's complete gradient end to end, with a marker sliding
along it — useful when the zones themselves matter more than how full the bar
is.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.outdoor_temperature
theme: temperature
max_value: 40
bar_color_mode: rainbow_full
```

</details>
<br />

See [`bar_color_mode`](configuration.md#bar_color_mode) for `segment` and plain
`rainbow`.

[🔼 Back to top]

<a id="effect-status-label"></a>

#### `status_label`: a GitHub-style pill, colored automatically

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-status-label-dark-bff5a0.png">
  <img src="images/effect-status-label-light-de7ec5.png"
    alt="Four temperatures, each with a pill: glacial, cool, temperate, scorching"
    width="625"/>
</picture>

A short piece of text — `glacial`, `scorching`, `ok` — with no color to pick
yourself: the pill's background/border/text are derived from whatever color the
bar is already showing (theme zone, `custom_theme` zone, or a plain
`bar_color`), the same recipe GitHub's own issue labels use. Established
weather-report terms instead of a plain cold/hot split, still just a Jinja
condition on the value — no zone list to keep in sync with the theme.

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.outdoor_temperature
theme: temperature
max_value: 40
status_label:
  jinja: >-
    {% set t = states('sensor.outdoor_temperature') | float(none) %}
    {% if t is none %}
    {% elif t < -5 %}glacial
    {% elif t < 5 %}cold
    {% elif t < 15 %}cool
    {% elif t < 25 %}temperate
    {% elif t < 32 %}warm
    {% else %}scorching
    {% endif %}
  position: right
```

</details>

See [`status_label`](configuration.md#status_label) for the `{label, color}`
object form and `color_source`.

[🔼 Back to top]

<a id="effect-trend-indicator"></a>

#### `trend_indicator`: which way the value is moving

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-trend-dark-b83afd.png">
  <img src="images/effect-trend-light-287c61.png"
    alt="A temperature card with a trend icon in its top-right corner"
    width="308"/>
</picture>

A small chevron in the top-right corner — up, down, or flat. Shares that corner
with `status_label`, which wins if both are set:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.temperature
trend_indicator: true
```

</details>

[🔼 Back to top]

<a id="effect-peak-marker"></a>

#### `peak_marker`: min/max/average, right on the bar

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-peak-marker-dark-97d0f3.png">
  <img src="images/effect-peak-marker-light-f865e5.png"
    alt="A battery bar with a small mark at the recent peak"
    width="308"/>
</picture>

Marks the minimum, maximum, and average value seen over a time window, directly
on the bar. Available on the Card, the Tile Feature and the rows of a Multi.
Each mark is opt-in: `true` (top-level `type`/`opacity`), a color string
(shorthand), or a full `{ type, opacity, color }` override:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.temperature
peak_marker:
  window: 2h
  min: cyan
  max: magenta
  average:
    type: round
    color: yellow
```

</details>

[🔼 Back to top]

<a id="effect-custom-theme"></a>

#### `custom_theme`: your own color zones

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-custom-theme-dark-6d2b7d.png">
  <img src="images/effect-custom-theme-light-b752be.png"
    alt="A litter level at 20 % in orange, icon set by its zone"
    width="308"/>
</picture>

Not every value fits a built-in theme. Define your own value-range → color (+
icon) rules directly:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.tank_level
custom_theme:
  - min: 0
    max: 20
    color: red
    icon: mdi:water-alert
  - min: 20
    max: 60
    color: orange
    icon: mdi:water-minus
  - min: 60
    max: 100
    color: green
    icon: mdi:water-check
```

</details>

[🔼 Back to top]

<a id="effect-bar-stack"></a>

#### `bar_stack`: several entities, one bar

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-bar-stack-dark-31d146.png">
  <img src="images/effect-bar-stack-light-40a299.png"
    alt="Two stacked bars: a battery breakdown and a net power total"
    width="625"/>
</picture>

Three modes, three different questions answered:

- **`stacked`** (default) — a breakdown, each entity keeps its own literal
  width. A home battery's charged capacity, with what's reserved shown
  separately:
  <details>
  <summary>Show YAML</summary>

  ```yaml
  type: custom:entity-progress-card
  entity: sensor.battery_storage_soc
  bar_stack:
    entities:
      - entity: sensor.battery_storage_reserved
        color: orange
  ```

  </details>

- **`proportional`** — every entity's share of a shared target, the bar always
  fills edge-to-edge. Several circuits against one breaker limit:
  <details>
  <summary>Show YAML</summary>

  ```yaml
  type: custom:entity-progress-card
  entity: sensor.circuit_a_power
  max_value: 3000
  bar_stack:
    mode: proportional
    entities:
      - entity: sensor.circuit_b_power
      - entity: sensor.circuit_c_power
  ```

  </details>

- **`net`** — one algebraic total, positive or negative. Combined with
  `center_zero`, a balance that can go either way — grid draw when positive,
  export when negative:
  <details>
  <summary>Show YAML</summary>

  ```yaml
  type: custom:entity-progress-card
  entity: sensor.grid_consumption_power
  min_value: -3000
  max_value: 3000
  center_zero: true
  bar_stack:
    mode: net
    entities:
      - entity: sensor.solar_production_power
        subtract: true
  ```

  </details>

See [`bar_stack`](configuration.md#bar_stack) for `subtract`, ordering, and
auto-shaded colors.

[🔼 Back to top]

<a id="effect-center-zero"></a>

#### `center_zero`: bidirectional bars

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-center-zero-dark-0d72cb.png">
  <img src="images/effect-center-zero-light-a8e3ec.png"
    alt="A power card at -750 W, its bar filling left from the middle"
    width="308"/>
</picture>

For anything that fluctuates around a baseline — a power balance, a temperature
delta — the bar grows from the center instead of from an edge:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.energy_balance
center_zero: true
min_value: -3000
max_value: 3000
```

</details>

See [`center_zero`](configuration.md#center_zero) for a custom center point
(e.g. a nominal voltage) and [`bar_stack`](configuration.md#bar_stack)'s `net`
mode, which combines naturally with it.

[🔼 Back to top]

<a id="effect-hide-shape"></a>

#### `hide: [shape]`: drop the icon's circular background

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-hide-shape-dark-45efd2.png">
  <img src="images/effect-hide-shape-light-2122fe.png"
    alt="A temperature card whose icon has no round background"
    width="308"/>
</picture>

For a flatter look:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.living_room_temperature
hide:
  - shape
```

</details>

Same result, via CSS instead of YAML: the
[`--epb-icon-shape-opacity`](theme.md#css) hook.

[🔼 Back to top]

<a id="effect-density-compact"></a>

#### `density: compact`: the smallest useful footprint, either layout

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/effect-density-compact-dark-8bf5ed.png">
  <img src="images/effect-density-compact-light-0ffec8.png"
    alt="Two compact battery cards, the bar along the top edge"
    width="308"/>
</picture>

One option, two shapes depending on [`layout`](configuration.md#layout):
`horizontal` narrows the card to a single column, name and value still shown;
`vertical` has no matching narrow shape, so it hides `name`/ `secondary_info`
instead and drops to a single grid row — icon and a thin bar, nothing else:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.cpu_usage
density: compact
```

```yaml
type: custom:entity-progress-card
entity: sensor.cpu_usage
layout: vertical
density: compact
```

</details>

See [`density`](configuration.md#density) for exactly what it sets under the
hood (`bar_position`, `hide`, `multiline`) and how it interacts with a Sections
view's own grid sizing.

[🔼 Back to top]

### Display Formatting

Not animated, but just as much about the card reading correctly at a glance —
how the number itself is shown.

<a id="format-unit-position"></a>

#### `unit_position`: currency-style values

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/format-unit-position-dark-9baaba.png">
  <img src="images/format-unit-position-light-a19e85.png"
    alt="A Litecoin balance with the symbol first: Ł42.00"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.account_balance
unit: $
unit_position: before
unit_spacing: no-space
```

</details>
<br />

`$100` instead of `100$`. Has no effect once `unit` is empty or hidden.

[🔼 Back to top]

<a id="format-value-compact"></a>

#### `value_compact`: abbreviate large numbers

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/format-value-compact-dark-206465.png">
  <img src="images/format-value-compact-light-6cca54.png"
    alt="A total energy shortened to 1.25MWh"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.total_energy
value_compact: true
unit_spacing: no-space
```

</details>
<br />

With a unit such as `Wh`, the prefix joins the unit: `1250000 Wh` becomes
`1.25MWh`. Without a unit, the number itself is shortened, in your language's
format: `1200` becomes `1.2K`.

[🔼 Back to top]

<a id="format-value-sign"></a>

#### `value_sign`: force an explicit +/-

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/format-value-sign-dark-6cad82.png">
  <img src="images/format-value-sign-light-760ff1.png"
    alt="A net power card showing +700.00 W, sign included"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.power_balance
center_zero: true
min_value: -3000
max_value: 3000
value_sign: true
```

</details>
<br />

`42` becomes `+42`, zero stays unsigned. Clarifies the direction of a delta at a
glance — most useful on `center_zero`/`bar_stack: { mode: net }` cards.

[🔼 Back to top]

## Real-world recipes

Full narrative walkthroughs (why, how, and the YAML that got there), the ones
linked from the Card and Card Template `Recipes` above.

### Recreate the Showcase

The animation at the top of the [README](../README.md) isn't a mockup — it's
this project's own [demo dashboard](demo-dashboard.yaml) (the "EP Showcase"
view), built from ordinary options combined a bit more generously than usual.
Here's exactly how four of its cards are put together; the others are in the
same file.

<a id="showcase-living-room"></a>

#### Living room — full rainbow, centered, with a status pill

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/showcase-living-room-dark-f82ca7.png">
  <img src="images/showcase-living-room-light-3cc099.png"
    alt="A living room at 21.5 °C on a blue-to-red bar, a Temperate pill"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.living_room_temperature
name: Living room
theme: temperature
bar_color_mode: rainbow_full
center_zero: true
min_value: -50
max_value: 100
bar_size: xlarge
status_label: Temperate
```

</details>
<br />

Four options doing the work: [`theme: temperature`](configuration.md#theme)
supplies the color zones,
[`bar_color_mode: rainbow_full`](configuration.md#bar_color_mode) shows the
whole gradient with a sliding marker instead of a partial fill,
[`center_zero`](configuration.md#center_zero) centers it, and a plain-text
[`status_label`](configuration.md#status_label) adds the pill — no Jinja
condition needed for a fixed label.

[🔼 Back to top]

<a id="showcase-garage"></a>

#### Garage — a pulsing alert on a vertical thermometer

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/showcase-garage-dark-78c80e.png">
  <img src="images/showcase-garage-light-8b3fe1.png"
    alt="A tall garage card at 35 °C, a red hot pill, a bar ending in red"
    width="164"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.garage_temperature
name: Garage
theme: temperature
layout: vertical
max_value: 40
decimal: 1
bar_color_mode: rainbow_full
alert_when:
  above: 30
  color: red
  highlight: label
  label: hot
  animation: ping
```

</details>
<br />

Same `rainbow_full` idea as Living room, this time
[`layout: vertical`](configuration.md#layout) and an
[`alert_when`](configuration.md#alert_when) label that only appears — and pings
— once the value actually crosses 30.

[🔼 Back to top]

<a id="showcase-energy"></a>

#### Energy — two bars and a net balance, in one Tile feature

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/showcase-energy-dark-911dd2.png">
  <img src="images/showcase-energy-light-5ec411.png"
    alt="Consumption and production bars above a net bar centered on zero"
    width="625"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: tile
entity: sensor.energy_net
icon: mdi:transmission-tower
name: Energy (consumption vs production)
features:
  - type: custom:entity-progress-multi-feature
    bar_size: medium
    decimal: 0
    hide:
      - icon
      - name
    entities:
      - entity: sensor.grid_consumption
        bar_color: blue
        max_value: 3000
      - entity: sensor.solar_production
        bar_color: green
        max_value: 3000
  - type: custom:entity-progress-feature
    entity: sensor.solar_production
    center_zero: true
    min_value: -3000
    max_value: 3000
    bar_color: green
    bar_stack:
      mode: net
      entities:
        - entity: sensor.grid_consumption
          subtract: true
          color: blue
```

</details>
<br />

One native HA `tile` card, two of our features stacked inside it: an
[`entity-progress-multi-feature`](#multi) shows consumption and production side
by side with their values, and a second
[`entity-progress-feature`](#tile-feature) below it renders the same data as one
[`bar_stack: net`](configuration.md#bar_stack) balance, `center_zero` centered.
Each Multi row prints its own value, and the Multi holds those values in one
column ([`bar_aligned`](configuration.md#bar_aligned), on by default) so the two
bars start at the same x whatever the reading — `900 W` and `1600 W` are not the
same width.

[🔼 Back to top]

<a id="showcase-printer"></a>

#### Printer — ink levels in a Mushroom Template card

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/printer-dark-408ef3.png">
  <img src="images/printer-light-32de1e.png"
    alt="A Mushroom Template card with two ink-level bars"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:mushroom-template-card
entity: device_tracker.printer
primary: Printer
secondary: "{{ state_translated('sensor.printer') }}"
icon: >-
  {{ 'mdi:printer-off' if is_state('sensor.printer', 'unavailable')
     else 'mdi:printer' }}
color: >-
  {{ 'disabled' if is_state('sensor.printer', 'unavailable') else 'amber' }}
badge_icon: >-
  {% set black = states('sensor.printer_black_ink') %}
  {% set color = states('sensor.printer_color_ink') %}
  {% set paper = states('sensor.printer_paper') %}
  {% set known = black | is_number and color | is_number
     and paper | is_number %}
  {% if not known %}mdi:exclamation-thick
  {% elif paper | int in [1, 13] %}mdi:tray-alert
  {% elif black | int < 10 or color | int < 10 %}mdi:water
  {% else %}mdi:check
  {% endif %}
badge_color: >-
  {% set black = states('sensor.printer_black_ink') %}
  {% set color = states('sensor.printer_color_ink') %}
  {% set paper = states('sensor.printer_paper') %}
  {% set known = black | is_number and color | is_number
     and paper | is_number %}
  {% if not known %}orange
  {% elif paper | int == 13 %}red
  {% elif paper | int == 1 or black | int < 10 or color | int < 10 %}orange
  {% else %}green
  {% endif %}
tap_action:
  action: none
hold_action:
  action: none
double_tap_action:
  action: none
features:
  - type: custom:entity-progress-multi-feature
    entities:
      - entity: sensor.printer_black_ink
        bar_color: black
      - entity: sensor.printer_color_ink
        bar_color: purple
features_position: bottom
grid_options:
  columns: 12
  rows: 2
```

</details>
<br />

A third-party card can host our features too: the Mushroom Template card takes
an [`entity-progress-multi-feature`](#multi) under its content
(`features_position: bottom`), one bar per cartridge. The badge is the
template's own — it turns orange under 10 % ink or on a paper fault (`1` and
`13` are this printer's codes: use yours), and shows the tile's orange
exclamation mark when a sensor is unavailable.

[🔼 Back to top]

<a id="laundry-mystery"></a>

### The Laundry Mystery: Decoding Washer Entities Across Brands

**Why?**

Each integration names a washing machine's entities in its own way: the entities
of your Home Assistant are the ones to use.

The goal here is to simplify the display of important information related to
your washing machine, regardless of the brand, by centralizing key data such as
operational status, progress percentage, and remaining time, while maintaining
flexibility to adapt to entity variations based on the integration used.

**Searching for Entities**

Before configuring your card, it's essential to research the specific entities
for your washing machine integration: open **Settings** ➡️ **Devices &
services** ➡️ **Entities** and search for "washing", then look for the entities
that show the program state, the progress or the time left. Here is an example,
with the **Home Connect** integration:

- **`sensor.washing_machine_operation_state`**: the machine's operation state
  (running, paused, etc.).
- **`sensor.washing_machine_program_progress`**: the progress, in percent, while
  a program is running, paused or finished.
- **`sensor.washing_machine_program_finish_time`**: the time the program ends.

**Setting Up the Card**

Once the entities are identified, you can configure your card in YAML to display
the necessary information.

Here is the card for these three entities:

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.washing_machine_program_progress
name: Washing Machine
color: primary
tap_action:
  action: more-info
icon_tap_action:
  action: more-info
bar_color: primary
bar_size: large
badge_icon: >-
  {% if states('sensor.washing_machine_operation_state') == 'run'
  %}mdi:power-on{% else %}mdi:power-off {% endif %}
badge_color: >-
  {% if states('sensor.washing_machine_operation_state') == 'run' %} blue {%
  else %} disabled {% endif %}
name_info: >-
  {% if has_value('sensor.washing_machine_program_finish_time') %} ready at
  {{ as_timestamp( states('sensor.washing_machine_program_finish_time') ) |
  timestamp_custom('%H:%M', true) }}{% endif %}
```

</details>
<br />

In this example, the card displays:

- The progress percentage
- The operational status
- The time the program ends

Between two cycles, the progress has no value and the card shows `Unavailable`.
To read 0 % instead, use the [Template card](#entity-progress-card-template)
with `entity: sensor.washing_machine_operation_state` and
`percent: "{{ states('sensor.washing_machine_program_progress') | float(0) }}"`.

**Conclusion**

The same card works with another integration: change the entity names, and the
`run` state if yours has another word for it.

[🔼 Back to top]

<a id="washing-machine-three-brands"></a>

### Washing Machine Progress: Three Brands, Three Approaches

**Why?**

Each integration exposes its own data, so the way to a progress percentage
depends on the one you use. Here are three examples, checked against each
integration's code — from "just point the card at it" to "you need a helper".

**What all three have in common: the icon animation**

[`icon_animation`][config-icon_animation]`: washing_machine` behaves identically
on all three brands, and needs no configuration at all — you never name the
status entity. When `entity` is a plain `sensor` (a progress percentage, an
elapsed time…), the card checks every other entity of the same device and
animates while any of them reports `run` or `in_use` — exactly what Home
Connect, Miele and SmartThings each publish. All three examples below include
it.

**1. Home Connect (Bosch/Siemens) — direct, no extra config**

Home Connect exposes progress natively as a percentage sensor
(`sensor.<appliance>_program_progress`, 0-100%). Point `entity` at it, and read
the end of the cycle off `sensor.<appliance>_program_finish_time`
(`device_class: timestamp`):
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.washing_machine_program_progress
name: Washing Machine
icon: mdi:washing-machine
icon_animation: washing_machine
bar_size: large
name_info: >-
  {% if has_value('sensor.washing_machine_program_finish_time') %}ready at {{
  as_timestamp(states('sensor.washing_machine_program_finish_time')) |
  timestamp_custom('%H:%M', true) }}{% endif %}
```

</details>

**2. Miele — Jinja `max_value`, no helper needed**

Miele exposes `elapsed_time` and `remaining_time` (both in minutes,
`device_class: duration`). Combine them with a Jinja
[`max_value`][config-max_value].

[`unit`][config-unit]`: '%'` is required here: `elapsed_time` being a duration,
the card would otherwise print the raw elapsed time instead of the percentage.
The bar fill is correct either way — only the text label changes. Drop the line
if you would rather read `1h 12min` than `63%`.
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.washing_machine_elapsed_time
name: Washing Machine
icon: mdi:washing-machine
icon_animation: washing_machine
unit: "%"
bar_size: large
max_value:
  jinja: >
    {{ (states('sensor.washing_machine_elapsed_time') | float(0))
       + (states('sensor.washing_machine_remaining_time') | float(0)) }}
name_info: >-
  {% if has_value('sensor.washing_machine_remaining_time') %}{{
  states('sensor.washing_machine_remaining_time') }} min left{% endif %}
```

</details>

> [!NOTE]
>
> Between two cycles, `elapsed_time` and `remaining_time` are both `0`, so
> `max_value` resolves to `0` as well. The card degrades to 0% rather than
> erroring — that is expected, not a misconfiguration.

**3. Samsung (SmartThings) — animation built in, progress with a helper**

SmartThings exposes `machine_state` (`run`/`pause`/`stop`), `job_state` (the
current phase) and `completion_time` (an absolute end-of-cycle timestamp).

The animation works out of the box, exactly like the other two: `machine_state`
reports `run`, which is all the card looks for. For the progress **bar**, add a
start time of your own, then apply the "Simple Helper" technique from the next
recipe:

- Create an `input_datetime` helper (e.g. `input_datetime.washer_start`).
- Add an automation that sets it to `now()` whenever
  `sensor.washing_machine_machine_state` changes to `run`.
- Follow [Cracking a Complex Case with a Simple Helper](#simple-helper) below,
  using `input_datetime.washer_start` as the start time and
  `sensor.washing_machine_completion_time` as the end time.

Then add the same two lines as the other two brands to the resulting card:

```yaml
icon: mdi:washing-machine
icon_animation: washing_machine
```

[🔼 Back to top]

<a id="washing-machine-other-integrations"></a>

### Washing Machine: Recipes by Integration

**Why?**

The card recognizes the three integrations above on its own. Every other one
works too, with a few lines of config: the card isn't meant to know every
integration's states, but to adapt to any of them with a moderate effort.

Your brand is not in the table? Look up your machine in **Developer Tools** ➡️
**States**, and go by what you find:

- **a percentage**: use it as `entity`, nothing else is needed;
- **a time left**: use it as `entity`, with `max_value` (see
  [Appliance progress](configuration.md#appliance-progress));
- **an end time**: this one takes a template or a helper. With a usual program
  length, adapt the Whirlpool recipe below; to measure each cycle, follow the
  SmartThings example above;
- **only running or stopped**: add the animation, as for Laundrify.

Entity names below are patterns (`<appliance>`, `<name>`): copy the real ones
from **Developer Tools** ➡️ **States**, where you'll also see the exact state
values to put in the lists. Each row was checked against the integration's code
or README, not on a real machine.

| Integration                                      | Progress                                                                           | Animation                                                    | Checked against |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------- |
| **Native**                                       |                                                                                    |                                                              |                 |
| Home Connect, Bosch/Siemens ([official HA core]) | `sensor.<appliance>_program_progress` (%)                                          | automatic (`run`)                                            | code            |
| Miele ([official HA core])                       | `elapsed_time` + `remaining_time` (min), Jinja `max_value`                         | automatic (`in_use`)                                         | code            |
| Samsung SmartThings ([official HA core])         | `completion_time` (end time) + a start-time helper                                 | automatic (`run`)                                            | code            |
| **Other integrations**                           |                                                                                    |                                                              |                 |
| WashData                                         | `sensor.<name>_progress` (%)                                                       | `sensor.<name>_state` is `starting`/`running`/`ending`       | code            |
| Haier hOn (Haier, Candy, Hoover)                 | `sensor.<appliance>_remaining_time` (min) + `max_value` per program                | `sensor.<appliance>_machine_status` is `running`             | code            |
| Candy (local API)                                | `sensor.washing_machine_wash_cycle_remaining_time` (min) + `max_value` per program | `sensor.washing_machine` is `Running`                        | code            |
| Electrolux / AEG                                 | `sensor.<appliance>_time_to_end` (**seconds**) + `max_value` per program           | `sensor.<appliance>_appliance_state` is `running` (any case) | code            |
| LG ThinQ ([official HA core])                    | Template: `total_time` (min) and `remaining_time` (end time)                       | `sensor.<appliance>_current_status` in a list                | code            |
| Whirlpool ([official HA core])                   | Template: `end_time` and an assumed program length                                 | `sensor.<appliance>_state` starts with `running` or `cycle_` | code            |
| Laundrify ([official HA core])                   | animation only                                                                     | `binary_sensor.<name>_wash_cycle` is `on`                    | code            |
| LG SmartThinQ (ollo69)                           | Template: `remain_time` / `initial_time` attributes (H:MM)                         | `sensor.<appliance>` is `on` with time left                  | README          |

The native rows are the [three examples above](#washing-machine-three-brands).
The recipes below give the rest in full.

**A percentage sensor: WashData**

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: sensor.washing_machine_progress
name: Washing Machine
icon: mdi:washing-machine
icon_animation:
  effect: washing_machine
  jinja: "{{ states('sensor.washing_machine_state') | lower in ['starting', 'running', 'ending'] }}"
```

</details>
<br />

**A remaining time: Haier hOn, Candy, Electrolux**

These three report the time left and the running program. `max_value` maps each
program to its length, in the sensor's unit (minutes for hOn and Candy,
**seconds** for Electrolux), so the bar empties from the right point on every
cycle. Read your program names or ids in **Developer Tools** ➡️ **States**; the
last number is the length used for a program missing from the table. For
Electrolux (albaintor's integration), enable the `appliance_state` entity first:
it's disabled by default.

<details>
<summary>Show YAML</summary>

```yaml
# Haier hOn (Haier, Candy, Hoover)
type: custom:entity-progress-card
entity: sensor.washing_machine_remaining_time
name: Washing Machine
icon: mdi:washing-machine
max_value:
  jinja: >-
    {{ {'Cotton': 180, 'Eco 40-60': 210, 'Mix': 90, 'Quick 30': 30}
       .get(states('select.washing_machine_program'), 180) }}
icon_animation:
  effect: washing_machine
  jinja: "{{ is_state('sensor.washing_machine_machine_status', 'running') }}"
```

```yaml
# Candy (local API): the program number, from the `program` attribute
type: custom:entity-progress-card
entity: sensor.washing_machine_wash_cycle_remaining_time
name: Washing Machine
icon: mdi:washing-machine
max_value:
  jinja: >-
    {{ {'1': 180, '2': 90, '5': 30}
       .get(state_attr('sensor.washing_machine', 'program') | string, 180) }}
icon_animation:
  effect: washing_machine
  jinja: "{{ is_state('sensor.washing_machine', 'Running') }}"
```

```yaml
# Electrolux / AEG: the program id, from `programUID`, lengths in seconds
# the ids and the program entity are placeholders: copy yours from States
type: custom:entity-progress-card
entity: sensor.washing_machine_time_to_end
name: Washing Machine
icon: mdi:washing-machine
max_value:
  jinja: >-
    {{ {'<program id 1>': 10800, '<program id 2>': 5400}
       .get(states('sensor.washing_machine_program_uid'), 10800) }}
icon_animation:
  effect: washing_machine
  jinja: "{{ states('sensor.washing_machine_appliance_state') | lower == 'running' }}"
```

</details>
<br />

**An end time: LG ThinQ, Whirlpool**

These give the time the cycle ends, not a percentage: the Template card works it
out. LG ThinQ also gives the program length; for Whirlpool, set `duration` to
your usual program, in minutes. Adjust the state lists to what your machine
reports.

<details>
<summary>Show YAML</summary>

```yaml
# LG ThinQ
type: custom:entity-progress-card-template
entity: sensor.washing_machine_current_status
name: Washing Machine
icon: mdi:washing-machine
percent: >-
  {% set total = states('sensor.washing_machine_total_time') | float(0) %}
  {% set end = as_timestamp(states('sensor.washing_machine_remaining_time'), none) %}
  {% set left = (end - as_timestamp(now())) / 60 if end else total %}
  {{ ([[(total - left) / total * 100, 0] | max, 100] | min) | round(0) if total > 0 else 0 }}
icon_animation:
  effect: washing_machine
  jinja: >-
    {{ states('sensor.washing_machine_current_status')
       in ['running', 'rinsing', 'spinning', 'soaking', 'drying'] }}
```

```yaml
# Whirlpool
type: custom:entity-progress-card-template
entity: sensor.washing_machine_state
name: Washing Machine
icon: mdi:washing-machine
percent: >-
  {% set duration = 120 %}
  {% set end = as_timestamp(states('sensor.washing_machine_end_time'), none) %}
  {% set left = (end - as_timestamp(now())) / 60 if end else duration %}
  {{ ([[(duration - left) / duration * 100, 0] | max, 100] | min) | round(0) }}
icon_animation:
  effect: washing_machine
  jinja: "{{ states('sensor.washing_machine_state') is match('running|cycle_') }}"
```

</details>
<br />

**A running state: Laundrify**

Laundrify tells whether a cycle runs: add the animation to any card on the
machine, its power sensor for instance.

```yaml
icon: mdi:washing-machine
icon_animation:
  effect: washing_machine
  jinja: "{{ is_state('binary_sensor.washing_machine_wash_cycle', 'on') }}"
```

**Times as text: LG SmartThinQ**

<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card-template
entity: sensor.washing_machine
name: Washing Machine
icon: mdi:washing-machine
percent: >-
  {% set r = (state_attr(entity, 'remain_time') or '0:00').split(':') %}
  {% set i = (state_attr(entity, 'initial_time') or '0:00').split(':') %}
  {% set left = r[0] | int(0) * 60 + r[-1] | int(0) %}
  {% set total = i[0] | int(0) * 60 + i[-1] | int(0) %}
  {{ ((total - left) / total * 100) | round(0) if total > 0 else 0 }}
icon_animation:
  effect: washing_machine
  jinja: >-
    {{ is_state('sensor.washing_machine', 'on')
       and state_attr('sensor.washing_machine', 'remain_time') not in [none, '0:00'] }}
```

</details>

[🔼 Back to top]

<a id="simple-helper"></a>

### Cracking a Complex Case with a Simple Helper

**Why?**

We want to monitor a process and we have entities for:

- start time: states.sensor.print_puppy_start_time (time)
- finish time: states.sensor.print_puppy_end_time (time)
- and remaining time: sensor.print_puppy_remaining_time (min)

Our goal is to display the percentage of remaining time and show the remaining
time in minutes. `max_value` can read another entity: a helper holds the total
duration, and the card does the rest.

**Mathematical Model**

Using a simple model, we can calculate the percentage of remaining time with:

$$P_{\text{remain}} = \frac{t_{\text{remain}}}{\Delta T} \times 100$$

Where:

- $P_{\text{remain}}$: Percentage of remaining time (the expected result).
- $t_{\text{remain}}$: Remaining time (in minutes).
- $\Delta T$: Total duration of the task (in minutes).

The good news is that we can use an entity to define the `max_value` and
dynamically calculate the percentage. Therefore, we need to find a way to
determine $\Delta T$.

**How?**

We'll use a Helper (Number) to handle this calculation. It's simple to define
and can be set up according to various needs.

- Go to `settings` > `Devices and services` > `Helpers` > `Create Helper` >
  `Template` > `Template a number`
- Define the template to do the delta automatically
  - Name it `Print puppy duration`: Home Assistant creates
    `number.print_puppy_duration`. Then define its state template:
    <details>
    <summary>Show YAML</summary>

    ```yaml
    {% set start_time = 'sensor.print_puppy_start_time' %}
    {% set end_time = 'sensor.print_puppy_end_time' %}
    {% if has_value(start_time) and has_value(end_time) %}
      {{ ((as_timestamp(states(end_time)) - as_timestamp(states(start_time))) / 60) | round(0) }}
    {% else %}
      unknown
    {% endif %}
    ```

    </details>

    > If your start or end time is an attribute, read it with
    > `state_attr('sensor.x', 'attribute_name')` instead of `states(…)`.

  - Set the minimum, maximum, step value, and unit accordingly.
  - Check the current value to ensure it's working properly.

- Define the card:
  <details>
  <summary>Show YAML</summary>

  ```yaml
  type: custom:entity-progress-card
  entity: sensor.print_puppy_remaining_time
  max_value:
    entity: number.print_puppy_duration
  decimal: 0
  bar_color: green
  icon: mdi:clock-end
  ```

  </details>

**Conclusion**

The same helper works for a process with a start time, an end time and a time
left.

[🔼 Back to top]

<a id="ssl-expiry"></a>

### Don't Let It Expire! (SSL Certificate Countdown)

This example is similar to the previous one that used a Home Assistant helper
but relying more on system-level tools — offering potentially greater efficiency
at the cost of increased system dependency. We provide this example for
illustration purposes only. Make sure to verify that no integration already
exists before attempting this type of deployment. In the epilogue, we suggest a
more universal way to achieve the same result.

**Why?**

SSL certificates are critical for securing HTTPS connections. If one expires, it
can make your services inaccessible — including your Home Assistant interface
when accessed remotely.

The challenge? Certificates (especially Let's Encrypt) usually last only 90
days.

👉 The goal here is to automatically track how many days are left (countdown)
before your SSL certificate expires and visually display this countdown as a
color-coded progress bar in the Lovelace dashboard.

**How?**

Here, we're using a Home Assistant instance running in Docker with access to
Linux commands.

We will:

- Create a custom command_line sensor that calculates the number of days until
  the certificate expires.
- Setup the card with the new sensor.
- Add dynamic color coding to indicate urgency (red when close to expiry, green
  when safe).

**Implementation**

- Create the command_line sensor, add this to your configuration.yaml:
  <details>
  <summary>Show YAML</summary>

  ```yaml
  command_line:
    - sensor:
        name: "SSL Certificate Expiry"
        command: >
          echo $(( ($(date -u -d "$(curl -vI --insecure https://<hostname>:<port>
          2>&1 | grep -i 'expire date' | awk -F': ' '{print $2}' | sed -E
          's/Jan/01/; s/Feb/02/; s/Mar/03/; s/Apr/04/; s/May/05/; s/Jun/06/;
          s/Jul/07/; s/Aug/08/; s/Sep/09/; s/Oct/10/; s/Nov/11/; s/Dec/12/' | awk
          '{print $4"-"$1"-"$2" "$3}')" +%s) - $(date +%s) ) / 86400 ))
        unit_of_measurement: "days"
        scan_interval: 3600
  ```

  </details>

  You'll need to adjust this part to match your specific environment.

- Add this card to your Lovelace dashboard:
  <details>
  <summary>Show YAML</summary>

  ```yaml
  type: custom:entity-progress-card
  entity: sensor.ssl_certificate_expiry
  name: SSL Certificate Expiry
  icon: mdi:certificate
  decimal: 0
  min_value: 0
  max_value: 90
  bar_orientation: rtl
  custom_theme:
    - min: 0
      max: 10
      color: red
    - min: 10
      max: 20
      color: yellow
    - min: 20
      max: 90
      color: green
  grid_options:
    columns: 12
    rows: 1
  ```

  </details>

**Conclusion**

With this setup, Home Assistant becomes a proactive security monitor for your
SSL certificates. You get a clear visual on how much time is left — and can
renew in time to avoid downtime.

This method is reusable for any use case that can be monitored at the system
level.

**Epilogue**

The `cert_expiry` integration gives the certificate's expiration timestamp
directly, with no system command: a simpler way to the same card.

With `cert_expiry` entity we can define a template helper (number) to generate a
countdown with:

- create the template helper
- define a name (number.cert_expiry_entity_id)
- define state template
  <details>
  <summary>Show YAML</summary>

  ```yaml
  {% set target = states('sensor.<cert_expiry_entity_id>') %}
  {% if target not in ['unknown', 'unavailable'] %}
    {% set target_ts = as_timestamp(target) %}
    {% set now_ts = as_timestamp(now()) %}
    {% set diff = (target_ts - now_ts) / 86400 %}
    {{ diff | round(1) if diff > 0 else 0 }}
  {% else %}
    unknown
  {% endif %}
  ```

  </details>

  Use `0` instead of `unknown` to keep the Home Assistant log quiet.

- define min/max value: 0 and 90
- step: 1
- unit_of_measurement: days

Create the card:
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card
entity: number.cert_expiry_entity_id
name: SSL Certificate Expiry
icon: mdi:certificate
decimal: 0
bar_orientation: rtl
custom_theme:
  - min: 0
    max: 10
    color: red
  - min: 10
    max: 20
    color: yellow
  - min: 20
    max: 90
    color: green
unit: "%"
state_content: state
grid_options:
  columns: 12
  rows: 1
```

</details>

For a Let's Encrypt certificate, also:

- have a renewal process in place
- add a trigger to generate an alert before the certificate expires

These topics are beyond the scope of this guide.

[🔼 Back to top]

<a id="one-base-shared-by-several-cards"></a>

### One base shared by several cards

Several cards that look alike can share their options: name the first card with
a YAML anchor (`&base`), start the others from it (`<<: *base`), then write only
what differs. `false` leaves out an option the base has.

```yaml
type: vertical-stack
cards:
  - &base
    type: custom:entity-progress-card
    entity: sensor.doorbell_battery
    theme: optimal_when_high
    bar_size: large
    alert_when:
      below: 20
  - <<: *base
    entity: sensor.remote_battery
  - <<: *base
    entity: sensor.vacuum_battery
    alert_when: false # everything from the base, minus the alert
```

The dashboard's raw editor saves the result, each card written in full. A YAML
dashboard keeps the anchor. For a list of similar entities in one card, a
[Multi-Card](configuration.md#multi) shares its options without an anchor.

See [Turning an option off](configuration.md#turning-an-option-off).

[🔼 Back to top]

### Follow the Sun

**Why?**

You want a visual representation of the sun's next event (sunrise or sunset) and
the progress until it happens, directly in your Home Assistant dashboard.
Instead of showing static time values, you aim to give users contextual, visual
feedback on when the next sun transition will occur, and how far along we are
toward it.

**How?**

This card uses `custom:entity-progress-card-template` and dynamic Jinja2
templates to show:

- `name` shows:
  - Next Rise: HH:MM if sunrise is next,
  - Next Setting: HH:MM if sunset is next,
  - or a fallback if sun data isn't available.
- `bar_color` and `color`:
  - Bar turns orange when the sun is above the horizon.
  - Turns light gray / invisible when it's below the horizon.
- `secondary` shows a live countdown (e.g., in 02:34:12) until the next sun
  event, accounting for whether sunrise or sunset is next.
- `percent` is the progress over the 24 hours that end at the next sunrise or
  sunset, whichever comes first.
  - For example, at 50%: 12 hours to go.
- `tap_action` opens the standard more-info view for the `sun.sun` entity when
  tapped.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/follow-the-sun-dark-5e680f.png">
  <img src="images/follow-the-sun-light-2c1008.png"
    alt="Follow the Sun"
    width="308"/>
</picture>

<br />
<details>
<summary>Show YAML</summary>

```yaml
type: custom:entity-progress-card-template
name: >
  {% set sunrise = as_datetime(states('sensor.sun_next_rising')) %} {% set
  sunset = as_datetime(states('sensor.sun_next_setting')) %} {% set now_time =
  now() %} {% if sunrise and sunset %}
    {% if sunrise < sunset %}
      Next Rise: {{ sunrise.timestamp() | timestamp_custom('%H:%M', true) }}
    {% else %}
      Next Setting: {{ sunset.timestamp() | timestamp_custom('%H:%M', true) }}
    {% endif %}
  {% else %}
    Sun information not available
  {% endif %}
entity: sun.sun
fast_refresh: true
bar_color: |
  {% if states('sun.sun') == 'below_horizon' %}
    lightgray
  {% else %}
    orange
  {% endif %}
color: |
  {% if states('sun.sun') == 'below_horizon' %}
    none
  {% else %}
    orange
  {% endif %}
secondary: >
  {% set sunrise = as_datetime(states('sensor.sun_next_rising')) %} {% set
  sunset = as_datetime(states('sensor.sun_next_setting')) %} {% set now_time =
  now() %} {% if sunrise and sunset %}
    {% if sunrise < sunset %}
      {% set next_event = sunrise %}
      {% set last_event = sunrise - timedelta(days=1) %}
    {% else %}
      {% set next_event = sunset %}
      {% set last_event = sunset - timedelta(days=1) %}
    {% endif %}
    {% set delta = next_event - now_time %}
    {% set total_seconds = delta.total_seconds() %}
    {% if total_seconds > 1 %}
      {% set days = (total_seconds // 86400) | int %}
      {% set hours = (total_seconds % 86400) // 3600 %}
      {% set minutes = (total_seconds % 3600) // 60 %}
      {% set seconds = (total_seconds % 60) %}
      in
      {% if days > 0 %}
        {{ days }}d
      {% endif %}
      {{ '%02d:%02d:%02d' | format(hours | int, minutes | int, seconds | int) }}
    {% else %}
      now
    {% endif %}
  {% else %}
    --:--:--
  {% endif %}
percent: >
  {% set sunrise = as_datetime(states('sensor.sun_next_rising')) %} {% set
  sunset = as_datetime(states('sensor.sun_next_setting')) %} {% set now_time =
  now() %} {% if sunrise and sunset %}
    {% if sunrise < sunset %}
      {% set next_event = sunrise %}
      {% set last_event = sunrise - timedelta(days=1) %}
    {% else %}
      {% set next_event = sunset %}
      {% set last_event = sunset - timedelta(days=1) %}
    {% endif %}
    {% set total = (next_event - last_event).total_seconds() %}
    {% set elapsed = (now_time - last_event).total_seconds() %}
    {% if total > 0 %}
      {{ ((elapsed / total) * 100) | round(2) }}
    {% else %}
      0
    {% endif %}
  {% else %}
    0
  {% endif %}
tap_action:
  action: more-info
grid_options:
  columns: 6
  rows: 1
```

</details>

**Conclusion**

This card provides a beautiful and intuitive sun progress indicator, using both
visual (progress bar + color) and textual (countdown + time) information. It
adapts based on current time and sun data, making it a smart and engaging way to
track solar cycles from your dashboard.

[🔼 Back to top]

<!-- Links -->

[🔼 Back to top]: #top
[FCR]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md
[config-entity]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#entity
[config-attribute]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#attribute
[config-name]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#name
[config-unit]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#unit
[config-decimal]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#decimal
[config-min_value]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#min_value
[config-max_value]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#max_value
[config-reverse]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#reverse
[config-state_content]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#state_content
[config-custom_info]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#custom_info
[config-content_order]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#content_order
[config-multiline]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multiline
[config-name_info]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#name_info
[config-bar_stack]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_stack
[config-icon]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#icon
[config-color]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#color
[config-icon_animation]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#icon_animation
[official HA core]:
  https://github.com/home-assistant/core/tree/dev/homeassistant/components
[config-badge_icon]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#badge_icon
[config-badge_color]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#badge_color
[config-bar_color]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_color
[config-bar_size]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_size
[config-bar_position]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_position
[config-bar_single_line]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_single_line
[config-bar_segments]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_segments
[config-bar_ring]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_ring
[config-bar_effect]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_effect
[config-bar_color_mode]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_color_mode
[config-bar_scale]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_scale
[config-bar_max_width]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_max_width
[config-bar_orientation]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_orientation
[config-force_circular_background]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#force_circular_background
[config-trend_indicator]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#trend_indicator
[config-peak_marker]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#peak_marker
[config-text_effect]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#text_effect
[config-density]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#density
[config-layout]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#layout
[config-frameless]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#frameless
[config-marginless]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#marginless
[config-height]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#height
[config-min_width]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#min_width
[config-reverse_secondary_info_row]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#reverse_secondary_info_row
[config-unit_spacing]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#unit_spacing
[config-center_zero]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#center_zero
[config-theme]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#theme
[config-custom_theme]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#custom_theme
[config-interpolate]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#interpolate
[config-hide]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#hide
[config-watermark]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#watermark
[config-alert_when]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#alert_when
[config-xyz_action]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#xyz_action
[config-unit_position]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#unit_position
[config-value_compact]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#value_compact
[config-value_sign]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#value_sign
[config-status_label]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#status_label
[config-bar_aligned]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_aligned
[config-fast_refresh]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#fast_refresh
[config-entities]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-entities
[config-rows]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-rows
[config-multi-layout]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-layout
[name-jinja]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#name-jinja
[icon-jinja]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#icon-jinja
[secondary-jinja]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#secondary-jinja
[percent-jinja]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#percent-jinja
[color-jinja]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#color-jinja
[bar_color-jinja]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_color-jinja
