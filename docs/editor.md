<a id="top"></a>

# The visual editor

Everything in the form is an option of the card. This page shows each drawer
open, and says what each field does. No YAML is needed.

**To open it:** select **Edit dashboard**, then **Edit** under the card. A new
card opens in the editor by itself.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-dark-79d5fc.png">
  <img src="images/editor-light-e4d5c0.png"
    alt="The editor: the entity at the top, then eight closed drawers"
    width="600"/>
</picture>

**Nothing is kept before you select Save.** Try, look at the card beside the
form, and close the editor to forget it all.

| You want to                                | Open                                        |
| ------------------------------------------ | ------------------------------------------- |
| Change the sensor                          | [the top of the form](#the-top-of-the-form) |
| Change a text, a unit, the ends of the bar | [Content](#content)                         |
| Change a color, the icon, the bar          | [Look & Feel](#look--feel)                  |
| Put a mark on the bar                      | [Watermarks](#watermarks)                   |
| See the lowest and the highest of the day  | [Peak markers](#peak-markers)               |
| Add an arrow, a badge, a colored label     | [Indicators & Labels](#indicators--labels)  |
| Be warned                                  | [Alerts](#alerts)                           |
| Choose what a tap does                     | [Interactions](#interactions)               |
| Turn the card upright, make it small       | [Layout & Sizing](#layout--sizing)          |

**A field is missing?** The form only shows what has an effect. Some fields
appear after another choice: the tables say which.

**Three buttons come back often.** **Fixed value**: you write the number.
**Entity**: the number comes from another sensor. **Jinja**: you write a
[template](https://www.home-assistant.io/docs/configuration/templating/).

## The top of the form

Always visible, above the drawers.

| Field                   | What it does                                         | In YAML                                   |
| ----------------------- | ---------------------------------------------------- | ----------------------------------------- |
| **Entity**              | What the card shows                                  | [`entity`](configuration.md#entity)       |
| **Attribute**           | Another number of the same entity                    | [`attribute`](configuration.md#attribute) |
| **Additional entities** | Other sensors, in the same bar                       | [`bar_stack`](configuration.md#bar_stack) |
| **Stack mode**          | How they share the bar. Appears with a second entity | [`bar_stack`](configuration.md#bar_stack) |

The template card has one more, **Fast refresh**: its texts are computed again
every second, for a countdown.

The small bug icon (🐛) copies a report of your card, ready to paste in a
[GitHub issue](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues).
A button **Migrate config** or **Clean up config** appears when an option is old
or has no effect.

[🔼 Back to top]

## Content

What is written on the card, and the two ends of the bar.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-content-dark-92fc94.png">
  <img src="images/editor-content-light-79e9be.png"
    alt="The Content drawer, open"
    width="600"/>
</picture>

| Field                     | What it does                                                                            | In YAML                                           |
| ------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Name**                  | **Custom**: your text. **Composed**: built by Home Assistant from the device, the area… | [`name`](configuration.md#name)                   |
| **Custom name info**      | A text after the name, in Jinja                                                         | [`name_info`](configuration.md#name_info)         |
| **Display precision**     | Digits after the decimal point                                                          | [`decimal`](configuration.md#decimal)             |
| **Unit**                  | Another unit beside the number                                                          | [`unit`](configuration.md#unit)                   |
| **Position**              | The unit before or after the number                                                     | [`unit_position`](configuration.md#unit_position) |
| **Spacing**               | A space, or none, between the two                                                       | [`unit_spacing`](configuration.md#unit_spacing)   |
| **Compact value (1.2k)**  | 1,200 becomes 1.2k                                                                      | [`value_compact`](configuration.md#value_compact) |
| **Show sign (+/-)**       | A `+` before the positive numbers                                                       | [`value_sign`](configuration.md#value_sign)       |
| **Minimum**               | The value of the empty bar. With **Entity**, you can also choose an **Attribute**       | [`min_value`](configuration.md#min_value)         |
| **Maximum**               | The value of the full bar, in the same way                                              | [`max_value`](configuration.md#max_value)         |
| **State content**         | Other information of the entity, such as its last change                                | [`state_content`](configuration.md#state_content) |
| **Custom secondary info** | A text beside the number, in Jinja                                                      | [`custom_info`](configuration.md#custom_info)     |
| **Multiline**             | **Custom secondary info** on two lines, cut at `<br>`                                   | [`multiline`](configuration.md#multiline)         |
| **Reverse timer**         | The time left, in place of the time spent. Appears with a timer                         | [`reverse`](configuration.md#reverse)             |

[🔼 Back to top]

## Look & Feel

The colors, the icon and the bar. It is the longest drawer, in four parts.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-theme-dark-00d1bc.png">
  <img src="images/editor-theme-light-4e610a.png"
    alt="The Look & Feel drawer, open"
    width="600"/>
</picture>

**The theme.** One choice colors the icon and the bar together.

| Field                  | What it does                                         | In YAML                                             |
| ---------------------- | ---------------------------------------------------- | --------------------------------------------------- |
| **Theme**              | **Preset**: a ready-made theme. **Custom**: your own | [`theme`](configuration.md#theme)                   |
| **Custom theme zones** | Your limits and your colors. Appears with **Custom** | [`custom_theme`](configuration.md#custom_theme)     |
| **Color mode**         | One color, blocks or a rainbow. Appears with a theme | [`bar_color_mode`](configuration.md#bar_color_mode) |
| **Interpolate colors** | One color glides to the next. Appears with a theme   | [`interpolate`](configuration.md#interpolate)       |

**The icon.**

| Field                   | What it does                                             | In YAML                                                                   |
| ----------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| **Icon**                | Another icon                                             | [`icon`](configuration.md#icon)                                           |
| **Color**               | Its color. Gone with a theme, which chooses it           | [`color`](configuration.md#color)                                         |
| **Icon animation**      | The icon moves                                           | [`icon_animation`](configuration.md#icon_animation)                       |
| **Trigger**             | **Auto**: when the device works. **Jinja**: when you say | [`icon_animation`](configuration.md#icon_animation)                       |
| **Circular background** | The circle behind the icon, always                       | [`force_circular_background`](configuration.md#force_circular_background) |

**The bar**, under the word **Bar**. [Pick a shape](cookbook.md#pick-a-shape)
shows its places in pictures.

| Field                                                | What it does                                                                                       | In YAML                                                                     |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Position**                                         | Where the bar is in the card                                                                       | [`bar_position`](configuration.md#bar_position)                             |
| **Orientation**                                      | The way it fills                                                                                   | [`bar_orientation`](configuration.md#bar_orientation)                       |
| **Size**                                             | Its thickness                                                                                      | [`bar_size`](configuration.md#bar_size)                                     |
| **Color**                                            | Its color. Gone with a theme                                                                       | [`bar_color`](configuration.md#bar_color)                                   |
| **Single line**                                      | The texts on one line. Appears with **Overlay on content**                                         | [`bar_single_line`](configuration.md#bar_single_line)                       |
| **Text effect**                                      | Makes a text on the bar easier to read. Appears when the bar is under the text                     | [`text_effect`](configuration.md#text_effect)                               |
| **Segments**                                         | Blocks in place of one bar                                                                         | [`bar_segments`](configuration.md#bar_segments)                             |
| **Ring start**, **Ring gap**, **Ring edge softness** | The shape of the ring. Appear with **Around the icon**                                             | [`bar_ring`](configuration.md#bar_ring)                                     |
| **Scale**                                            | Linear or logarithmic                                                                              | [`bar_scale`](configuration.md#bar_scale)                                   |
| **Bar max width**                                    | A shorter bar                                                                                      | [`bar_max_width`](configuration.md#bar_max_width)                           |
| **Swap bar and text**                                | The bar first, then the number                                                                     | [`reverse_secondary_info_row`](configuration.md#reverse_secondary_info_row) |
| **Zero at center**                                   | The bar leaves from the middle, to the left or the right                                           | [`center_zero`](configuration.md#center_zero)                               |
| **Center value**, **Growth percentage**              | A center that is not 0, and a text that says how far from it, in %. Appear with **Zero at center** | [`center_zero`](configuration.md#center_zero)                               |
| **Bar effect**                                       | Waves, glass, shimmer… **Advanced** is for Jinja                                                   | [`bar_effect`](configuration.md#bar_effect)                                 |

**The order, and what to hide.**

| Field             | What it does                                   | In YAML                                           |
| ----------------- | ---------------------------------------------- | ------------------------------------------------- |
| **Content order** | Drag the pieces of each line                   | [`content_order`](configuration.md#content_order) |
| **Hide**          | Select what must go. **Advanced** is for Jinja | [`hide`](configuration.md#hide)                   |

[🔼 Back to top]

## Watermarks

One or two marks on the bar, to see at a glance if the value is past a limit.
Select **Enabled** first.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-watermarks-dark-84348d.png">
  <img src="images/editor-watermarks-light-2bc4f1.png"
    alt="The Watermarks drawer, open, with a low and a high threshold"
    width="600"/>
</picture>

| Field                                 | What it does                                                                  | In YAML                                   |
| ------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------- |
| **Low threshold**, **High threshold** | The place of each mark. With **Entity**, you can also choose an **Attribute** | [`watermark`](configuration.md#watermark) |
| **Unit**                              | A percentage of the bar, or the unit of the sensor                            | [`watermark`](configuration.md#watermark) |
| **Type**                              | A line, a triangle, a shaded area…                                            | [`watermark`](configuration.md#watermark) |
| **Thickness**                         | Of a line. Appears with the types that have one                               | [`watermark`](configuration.md#watermark) |
| **Opacity**, **Color**                | Its look                                                                      | [`watermark`](configuration.md#watermark) |

[🔼 Back to top]

## Peak markers

The lowest, the highest and the average, drawn on the bar. Home Assistant finds
them in its history. Select **Enabled** first.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-peaks-dark-48bd41.png">
  <img src="images/editor-peaks-light-7a09b1.png"
    alt="The Peak markers drawer, open, over one day"
    width="600"/>
</picture>

| Field                                           | What it does                          | In YAML                                       |
| ----------------------------------------------- | ------------------------------------- | --------------------------------------------- |
| **Time window**                                 | How far to look back                  | [`peak_marker`](configuration.md#peak_marker) |
| **Minimum**, **Maximum**, **Average**           | Which marks to draw                   | [`peak_marker`](configuration.md#peak_marker) |
| **Range**                                       | A band from the lowest to the highest | [`peak_marker`](configuration.md#peak_marker) |
| **Type**, **Thickness**, **Opacity**, **Color** | The look of each                      | [`peak_marker`](configuration.md#peak_marker) |

The drawer says **Unavailable: needs a sensor or number entity without an
attribute.**? Those are the ones whose history Home Assistant can give.

[🔼 Back to top]

## Indicators & Labels

Three small things around the text.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-indicators-dark-dce1ed.png">
  <img src="images/editor-indicators-light-444a1d.png"
    alt="The Indicators & Labels drawer, open, with a trend and a badge"
    width="600"/>
</picture>

| Field                                                                  | What it does                           | In YAML                                               |
| ---------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| **Trend indicator**                                                    | An arrow: it goes up, down, or stays   | [`trend_indicator`](configuration.md#trend_indicator) |
| **Mode**                                                               | **Advanced** opens the fields below    | [`trend_indicator`](configuration.md#trend_indicator) |
| **Use a time window**, **Time window**, **Comparison basis**           | What the value is compared with        | [`trend_indicator`](configuration.md#trend_indicator) |
| **Dead zone (points)**                                                 | Smaller changes do not count           | [`trend_indicator`](configuration.md#trend_indicator) |
| **Tint with icon color**, **Up color**, **Down color**, **Flat color** | The color of the arrow                 | [`trend_indicator`](configuration.md#trend_indicator) |
| **Badge**                                                              | A small icon on the corner of the icon | [`badge_icon`](configuration.md#badge_icon)           |
| **Independent color**                                                  | Its own color                          | [`badge_color`](configuration.md#badge_color)         |
| **Status label**                                                       | A colored label, with your text        | [`status_label`](configuration.md#status_label)       |
| **Position**, **Color source**, **Size**                               | The look of the label                  | [`status_label`](configuration.md#status_label)       |

The label and the arrow use the same corner: with a label, no arrow.

[🔼 Back to top]

## Alerts

The card changes when a limit is passed. It makes no sound and sends no message:
for that, create an automation. Select **Enabled** first.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-alerts-dark-8b5f6b.png">
  <img src="images/editor-alerts-light-360ffc.png"
    alt="The Alerts drawer, open: under 20, in red"
    width="600"/>
</picture>

| Field                             | What it does                                                                 | In YAML                                     |
| --------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------- |
| **Trigger**                       | **Simple**: a limit. **Advanced**: a condition, in Jinja                     | [`alert_when`](configuration.md#alert_when) |
| **Above alert source**, **Above** | Alert over this value. With **Entity**, you can also choose an **Attribute** | [`alert_when`](configuration.md#alert_when) |
| **Below alert source**, **Below** | Alert under this value, in the same way                                      | [`alert_when`](configuration.md#alert_when) |
| **Color**                         | The color of the alert                                                       | [`alert_when`](configuration.md#alert_when) |
| **Highlight**                     | What changes: the border, the background or a label                          | [`alert_when`](configuration.md#alert_when) |
| **Animation**                     | It blinks, pings or stays still                                              | [`alert_when`](configuration.md#alert_when) |
| **Label**, **Position**, **Size** | The text of the label. Appear with the **Label** highlight                   | [`alert_when`](configuration.md#alert_when) |

[🔼 Back to top]

## Interactions

What the card does when you touch it.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-interactions-dark-0e9738.png">
  <img src="images/editor-interactions-light-b6b494.png"
    alt="The Interactions drawer, open"
    width="600"/>
</picture>

| Field                 | What it does                                       | In YAML                                          |
| --------------------- | -------------------------------------------------- | ------------------------------------------------ |
| **Tap behavior**      | A tap on the card                                  | [`tap_action`](configuration.md#xyz_action)      |
| **Icon tap behavior** | A tap on the icon                                  | [`icon_tap_action`](configuration.md#xyz_action) |
| **Add interaction**   | Holding, or tapping twice, on the card or the icon | [`hold_action`…](configuration.md#xyz_action)    |

[🔼 Back to top]

## Layout & Sizing

The shape of the whole card. [Pick a shape](cookbook.md#pick-a-shape) shows each
one.

<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="images/editor-layout-dark-eefa62.png">
  <img src="images/editor-layout-light-871150.png"
    alt="The Layout & Sizing drawer, open"
    width="600"/>
</picture>

| Field                       | What it does                                  | In YAML                                     |
| --------------------------- | --------------------------------------------- | ------------------------------------------- |
| **Content layout**          | The icon beside the text, or above it         | [`layout`](configuration.md#layout)         |
| **Density**                 | A smaller card, or a single line              | [`density`](configuration.md#density)       |
| **Card size**               | Opens the fields below                        | [`height`](configuration.md#height)         |
| **Min width**               | The card never gets narrower                  | [`min_width`](configuration.md#min_width)   |
| **Auto height**, **Height** | As high as needed, or your height             | [`height`](configuration.md#height)         |
| **Frameless**               | No background, no border                      | [`frameless`](configuration.md#frameless)   |
| **Marginless**              | Less space around the content: a shorter card | [`marginless`](configuration.md#marginless) |

The number of columns and rows is not here: it is in the **Layout** tab of Home
Assistant, at the top of the window.

[🔼 Back to top]

## The other cards

They use the same drawers, without what has no meaning for them.

| Card               | What changes                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| **Template**       | **Content** holds three Jinja fields: **Name**, **Secondary info**, **Percentage**. No **Peak markers** |
| **Badge**          | No **Peak markers**, no **Indicators & Labels**; the bar has two places                                 |
| **Badge Template** | The same as the badge, with the Jinja fields                                                            |
| **In a Tile**      | Only **Content** (**Minimum** and **Maximum**), **Look & Feel**, **Watermarks** and **Peak markers**    |
| **Multi-Card**     | A list of entities; select one to open its own drawers. **Layout & Sizing** is for all of them          |

A few options only exist in YAML: they carry the label **YAML Only** in the
[configuration page](configuration.md).

[🔼 Back to top]

<!-- Links -->

[🔼 Back to top]: #top
