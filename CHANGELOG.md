# 📝 Changelog

All notable changes to the Entity Progress Card are documented here, most recent
first. See [`docs/rc-testing.md`](docs/rc-testing.md) for how to try a release
candidate safely before it becomes stable.

## 1.6.5

**It boils. It glides. It feels right at home.**

Your kettle is on, and its bar can boil with it. Your timer is running, and the
bar glides along. Green, orange, red: one glance, and you know. Name and value
can sit on one line, right over the bar. And when something needs you, your
alerts say it at your pace, calm or urgent.

Look closer, and your cards feel more than ever like part of Home Assistant.
Errors, missing entities and unavailable devices follow the Tile card, in every
theme, glass included.

All of it, with less effort. Views open faster. Cards do less work when their
entity changes. Most animations hardly weigh on the page. And if an old tablet
has many bars that glide, [one line in your theme][theme bar] turns the glide
off for all of them.

Then there is everything you will not notice, because it just works: an editor
that keeps your YAML clean, dozens of fixes, and one more language, Basque. Some
of it started with you. Thank you.

**For most cards, nothing to change before updating.** Four things to know:

- **A message instead of the bar**, in three cases:
  [`bar_segments`][bar_segments] below 2 or with decimals, a
  [`bar_stack`][bar_stack] entity that no longer exists, an
  [`attribute`][attribute] whose value is not a number. In a Multi-Card or
  Multi-Feature, one row that cannot be drawn now replaces all the rows with its
  message. In edit mode, it names what to fix.
- **A different look, by itself**: above all the icon's color when a device is
  off or unavailable, what an unavailable device shows, the look and pace of
  alerts, and effects that do not go together, which are no longer drawn. With
  card-mod/UIX, check a style aimed at the alert, the status pill or the icon
  ring.
- **A Multi-Card row that acts like a card**: a tap on its icon switches a light
  or opens a valve, and a number fills its bar on its own range. See _Fixes_
  below to keep the previous behavior.
- **One click, or one word in YAML, before 1.6.7**, if a card uses the theme
  `battery`, `cpu` or `memory`: see _End of support_ below.

If the visual editor does not open after the update, reload the page without the
cache (`Ctrl`/`Cmd` + `Shift` + `R`).

### ✨ New

- **A boiling bar**: your kettle, water heater or sauna comes alive.
  [`bar_effect`][bar_effect] `boil` makes the liquid roll and steam rise, on a
  bar that fills upward: for example, [`bar_position: background`][bar_position]
  with `bar_orientation: up`. The [kettle recipe] has a template that makes it
  boil only once the water is hot.

  <picture>
    <source media="(prefers-color-scheme: dark)"
      srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/effect-boil-dark-1592a5.png">
    <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/effect-boil-light-a2f359.png"
      alt="A kettle card: water at the boil, steam rising off it (boil)"
      width="308"/>
  </picture>

- **Good or bad, at a glance**: green, orange or red, you see where the value
  sits. With a [`theme`][theme] or a [`custom_theme`][custom_theme],
  [`bar_color_mode`][bar_color_mode] `segment_full` paints every zone across the
  whole bar, with a marker at the value. With [`bar_stack`][bar_stack], it falls
  back to `segment`.  
  ➡️ [Enhancement]: Customizable color segments for the template card #152
  (@FoxP)

  <picture>
    <source media="(prefers-color-scheme: dark)"
      srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/effect-segment-full-dark-920458.png">
    <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/effect-segment-full-light-fec3cb.png"
      alt="A battery bar showing all its color zones, a marker at 42 %"
      width="308"/>
  </picture>

- **The bar behind the text**: name on the left, value on the right, all on one
  line over the bar. [`bar_position`][bar_position] `overlay` now works with
  [`density: single_line`][density] and in a [Multi-Card][multi] whose rows are
  stacked. A card that already had both options shows it by itself. The picture
  also uses [`text_effect: outline`][text_effect].

  <picture>
    <source media="(prefers-color-scheme: dark)"
      srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/multi-card-overlay-dark-e3dc2e.png">
    <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/multi-card-overlay-light-7480b8.png"
      alt="A Multi-Card, each bar behind its name and its value"
      width="308"/>
  </picture>

- **Animations that follow the device**: one card that spins fast when the fan
  runs high and pulses when it idles. [`icon_animation`][icon_animation] `jinja`
  can return `{ effect, speed }` to switch the animation and its pace (`slow`,
  `normal`, `fast` for `spin` and `pulse`) from the device's own state.  
  ➡️ [Enhancement]: Speed for the "spin" animation #155 (@FoxP)
- **Alerts at your pace**: calm or urgent, for all your cards from a theme, or
  for one card with card-mod/UIX. [`--epb-alert-animation-speed`][theme alert]
  sets the pace of every [`alert_when`][alert_when] blink and ping,
  [`--epb-icon-animation-speed`][theme icon] of every icon animation (`2` =
  twice as fast), even when a template sets its own `speed`. In a theme, write
  these names without the `--`.
- **A status that fits small cards**: without hiding the name.
  [`status_label`][status_label] `size: small`, the alert pill included. The
  editor offers it next to Color source and in the alert panel.
- **An icon disc to your taste**: tune it right from your theme.
  `--epb-icon-shape-hover-opacity` sets the hover strength;
  `--epb-icon-backdrop-color` and `--epb-icon-backdrop-opacity` set the disc
  under the icon on a background bar ([theme icon]).
- **All alike, except one**: `false` turns off most options that come from
  elsewhere, such as those shared by the rows of a [Multi-Card][multi] or by
  several cards through a YAML anchor. See [Turning an option off].

### 🔧 Improvements

#### Looks and behaves like the Tile card

- **Errors look native**: configuration errors and missing entities use Home
  Assistant's own [error and warning cards][error handling], and its error badge
  on a badge, in your theme and your language. In edit mode, a message names the
  option to fix; outside it, a configuration error shows only its title.

  <picture>
    <source media="(prefers-color-scheme: dark)"
      srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/error-invalid-value-dark-b32467.png">
    <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/error-invalid-value-light-9babfa.png"
      alt="Configuration error: decimal · Expected type: positive integer"
      width="308"/>
  </picture>

- **A missing entity, made clear**: once renamed or removed, it shows up the way
  it does everywhere in Home Assistant.
  - **In a Multi**: the message that replaces the rows names the entity.
  - **In a [`bar_stack`][bar_stack]**: the total leaves out a listed entity that
    is `unavailable` or `unknown`, and any entity whose attribute is missing,
    even the card's main one.
  - **While Home Assistant starts**: your cards, badges and Multis say so
    instead of reporting missing entities.
  - **Once the entity is back**: the card returns by itself, instead of waiting
    for a config change.
- **Off or unavailable? Your card shows it**: it stays in place, with [the
  device's state][unavailable entity] instead of an empty value.  
  ➡️ [Enhancement]: Minor improvements if entity unavailable #154 (@FoxP)
  - **State**: [`state_content`][state_content] shows it
    ([`hide: state_content`][hide] hides it) and skips an item that has no
    value.
  - **Color**: the icon follows Home Assistant's own cards. Except on a Template
    card, [`color`][color] applies only while the entity is active (a light that
    is on, a timer that runs, an open cover, a sensor with a value); otherwise
    the icon shows the inactive color. Unknown is grey instead of blue, and your
    theme's state colors apply.
  - **One icon color, always**: set `--epb-icon-and-shape-color` ([theme icon])
    with card-mod/UIX.
  - **Your own message**: [`custom_info`][custom_info],
    [`name_info`][name_info], [`status_label`][status_label],
    [`alert_when`][alert_when] `jinja` and [`hide`][hide] keep working, so you
    can add one (a pump that is off, for instance).
  - **Attribute**: when it is missing, the card shows the entity's state, unless
    its [`bar_stack`][bar_stack] still has a value to show. Missing for a
    [`watermark`][watermark] or an [`alert_when`][alert_when], it only drops
    that mark or threshold, instead of showing an error.
- **Pictures you recognize**: a person, a cover or a logo is larger. It fills
  the icon's place with the Tile card's rounded corners, and integration logos
  show too.

#### Smoother and livelier

- **Gliding instead of jumping**: what shows the value moves smoothly.
  - **Timers**: the bar of a running timer glides to its end.<br>
    <!-- markdownlint-disable-next-line MD013 -->
    <picture><source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/timer-still-dark-5a19aa.png"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/timer-still-light-ae1d6b.png"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/timer-glide-dark-5d31f4.png"><img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/timer-glide-light-c40213.png" alt="A 30-second tea timer, its bar gliding from empty to full" width="308"/></picture>
  - **Value marker**: with [`bar_color_mode`][bar_color_mode] `rainbow_full` and
    the new `segment_full`, it slides to each new value, and into place when the
    card opens.
  - **Icon ring** ([`bar_position: icon`][bar_position]): it glides more
    smoothly to each new value, and now on Firefox before 128 and Safari before
    16.4 too. With a timer of two minutes or less, it glides to the end, from
    Firefox 128 and Safari 16.4 on.
  - **Still in steps**: a timer longer than about 7 minutes, by about a pixel at
    a time, unless `unit: '%'` shows it in whole percent; a timer whose bar has
    both `glass` or a gradient effect and `radius` or `shimmer`; and a bar with
    [`center_zero`][center_zero], [`bar_stack`][bar_stack],
    [`bar_segments`][bar_segments], `wave` or `boil`.
  - **The jump, if you prefer it**: the value marker, and timers of several
    minutes, ask more of the browser than before. On an old tablet with many of
    them, set `epb-progress-transition: none` in your theme, or
    `--epb-progress-transition: none` with card-mod/UIX ([theme bar]). This
    stops the glide of every bar, not only these.
- **Alerts and pings with a new look**: [`alert_when`][alert_when] blink and
  ping share one 1.5 s pace.
  - **On the icon**: the [`icon_animation`][icon_animation] `ping` now bursts
    out of it.<br>
    <!-- markdownlint-disable-next-line MD013 -->
    <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/effect-icon-ping-dark-2d13b3.png"><img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/effect-icon-ping-light-99f82e.png" alt="A light card, a wave bursting out of its icon again and again (ping)" width="308"/></picture>
  - **On the card and the alert pill**: pings grow evenly on every side. On a
    see-through card, each wave lights it up from inside.
  - **Past the card's edge**: in recent browsers, the pill's `ping`
    (`highlight: label`) no longer stops there.
  - **Background tint**: `highlight: background` looks alike on old and recent
    browsers, and [`--epb-alert-background-opacity`][theme alert] sets its
    strength on all of them.
- **A softer ring, a see-through disc**: around the icon and behind it.
  - **Icon ring**: [`bar_effect: radius`][bar_effect] now works with
    [`bar_position: icon`][bar_position], and rounds its ends, open or closed.
  - **Disc**: with [`bar_position: background`][bar_position], the bar shows
    through it and the icon stays readable, on older browsers and glass themes
    too. Its tint, `--epb-icon-shape-color` included, shows on hover only, with
    an icon action. With [`bar_segments`][bar_segments], it stays opaque and
    keeps its tint.
- **Only effects that go together**: a [`bar_effect`][bar_effect] that the
  editor would not offer is no longer drawn, even written in YAML or Jinja:
  `gradient_reverse` over a rainbow color mode, for example, or the second of
  two that clash, such as `glass` and `wave`. The editor's **Clean up config**
  button removes it from a list; a Jinja template stays as written.

#### Lighter on your devices

**In short**, compared with 1.6.4 in Chromium on a Raspberry Pi: a card does
less work each time its own entity changes (8 to 47 % less, depending on the
card), and a view of 50 cards opens in over a third less time. The gain varies
with your device and browser, and shows most on a wall tablet or an old phone.
The figures are in the [performance report].

- **Less work for your browser**: at rest, when a card's entity changes, when a
  view opens. The value marker and some timers are the exception: see _The jump,
  if you prefer it_ above.
  - **Animations**: even with many alerts on screen, the
    [`alert_when`][alert_when] ping and border blink,
    [`icon_animation`][icon_animation] `ping`, `reveal`, `washing_machine`,
    `battery_charging` and [`bar_effect`][bar_effect] `wave` hardly weigh on the
    page any more.
  - **Updates**: a card with [`peak_marker`][peak_marker] does less work too,
    and each card uses less memory.
  - **Opening a view**: a card not shown yet (a view loading, a hidden
    conditional card) is drawn once, when it appears. Marks and alerts are built
    only when your config asks for them.
  - **Editor**: a section draws only the fields your config shows.
- **Less load on your server**: plain text, such as `name: Salon` or
  `icon: mdi:sofa`, no longer opens a template subscription in Home Assistant.

#### Editor and diagnostics

- **A button that says what it does**: the editor's button reads _Migrate
  config_, _Clean up config_ or _Migrate and clean up config_, after what its
  click will do.
- **Spot what the card ignores**: [`EPB.doctor`][diagnostic] and the editor's
  issue report say when the config needs cleaning up, and flag options, values,
  templates or effects the card ignores. The report also marks each error next
  to the option it concerns.
- **What your entities give**: in the issue report, each entity has its status
  beside it (available, unavailable, unknown, not found) and each attribute says
  whether it is there, with the type of its value: number, text… never the value
  itself. It also names the attribute the card picks on its own.
- **Try a density, change your mind**: when you leave a [`density`][density] in
  the editor, the bar position, direction and size it had replaced come back.
- **One row apart**: in a [Multi-Card][multi], an option shared by every row can
  be cleared on one of them, and the others keep it. The marks of
  [`peak_marker`][peak_marker] and [`watermark`][watermark] work the same way.
- **A clean YAML**: turning a switch off removes its line when the card does the
  same without it, and changing a field no longer writes stray keys (`0: o`,
  `1: o`…) when the option held a text instead of its settings.
- **Diagnostics only when you ask**: [`EPB.doctor`][diagnostic] loads at its
  first command, so its result is now awaited: `await EPB.doctor.copy(2)`.
  Nothing to do if you do not use it.

#### And more

- **Three cards per row on a phone**: in a Sections view,
  [`density: compact`][density] now takes the width you give it, with
  `grid_options: { columns: 4 }`. At 3 columns, its smallest size, four cards
  fit.  
  ➡️ [Enhancement]: Column Size : 4 #151 (@FoxP)
- **Readable over the bar**: with [`text_effect: contrast`][text_effect] on an
  `overlay` or `background` bar, each letter turns black or white with the color
  right beneath it, and keeps its own color past the fill.
- **More from your helpers**: [`attribute`][attribute] now reads any numeric
  attribute of a `counter`, `number` or `input_number`, on the entity's own
  range.
- **Steadier with unusual data**: a state, a date or a version number in an
  unexpected form no longer stops the card from being drawn.

#### Translations

- **Now in Basque too**: the card speaks 42 languages.  
  ➡️ Add Basque translation #160 (@jokinzengotita)
- **Spanish, completed**: the editor's bar direction labels.  
  ➡️ Complete Spanish translation #159 (@jokinzengotita)
- **Hints in your language**: in every language, the hints under Jinja fields
  and [`bar_orientation`][bar_orientation] `clockwise` / `counterclockwise`.
- **Five languages go further**: more labels translated in Bengali, Croatian,
  Hindi, Latvian and Thai.
- **The words you know**: `Auto`, `Background` and `Entity not found` use Home
  Assistant's own wording.
- **Serbian, polished**: in Cyrillic and Latin, the wording is reviewed across
  the card and the editor.  
  ➡️ Update Serbian translations (Latin & Cyrillic) #162 (@cpmarexel2f)

### 🐛 Fixes

#### Bar and marks

- **Every color in the stack**: with [`bar_stack`][bar_stack], each entity shows
  on a bar filling downward, and below zero with [`center_zero`][center_zero].
  Entities without a `color` now each get their own shade, from light to dark.
- **A bar that stays in place**: with [`bar_color_mode`][bar_color_mode]
  `rainbow_full`, an `unknown` or `unavailable` entity shows an empty track
  instead of no bar at all.
- **The marker on the right color**: with [`bar_color_mode`][bar_color_mode]
  `rainbow_full`, on a bar filling downward too.
- **Zero in the middle**: with [`center_zero`][center_zero] and
  [`bar_orientation`][bar_orientation] `down`, the zero mark sits at the middle
  of the bar instead of its top.
- **Clean gaps between segments**: with [`bar_segments`][bar_segments], they
  stay visible under the [`watermark`][watermark] and
  [`peak_marker`][peak_marker] zones, on the icon ring too.
- **All your peaks around the icon**: with [`bar_position: icon`][bar_position],
  the filled styles of [`peak_marker`][peak_marker] (`area`, `blended`,
  `striped`) now show for the minimum, maximum and average.
- **A name for the icon ring**: a screen reader now tells which card it belongs
  to ([`bar_position: icon`][bar_position]).

#### Card and layout

- **An icon you can tap**: with [`bar_position: background`][bar_position], an
  icon with an action gets its hover and its own tap again, over the card's
  click area; the [`status_label`][status_label] or alert pill and the
  [`trend_indicator`][trend_indicator] arrow sit in the card's corner, as with
  any other bar.
- **Nothing over the bar**: with [`density: compact`][density] (or
  `bar_position: top`), the [`status_label`][status_label] and the
  [`trend_indicator`][trend_indicator] move to the bottom corner, so the bar
  stays clear.  
  ➡️ [Enhancement]: Status label overlaps with the progress bar #161 (@FoxP)
- **The bar back at the top**: at the card's edge, with
  [`density: compact`][density] in a vertical layout and `bar_size: xlarge`.
- **Hidden means gone**: with [`hide: progress_bar`][hide], the bar no longer
  leaves an empty space with `bar_position: below`, or `rainbow_full` in a
  vertical layout.
- **No wasted space above the icon**: with an upright `rainbow_full` bar in a
  vertical layout.
- **Room for a bigger icon**: with `--epb-shape-size` ([theme icon]), the text
  stays beside it instead of moving under it.
- **Centered, even when tiny**: with a very small `height`, the content stays
  centered in the card.
- **The thickness you picked**: with [`density: single_line`][density],
  [`bar_size`][bar_size] applies even next to a [`bar_position`][bar_position]
  such as `top`. With `compact`, the `rainbow_full` marker fits the thin bar.
- **Bars that keep their size**: in a [Multi-Card][multi] or Multi-Feature,
  [`bar_position`][bar_position] `top` or `bottom`, which a row does not take,
  no longer makes its bar thinner.
- **At home from right to left**: with Home Assistant in a language read from
  right to left, the name sits beside the icon, as on the Tile card, and the
  value is whole over an [`overlay`][bar_position] bar.
- **The right colors at once**: in a [Multi-Card][multi],
  [`text_effect: contrast`][text_effect] and the color of the alert or status
  pill show as soon as the card opens.
- **Contrast on the Template card**: [`text_effect: contrast`][text_effect] now
  has its effect there too.

#### Values and entities

- **Tap the icon, switch the light**: in a [Multi-Card][multi], a tap on a row's
  icon now acts as on a single card: it can toggle a light, a valve or an
  automation, press a button, activate a scene. To keep the previous behavior,
  set `icon_tap_action: { action: none }` on the Multi-Card in YAML or, in the
  editor, set _Icon tap behavior_ to do nothing on each row.
- **Each row on its own scale**: in a [Multi-Card][multi] or Multi-Feature, a
  `number`, `input_number` or `counter` row without [`max_value`][max_value] now
  fills its bar on the entity's own range, as on a single card. To keep the
  previous scale, set `max_value: 100`.
- **Helpers add up too**: with [`bar_stack`][bar_stack] on a number helper or a
  counter, the bar and the value now include the other entities, not the main
  one alone.
- **Limits read where you say**: [`min_value`][min_value] and
  [`max_value`][max_value] set on an `input_number`, `number` or `counter`
  attribute (`attribute: min`) use that attribute instead of the state (both
  bounds took the same value: `Div0`).  
  ➡️ [Bug]: input_number attributes ignored in min_value/max_value, causing Div0
  #150 (@timlaing)
- **Template errors, seen at once**: in [`max_value`][max_value] or
  [`min_value`][min_value], an error shows on the card at once, with Home
  Assistant's message and the orange badge; in any other option, the message is
  written in the browser console.
- **Only real text on your card**: a template that returns an object or nothing
  no longer shows `[object Object]` or `null`.
- **Trend settings, live**: a changed `window`, `basis` or `threshold` of
  [`trend_indicator`][trend_indicator] applies at once, instead of waiting for
  an entity change.
- **Icon and pill keep up**: when a [`min_value`][min_value] or
  [`max_value`][max_value] template changes, the icon picked by a
  [`theme`][theme] and the color of the [`status_label`][status_label] follow at
  once, instead of waiting for an entity change.
- **Calm when nothing moves**: with `last_changed` or `last_updated` in
  [`state_content`][state_content], a card whose entity has not changed for more
  than 45 days no longer keeps the browser busy.

#### Older browsers and Home Assistant releases

- **Bars on older browsers too**: with [`interpolate`][interpolate], or a
  [`bar_stack`][bar_stack] whose entities have no `color`, the bar now shows on
  a browser older than spring 2023, in plain colors. To tell the stacked
  entities apart, pick their colors in the editor.
- **Segments that keep their color**: with a gradient
  ([`bar_segments`][bar_segments], [`bar_effect`][bar_effect] `gradient`), on a
  browser older than spring 2023.
- **Rounded corners everywhere**: cards are rounded on Home Assistant releases
  before 2025.9 too.

#### Alerts and animations

- **Alerts that let go of a color**: when an [`alert_when`][alert_when] template
  returned a color, then only `true`, an alert without a `color` of its own goes
  back to the theme's.
- **Pings in your color**: `--epb-ping-color` ([theme alert]) now applies to
  every `ping`, of [`icon_animation`][icon_animation] and
  [`alert_when`][alert_when], card and label pill. `--epb-ping-spread` now sets
  the pill's reach too.
- **A battery that fills neatly**: with [`icon_animation`][icon_animation]
  `battery_charging`, the animation stays inside the battery's shape, with no
  gap. `--epb-charge-drop` ([theme icon]) sets its height.
- **Bubbles from the bottom**: with [`bar_effect`][bar_effect] `wave`, they rise
  from the bottom of the bar you see, instead of from below it.

#### Editor and diagnostics

- **Your options stay put**: the editor keeps more of what you wrote.
  - **Multi rows**: [`entities`][entities] written as plain entity ids all show
    in the list, and stay when you add, change or remove one.
  - **Stacked entities**: one [`bar_stack`][bar_stack] entity the card cannot
    read no longer empties the list: it shows with the others, to be fixed or
    removed.
  - **Effects**: opening the editor leaves [`bar_effect`][bar_effect] as
    written. The selected ones are those the card draws.
  - **Attribute**: picking another entity keeps the [`attribute`][attribute]
    when that entity has it, and removes it otherwise.
  - **Options with a density**: with a [`density`][density], a
    [`bar_max_width`][bar_max_width] or a
    [`reverse_secondary_info_row`][reverse_secondary_info_row] that has an
    effect is kept.
  - **Switches**: turning [`center_zero`][center_zero] off and on again keeps
    its settings, and leaving [`density: compact`][density] keeps the size you
    chose.
- **Sections that open in one go**: at their full height, instead of clipped
  then jumping.
- **Every toggle in view**: in the badge editor, the first one of _Layout &
  Sizing_ is no longer cut off by the section title.
- **You know if the copy worked**: the editor's bug icon, which copies the issue
  report, tells you when it failed too.
- **A quieter browser console**: Multi-Card and Multi-Feature no longer log
  deprecation warnings for options left unset, and each card type only reports
  the options it has.  
  ➡️ Multi-card logs disable_unit / text_shadow deprecation warnings even when
  omitted #157 (@house2001)
- **Diagnostics for Multis too**: [`EPB.doctor.cards()`][diagnostic] reports a
  Multi's outdated options, `copy()` includes its YAML.
- **Typos found deeper**: a misspelled option inside a zone of
  [`custom_theme`][custom_theme] or inside [`watermark`][watermark] `low` or
  `high` is now marked as unknown by [`EPB.doctor`][diagnostic] and the issue
  report, as anywhere else.
- **Installed twice? It says so**: when the card is loaded from two resources,
  [`EPB.doctor.dump()`][diagnostic] and the issue report now say it, and name
  both files.
- **Your address stays yours**: [`EPB.doctor.dump()`][diagnostic] and the issue
  report give the path of the card's files, no longer the address of your Home
  Assistant.
- **Reports that name your system**: [`EPB.doctor.dump()`][diagnostic] and the
  issue report say Windows on Chrome 92 instead of `unknown OS`.

### ⏳ End of support in 1.6.7

- **If a card uses the theme `battery`, `cpu` or `memory`** (deprecated since
  1.1.7): open it in the editor and click **Migrate config**, or write
  `optimal_when_high` (battery) or `optimal_when_low` (cpu, memory). Otherwise
  it loses its theme colors in 1.6.7 ([Deprecated Options]). The theme _Battery
  (adapts to charging state)_, `battery_adaptive`, is not concerned.
- **If a card still has `navigate_to` or `show_more_info`** (without effect
  since 1.2.0): the same button removes them. In 1.6.7, the card stops
  mentioning them.
- If the editor shows no **Migrate…** button for a card, or for a Multi's row,
  it is not concerned.

### 📚 Documentation

- New [Browser Compatibility] page: which browsers are supported, what an older
  one draws differently, and every effect photographed in real browsers. It
  replaces the graphic effects comparison.
- Performance report: load and runtime figures of every 1.6 release, with the
  raw data and the protocol to reproduce them ([performance report]).
- Cookbook: examples of the new bars, one base shared by several cards, the icon
  `ping` animated, and [washing machine recipes] for Haier hOn, Candy,
  Electrolux / AEG, LG ThinQ and Whirlpool.
- Configuration: [Turning an option off]; what [`attribute`][attribute] does on
  a `timer` or a helper; what the card shows while a reading is missing, with an
  [`alert_when`][alert_when] example; an appendix summing up every option
  constraint.
- Troubleshooting: every message type in one table, with new screenshots; a
  `value_template` for an attribute with a decimal comma (`12,5`); the resource
  type the card needs, **JavaScript Module**.
- Theme: the new variables for [alerts][theme alert] and for the
  [icon][theme icon], each `ping`'s default reach, and the unit
  `--epb-bar-segment-gap` and `--epb-rainbow-marker-border-width` need, even for
  none (`0px`). For card-mod/UIX, the card's structure, drawn for every card
  type and bar position.
- README: a shorter manual installation.
- Development guide: card lifecycle, editor, validation, CI, CSS animations, and
  the rules a contributor needs.

### 🧹 Under the hood

For contributors: nothing to do on your side.

- View, editor, stylesheet, config migration and translation code reorganised
  and de-duplicated.
- Every card type tested with many kinds of data.
- Stylesheets checked automatically on every push.
- One benchmark script, `scripts/benchmark.js`, replaces the two compare
  scripts; every run is kept in `docs/metrics/`.
- `node scripts/translations.js ha-check <url>` lists, per language, the labels
  shared with Home Assistant that are left to translate.

> We care about getting the details right — but even so, something here might
> have slipped through. You don't need to be a developer to notice it. If
> something feels off, that's reason enough. Open a [GitHub issue]. Or say hi on
> [Discord]. We'd rather know than have you go looking for a workaround on your
> own.

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.6.4...1.6.5>

## 1.6.5-rc11

### 🧪 What to test

- **[Multi-Card and Multi-Feature][multi]**: give a row an entity that does not
  exist, then an option it refuses (`decimal: -1`). One message should replace
  the rows, whole and centered, in a Sections view, under a tile and in edit
  mode.
- **Safari**, on an iPhone, an iPad or a Mac, where your feedback helps most: a
  timer of two minutes or less, and a changing value with
  [`bar_color_mode`][bar_color_mode] `rainbow_full`, both on the bar and around
  the icon ([`bar_position: icon`][bar_position]). They should glide, with
  nothing cut off. Before Safari 16.4, the timer around the icon moves in small
  steps.
- **A wall tablet or an old phone**: a view with many running timers or
  `rainbow_full` bars whose values change often. Scrolling should stay as smooth
  as with rc10.

### 🔧 Improvements

- **Timers**: the bar of a running `timer` moves continuously to its end instead
  of step by step, with the `rainbow`, `segment`, `rainbow_full` and
  `segment_full` color modes too. Around the icon
  ([`bar_position: icon`][bar_position]), it does for a timer of two minutes or
  less, from Firefox 128 and Safari 16.4 on. Still step by step:
  [`center_zero`][center_zero], [`bar_stack`][bar_stack], a straight bar with
  [`bar_segments`][bar_segments], [`bar_effect`][bar_effect] `wave` and `boil`,
  a card that sets `--epb-progress-transition`, and a timer whose steps are
  under 0.25 % of the bar (one second of a timer longer than 6 min 40 s).
- **[`bar_color_mode`][bar_color_mode]** `rainbow_full` and `segment_full`: the
  marker glides to each new value, and from the start of the bar when the card
  opens. Around the icon, it now glides on Chrome 92, Firefox before 128 and
  Safari before 16.4 too. On the bar, the glide takes the browser about 11 ms of
  CPU more per card and per change than in rc10 (50 cards in Chromium on a
  Raspberry Pi, without GPU); `--epb-progress-transition: none` ([theme bar])
  brings the jump back.
- **While Home Assistant starts**: a card or badge whose entity is not loaded
  yet shows Home Assistant's own starting message instead of a missing entity.
  It covers the entities a template reads.
- **[Multi-Card and Multi-Feature][multi]**: a row that cannot be drawn no
  longer shows its own message, one replaces every row. While Home Assistant
  starts, it is the starting message; otherwise it names the first row at fault:
  `sensor.living_room · Entity not found`, or in edit mode
  `sensor.living_room · decimal · Expected type: positive integer`. The rows
  come back once it is fixed.

### 📚 Documentation

- [Browser Compatibility]: what a short timer around the icon looks like on
  Firefox before 128 and Safari before 16.4.
- Troubleshooting: the single message of a Multi, and how it names the row.
- Cookbook: recipes for [`bar_effect`][bar_effect] `boil`, with a template that
  boils only above 90 °C, and for [`bar_color_mode`][bar_color_mode]
  `segment_full`; the icon `ping` has its own animated capture.

### 🧹 Under the hood

- `scripts/benchmark.js`: new `timer` group, and the whole browser's time for an
  animation.

## 1.6.5-rc10

### 🔧 Improvements

- **[`EPB.doctor`][diagnostic]** loads with the editor's file at the first
  command, `dump()` excepted: each command now returns a promise
  (`await EPB.doctor.cards()`).
- **[`bar_position: icon`][bar_position]**: the ring's fill is an SVG stroke,
  with the same look; it takes half the style work of 1.6.4 on each update. The
  shade of `glass`, `gradient` and `gradient_reverse` takes the new value at
  once, the arc glides over it. On Firefox before 128 and Safari before 16.4,
  the arc now glides too.
- **[`bar_effect: radius`][bar_effect]** rounds the ends of the icon ring
  ([`bar_position: icon`][bar_position]), where it was ignored; before Chrome
  111, Firefox 108 and Safari 15.4, the track of an open ring keeps flat ends.
- **Home Assistant's data model**: a change in the type of a state, of
  `last_changed` / `last_updated` ([`state_content`][state_content]) or of the
  version number no longer stops the card from drawing.

### 🐛 Fixes

- **[`watermark`][watermark] and [`peak_marker`][peak_marker]** `area`,
  `blended` and `striped` with [`bar_segments`][bar_segments]: the gaps between
  segments cut the zone too, on the bar and on the icon ring.
- **[`bar_stack`][bar_stack]**: every entity shows its color with
  [`bar_orientation: down`][bar_orientation], and in the negative half of a
  [`center_zero`][center_zero] bar holding two entities or more. Entities
  without a `color` go from light to dark, the last one no longer in the main
  entity's color.
- **[`bar_color_mode`][bar_color_mode]** `rainbow_full` and `segment_full` with
  `layout: vertical` and [`bar_orientation`][bar_orientation] `up` or `down`: no
  more 16 px of empty space above the icon.
- **[`hide: progress_bar`][hide]** with `bar_position: below`, or with
  `rainbow_full` in `layout: vertical`: the bar's space goes with it.
- **`--epb-shape-size`** ([theme icon]) above 46 px: the text stays beside the
  icon instead of moving under it.
- **`height`** smaller than the icon: the content is centered, the bar no longer
  cut off.
- **[`bar_position: icon`][bar_position]**: a screen reader reads the ring with
  the card's name, and from -100 to 100 with [`center_zero`][center_zero], as it
  does the bar.
- **Template card and badge**: a `name` template returning an object or `None`
  no longer shows `[object Object]` or `null`.
- **Editor**: changing a field no longer writes stray keys (`0: o`, `1: o`…)
  when the option held a text instead of its settings.
- **[`EPB.doctor.dump()`][diagnostic]** and the issue report on Chrome 92: the
  `browser` line names Windows (`Windows 10 or 11`) instead of `unknown OS`.

### 📚 Documentation

- [Browser Compatibility]: `gradient`, `gradient_reverse` and `triangle`
  pictured among what looks the same everywhere.
- Development guide: how the CSS animations work, and what each one moves.
- Theme: `--epb-bar-segment-gap` and `--epb-rainbow-marker-border-width` need a
  unit, even for none (`0px`).

### 🧹 Under the hood

- Bar direction declared once in the stylesheet, for the fill, segments, marks,
  effects and color gradients; bar and icon ring marks share their settings.
- [`watermark`][watermark], [`peak_marker`][peak_marker] and
  [`alert_when`][alert_when] elements are built only when the config uses them.
- Card file 4 % smaller than in rc9, compressed for download or not.
- `scripts/benchmark.js --only style`: style, layout and script time measured
  apart in Chromium, for five card layouts.
- Stricter TypeScript checks (`noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, no `any`), and every card type tested against
  changes in Home Assistant's data model.

## 1.6.5-rc9

### ✨ New

- **`--epb-icon-shape-hover-opacity`** ([theme icon]): the disc's opacity on
  hover for a clickable icon (`35%`, `25%` on a background bar).
- **`--epb-icon-backdrop-color`** and **`--epb-icon-backdrop-opacity`** ([theme
  icon]): the card-colored layer under the icon with
  [`bar_position: background`][bar_position] (`--card-background-color`, `0.6`).

### 🔧 Improvements

- **`EPB.doctor.audit()`**, `copy()` and the issue report mark the
  [`bar_effect`][bar_effect] values the card drops (`dropped: glass`), on each
  Multi row too; `cards()` shows them as `no effect`. A Multi's report names the
  rows to clean up.
- **Issue report** and `EPB.doctor.copy()`: every error the card finds is marked
  in the YAML, on the key at fault: an entity not found, an
  [`attribute`][attribute] missing or holding text, a failed Jinja template. In
  English, whatever the user's language.
- **[`alert_when`][alert_when] `ping`** with `highlight: label`: the ring
  spreads past the card's edge in browsers with CSS anchor positioning.
- **Migrate config button**: labelled _Migrate config_ (deprecated options),
  _Clean up config_ (options or effects without effect) or _Migrate and clean up
  config_ (both), in every language; it also removes dropped
  [`bar_effect`][bar_effect] values (never a Jinja template). The issue report
  prints `migrate config`, `cleanup config` and `editor button` apart.
- **[`bar_effect`][bar_effect] in YAML or Jinja**: of two incompatible effects
  only the first is kept (`glass` is now incompatible with `wave` and `boil`),
  and the card drops what the editor does not offer:
  - `glass`, `gradient` and `gradient_reverse` over a non-`auto`
    [`bar_color_mode`][bar_color_mode] or a [`bar_stack`][bar_stack];
  - `radius` and `shimmer` on the icon ring;
  - `radius`, `wave` and `boil` with [`bar_segments`][bar_segments];
  - `wave` and `boil` with a `bar_stack` or on a bar not filling upward.
- **[`interpolate`][interpolate]** and [`bar_stack`][bar_stack] entities without
  a `color`: the bar is now visible below Chrome 111, Firefox 113 and Safari
  16.2 (no `color-mix()`). `interpolate` keeps the color of the value's zone,
  the stack's entities take the main one; set each one's `color` in the editor
  to tell them apart.
- **[`icon_animation`][icon_animation]** `washing_machine` and
  `battery_charging`: 46 % and 33 % less CPU for rendering while they run (20
  icons in Chromium on a Raspberry Pi).
- **Less style work on each update**, most of all with
  [`peak_marker`][peak_marker], a [`bar_stack`][bar_stack] with `center_zero`
  and the icon ring.

#### Entity picture

- **As on Tile**: it fills the icon's shape (36 px instead of 24), with Tile's
  corners (`--ha-picture-border-radius`, square for `update`, 4 px at most for
  `media_player`) and no disc behind it. Round in the ring, on a badge and on a
  Home Assistant without that variable.
- **`entity_picture_local`** comes before `entity_picture`; a camera's picture
  is asked for at 80 px.
- **Integration logos** (`update` entities) show again on Home Assistant
  releases that protect them with a token.

#### bar_position: background icon disc

- **One layer** (`.shape-backdrop`) at 60 % card color under the icon, with or
  without an icon action, on every browser: Chrome 92 no longer gets an opaque
  disc.
- **No tint at rest**: the disc protects the icon and no longer signals the
  action; a clickable icon tints it on hover (25 %).
- **Glass themes**: the layer reads `--card-background-color` before
  `--ha-card-background`, which glass themes make transparent.
- **`--epb-icon-shape-opacity`** sets the rest opacity only; hover reads
  `--epb-icon-shape-hover-opacity`, else `--epb-icon-shape-opacity` as before.
- **With [`bar_segments`][bar_segments]**: the layer is opaque, so the gaps do
  not stripe the icon, and a clickable icon keeps its tint at rest (20 %).

### 🐛 Fixes

#### Alerts and pings

- **[`alert_when`][alert_when]** `blink` on the border and `ping` in a stack or
  a grid: drawn on their own card again on older Chromium (seen on 92 and 98),
  instead of on the next one (since rc8).
- **`ping`** ([`alert_when`][alert_when], [`icon_animation`][icon_animation])
  when the device asks for reduced motion: no ring, instead of a still one that
  made the alert pill hard to read.
- **[`icon_animation`][icon_animation] `ping`** with
  [`bar_position: icon`][bar_position]: the ping grows behind the icon again
  instead of fading the ring's track; it is its own element (`.icon-ping`).

#### Bar and layout

- **Tile Feature** with [`bar_position`][bar_position] `top` or `bottom`: the
  bar shows again (invisible since rc8).
- **[`peak_marker`][peak_marker]** `min`, `max` and `average` with
  [`bar_position: icon`][bar_position]: `area`, `blended` and `striped` are
  drawn on the ring.
- **[`bar_color_mode`][bar_color_mode]** `rainbow_full` and `segment_full` with
  [`bar_orientation: down`][bar_orientation]: the marker follows the scale from
  the top instead of the bottom.
- **[`bar_effect`][bar_effect]** `gradient` and `gradient_reverse` with
  [`bar_segments`][bar_segments]: the segments keep their color below Chrome
  111, Firefox 113 and Safari 16.2 (no `color-mix()`).
- **[`density: compact`][density]** with `layout: vertical` and
  `bar_size: xlarge`: the bar sits at the top edge instead of 23 px below.
- **[`bar_position: background`][bar_position]**: the
  [`status_label`][status_label] or alert pill and the
  [`trend_indicator`][trend_indicator] arrow sit in the card's corner, as with
  any other bar.
- **[`bar_stack`][bar_stack]** with an `input_number`, `number` or `counter` as
  main entity: value and percent use the stack's total, in every mode.

#### Badges

- **Badge** with a configuration error, or a missing [`watermark`][watermark],
  [`alert_when`][alert_when] or [`bar_stack`][bar_stack] entity: Home
  Assistant's own error badge (`hui-error-badge`) instead of the error card; a
  click shows the full message and the YAML.
- **Badge** with a missing entity, or no `entity` at all: Home Assistant's own
  `Entity not found` badge, no longer clickable.
- A malformed entity ID (`entity: nope`) reads `Entity not found`, as on Tile,
  instead of `Configuration error`.
- Badge editor: the first toggle of _Layout & text_ (`Card size`) is no longer
  cut off by the section title.

#### Templates

- **Jinja templates**: an error in a [`min_value`][min_value] or
  [`max_value`][max_value] template shows on the card, with Home Assistant's
  message, instead of a bar waiting forever. An error in any other template is
  written once in the browser console.
- **[`min_value`][min_value] / [`max_value`][max_value] `jinja`**: a push or a
  failure repaints the badge, icon and error look too, not the bar and text
  only.
- **Jinja texts** ([`custom_info`][custom_info], [`name_info`][name_info],
  [`status_label`][status_label]) and [`unit`][unit]: an object reads as JSON
  instead of `[object Object]`, and a template returning `None` shows nothing
  instead of `null`.

#### Editor and diagnostics

- **`EPB.doctor`** on a Multi: `cards()` reports its outdated options and
  `copy()` includes its YAML.
- Editor, issue report button: a failed copy shows a
  `Could not copy to clipboard` notification, in every language.

### ⏳ End of support in 1.6.7

- `theme: battery` / `cpu` / `memory`, `navigate_to` and `show_more_info`:
  announced in the console warning and the [Deprecated Options].

### 📚 Documentation

- Theme: the three new variables, and how the disc behaves on a background bar.
- New [Browser Compatibility] page, replacing
  `graphic-effects-compatibility.html`: three support levels (Best effort,
  Supported, Full visuals), captures from Chromium 92, 98 and a recent one,
  animations included.
- Configuration: where each [`bar_effect`][bar_effect] applies, as a list, and
  an appendix summing up every option constraint.
- Troubleshooting: new screenshots of the messages, and the message table and
  the `not found` / `unavailable` / `unknown` section corrected.
- README: what each message on a card means, a shorter manual installation, and
  the browser support levels.

### 🧹 Under the hood

- Effect and layout rules read by the editor, the card and its stylesheet from
  one place; stylesheet about 3 KB smaller.
- Stricter TypeScript settings (`noImplicitOverride`, `lib` at ES2021), element
  names checked at compile time, and lint rules for two old-browser traps,
  unawaited async callbacks and incomplete `switch` statements.
- Prod files minified by Terser, unused styles removed: card file 10 % smaller
  than rc8 (5 % gzipped).
- Stylesheets checked by Stylelint (`npm run lint:css`), on every push.

## 1.6.5-rc8

### ✨ New

- **`--epb-alert-animation-speed`** ([theme]): pace of every
  [`alert_when`][alert_when] animation, blink and ping (`2` twice as fast).

### 🔧 Improvements

#### alert_when animations

- **Blink** runs at the ping's pace: 1.5 s instead of 1.2 s.
- **`ping` on the card** (`highlight: border`): a ring layer next to `ha-card`,
  scaled per axis from the card's size (`ResizeObserver`, only while pinging)
  for an even 12 px reach (`--epb-ping-spread`); `transform`/`opacity` only, 509
  → 3.4 ms/s for 20 cards vs 1.6.4 (Pi).
- **`ping` on the label pill** (`highlight: label`): same per-axis scale, an
  even 8 px reach set by `--epb-ping-spread`; 542 → 4.1 ms/s for 20 pills vs
  1.6.4 (Pi).
- **`blink` on the card** (`highlight: border`): the alert border is drawn on
  the same layer next to `ha-card` and fades on `opacity` alone, the card's own
  border kept neutral; 458 → 4.1 ms/s for 20 cards vs 1.6.4 (Pi).
- **`highlight: background`**: the tint is its own layer under the content, at
  `--epb-alert-background-opacity` on every browser; `blink` fades it on
  `opacity` alone, no `color-mix()` or `background-color` animation.
- **[`bar_position: background`][bar_position]**: the disc behind the icon lets
  the bar show through (60 % card color) on every browser, instead of an opaque
  disc; with an icon action, where `color-mix()` is supported.

#### bar_effect wave and boil

- **[`bar_effect`][bar_effect] `boil`**: steam drawn with soft gradient stops
  instead of `filter: blur()`; -56 to -65 % main thread at rest for 20 bars
  (Pi).
- **`wave` / `boil` bubbles**: white at 55 %, fully visible for most of their
  rise, as bright as 1.6.4's.

#### Performance

- **[`icon_animation`][icon_animation] `washing_machine`**: shake and drum run
  on two elements; an update of the card's own entity -61 % in Chromium (Pi),
  back to 1.6.4's level.
- **Plain-text fields** (`name`, `icon`, an `icon_animation` effect): an update
  of the card's own entity no longer re-arms the Jinja timer; -32 % for a
  Template in Chromium (Pi).
- **Editor**: a field the config hides leaves the DOM instead of
  `display: none`; a section opens with its shown fields only.

### 🐛 Fixes

- **`--epb-ping-color`** colors every `ping`: icon, card and pill. The icon and
  card rings fade from `opacity: 0.7` instead of a `color-mix()` alpha, alike on
  Chrome 92.
- **[`bar_position: background`][bar_position]** with an icon action: the icon
  gets its hover and its own tap again, over the card's click area.
- **`wave` / `boil`** on a tall bar: bubbles rise from the bar's visible bottom
  instead of below it; `boil` steam keeps round puffs on a narrow bar.
- **Editor sections** open at their full height at once, instead of clipped then
  jumping (Peak markers).

### 📚 Documentation

- Theme: `--epb-alert-animation-speed`, and a Ping reach table with each
  `ping`'s default reach.
- Performance report: `ping` history of every 1.6 release, and PC Windows (GPU)
  figures.
- Performance report: 1.6.4 and rc8 measured in the same run on each machine;
  the trend keeps the stable releases and the latest RC.
- Graphic effects compatibility page: `ping` layers, 1.5 s blink, the
  see-through icon disc, `text_effect: plate` and `bar_effect` `wave`/`boil`
  rows.
- Cookbook animations and the README showcase recaptured with this release's
  rendering.

### 🧹 Under the hood

- `scripts/benchmark.js`: the `idle` group measures `alert_when` ping (card and
  label) and blink (border and background).
- `scripts/benchmark.js`: the `editor` group measures a config edit and a
  section opening with every section open, and the elements the editor holds.
- `scripts/benchmark.js`: `--scenario` runs only the `idle` scenarios whose name
  holds the given text.

## 1.6.5-rc7

### 🔧 Improvements

- **[`status_label`][status_label]** gains `size: small`: smaller text for a
  tight card; the [`alert_when`][alert_when] pill follows it too. The editor
  offers it next to Color source, and in the alert panel with its position when
  the alert highlights the label.

#### Translations

- **Serbian**, Cyrillic and Latin: wording reviewed across the card and the
  editor; the labels borrowed from Home Assistant keep a Serbian fallback.  
  ➡️ Update Serbian translations (Latin & Cyrillic) #162 (@cpmarexel2f)

### 🐛 Fixes

- **[`status_label`][status_label]** and [`trend_indicator`][trend_indicator]
  with [`density: compact`][density] (or `bar_position: top`): they take the
  bottom corner instead of covering the bar.  
  ➡️ [Enhancement]: Status label overlaps with the progress bar #161 (@FoxP)

### 🧹 Under the hood

- Editor words identical in every language (Auto, Default, Size…) stored once
  and shared by fields and dropdowns (10 keys fewer per language).

## 1.6.5-rc6

### ✨ New

- **Basque**: 42 languages.  
  ➡️ Add Basque translation #160 (@jokinzengotita)

### 🔧 Improvements

- **`EPB.doctor.audit()`**, `copy()` and the issue report mark a template in an
  option the card type never renders (`icon` or `color` on the Card):
  `jinja not rendered here`; `cards()` shows it as `🧹 no effect`.

#### Performance

- **Jinja-capable options written as plain text** (`name: Salon`,
  `icon: mdi:sofa`, `icon_animation: washing_machine`) are applied as is instead
  of opening one `render_template` subscription each: 73 → 24 on a test view of
  87 cards. `EPB.doctor.jinja()` lists them as `plain text`.
- Less work on each update of a card's own entity: -34 to -46 % per Card, Badge
  or Template, -25 % for a view of 50 of them updated together (happy-dom
  benchmark on a Raspberry Pi, in a Docker container next to a test Home
  Assistant one). Indicative figures: they depend on the environment. The card
  was never a performance problem and the difference cannot be felt on a
  desktop; it helps on constrained devices (wall tablets, old phones). Protocol
  and figures: [performance report].
- **Animations run on the compositor**: 200 to 600 ms/s of main thread for 20 of
  them at rest → under 5 ms/s (Chromium, Raspberry Pi):
  - [`icon_animation`][icon_animation] `ping`: a disc bursting out of the icon
    (`transform`, `opacity`) instead of a `box-shadow` halo; `--epb-ping-spread`
    still sets its reach.
  - `reveal`, `washing_machine`, `battery_charging`: one `clip-path` shape in
    every frame (`circle()` or `polygon()`), same rendering.
  - [`bar_effect`][bar_effect] `wave` and `boil`: crests sliding with
    `transform`, bubbles as small rising elements, created only when the effect
    applies.
- The config schema is built once per card type instead of once per card: first
  render of a 50-card view -10 %, memory per card -30 % (Chromium).
- **Updates restyle the bar, not the whole card**: `--progress-bar-value` is set
  on the bar (or the icon's shape for the ring): -30 to -45 % per Card, Badge or
  Template, -16 % for a view of 50 updated together (Chromium).
- A card not yet on screen (a view still loading, a hidden conditional card) is
  painted once when it appears instead of on every update.
- [`watermark`][watermark] and [`peak_marker`][peak_marker] shapes are applied
  once instead of on every update.

#### Translations

- **Spanish**: the bar direction labels of the editor are translated.  
  ➡️ Complete Spanish translation #159 (@jokinzengotita)
- **Editor hints** under the Jinja fields (what a template returns) are
  translated in every language instead of shown in English.
- **[`bar_orientation`][bar_orientation]** `clockwise` / `counterclockwise` are
  translated in every language.
- **Bengali, Croatian, Hindi, Latvian, Slovenian, Thai**: the editor labels
  borrowed from Home Assistant that it leaves in English there are translated.
- `Auto`, the `Background` highlight and `Entity not found` use Home Assistant's
  own wording.

### 🐛 Fixes

- **[`icon_animation`][icon_animation] `battery_charging`**: the wiped area
  matches the inside of `mdi:battery-charging` and of the `-charging-N` /
  `-bluetooth` glyphs, in Chromium and Firefox; its height is a new theme
  variable, `--epb-charge-drop`.

### 📚 Documentation

- Performance report: load and runtime figures of every 1.6 release (happy-dom
  and headless Chromium), with the raw data and the protocol to reproduce them
  ([performance report]).

### 🧹 Under the hood

- `scripts/benchmark.js` replaces `compare-bundles.js` and
  `compare-hass-updates.js`: load, runtime and Chromium scenarios, any 1.6.x
  bundle, runs appended to `docs/metrics/<version>.json`.
- `scripts/benchmark.js`: first display in Home Assistant's order, animations at
  rest (main-thread time), and `--gpu` for Chromium on a hardware GPU.
- `node scripts/translations.js ha-check <url>` lists, per language, the labels
  borrowed from Home Assistant that it leaves in English.

## 1.6.5-rc5

### 🔧 Improvements

- **`EPB.doctor.copy()`** and the editor's issue report: a
  `migrate config : yes | no` line, from the card's deprecated options.
- **`EPB.doctor.audit()`**, `copy()` and the issue report mark options the card
  type does not have (`unknown option`), at any depth (`watermark.hight`,
  `bar_stack.entities.0.colr`), and only report the deprecated options that type
  has.
- **`EPB.doctor.audit()`**, `copy()` and the issue report mark values the schema
  refuses (`invalid` / `warning`), unopened views included; `cards()` shows them
  as `❌ invalid`.

#### Errors shown as on the Tile card

- A missing entity (the card's own, `min_value` or `max_value`) replaces the
  card with Home Assistant's warning card (`hui-warning`), as Tile does.
  Configuration errors use `hui-error-card`; `ha-alert` stays while neither is
  loaded. Badges, Multi rows and features keep drawing the entity.
- Configuration errors (`hui-error-card`) read as on a broken card: Home
  Assistant's `Configuration error` title, the detail shown in edit mode only,
  where the card grows to fit it. A missing `min_value`/`max_value` entity is
  titled `Entity not found`, in orange.
- Messages name the option first and drop the final period:
  `decimal · Expected type: positive integer`. A missing entity reads
  `Entity not found` (Home Assistant's own wording).
- A missing **[`attribute`][attribute]** is no longer an error, as on Tile: the
  card shows the entity's state (`Off`) with an empty bar; a `min_value` or
  `max_value` attribute counts as unavailable.
- An **[`attribute`][attribute]** holding text (not a number) is a configuration
  error: `attribute · Expected type: number`. `unknown`, `none`, `n/a` or an
  empty value count as missing.
- A missing [`watermark`][watermark] or [`alert_when`][alert_when] attribute
  only drops its mark or threshold; the card keeps drawing.
- Configuration errors are also logged in the browser console.
- A malformed entity ID, action or `state_content` item reads
  `<option> · Invalid or malformed`.
- **Badge**: a missing entity looks like Home Assistant's entity badge: a red
  `mdi:alert-circle`, the entity ID as name, `Entity not found`, no bar.

### 🐛 Fixes

- A card showing a message for a missing entity comes back by itself once the
  entity exists (HA starting, integration reloaded), instead of waiting for a
  config change.
- Rounded corners on Home Assistant releases without `--ha-border-radius-lg`
  (2024.12 and earlier): the card and bar radius fall back to 12px, like
  `ha-card`, instead of 0 (regression since 1.5.2).
- **[`center_zero`][center_zero]** with [`bar_orientation`][bar_orientation]
  `down`: the zero mark sits at the middle of the bar instead of its top.
- **[`bar_effect`][bar_effect] `wave` / `boil`** with
  [`center_zero`][center_zero]: no longer fill only the positive half with
  water; the effect is off there and the editor hides both chips.
- **[`trend_indicator`][trend_indicator]**: a changed `window`, `basis` or
  `threshold` applies at once, keeping the samples already collected, instead of
  waiting for an entity change.
- Deprecation notices in the browser console: each card type only reports the
  options it has.

### 📚 Documentation

- Troubleshooting: the new message format and the warning card.
- Configuration: what the card shows when an [`attribute`][attribute] is missing
  (a device turned off), and how [`bar_stack`][bar_stack] treats it.
- Troubleshooting: Home Assistant's `Configuration error` card and a missing
  attribute.
- Troubleshooting: every message type in one table, and a `value_template` for
  an attribute with a decimal comma (`12,5`).

### 🧹 Under the hood

- View split into owned parts (alert, trend, grid, status, range, progress,
  peak, watermark, icon animation) instead of one flat getter list.
- Per-entity facts (timer, duration, missing, battery charging, washing machine)
  read from `EntityHelper`, battery scan cached per `hass` update.
- Card and editor share the same schema rules (`hasBarStack`,
  `isVerticalLayout`, `hasStraightBar`).
- Editor: one event helper, list editors share their DOM and dispatch, field and
  action lists generated; editor bundle 99.2 KB → 96.6 KB.
- Stylesheet: duplicated selectors grouped with `:is()`, dead declarations and
  unused variables removed.
- Bar colors, Jinja subscriptions and change tracking read one view object
  instead of a list of relays; history samples share one type.
- One gradient API for every card type, one trend entry point per sample source,
  Jinja subscription split into named steps.
- Unused getters, setters and helpers removed across colors, themes, resources,
  status label and Home Assistant access; card bundle 374.5 KB → 364.4 KB.
- Source: 26,510 → 25,381 lines.
- Deprecated options in one table (`deprecations.ts`): migration, console
  notices and the editor's **Migrate config** read the same rows.

## 1.6.5-rc4

### 🔧 Improvements

#### An unknown or unavailable entity, as on the Tile card

- **[`state_content`][state_content]** shows the state in place of the value and
  the error line: what is left of the list, or the state when nothing is.
  [`hide: [state_content]`][hide] hides it. A missing entity, a faulty bound or
  a failed Jinja keep the error line.
- Jinja: [`custom_info`][custom_info], [`name_info`][name_info],
  [`status_label`][status_label] `jinja`, [`alert_when`][alert_when] `jinja` and
  [`hide`][hide] are rendered; `min_value`, `max_value`, `watermark`,
  `alert_when` `above`/`below`, `badge_icon`, `badge_color`, `icon_animation`
  and `bar_effect` wait for a reading.
- **[`state_content`][state_content]** skips an item with no value.  
  ➡️ [Enhancement]: Minor improvements if entity unavailable #154 (@FoxP)

### 🐛 Fixes

- **[Multi-Card and Multi-Feature][multi]**: rows inherit only the options set
  in the YAML plus the stack's own defaults (`bar_aligned: true`), no more
  `disable_unit` / `text_shadow` deprecation warnings per row.  
  ➡️ Multi-card logs disable_unit / text_shadow deprecation warnings even when
  omitted #157 (@house2001)

### 📚 Documentation

- Configuration: an [`alert_when`][alert_when] example for a reading missing
  while a pump is off.
- Configuration: what the card shows and renders while the entity is `unknown`
  or `unavailable`.

## 1.6.5-rc3

### 🔧 Improvements

#### Icon colors match the Tile card

- **[`color`][color]** applies only while the entity is active (HA's
  `stateActive`): an `off`, `closed`, `unknown` or `unavailable` entity shows
  `--state-inactive-color`.
- An `unknown` entity without `color` takes `--state-inactive-color` instead of
  `--state-icon-color`.
- State colors use the full `--state-<domain>-…-color` fallback chain: a
  variable your theme adds (`--state-light-off-color`) now applies.  
  ➡️ [Enhancement]: Minor improvements if entity unavailable #154 (@FoxP)

#### Icon animation follows the device

- **[`icon_animation`][icon_animation]** `jinja` can return `{ effect, speed }`
  besides `true`/`false`: `effect` replaces the configured one (an unknown name
  is ignored), `speed` (`slow` ×0.5, `normal`, `fast` ×2) applies to `spin` and
  `pulse`.
- `--epb-icon-animation-speed` divides every animation's duration; it wins over
  a Jinja `speed`.  
  ➡️ [Enhancement]: Speed for the "spin" animation #155 (@FoxP)

### 🐛 Fixes

- **[`bar_color_mode`][bar_color_mode] `rainbow_full` / `segment_full`**: an
  `unknown` or `unavailable` entity shows an empty track instead of no bar.
- **`segment_full`**: no more stray marker at the start of the bar on an
  `unknown` or `unavailable` entity.

## 1.6.5-rc2

### ✨ New

- **[`bar_color_mode`][bar_color_mode] `segment_full`**: every theme zone as a
  solid block across the whole bar, with a marker at the value (`rainbow_full`
  without the blending). With [`bar_stack`][bar_stack], it falls back to
  `segment`.  
  ➡️ [Enhancement]: Customizable color segments for the template card #152
  (@FoxP)
- **[`bar_effect`][bar_effect] `boil`**: `wave` with a rolling boil and steam
  rising above the liquid, on an upright bar (`bar_orientation: up`).

## 1.6.5-rc1

### 🔧 Improvements

- **[`attribute`][attribute]** now works on `counter`, `number` and
  `input_number`: the card shows that attribute instead of the state, still on
  the entity's own range.
- **[`density: compact`][density]** can be widened: it starts at 3 columns and
  no longer stops there (4 columns fit three cards per row on a phone).  
  ➡️ [Enhancement]: Column Size : 4 #151 (@FoxP)
- **[`bar_stack`][bar_stack]**: an entry whose entity or attribute doesn't exist
  shows a configuration error instead of being left out of the total; an
  `unavailable` entity is still left out.

### 🐛 Fixes

- **[`min_value`][min_value] / [`max_value`][max_value]** read from an
  `input_number`, `number` or `counter` attribute (`attribute: min`) use that
  attribute instead of the state (both bounds took the same value: `Div0`).  
  ➡️ [Bug]: input_number attributes ignored in min_value/max_value, causing Div0
  #150 (@timlaing)

### 📚 Documentation

- Configuration: what [`attribute`][attribute] does on a `timer`, `counter`,
  `number` and `input_number`.
- Development guide checked against the code: card lifecycle, editor,
  validation, CI, and the rules a contributor needs.

## 1.6.4

**The colors Home Assistant would pick.**

An entity's default color now comes from Home Assistant itself: the same state
colors its own tiles use, from your theme, for every domain Home Assistant
colors. Icons animate on the same rules Home Assistant applies, and tap to
toggle like its tile card.

### ⚠️ Breaking Changes

#### `text_shadow` becomes `text_effect`

You can update right away — no extra action needed on your part.
[`text_shadow`][text_shadow] is replaced by [`text_effect`][text_effect]:
`text_shadow: true` is read as `text_effect: shadow`, `false` is dropped.
Existing configs keep working as-is; the editor's **Migrate config** button
updates them whenever you like.

#### Duration sensors read in their own unit

A sensor whose value is a duration (a filter's hours left, an uptime) — by its
device class or by a time unit (`h`, `min`, `s`…) — is now read in its own unit:
[`min_value`][min_value], [`max_value`][max_value], [`watermark`][watermark] and
[`alert_when`][alert_when] numbers follow it (`max_value: 150` on a sensor in
hours means 150 h), no longer seconds. A config that gave them in seconds needs
them rewritten, or `unit: s`.

### ✨ New

- **[`bar_ring`][bar_ring]**: place where the ring around the icon starts and
  leave part of it open, for a thermostat-like dial.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- **[`text_effect`][text_effect]**: `shadow`, `halo`, `outline`, `plate` or
  `contrast` keeps the text readable over an `overlay` or `background` bar.
- **Serbian**, in Cyrillic and Latin: 41 languages.  
  ➡️ feat: add Serbian translations (Cyrillic & Latin) #145 (@cpmarexel2f)
- **[`bar_effect`][bar_effect] `wave`** turns a bar filling upward into water: a
  moving wave on top, bubbles rising through it.

#### 🧩 Arrange the texts and the bar with `content_order`

- **[`content_order`][content_order]** places the name, its extra info, the
  value, the secondary info, the state content and the bar line by line, in
  `horizontal` and `vertical` layouts, on a `single_line` row and on the rows of
  a Multi-Card or Multi-Feature; the editor builds it with one chip field per
  line.
- **[`hide`][hide]** takes `name_info`, `info` and `state_content` to hide one
  text alone; removing a `content_order` chip in the editor writes it.

#### 🧩 Single column, and Multi-Card in columns

- **[`density: single_column`][density]** stacks the icon, the texts and an
  upright bar in one column, the vertical twin of `single_line`.
- **[`layout: vertical`][multi-layout]** turns a Multi-Card's rows into columns
  side by side, the bar standing under the texts or, with
  `bar_position: overlay`, behind them.

#### 🩺 More from the console

- **`EPB.doctor.jinja(2)`** shows a card's Jinja fields with Home Assistant's
  last result or error; **`EPB.doctor.history(2)`** the samples behind its trend
  indicator and peak marker.
- **`EPB.doctor.copy(2)`** gives the editor's issue report for any card on the
  page.
- **`EPB.debug('card')`** keeps debug logging on in this browser across reloads;
  `EPB.debug(false)` turns it off.
- **`EPB.doctor.dump()`** names the resources of a duplicate load, and gives a
  fingerprint of the files you run to compare with the release's.

### 🔧 Improvements

- **Toggle mechanism**: the default [`icon_tap_action`][xyz_action] now aligns
  with the tile card's behavior.
- **[`bar_orientation: up`][bar_orientation]** (or `down`) stands the bar
  upright beside the texts of a `vertical` card; a value already set there,
  ignored until now, takes effect.
- **Texts side by side** are `·` apart: the name and [`name_info`][name_info],
  [`custom_info`][custom_info] and the value.

- **[`bar_orientation: down`][bar_orientation]** fills a vertical bar from the
  top, the mirror of `up`.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)

#### Around the icon, turn the ring and center it on zero

- [`bar_orientation`][bar_orientation] takes `clockwise` or `counterclockwise`
  for the ring; `ltr` and `rtl` read as the same, and the editor follows when
  [`bar_position`][bar_position] changes.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`center_zero`][center_zero] works on the ring: zero sits at its middle and
  the value grows each way from it, marked by a line, and themes and
  [`bar_color_mode`][bar_color_mode] follow both arms.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`bar_segments`][bar_segments] cuts the ring into blocks (that many per arm
  with `center_zero`).  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`bar_effect`][bar_effect] `glass`, `gradient` and `gradient_reverse` work on
  the ring.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`bar_ring`][bar_ring] `softness` sets the blend of the ring's inner edge, in
  px (`0` for a crisp edge); `--epb-ring-softness` sets it for a whole theme.  
  ➡️ [Feature]: Make the ring mask gradient width configurable #148 (@addit248)

#### Unavailable entities and failed Jinja, handled alike

- When the card's entity, a [`min_value`][min_value] or a
  [`max_value`][max_value] is unavailable, or its Jinja template fails, the bar
  stops and the line names the cause.
- An unavailable [`watermark`][watermark] or [`alert_when`][alert_when] entity
  only drops its own mark or threshold.

#### Default colors follow your Home Assistant theme

- Every domain Home Assistant colors now gets its color here too: locks, media
  players, vacuums, binary sensors, alarm panels, weather and more.
- A light takes your theme's light color instead of a fixed orange; a cover
  counts as active as soon as it is open; a climate in `auto` gets its color.

- **`input_number`** reads its own `min` and `max`, like `number`.
- **[`icon_animation`][icon_animation]** follows Home Assistant's idea of an
  active state per domain: a media player no longer animates while idle or
  paused, a lawn mower animates while mowing.
- **[`alert_when`][alert_when]** `above`/`below` fed by a timer, counter or
  number entity now use its value; they used to be ignored.
- The editor's debug button adds the range the bar is drawn from (min, max,
  value, %) under the card's YAML.
- **A `light` that reports a color** (`rgb_color`) takes that color, like the
  tile does (lifted when too pale), instead of the amber state color.
- **[`unit`][unit]** on a duration sensor converts it: `d`, `h`, `min`, `s` or
  `ms` show the value in that unit, and the bounds are read in it.
- **[`peak_marker`][peak_marker]** and **[`trend_indicator`][trend_indicator]**
  windows work on duration sensors too.
- **[`density: compact`][density]** accepts
  [`bar_position: icon`][bar_position]: the ring around the icon, the icon alone
  once `layout: vertical`.
- **Tile Feature**: [`min_value`][min_value], [`max_value`][max_value] and
  [`watermark`][watermark] take a Jinja template, like the Card.

### 🐛 Fixes

- **[`min_value`][min_value]** and **[`max_value`][max_value]** hint the range
  the bar uses in the editor: the entity's own (`input_number`, `number`,
  `counter`), else the card's default, instead of always 0 and 100.
- **A `binary_sensor` with `device_class: light`** no longer takes the color of
  a lit bulb.
- **[`value_compact`][value_compact]** shows `0` on a value with no unit (or a
  hidden one) instead of failing to display it.
- An unavailable **[`min_value`][min_value]** entity or a failed Jinja range no
  longer draws a wrong bar silently; **[`alert_when`][alert_when]** and a Jinja
  **[`watermark`][watermark]** no longer react to a 0 that is not a value.
- **[`bar_position: background`][bar_position]** with
  [`bar_orientation: up`][bar_orientation]: the [`center_zero`][center_zero]
  line, [`watermark`][watermark] and [`peak_marker`][peak_marker] marks and the
  `rainbow_full` marker lie across the bar again instead of along it.  
  ➡️ [Bug]: Center zero line is not rotated when bar_orientation is up #146
  (@tomlevels)
- **[`center_zero`][center_zero]** with a percentage theme (`critical_when_low`,
  `battery_adaptive`, …): the positive arm shows the whole theme instead of its
  upper half, and the negative arm takes the first zone's color. Themes in raw
  units (`temperature`) are unchanged.
- **[`hide: progress_bar`][hide]** hides the ring of
  [`bar_position: icon`][bar_position] too; the editor drops the ring options
  with it.
- **[`bar_position: icon`][bar_position]** on a [`frameless`][frameless] or
  translucent card: the track past the value no longer shows the bar color
  through it.  
  ➡️ [Bug]: Frameless affects segment dividers & gap #149 (@addit248)
- **[`bar_position: icon`][bar_position]** with [`marginless`][marginless]: the
  ring is no longer cut at the card's edge.
- **[`bar_position: background`][bar_position]** with
  [`bar_orientation`][bar_orientation] `up` or `down`: the
  [`bar_effect`][bar_effect] gradients, glass and shimmer run along the bar
  instead of across it.
- **[`custom_theme`][custom_theme]** with one zone inside another: a value past
  the inner zone takes the outer zone's color, as documented.
- **[`alert_when`][alert_when]** `highlight: label` no longer draws its label
  under the [`trend_indicator`][trend_indicator] icon while the alert is active.
- **[`density: single_line`][density]** with [`bar_size: xlarge`][bar_size]
  keeps the bar on the row, drawn `large`, instead of moving it below the text.

### 📚 Documentation

- The documentation has its own site, searchable, with light and dark themes:
  <https://francois-le-ko4la.github.io/lovelace-entity-progress-card/>; the card
  picker's documentation link opens it.
- README: badges for the documentation site and the development documentation.
- Cookbook: a Mushroom Template card hosting a Multi-Feature (printer ink
  levels).
- Docs images follow your theme: every cookbook, theme and README screenshot and
  animation has a light and a dark version, with transparent corners.
- Demo dashboard: a Mushroom Template card hosting the Feature.
- Cookbook: a `bar_ring` recipe (dial, segments, edge softness).
- Cookbook: a `bar_effect: wave` capture.
- Installing, testing an RC and rolling back with the Home Assistant Marketplace
  (2026.11+), next to HACS.
- New logo, in the README and on the documentation site.
- A clearer README: what the card is up front, a color example, help right after
  the guides, install steps that work on a tablet.
- Troubleshooting shows each message the card can display, what it means and
  what to do.
- The deprecated options table lists every migrated option, `text_shadow`
  included.
- Multi-Card / Multi-Feature: a row is a standard card, with a visual editor.
- Configuration: find an option from what you want to see, how to paste an
  example, and every option checked against the code.
- Theme Guide: the predefined themes side by side, custom themes, color names
  and CSS variables, with screenshots.
- Cookbook, Contributing and RC testing: shorter paths to the common tasks.

### 🧹 Under the hood

- The editor rebuilds its option labels only when the language changes.
- The issue report is built by the card itself, so the console can make it too.
- `scripts/screenshots/` captures the docs' images and animations (cards, whole
  view, APNG) from the demo dashboard.

> We care about getting the details right — but even so, something here might
> have slipped through. You don't need to be a developer to notice it. If
> something feels off, that's reason enough. Open a [GitHub issue]. Or say hi on
> [Discord]. We'd rather know than have you go looking for a workaround on your
> own.

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.6.3...1.6.4>

## 1.6.4-rc4

### ✨ New

- **[`bar_effect`][bar_effect] `wave`**: water fill with two drifting crests and
  rising bubbles, on a bar filling `up` (`bar_position: background`, `overlay`
  in `layout: vertical`, or the upright bar of `layout: vertical`); not with
  `gradient`, `gradient_reverse`, `shimmer` or `shimmer_reverse`.

### 🔧 Improvements

- **Tile Feature**: [`min_value`][min_value], [`max_value`][max_value] and
  [`watermark`][watermark] `low`/`high` accept `{ jinja: ... }` (the value
  stayed blank).

### 🐛 Fixes

- **[`bar_effect`][bar_effect]** `glass`, `gradient`, `gradient_reverse`,
  `shimmer` and `shimmer_reverse` follow `.vertical-bar` instead of the
  `vertical` layout: right direction with `bar_position: background` and
  `bar_orientation` `up` or `down` in `layout: horizontal`.
- **[`value_compact`][value_compact]** without a unit (or with `hide: [unit]`)
  shows `0` instead of throwing a `RangeError` in `Intl.NumberFormat`.
- **[`peak_marker`][peak_marker]** on a `number` or `input_number` entity
  follows the live value again (since 1.6.4-rc1, only the history loaded with
  the card counted).
- **[`custom_theme`][custom_theme]** with nested zones: a value above the inner
  zone's `max` takes the zone with the lowest `min`, no longer the inner one.
- **[`alert_when`][alert_when]** `highlight: label`: while the alert is active,
  the pill hides [`trend_indicator`][trend_indicator] in its corner (both were
  drawn at the top right); a pill on the left keeps it.
- **[`density`][density]** `single_line` and `single_column` draw
  [`bar_size: xlarge`][bar_size] as `large` instead of switching `bar_position`
  to `below`.

### 📚 Documentation

- README, `rc-testing.md` and `troubleshooting.md`: the Marketplace (Home
  Assistant 2026.11+) next to HACS — install, **Install another version**,
  `/local/community/` resource URL.
- New logo, in the README and on the documentation site.
- README: says what the card is up front, shorter Features, a color example and
  where to paste the YAML in Usage, help right after Guides, install steps that
  work on a tablet; the showcase GIF stays still with Reduce Motion.
- Troubleshooting: each message the card shows, with a screenshot, what it means
  and what to do; the reassurance comes first.
- Troubleshooting: the deprecated options table adds `text_shadow` and the old
  `watermark` side keys (`low_as`, `low_color`, `disable_low` and `high_*`).
- Cookbook and Configuration: a Multi row is a standard card (`color` stays a
  plain value), with a visual editor since 1.6.3.
- `docs/`: headings without emoji, no in-page tables of contents.
- Configuration: an "I want to…" table, paste steps, Multi-Card and
  Multi-Feature compatibility labels, and every option checked against the code
  (defaults, fallbacks, Template and Multi limits).
- Theme Guide: a table of the predefined themes, `custom_theme` and
  `bar_color_mode` with screenshots, color names, CSS variables by target.
- Cookbook: basic usage first, a Default column in the Template tables.
- Contributing: reporting a bug and checking a change in Home Assistant;
  `rc-testing.md` rewritten.
- README: a badge for the documentation site (the version it shows) and one for
  the development documentation on `main`; the Home Assistant badge opens
  home-assistant.io.
- GitHub shows the development README; HACS and the documentation site show the
  stable one, which says where to find an RC's or an older release's
  documentation.
- The card picker's documentation link opens the documentation site.

### 🧹 Under the hood

- `scripts/gen-logo.js` writes every version of the logo (SVG and PNG).
- Documentation site built from this repository (`mkdocs.yml`, `scripts/docs/`)
  and published by `.github/workflows/pages.yml` on each stable release.
- `npm run docs:readme` writes `README.md` from `.github/README.md` for a stable
  release; a test checks them from a stable `VERSION`.

## 1.6.4-rc3

### ⚠️ Breaking Changes

#### Duration entities read in their own unit

A duration entity (`device_class: duration`, or a time `unit_of_measurement`
without it) is no longer converted to seconds: the card works in its
`unit_of_measurement`. [`min_value`][min_value], [`max_value`][max_value],
[`watermark`][watermark] and [`alert_when`][alert_when] numbers, and a duration
entity used as a bound, are read in that unit. A config that gave them in
seconds needs them rewritten, or `unit: s`.

### ✨ New

#### 🧩 Arrange the texts and the bar with `content_order`

- **[`content_order`][content_order]**: a list of lines of `name`, `name_info`,
  `value`, `info`, `state_content` and `bar` (`[[name, value], [info, bar]]`).
  Applies to `horizontal` and `vertical` with `bar_position` `default`, `below`,
  `top`, `bottom`, `overlay` or `background`, to `compact_below` (one line above
  the bar) and to `density: single_line` (one row), Multi rows included (top
  level or per row); ignored with `bar_position: icon` or `density: compact`.
- Items left out are appended after the ones placed; an item with nothing to
  show takes no room. The card's default row count grows with the lines.
- [`bar_aligned`][bar_aligned] measures the text block before the bar;
  [`reverse_secondary_info_row`][reverse_secondary_info_row] is ignored once an
  order is set.
- **[`hide`][hide]** takes `name_info`, `info` and `state_content`; the ✕ of a
  chip adds the item to `hide` (left untouched when `hide` is Jinja), picking it
  again removes it.

#### 🧩 Single column, and Multi-Card in columns

- **[`density: single_column`][density]**, the vertical twin of `single_line`:
  forces `layout: vertical`, the bar upright under the texts
  (`bar_position: default`) or behind them (`overlay`), `bar_orientation` `up`
  or `down`, `multiline` off.
- **[`layout: vertical`][multi-layout]** on a Multi-Card lines its rows up as
  columns side by side, each a `single_column` card; `bar_position: overlay`
  puts the bars behind the texts. A row's `bar_orientation: down` fills from the
  top; `rows` defaults to 3.

#### 🩺 More from the console

- **`EPB.doctor.jinja(n | $0)`**: a card's Jinja fields, subscribed or not, with
  Home Assistant's last result or error.
- **`EPB.doctor.history(n | $0)`**: the samples behind `trend_indicator`
  (percents) and `peak_marker` (raw values).
- **`EPB.doctor.copy(n | $0)`**: the editor's issue report for that card,
  printed, and copied when the page has focus (`copy($_)` otherwise).
- **`EPB.debug('card,editor')`** keeps debug areas in `localStorage`, merged
  with `?debug=` at load; `EPB.debug(false)` clears them, `EPB.debug()` shows
  them, and the banner says where they come from.
- **`EPB.doctor.dump()`** returns a promise: `duplicate load` lists the URLs
  loaded, and `sha-256` lines give 12 hex digits of the card and editor files
  (HTTPS only).

### 🔧 Improvements

- **[`bar_orientation`][bar_orientation]** `up`/`down` applies to `vertical`
  with `bar_position: default`: an upright bar beside the texts, sized by the
  column (`bar_size` ignored). A value set there before now takes effect.
- **Texts side by side** (`name` · `name_info`, `custom_info` · value) are
  separated by a CSS `·` instead of the `&nbsp;` spacers, on every card.
- **[`unit`][unit]** on a duration entity converts it: `d`, `h`, `min`, `s` or
  `ms` show the value in that unit and the bounds are read in it;
  `timer`/`flextimer` read them in seconds.
- **[`peak_marker`][peak_marker]** and **[`trend_indicator`][trend_indicator]**
  windows read a duration's history, converted to the card's unit.
- **[`density: compact`][density]** keeps [`bar_position: icon`][bar_position]
  instead of rewriting it to `top`, in `horizontal` and `vertical`.
- **[`bar_ring`][bar_ring]** `softness`: width of the ring's inner edge blend,
  in px (default 1, `0` for a hard edge); theme hook `--epb-ring-softness`, the
  YAML value wins. Editor field under the ring options.  
  ➡️ [Feature]: Make the ring mask gradient width configurable #148 (@addit248)

### 🐛 Fixes

- **[`bar_ring`][bar_ring]** `gap` and **[`bar_segments`][bar_segments]** on the
  ring stay empty on a [`frameless`][frameless] or translucent card instead of
  showing the bar color.  
  ➡️ [Bug]: Frameless affects segment dividers & gap #149 (@addit248)
- **[`bar_position: icon`][bar_position]** on a [`frameless`][frameless] or
  translucent card: the track past the value no longer shows the bar color
  through it.  
  ➡️ [Bug]: Frameless affects segment dividers & gap #149 (@addit248)
- **[`bar_position: icon`][bar_position]** with [`marginless`][marginless]: the
  ring is no longer cut at the card's edge; the icon section grows to the ring's
  44px.

### 📚 Documentation

- Demo dashboard: a Mushroom Template card hosting `entity-progress-feature`, in
  the Examples view.
- Cookbook: a `bar_ring` recipe (dial, segments, edge softness).

### 🧹 Under the hood

- The editor reuses its option labels until the language changes, instead of
  rebuilding them on every edit.
- `yaml-writer` and the issue report text move from the editor file to the card
  bundle (`card/diagnostics/`), for `EPB.doctor.copy()`.
- The six ring mark layers share a `ring-layer` class; `notFound` moves from
  `HA_CONTEXT.entity.state` to `CARD.config.entityNotFound`.

## 1.6.4-rc2

### ⚠️ Breaking Changes

#### `text_shadow` becomes `text_effect`

You can update right away — no extra action needed on your part.
`text_shadow: true` migrates to `text_effect: shadow` (Card, Template, Multi
rows), `false` is dropped, and a `text_effect` already written wins. Existing
configs keep working untouched; **Migrate config** rewrites them.

### ✨ New

- **[`text_effect`][text_effect]** `shadow`, `halo`, `outline`, `plate` or
  `contrast` (black or white text from the bar color at the fill end), over an
  `overlay` or `background` bar; style hooks `--epb-text-effect-color`,
  `--epb-text-effect-size`, `--epb-text-effect-blur`.

### 🔧 Improvements

- The editor's debug button adds the range the bar is drawn from (min, max,
  value, %) under the card's YAML.
- **A `light` that reports a color** (`rgb_color`) takes that color, like the
  tile does (lifted when too pale), instead of the amber state color.

### 🐛 Fixes

- **[`min_value`][min_value]** and **[`max_value`][max_value]** hint the range
  the bar uses in the editor: the entity's own (`input_number`, `number`,
  `counter`), else the card's default, instead of always 0 and 100.

### 📚 Documentation

- Docs images follow your theme: every cookbook, theme and README screenshot has
  a light and a dark version, with transparent corners.

## 1.6.4-rc1

### ✨ New

- **[`bar_ring`][bar_ring]** `start` (degrees clockwise from the top) and `gap`
  (open arc in degrees, up to 330) shape the ring of
  [`bar_position: icon`][bar_position].  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- **Serbian** (`sr` Cyrillic, `sr-Latn` Latin): 41 languages.  
  ➡️ feat: add Serbian translations (Cyrillic & Latin) #145 (@cpmarexel2f)

### 🔧 Improvements

- **Toggle mechanism**: the default [`icon_tap_action`][xyz_action] now aligns
  with the tile card's behavior.

- **[`bar_orientation: down`][bar_orientation]** fills a vertical bar from the
  top, the mirror of `up`: same conditions, same marks, segments and effects.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)

#### Around the icon, turn the ring and center it on zero

- [`bar_orientation`][bar_orientation] takes `clockwise` or `counterclockwise`
  with the ring; `ltr` and `rtl` are read as those two, and the editor
  translates between the families when [`bar_position`][bar_position] changes.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`center_zero`][center_zero] works on the ring: zero sits at the middle of the
  arc, and [`bar_ring`][bar_ring] `start` places it. A zero line marks it
  (`--epb-zero-mark-color`, `--epb-zero-mark-width`); themes and `rainbow`,
  `segment`, `rainbow_full` paint one conic gradient over both arms.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`bar_segments`][bar_segments] cuts the ring into blocks (that many per arm
  with `center_zero`).  
  ➡️ [Enhancement]: Ring position #144 (@addit248)
- [`bar_effect`][bar_effect] `glass`, `gradient` and `gradient_reverse` work on
  the ring.  
  ➡️ [Enhancement]: Ring position #144 (@addit248)

#### Unavailable entities and failed Jinja, handled alike

- **`entity`, [`min_value`][min_value], [`max_value`][max_value]**: unavailable,
  unknown or not found — or a failed Jinja template — stops the bar (0 %,
  disabled color) and the line names the cause: `sensor.limit · Unavailable`,
  `max_value · JINJA unavailable`, or Home Assistant's own message. A Jinja
  range shows no value until Home Assistant has answered.
- **[`watermark`][watermark], [`alert_when`][alert_when]**: an unavailable
  entity or a failed Jinja there drops only its own mark or threshold.
- `EPB.doctor.cards()` names the entity: `⏳ unavailable (max_value)`. Full
  behavior in [Troubleshooting](docs/troubleshooting.md#unavailable-entities).

#### Default colors follow your Home Assistant theme

- The default color is Home Assistant's `--state-*-color` for the entity's
  domain, device class and state — the first variable the theme defines wins, as
  in `state_color.ts`. 31 colored domains instead of 5.
- The light's fixed `#FF890E` is gone; `climate` `auto` gets
  `--state-climate-auto-color`. Cover and light are active by state (`open`,
  `on`), no longer by value > 0. A group of a single domain takes that domain's
  color.

- **`input_number`** reads `min`/`max` from its attributes, like `number`.
- **[`icon_animation`][icon_animation]** uses Home Assistant's per-domain
  inactive states (`state_active.ts`) instead of one shared list; a
  `media_player` in `idle`/`paused` no longer animates; `lawn_mower` animates.
- **[`alert_when`][alert_when]** `above`/`below` fed by a timer, counter or
  number entity now use its value; they used to be ignored.

### 🐛 Fixes

- **Battery color thresholds** aligned with Home Assistant: ≥ 70 high, ≥ 30
  medium (30 and 70 were one step lower).
- **`binary_sensor` with `device_class: light`** no longer gets the light
  domain's color.
- **[`min_value`][min_value]** entity: unavailable, it read 0 without notice.
- **[`max_value`][max_value]**, **[`min_value`][min_value]** in Jinja: an error
  drew the bar on the default range.
- **[`alert_when`][alert_when]** no longer triggers on the 0 of an unavailable
  entity; a **[`watermark`][watermark]** in Jinja error no longer lands at 0 %.
- **[`bar_position: background`][bar_position]** with
  [`bar_orientation: up`][bar_orientation]: the [`center_zero`][center_zero]
  line, [`watermark`][watermark] and [`peak_marker`][peak_marker] marks and the
  `rainbow_full` marker follow the vertical bar.  
  ➡️ [Bug]: Center zero line is not rotated when bar_orientation is up #146
  (@tomlevels)
- **[`center_zero`][center_zero]** with a percentage theme (`critical_when_low`,
  `battery_adaptive`, …): each arm reads its own 0–100%; the negative arm takes
  the first zone's color. Themes in raw units (`temperature`) are unchanged.
- **[`hide`][hide]** `progress_bar` with [`bar_position: icon`][bar_position]:
  the ring is hidden too; the editor parks `bar_position` and hides the
  `bar_ring` fields, and the config audit reports it as without effect.

### 📚 Documentation

- Cookbook: a Mushroom Template card hosting a Multi-Feature (printer ink
  levels).

### 🧹 Under the hood

- `HA_CONTEXT` mirrors Home Assistant's state colors, active states, toggle
  domains and battery steps, each pinned to its source file.
- Unused constants and helpers removed (dead `HA_CONTEXT`/`CARD` keys,
  `ResourceManager`/`DOMHelper`/`EntityOrValue` members).
- Progress calculation and formatting rebuilt as immutable functions; range and
  threshold ends decided once from the config (`ProgressCalc`, `PercentHelper`,
  `ValueHelper`, `DecimalHelper` removed).
- `EntityOrValue` removed: the card's entity is an `EntityHelper`, unbound
  without `entity`; its polymorphic `value` is now a typed `reading` and
  `current` (`EPB.doctor` shows the `reading`).
- `ViewCore` is abstract: alert thresholds moved to `ViewBase`, the percent
  theme and pushed colors to `TemplateViewBase`, and `entityView` replaces the
  `as ViewBase` casts in `HACore`/`HABase`.
- Status pill, `alert_when` painting, watermarks and peak marker moved out of
  `HACore`/`HABase`/`ViewBase` into `StatusLabel`, `Alert`, `Marks`,
  `PeakMarkerView` and `WatermarkView`; `AlertBounds` holds the thresholds; one
  `watermark` getter replaces the `ViewCore`/`ViewBase` pair.
- The compact + vertical forced `hide` has one source, read by the card and the
  editor chips.
- The Multi cards share one constructed stylesheet across instances, like the
  other cards.
- `schema.ts`, `view.ts`, `core.ts`, `config-helpers.ts`, `dom-helpers.ts` and
  `factory.ts` split into folders, the old paths removed; `color/` and
  `history/` group the theme and trend code, the editor sorts into `elements/`,
  `form/`, `data/`, `fields/` and `groups/`; the largest files are split.
- The editor styles ship in the editor bundle instead of the card's (−5.7 KB).
- The editor's field construction moved from `EditorBase` into `FieldBuilder`.
- Import layers enforced by ESLint (`import-x/no-restricted-paths`);
  `entity-collection` moved to `color/`.
- `faultColor` shared by `ViewBase` and `ViewCore`; `ViewCore<E>` is generic;
  `StatusLabel` owns its painting.
- New tests: fault colors, `status_label` `color_source`, editor `hide` field
  lists.

## 1.6.3

**Richer on screen. Quieter underneath.**

The transformation that began with 1.6.0 goes deeper. Every card does only the
work that matters, in a fraction of the time, and ships lighter — built for the
oldest wall tablet as much as the newest phone. More of it is tested
automatically, on every change. Then comes the rest: a ring around the icon,
bars that line up across cards, a Multi card where every row is a real card, an
editor that speaks Home Assistant's own language, and a long run of refinements
and fixes.

A couple of Multi options changed name along the way, fully backward-compatible,
and a Multi row that never said what to show now shows more — see
[Breaking Changes](#️-breaking-changes) below.

### ⚠️ Breaking Changes

#### 🧹 Multi rows: two options renamed, more shown by default

**You can update right away — no extra action needed on your part.** A Multi row
is a whole card now — see
[A Multi row is a whole card](#a-multi-row-is-a-whole-card) — and speaks its
vocabulary:

- `show_value` becomes [`hide`][hide], `value_position` becomes
  [`reverse_secondary_info_row`][reverse_secondary_info_row]. Existing configs
  keep working as they are; the editor's **Migrate config** button updates your
  YAML whenever you're ready.
- A row that set neither `show_value` nor `hide` shows its icon, name and value
  now — the value only, on a Multi Feature. To keep the bare bars, add
  `hide: [icon, name, secondary_info]`; `EPB.doctor.audit()` lists every Multi
  concerned.

### ✨ New

#### 📏 `density: single_line`: the whole card on one line

A third value for [`density`][density]: icon, name, value and bar laid out as
four neighbours on a single row instead of a name/value block beside the icon.
The row reads as one sentence — the name takes the secondary info's own type,
the two are joined by the same `·` separator that already joins infos, and the
line truncates once at its end rather than each field cutting off inside its own
box. [`reverse_secondary_info_row`][reverse_secondary_info_row] flips the whole
row here: bar first, text after. It is the line every Multi row is drawn as, and
any card can use it.

#### 📐 Bars that start at the same x

A Multi lines its bars up on its own again, as in 1.6.2: every row takes the
text column of its widest row, whatever each one prints — `9 %` and `78 %`,
`900 W` and `1600 W` ([`bar_aligned`][bar_aligned], on by default; `false` turns
it off). Give it a name, and every card sharing that name lines up the same way,
across cards: a Multi and the cards beside it, a `vertical-stack-in-card`, an
`auto-entities` list. The column widens with the text at once and narrows only
once a shorter text has held for 30 seconds, so a changing value doesn't keep
moving the bars: no width to guess, no `card_mod`.

<img width="250" alt="image"
  src="https://github.com/user-attachments/assets/16767e59-59e7-4706-a84e-9941ee09639c"/>

#### ⭕ A ring around the icon

[`bar_position`][bar_position] `icon` draws the bar as a ring around the icon,
on cards and badges alike. [`bar_size`][bar_size] sets its thickness,
[`bar_orientation`][bar_orientation] `rtl` turns it the other way, and it takes
the bar's colors and theme zones — [`bar_color_mode`][bar_color_mode] `segment`,
`rainbow` and `rainbow_full` included — along with [`watermark`][watermark] and
[`peak_marker`][peak_marker] marks. It fills from empty when the card appears,
like the bar. Badges can also be made [`frameless`][frameless] and
[`marginless`][marginless] from the editor now.

<img width="250" alt="image"
  src="https://github.com/user-attachments/assets/2b99638b-e8c1-40d6-9f04-f63ec6f78fc9"/>

#### 🧩 Both Multi cards get a visual editor

No more YAML-only. An entity list you can add to, reorder and delete from, and a
pencil on every row that opens that row's **entire** configuration — the card
editor itself, not a cut-down copy of it.

What the rows share moves up to the card on its own — see
[Shared settings, shorter YAML](#shared-settings-shorter-yaml).

<img width="500" alt="image"
  src="https://github.com/user-attachments/assets/66f36fde-918a-4459-85f2-b95417f4cc58"/>

#### 🪶 The visual editor loads when you open it

The editor used to ride along with every card, on every dashboard. It now ships
beside the card, in `entity-progress-card-editor.js`, and loads the first time
you open one — the way Home Assistant loads its own cards' editors. A dashboard
loads half the code it did in 1.6.2 and spends over a quarter less time
compiling it; the editor costs 23 KB compressed, once, when you need it.

HACS brings it down with everything else. Installed by hand, copy
`entity-progress-card-editor.js` next to `entity-progress-card.js`: without it,
Home Assistant offers its own YAML editor instead.  
➡️ Most of the bundle is translations for languages nobody uses (~300 KB) #141
(@davidcoulson)

#### 🐞 An issue report in one click

<img width="55" height="36" alt="image"
  src="https://github.com/user-attachments/assets/ed2e4819-350d-4d1c-8322-4435bd281f2b"/>

The bug icon at the top left of the card editor copies everything an issue
needs: your environment — card, Home Assistant and browser versions — then the
card's YAML, each deprecated option and option without effect marked. Paste it
into a [GitHub issue] as it is.

- **`EPB.doctor.audit()`**, in the browser console, lists every card on every
  dashboard — views you never open included — carrying a deprecated option or an
  option without effect, and every Multi whose rows now show more by default.
- **`EPB.doctor.dump()`** gives the browser's exact version and operating system
  on Chrome, Edge and Opera over HTTPS, and says where the visual editor loads
  from and whether it did. Both work on any dashboard, a card of ours on screen
  or not.
- **`EPB`** is the card's console helper now: `EPB.version`, `EPB.help()` for
  the list, and `EPB.doctor` for the tools above. `EPB_DIAG.dump()` keeps
  working. `EPB.doctor.cards()` lists the cards on the page, numbered, and
  `EPB.doctor.inspect(2)` — or `inspect($0)` from the DevTools — shows one of
  them: the value and range its bar is drawn from, and the config it kept. Each
  card's config and entity get a state — ok, invalid, deprecated, no effect, not
  found… — with the exact findings beside it.

#### 🧪 Test a release candidate beside your install

Copy an RC's files to `www/test/` and add
`/local/test/entity-progress-card.js?suffix=rc` as a resource: every element of
that copy registers under an `-rc` name — `custom:entity-progress-card-rc`, … —
next to the cards HACS installed, with its own editor, language files and
`EPB_RC`. See [RC testing].

### 🔧 Improvements

#### A Multi row is a whole card

It used to be a bare bar, with the aggregator printing a value beside it. Every
row of an [`entity-progress-multi-card`][multi] and
[`entity-progress-multi-feature`][multi] is now a real progress card in its own
right — icon, name, value and bar on one line — and accepts what a card accepts:
[`hide`][hide], [`unit`][unit], [`decimal`][decimal], [`watermark`][watermark],
[`alert_when`][alert_when], per-row Jinja, tap actions — the lot.
`entity-progress-multi-feature` keeps its rows tight (it still fits a single
42px tile row): everything scales with the row height, and its rows start with
`hide: [icon, name]`, which you can lift with an explicit `hide: []`. A slice of
a 42px row has no corner to annotate and no frame to light up, so it also leaves
out [`trend_indicator`][trend_indicator], [`status_label`][status_label], the
icon badge and [`alert_when`][alert_when].

- **[`bar_max_width`][bar_max_width]** reaches a Multi row, and in
  [`density: single_line`][density] it pins the bar rather than only capping it:
  every row's bar starts at the same x whatever its text, and the text ellipses
  first on a card too narrow for both. The `--epb-multi-value-width` CSS hook
  does the same from the text side.

#### Shared settings, shorter YAML

A setting most marks of a family, or most rows of a Multi, have in common is
written once at the top, and only the exceptions stay below: the visual editor
files it there for you, and the card reads it the same way. Your YAML is tidied
the next time you edit; nothing changes on screen. Usable on:

- **[`watermark`][watermark]**: `type`, `line_size`, `opacity`, `color` and
  `as`, shared by `low` and `high`.
- **[`peak_marker`][peak_marker]**: `type`, `line_size`, `opacity` and `color`,
  shared by `min`, `max` and `average` — the `range` band takes the `opacity`
  and `color`.
- **[`entity-progress-multi-card`][multi]** and
  **[`entity-progress-multi-feature`][multi]**: every row option, shared by the
  rows — `entity`, `attribute`, `name` and `icon` stay each row's own.

The watermark and peak_marker panels drop their separate defaults block with it:
each mark is set on its own, and a family value written in YAML still applies.

#### `hide`, all the way

A [`hide`][hide] list (not a Jinja one) is settled before the card renders, so
what it hides is no longer built and then covered up — it simply isn't there.
Its settings leave the editor with it, on **every** card, not just the Multi:
`[icon]` takes the icon's color, its animation, its circular background and its
badge; `[progress_bar]` takes the bar's own appearance and its watermark/peak
marks; `[name]`, `[value]`, `[unit]` and `[secondary_info]` each take theirs. A
Jinja `hide` does neither — its result can flip on any state push, so the part
is only hidden and its fields stay reachable.

#### `value_compact` moves the scale into the unit

A sensor reading 25 W in the morning and 1500 W at night no longer forces you to
pick one unit and live with it: it shows `25 W`, then `1.5 kW`, then `1.5 MW`,
and `500 mW` below the unit. Units that have no SI prefix — `%`, `°C`, `m³` —
are left untouched. Three significant digits are kept — `1.23K`, `1.65 kW` —
where the raw value's precision gave `1K`.

#### `counter` and `number`: your range, not the device's

A `counter` or a `number` drew its bar on its own range — often a limit set by
the device's maker that your readings never come near, like an inverter rated
far above what it ever produces. [`min_value`][min_value] and
[`max_value`][max_value] now override it, as a fixed value, an entity or a Jinja
template, so the bar speaks to your everyday use. The entity's range stays the
default when you set none.  
➡️ [Bug]: number sensors not supported #143 (@mathieucarbou)

#### More entities find their own value

A `valve`, a `humidifier`, a `water_heater` and a `media_player` now read their
position, humidity, temperature and volume without the [`attribute`][attribute]
option spelled out, and Home Assistant's entity-first card picker offers them
too. A battery comes up twice there: the plain card, and the same one under
`battery_adaptive`.

#### Card feature

- **`entity-progress-feature`** and [`entity-progress-multi-feature`][multi]
  register through Home Assistant's newer `isSupported` API (2025.6+), keeping
  `supported` for older versions: a card that hosts features offers them even
  without an entity of its own, Mushroom's template card included.

#### Moving with time

- **[`state_content`][state_content]**: `last_changed` / `last_updated` count
  live — they change the moment their text does, not only on a state change.
- **Running `timer`** in `%`, `min`, `h` or `d`: it moves at each percent in `%`
  and each second otherwise, on the timer's own second, where it moved once a
  minute — a 5-minute timer in `%` jumped 20% at a time.

#### Thickness and reading mode per mark

[`watermark`][watermark] and [`peak_marker`][peak_marker] take `line_size` at
three levels now — the whole family, one side (`low`/`high`), or a single mark —
each falling back to the one above it. `watermark`'s `as` follows the same three
levels, and `peak_marker` gains a `line_size` of its own, 1px unless you set it.

```yaml
watermark:
  line_size: 4px
  low: { value: 20, line_size: 9px } # this side only
```

#### `peak_marker`

- **`range`**: the band between the minimum and the maximum over its window,
  filled on the bar. The bar says where the value is now; the band says how far
  it has swung. It doesn't need the minimum and maximum marks themselves — a
  band alone is enough.
- **Shapes**: a mark takes the same six as a [`watermark`][watermark] now —
  `area`, `blended` and `striped` fill a region besides `line`, `round` and
  `triangle`. A filled `min` covers everything below it, a filled `max`
  everything above: the zones the value never reached.
- **`average`** weighs each value by how long it held, as Home Assistant's own
  statistics do.

#### `bar_position: background`, polished

The bar fills the whole card, and the rest of the card keeps working around it:

- **Hover and ripple**: the feedback covers the whole card, icon included — it
  was painted under the bar and never showed.
- **Circular background**: one you asked for —
  [`force_circular_background`][force_circular_background] or an icon action —
  sits on the card's own color and stays visible, where it vanished into the
  fill.
- **Icon**: it no longer drowns in a fill that carries its own color — the
  circular background comes out to protect it. `--epb-icon-shape-color` still
  wins.

<img width="100" alt="image"
  src="https://github.com/user-attachments/assets/d702eb45-c97f-4ce3-bbab-5e5ef61ae88a"/>

#### The visual editor

##### Home Assistant's own words, fetched when needed

About thirty labels — Entity, Attribute, Icon, Name, Theme, Unit, Minimum,
Maximum, Color, the tap/hold/double tap behaviors, Position — are read from Home
Assistant's own translation catalog instead of a copy shipped inside the card.
They read exactly like the rest of your interface, in every language HA speaks,
and they follow HA's own rewordings from then on without an update here. The
card carries that much less: the translation table lost a fifth of its weight.

On a Home Assistant older than the one that introduced a given label, that whole
group falls back to English rather than showing half of it translated — every
other label stays in your language.

The editor's own labels are only needed when you actually open an editor, so
they no longer travel inside the card: they sit next to it as one small file per
language, fetched on demand. The card itself, error messages included, stays
fully translated and works offline exactly as before. Installed through HACS
there is nothing to do; installed by hand, copy the
`entity-progress-card-<lang>.json` files next to `entity-progress-card.js`.

- **Wording**: labels dropped what their own panel already said — "Show minimum"
  became "Minimum", "Bar below content" became "Below content" — in all 39
  languages.
- **Duration units** show each language's own abbreviation, from the browser:
  `j` in French, `gg` in Italian, `天` in Chinese.

##### Laid out like Home Assistant's own editors

One "Markers & Alerts" panel held a hundred options; there are four now —
Watermarks, Peak markers, Indicators & Labels, Alerts — and a card only gets the
ones it can use. Inside each, a mark's fields follow what it draws: the line
thickness only shows for a mark drawn as a line and sits next to its type, the
watermark's reading mode sits with the threshold it reads, and every greyed hint
shows the value that mark inherits rather than a built-in default.

A field left alone on its row takes the whole width now instead of leaving a
hole beside it — whatever the card, the layout, and whichever options your
config happens to hide. The editor's spacing follows Home Assistant's own card
editors too: 24px between rows, 8px between two fields sharing one, 12px inside
a panel.

- **Panels**: `Layout & Sizing` comes last on every card now, and reads top to
  bottom as shape (`layout`, `density`), then size, then frame
  (`frameless`/`marginless`).
- **Rows**: the decimal count sits beside the unit, the trend's up and down
  colors share a row, and an **Icon** heading separates the icon fields from the
  theme ones.

##### Only what works, and nothing forgotten

- **Inert options** leave the YAML: a setting a change leaves without effect —
  [`text_shadow`][text_shadow] off `overlay`, a color mode once the theme is
  gone, `multiline` in `compact`, a bar size — is set aside for the session and
  comes back as it was if you undo the change. **Migrate config** shows for one
  already in your YAML, and sets it aside the same way.
- **Deprecated options**: written next to its replacement, an old option is only
  removed now — the new one wins, on the card and through **Migrate config**
  (`additions` beside [`bar_stack`][bar_stack], a legacy watermark key beside
  its override object).
- **Emptied fields** leave the YAML: clearing one removes its option instead of
  writing `''`.
- **[`trend_indicator`][trend_indicator]** is no longer offered next to a
  [`status_label`][status_label] template, which takes its corner. Switched to
  Advanced, it arrives with a `window` already set — the one setting that
  changes what it measures; turn it off there to keep the point-to-point
  comparison.
- **`window` sliders**: each unit stops where it stops meaning anything —
  seconds offered 604 800 positions, minutes 10 080.
- **Card size**: unchecking it hands `min_width` and `height` back instead of
  discarding them, and it opens on the card's own height.
- **[`height`][height]**: its custom mode and back keeps the height you had.
- **[`peak_marker`][peak_marker]**: hiding a mark leaves nothing behind in the
  YAML — the redundant `min: false` it used to write is gone. Existing ones keep
  working.
- **[`color`][color]** and **[`bar_color`][bar_color]**: their picker names the
  default instead of leaving the box empty — "State (Default)", the entity's own
  state color, which is what the card draws while neither is set. Picking that
  entry writes nothing into your YAML.

### 🐛 Fixes

#### Refreshes

- **Every state change**: a card refreshed on every state change anywhere in
  Home Assistant whenever its entity had no display precision — most entities.
  It refreshes only when one of its own entities changes now.
- **Same-device status**: [`icon_animation`][icon_animation] `washing_machine` /
  `battery_charging` and [`theme`][theme] `battery_adaptive` could lag behind
  the status entity on the same device; they follow it at once now.
- **Running `timer`**: an [`alert_when`][alert_when] threshold crossed while the
  timer ran stayed dark until its end, and so did
  [`status_label`][status_label]'s color. Both follow the bar now.
- **Back and forth**: a text or color that changed and changed straight back
  could stay on the in-between value until its next change.

#### Values and units

- **Lights**: one added through Home Assistant's own entity-first card picker
  filled its bar to about 39% at full brightness. It reads the real brightness
  now, and the setting behind it is swept the next time you edit the card —
  since 1.6.1.
- **[`unit_spacing`][unit_spacing]** `auto`: the space before `%` followed the
  number format instead of the language, so `42%` showed for anyone who had not
  changed that setting — sixteen languages get their space back. And `s` took a
  space where `ms` and `μs` did not.
- **[`state_content`][state_content]**: `last_changed` / `last_updated` read a
  second older than they were.

#### Watermarks and peak marks

- **`watermark.line_size`**: the line-thickness slider had no effect — the
  editor saved the value in a place the card never reads, so the line stayed at
  its default. It lands in the right place now, and a leftover key from before
  is swept the next time you edit the card. See [`watermark`][watermark].  
  ➡️ Teams Benjamin D
- **Type**: the editor left a mark's type empty whenever it followed its
  family's value instead of carrying its own, and showed nothing at all for a
  bare `watermark: {}`.
- **Shared level**: a value set the same way on every visible
  [`peak_marker`][peak_marker] mark never moved up to it, and editing one mark
  could switch a hidden one back on.
- **No `window`**: a [`peak_marker`][peak_marker] written without one drew
  nothing at all. It falls back to `2h` now instead of dropping the whole block.
- **Long windows**: on an entity reporting every few seconds,
  [`peak_marker`][peak_marker] drew no marks at all. Any number of recorded
  points works now — since 1.6.2.
- **Live marks**: [`peak_marker`][peak_marker]'s marks were worked out once,
  from the history loaded with the card — later readings never counted, old ones
  never left the window. They follow the live value and slide with the window
  now — since 1.6.2.

#### `trend_indicator`

- **`threshold: 0`**, the object form's own default, showed a downward arrow on
  a value that had not moved at all. It reads stable now.
- **Plain arrow**: it fell back to flat at the next state change anywhere in
  Home Assistant; it holds until the entity moves again.
- **`window`, first arrow**: it only appeared at the entity's next state change,
  which on a slow sensor is minutes away. It shows as soon as its history loads
  — since 1.6.2.
- **`window`, back to flat**: the arrow never went back to flat once the value
  stopped moving, and the same reading could count over and over. The window
  slides with time now, not only with new readings.

#### Rendering

- **[`frameless`][frameless]** and cards embedded in an entities or
  vertical-stack card: a glass theme's `::after` decoration still painted over
  them. Both pseudo-elements are neutralized now, and a theme's `!important` no
  longer wins.
- **[`bar_segments`][bar_segments]**: segmented bars drew opaque strips between
  the cells on a translucent card, and no visible gaps at all on a frameless
  one. The gaps let the card through now.
- **Icon size**: a custom one (`--epb-icon-size`, or any theme setting it)
  resized the icon's box but not the icon itself, which stayed at Home
  Assistant's own 24px. Both follow now.
- **[`alert_when`][alert_when]** `highlight: label`: the label stayed on its
  grey fallback color instead of the alert's, on any card rendered before Home
  Assistant inserted it.
- **Icon badge**: in `layout: vertical`, [`badge_icon`][badge_icon] lost its top
  for every [`bar_position`][bar_position] but `default` — since 1.6.1.  
  ➡️ Discord @mooseBringer

#### Console messages

- **Invalid option**: its path reads `watermark.low.value`, not
  `watermark,low,value`.
- **[`decimal`][decimal]**: a refused value asks for a positive whole number,
  where it asked for "a valid decimal number".

<img width="500" alt="image"
  src="https://github.com/user-attachments/assets/cc4625d5-61a8-4446-8cf2-7d4c24b0da6c"/>

### 📚 Documentation

- [`trend_indicator`][trend_indicator] now says what it measures — the bar's own
  percentage, not the entity's raw state — and what each `basis` compares:
  `average` against the window's mean, `edge` against its oldest sample, `slope`
  against a line fitted through all of them. The three are identical without a
  `window`, which wasn't written down anywhere either.
- The Multi section says what a row actually accepts, announces both visual
  editors, and `show_value`/`value_position` join the deprecated-options table
  with what replaces them.
- [`max_value`][max_value] says what a `counter` and a `number` bring with them
  — their own range, used when you set no bounds — that an explicit bound
  overrides it, and which minimum [`center_zero`][center_zero] keeps there.
- [Feature hosts] lists the cards `entity-progress-feature` and
  `entity-progress-multi-feature` were tested in: Home Assistant's Tile and
  Mushroom's Template card.
- A new [option map][Option map] shows, for every option, which variant takes
  it, whether its visual editor offers it, and its default.
- The option tables of the cookbook and the reference list every option each
  variant takes — 28 rows were missing — and the templates' table no longer
  lists `bar_scale` and `peak_marker`, which they never took.
- A review of the documentation, with minor corrections.

#### Demo dashboards

- The demo dashboard splits in two: `demo-dashboard.yaml` is the showroom,
  `demo-dashboard-dev.yaml` keeps it plus the regression and deprecated-option
  benches.
- Every card of [`demo-dashboard-dev.yaml`][demo-dashboard-dev.yaml] targets the
  development build — a badge and three cards still used the released one.
- The demo dashboards are checked against the real schema now: every card must
  survive the card's own validation without losing an option it declared. Six
  options that silently did nothing — a missing `peak_marker` window, a
  `secondary_info` key that was never one, `badge_icon` on a badge that no
  longer takes it — are fixed.
- The demo helpers gain a real `number` entity, from `-50` to `10`.
- The showroom carries no deprecated option or option without effect anymore,
  and a test keeps it that way.

#### Washing machines

- The cookbook's washing-machine recipes build a complete card for each brand,
  with [`icon_animation`][icon_animation]`: washing_machine` on all three — no
  configuration needed, SmartThings included.
- **[`icon_animation`][icon_animation]** lists Samsung SmartThings among the
  integrations it recognizes as running.

### 🧹 Under the hood

#### ⚡ What a card costs, 1.6.2 → 1.6.3

**About these numbers**: they come from a lab, not from a dashboard — 20 cards
on a 3,000-entity instance, rendered in a virtual DOM (happy-dom) because it
makes the bench simple to run, median of 200 runs per row, best of several runs
alternated between the two versions. The script is public, so anyone can rerun
it. Read them as a trend, not as a speed-up you will see or feel as such: the
gain shows as less load on constrained devices — a wall tablet, an NSPanel —
more than as a snappier card on a desktop.

| Per card, median (µs)         | 1.6.2 | 1.6.3 | Gain |
| ----------------------------- | ----: | ----: | ---: |
| Another entity changes        | 1,099 |    10 | ÷108 |
| Its own entity changes        | 1,102 |   371 | ÷3.0 |
| One tick of a running `timer` |   689 |   129 | ÷5.3 |

Measured with [`scripts/compare-hass-updates.js`][compare-hass-updates.js].

- The refresh tick re-reads only what time moves, and fires when what it shows
  changes rather than on a fixed cadence: an hour-old `last_changed` ticks once
  an hour, not every minute.
- A tile feature at the top or bottom of its tile no longer forces a style
  recalculation each time Home Assistant redraws the tile.

#### Lighter to load

| Bundle                                             |  1.6.2 |  1.6.3 |
| -------------------------------------------------- | -----: | -----: |
| `entity-progress-card.js`                          | 648 KB | 328 KB |
| … compressed                                       | 157 KB |  86 KB |
| … compiled by the browser (lazy)                   |  36 ms |  26 ms |
| … bytecode kept                                    | 587 KB | 365 KB |
| `entity-progress-card-editor.js`, on first opening |      — |  81 KB |
| … compressed                                       |      — |  23 KB |

Measured with [`scripts/compare-bundles.js`][compare-bundles.js]. Half the size
and over a quarter less compiling, despite everything this release adds; compile
times come from Node's V8 — read the ratio, not the milliseconds.

#### Lighter in memory

- **Translations**: the translation table used to be nearly half the shipped
  file; what stays in it now is 4%. The editor's labels come from Home Assistant
  or from a small per-language file, loaded only when an editor opens.
- **History samples**: [`trend_indicator`][trend_indicator] and
  [`peak_marker`][peak_marker] keep theirs in one circular buffer, trimmed to
  their window, instead of one object per reading. The longest window allowed, 7
  days, on an entity reporting every 10 s (worst case scenario) takes 710 KB
  where it took 3.7 MB.

#### Code and tooling

- The Multi cards are validated by a real schema at last, like every other card
  type — an unknown option is dropped instead of quietly reaching the DOM.
- The card's default attribute per domain and the entity picker's own
  suggestions come from one shared table instead of two that had drifted.
- The percentage math now lives in a class of its own, behind 48 new tests.
- A deduplication sweep across the card, the editor and the shared utilities:
  close to thirty blocks that existed in two copies now have a single
  definition, and a few values the card recomputed on every render only to
  discard them are gone. Where each option has any effect, what it falls back to
  without one and what a density imposes are now one rule each, shared by the
  card's validation and its editor.
- Debug logs name a card by its element tag rather than its class.
- The release build rejects class `static {}` blocks on their own, the one newer
  syntax Chrome 92 lacks.
- The i18n tooling reads the generated block on a CRLF checkout, and
  `.gitattributes` pins the working tree to LF.  
  ➡️ fix: support CRLF checkouts in i18n tooling #142 (@dajiaohuang)
- The test suite checks what the editors show and write, the refresh tick, Jinja
  subscriptions, history requests and the light bundle, and can no longer hang
  on a card left mounted.
- The editor is built into a file of its own that reads the card's modules
  instead of copying them: the build fails if one ends up in both files.
- 732 automated tests run before every push: 545 on the card's logic, 187
  mounting real cards and editors in a virtual DOM. The documentation is checked
  against the schema too — its YAML examples, defaults, compatibility badges and
  option tables — and a test fails when the option map falls behind the code.
- `scripts/compare-hass-updates.js` measures what a hass update and a tick cost
  per card, between two bundles.
- The console helper answers for the bundle it came from — a dev build installs
  itself as `EPB_DEV` — and the dump reports the two tile features' version.

> We care about getting the details right — but even so, something here might
> have slipped through. You don't need to be a developer to notice it. If
> something feels off, that's reason enough. Open a [GitHub issue]. Or say hi on
> [Discord]. We'd rather know than have you go looking for a workaround on your
> own.

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.6.2...1.6.3>

## What's new (1.6.3-rc11)

### ⚠️ Breaking Changes

#### 🪶 `entity-progress-card-light.js` is gone

The editor now loads on its own (see New), so the main file is as light as the
light one was, and there is a single file to point at. HACS in storage mode
points your resource back at `entity-progress-card.js` at the next update; in
YAML mode, or with a copy in `www/`, point it there yourself.

### ✨ New

#### 🪶 The visual editor loads when you open it

The seven editors move to `entity-progress-card-editor.js`, which
`getConfigElement()` imports the first time one opens, alongside its
translations. It reads the modules it shares with the card —
`HassProviderSingleton`, the schema, `CARD_CONTEXT`, the shared stylesheets —
off a table the bundle publishes under a key tied to its file and version, so
`?debug=`/`?dev=true` reach it too. A missing file, or one from another version,
makes `getConfigElement()` answer `null`: Home Assistant's YAML editor.

### 📚 Documentation

- README: the manual installation lists the editor file; the light-bundle
  section is gone.
- `docs/troubleshooting.md`: what to check when the visual editor doesn't open.
- `docs/development.md`: the two files, the host table, and how the editor
  loads.

### 🧹 Under the hood

| Loading, rc10 → rc11             |   rc10 |   rc11 |
| -------------------------------- | -----: | -----: |
| `entity-progress-card.js`        | 375 KB | 306 KB |
| … compressed                     | 100 KB |  80 KB |
| … compiled by the browser (lazy) |  34 ms |  24 ms |
| … bytecode kept                  | 392 KB | 341 KB |
| `entity-progress-card-editor.js` |      — |  83 KB |

Measured with [`scripts/compare-bundles.js`][compare-bundles.js].

- `scripts/build.js` builds in three passes: the modules the editor shares with
  the card, the bundle with its host table, then the editor file reading it. A
  module in both files fails the build.
- The hot path is unchanged: rc10 and rc11, measured side by side, cost the same
  per card. rc10's own table was taken on a busier machine — its tick reads
  about 120 µs, not 240.

## What's new (1.6.3-rc10)

### ✨ New

#### 🐞 An issue report in one click

The bug icon at the top left of the card editor copies a report ready to paste
into a GitHub issue: the `EPB_DIAG.dump()` diagnostic, then the YAML Home
Assistant holds for the card, with `# deprecated` / `# no effect` beside each
option concerned. A Multi row has none: its Multi's icon copies the whole card.

- **`EPB_DIAG.cardAudit()`** reads every dashboard's config — views never opened
  included — and lists each card carrying a deprecated option or an option
  without effect, and each Multi whose rows took the 1.6.3 look because no level
  sets `hide` or `show_value`.
- **`EPB_DIAG.dump()`**: the browser's exact version and OS from User-Agent
  Client Hints (Chrome, Edge, Opera, over HTTPS; Chrome 90-97 included), and the
  User-Agent on a line of its own.

### 🔧 Improvements

- **[`state_content`][state_content]**: `last_changed` / `last_updated` count
  live — they change the moment their text does: each second, then as the
  minute, hour or day turns.
- **[`peak_marker`][peak_marker]**: `average` is time-weighted, as Home
  Assistant's own statistics mean.
- **Running `timer`** in `%`, `min`, `h` or `d`: it moves at each percent in `%`
  and each second otherwise, where it moved once a minute; every countdown turns
  on the timer's own second (from `finishes_at`), not the wall clock's.
- **Editor**: an option a change leaves without effect —
  [`text_shadow`][text_shadow], [`bar_single_line`][bar_single_line],
  [`bar_max_width`][bar_max_width], [`bar_segments`][bar_segments],
  [`reverse_secondary_info_row`][reverse_secondary_info_row], a theme's color
  mode, `bar_size`, [`multiline`][multiline] under `compact` — leaves the YAML
  for `_<key>_inert_draft` and comes back once it has an effect again. Some used
  to stay in the YAML, others were dropped for good.
- **Migrate config** also shows for an option already without effect when the
  editor opens, `bar_size` included, and its click moves it to
  `_<key>_inert_draft` the same way.
- **Deprecated options**: written next to its replacement, an old option is only
  removed now — the new one wins, on the card and through Migrate config:
  `additions` beside `bar_stack`, `value_position` beside
  `reverse_secondary_info_row`, `show_value` beside `hide`, a legacy watermark
  key beside its override object.
- **Editor**: an emptied field leaves the saved YAML instead of staying as `''`
  (`name: ''`, `alert_when: { label: '' }`).
- **Editor**: [`trend_indicator`][trend_indicator] is no longer offered next to
  a [`status_label`][status_label] template, which takes its corner.

### 🐛 Fixes

- **Refreshes**: a card refreshed on every state change anywhere in Home
  Assistant whenever its entity had no display precision — any entity outside
  the `sensor` domain, and most sensors. It refreshes only when one of its own
  entities changes now.
- **[`icon_animation`][icon_animation]** `washing_machine` / `battery_charging`
  and **[`theme`][theme]** `battery_adaptive` could lag behind the status entity
  on the same device until the card's own entity changed; they follow it at once
  now.
- **[`state_content`][state_content]**: `last_changed` / `last_updated` read a
  second older than they were (`1.2s` showed `2 seconds ago`).
- **[`trend_indicator`][trend_indicator]**: the plain arrow fell back to flat at
  the next state change anywhere in Home Assistant; it holds until the entity
  moves again. With a `window`, live samples are taken once per change, like the
  ones seeded from history.
- **[`peak_marker`][peak_marker]**: the marks were worked out once, from the
  history loaded with the card — later readings never counted, old ones never
  left the window. They follow the live value and slide with the window now.
- **[`center_zero`][center_zero]** on a `number` or a `counter` with no
  [`min_value`][min_value]: since rc9 the negative arm ran to `-100` instead of
  the entity's own minimum. That minimum is kept when it reaches below the zero
  point; otherwise the maximum is mirrored.
- **Multi row editor**: with [`center_zero`][center_zero], `min_value` showed
  `-100` where the row draws from `-max_value` or its theme's bottom. It shows
  what the row's card uses now.
- **[`hide`][hide]** written as Jinja on an `entity-progress-multi-feature` row
  was replaced by `[shape]` and never applied. It applies now, and the row still
  draws no shape.
- **Migrate config** on a Multi, and on one of its rows, left `show_value`,
  `value_position`, `disable_unit`, `additions` and a bare-entity `max_value`
  untouched, and stayed on screen. It migrates them now.
- **Editor**: the Attribute picker, and the Feature's Entity picker, had lost
  their label since rc3.
- **[`alert_when`][alert_when]** on a running `timer`: a threshold crossed while
  the timer ran stayed dark until its end, and so did
  [`status_label`][status_label]'s color. Both follow the bar now.
- **[`trend_indicator`][trend_indicator]** with a `window`: the arrow never went
  back to flat once the value stopped moving. The window slides with time now,
  not only with new readings.
- **`DOMHelper`**: a value that changed and changed straight back within one
  frame stayed on the in-between one until its next change.

### 📚 Documentation

- The cookbook's washing-machine recipe builds a complete card for each brand —
  name, icon, a larger bar, the end of the cycle next to the name — and all
  three turn on [`icon_animation`][icon_animation]`: washing_machine`, which
  needs no configuration on any of them. SmartThings gets its animation without
  a helper; only its progress bar still needs one.
- **[`icon_animation`][icon_animation]** lists Samsung SmartThings among the
  integrations recognized as running (`machine_state` at `run`).
- [`max_value`][max_value] says which minimum [`center_zero`][center_zero] keeps
  on a `counter` or a `number`.
- The demo helpers gain a real `number` entity, `number.epb_demo_number`, from
  `-50` to `10`.
- [`demo-dashboard-dev.yaml`][demo-dashboard-dev.yaml]: the showcase's cover
  badge and three cards (Aggregation & card_mod, CSS hooks) used the released
  types instead of their `-dev` ones.
- [`demo-dashboard.yaml`][demo-dashboard.yaml] carries no deprecated option or
  option without effect anymore: the #123 and #140 regression cards and a
  deprecated watermark move to the dev bench, and four cards lose an option that
  did nothing there (a `bar_color_mode` without a theme, three `bar_size` under
  `overlay`).
- `docs/troubleshooting.md`: the editor's bug icon, `EPB_DIAG.cardAudit()`, and
  what Migrate config does with an option without effect.

### 🧹 Under the hood

#### ⚡ What a card costs, rc9 → rc10

20 cards on a 3,000-entity registry, median of 200 runs per row, measured with
`scripts/compare-hass-updates.js` in Node + happy-dom: the ratios carry over to
a browser, the microseconds don't.

| Per card, median (µs)                      |   rc9 | rc10 | Gain |
| ------------------------------------------ | ----: | ---: | ---: |
| Another entity changes, plain card         | 1,110 |   12 |  ÷90 |
| Its own entity changes, plain card         | 1,125 |  573 | -49% |
| Another entity changes, `washing_machine`  | 3,325 |   16 | ÷210 |
| Its own entity changes, `washing_machine`  | 3,336 |  624 | -81% |
| Another entity changes, `battery_adaptive` | 3,122 |   15 | ÷208 |
| Its own entity changes, `battery_adaptive` | 3,086 |  651 | -79% |
| One tick, running `timer`                  |   668 |  240 | -64% |
| One tick, running `timer` in `%`           |   897 |  254 | -72% |
| One tick, `last_changed`                   |   996 |  284 | -71% |

rc9 never ticked `last_changed`: its row is what one tick would have cost.

- Classes keep their private members native instead of emulating them through
  `WeakMap` helpers, and class names are no longer preserved in the shipped
  file. Debug logs name a card by its element tag (`[entity-progress-card]`)
  rather than its class.
- Shipped size, rc9 → rc10: 401 → 375 KB (102 → 99 KB compressed), 313 → 299 KB
  for the light build — the issue report and `cardAudit()` included.
- `check:es-target` checks the es2022 syntax level and rejects class `static {}`
  blocks separately — the one es2022 feature Chrome 92 lacks (#128).
- Number formatting reuses its `Intl.NumberFormat` instances and the resolved
  locale instead of rebuilding them on every refresh.
- The same-device lookup behind `washing_machine` / `battery_charging` reads a
  `device_id` index instead of scanning the whole entity registry.
- `peak_marker` keeps its samples in the same typed-array buffer as
  `trend_indicator` (`SampleRing`), trimmed to its window.
- A second deduplication pass: where each option has any effect (`HAS_EFFECT`),
  what it falls back to once it has none (`INERT_OPTIONS`) and what a density
  imposes (`densityOverrides`) are one rule each, shared by the schema and the
  editor.
- `test:dom` can no longer hang on a card left mounted, and covers the editors'
  values, the hot path, Jinja subscriptions, the refresh tick, history requests
  and the light bundle. A literal `undefined` argument (JS-W1042) fails lint.
- The local tick re-reads only what time moves (`refreshClock()`: no config
  check, no unchanged text rewritten), and fires at `nextTickAt`, when what it
  shows changes, instead of on a 1s/1min cadence.
- A `top`/`bottom` tile feature reads the tile's `--row-size` from its inline
  style, not `getComputedStyle`: no forced style recalculation on each of Home
  Assistant's re-renders.
- `ResourceManager.setTimeout` drops its entry once the timer fires: no
  `clearTimeout` on a spent timer, and `has()` answers truly.
- `ChangeTracker` watches `hass.config` too.
- A test runs the audit behind `cardAudit()` over both demo dashboards: outside
  the regression and deprecated-option views, no card may carry anything to
  clean.
- `OPTIONS_WITHOUT_EFFECT` (`INERT_OPTIONS` plus `bar_size`) is the one list the
  editor parks and the audit reports.

## What's new (1.6.3-rc9)

### 🐛 Fixes

- **[`min_value`][min_value] / [`max_value`][max_value]** on a `counter` or a
  `number`: an explicit bound was ignored, the bar always scaling on the
  entity's own range — often a device limit rather than a display one, so an
  inverter capped at its rated power drew a lower reading than it should. Yours
  wins now, as a fixed value, an entity or a Jinja template; the entity's range
  stays the default when you set none.  
  ➡️ [Bug]: number sensors not supported #143 (@mathieucarbou)
- **`EPB_DIAG.dump()`** answered for whichever bundle loaded first, so a
  development build next to the shipped one could not be questioned on its own.
  A dev build installs itself as `EPB_DIAG_DEV` now.
- **`EPB_DIAG.dump()`** reported no version for the two tile features, and
  labelled the browser's own language as Home Assistant's when no card had
  received `hass` yet.

### 📚 Documentation

- [`max_value`][max_value] says what a `counter` and a `number` bring with them
  — their own range, used when you set no bounds — and that an explicit bound
  overrides it.

## What's new (1.6.3-rc8)

### ✨ New

#### 🪶 A second bundle, without the visual editor

`entity-progress-card-light.js` now ships beside the usual one: the same seven
card, badge and feature types, minus the editor. Home Assistant offers its own
YAML editor for them instead, and every card renders identically. 311 KB instead
of 400, and about a quarter less parsing and compiling for the browser — for
panels and kiosks where that is what costs.

HACS brings it down with everything else; point your dashboard resource at it to
switch. One caveat in storage mode: HACS may put that resource back on the full
file when it updates the card, so re-point it, or keep a copy in `www/`.  
➡️ Most of the bundle is translations for languages nobody uses (~300 KB) #141
(@davidcoulson)

### 🔧 Improvements

#### `value_compact` moves the scale into the unit

A sensor reading 25 W in the morning and 1500 W at night no longer forces you to
pick one unit and live with it. With a unit that takes an SI prefix — `W`, `Wh`,
`VA`, `var`, `J`, `Hz`, `B`, `bit`, `A`, `V`, `Ω`, `Pa` — the scale moves into
the unit and the number stays plain: `25 W`, `1.5 kW`, `1.5 MW`, and `500 mW`
below the unit. A prefix already on the unit is carried rather than doubled, so
an entity reading `1500 kW` shows `1.5 MW`. Units that cannot take one — `%`,
`°C`, `m³`, `ppm`, `hPa` — are left untouched, number included.

### 🐛 Fixes

- **[`value_compact`][value_compact]** with a unit put the magnitude beside it
  instead of in it: `1.6K W` in English, `1,6 тыс. W` in Russian, where the
  suffix is the word for "thousand".
- **[`value_compact`][value_compact]** rounded the abbreviated value to the raw
  value's own precision, so `1234` showed as `1K`. A compacted value carries
  three significant digits now — `1.23K`, `1.65 kW`, `12.3 kW` — and an explicit
  [`decimal`][decimal] still wins when it asks for more.
- **[`unit_spacing`][unit_spacing]** `auto`: the space before `%` followed the
  number format instead of the language, so `42%` showed for anyone who had not
  changed that setting. It follows the interface language now — a space in
  sixteen of them, Czech, French, German, Romanian, Russian and Spanish
  included.
- **[`unit_spacing`][unit_spacing]** `auto`: `s` took a space where `ms` and
  `μs` did not. Every duration sticks to its value now (`45s`).

### 🧹 Under the hood

- The i18n tooling reads the generated block on a CRLF checkout, and
  `.gitattributes` pins the working tree to LF, so a build no longer depends on
  a contributor's `core.autocrlf`. HACS validation is skipped for pull requests
  from forks, where it can never pass.  
  ➡️ fix: support CRLF checkouts in i18n tooling #142 (@dajiaohuang)

## What's new (1.6.3-rc7)

### 🐛 Fixes

- **[`peak_marker`][peak_marker]**: a window covering more than ~125 000
  recorded points threw `RangeError: Maximum call stack size exceeded` instead
  of drawing the marks. The min/max/average reduction reads the points in one
  pass rather than spreading them into `Math.min`/`Math.max`.
- **[`trend_indicator`][trend_indicator]** with a `window`: the arrow stayed on
  its cold-start value until the entity's next state change — leaving the tab
  and coming back was enough to reveal the real one. It shows the seeded
  direction as soon as the history lands.

### 🧹 Under the hood

- `TrendTracker` holds its samples in two typed arrays instead of one object
  each: a 7-day window on an entity reporting every 10s takes 710 KB where it
  took 3.7 MB, and eviction no longer re-copies the buffer.

## What's new (1.6.3-rc6)

### 🐛 Fixes

- **Entity-driven thresholds**: a [`watermark`][watermark] side, or an
  [`alert_when`][alert_when] bound, whose value comes from another entity did
  not refresh the card when that entity moved - the mark stayed where some
  unrelated update had last left it. Both are watched now, in every shape they
  accept.
- **[`theme`][theme]**: picking a built-in theme right after a custom one left
  the card comparing the raw value instead of the converted one, so the icon and
  the bar could take a colour from the wrong zone until a reload.

### 🧹 Under the hood

- The percentage math moved into a class of its own, immutable and built from
  one complete input; `ProgressCalc` keeps nothing derived and takes its values
  through two entry points named for when they run. 48 tests went in first, and
  not one of them changed.
- Duplicated blocks folded across the card, the editor and the shared utilities:
  the appearance every marker family shares, the entity picker two list editors
  each declared, the positional bar container, the Multi's stub config, the icon
  animations now derived from the schema's own list, and the object-valued field
  cache the editor kept in two copies.
- Vocabulary put back where it belongs: unwrapping a watermark mark, reading the
  entity registry, and the shared `is.*` predicates were each spelled out by
  hand in modules that already import the one definition.
- `defaultColor` computed six colours on every read to use one.

## What's new (1.6.3-rc5)

### 🐛 Fixes

- **Chrome 92 and other pre-2022 engines**: the card stopped loading at all
  since 1.6.3-rc2 — a `peak_marker` default called `Object.hasOwn` while the
  schema was being built, and that method does not exist below Chrome 93. It
  goes through the card's own fallback again, like every other modern API it
  uses.
- **Frameless cards** drew a border again whenever `--epb-card-border-width` was
  set on a parent: the variable leads `ha-card`'s own border chain, and it
  inherits. The property is set directly now, so a Multi row, a card embedded in
  `type: entities` and one in a vertical stack never draw one.

### 🧹 Under the hood

- `npm run check:chrome92` re-runs `eslint-plugin-compat` against `Chrome >= 92`
  instead of the promised matrix, with the two modules that encapsulate a
  post-Chrome-92 API exempted, so a direct call anywhere else fails the pre-push
  gate.

## What's new (1.6.3-rc4)

### 🔧 Improvements

#### The editor's words ship beside the card, not inside it

A dashboard that is only being looked at never reads an editor label, yet every
install downloaded all 39 languages of them. They now sit next to the card as
one file per language — 1 to 2 KB over the wire — fetched the first time an
editor is opened, and cached by the browser from then on. The card itself, error
messages included, stays fully translated inside the bundle and works offline
exactly as before.

Installed through HACS there is nothing to do: the files come down with the
card. Installed by hand, copy the `entity-progress-card-<lang>.json` files next
to `entity-progress-card.js` — without them the editor falls back to English,
while the card stays in your language.

### 🐛 Fixes

- **Editor labels**: the **Add entity** button of the stack and Multi lists, the
  Multi list's own label, and the interaction picker's button and action names
  showed English — or their raw key — in every language. They read Home
  Assistant's own wording now, like the rest of the editor.

### 🧹 Under the hood

- A label borrowed from Home Assistant is now stored as an
  `@<HA key>|<English fallback>` marker at its own place in the translations,
  resolved once when the translation tree is built. The separate table it used
  to live in is gone, and with it the possibility of a label site reading past
  it.

- The shipped file, measured on the published assets:

  | Version    | Raw    | Gzipped |
  | ---------- | ------ | ------- |
  | 1.6.2      | 648 KB | 155 KB  |
  | 1.6.3-rc3  | 573 KB | 142 KB  |
  | this build | 399 KB | 102 KB  |

  89% of the translation table was editor-only and has left the bundle. What
  stays is the 18 keys a card renders on its own, 4% of the file.

- `getConfigElement` is async: Home Assistant awaits it, so an editor is built
  only once its language file is in — never rendered in English and corrected
  afterwards. A failed fetch or a timeout leaves it in English rather than
  blocking it.

- `scripts/check-i18n-split.js` fails the build if a single non-English editor
  label ever reappears in the shipped file.

## What's new (1.6.3-rc3)

### 🔧 Improvements

#### The editor borrows Home Assistant's own words

About thirty labels — Entity, Attribute, Icon, Name, Theme, Unit, Minimum,
Maximum, Color, the tap/hold/double tap behaviors, Position — are read from Home
Assistant's own translation catalog instead of a copy shipped inside the card.
They read exactly like the rest of your interface, in every language HA speaks,
and they follow HA's own rewordings from then on without an update here. The
card carries that much less: the translation table lost a fifth of its weight.

On a Home Assistant older than the one that introduced a given label, that whole
group falls back to English rather than showing half of it translated — every
other label stays in your language.

- **Editor wording**: labels dropped what their own panel already said — "Show
  minimum" became "Minimum", "Bar below content" became "Below content" — in all
  39 languages.
- **Duration units** now show each language's own abbreviation, from the
  browser: `j` in French, `gg` in Italian, `天` in Chinese.
- **Multi editor**: with a single row, what you set on it becomes the card's
  shared default - the rows you add next inherit it instead of starting bare.
- **[`peak_marker`][peak_marker]**: turning a mark off writes the key away
  instead of `min: false`; a `watermark` side keeps its `false`, which is the
  only thing that hides it.
- **[`bar_position`][bar_position]** `background`: the circular background is
  shown by default here, opaque and in the card's own color, so the icon reads
  against it; `--epb-icon-shape-color`/`--epb-icon-shape-opacity` still win.

### 🐛 Fixes

- **[`peak_marker`][peak_marker]**: the shared **Thickness** was hidden while no
  mark was shown, though the default type it applies to is `line`.
- **Number+unit rows**: the unit dropdown sat higher than its slider, on every
  couple — height, min width, bar max width, window.
- **`window` sliders**: seconds offered 604 800 positions, minutes 10 080. Each
  unit now stops where it stops meaning anything.
- **Card size**: unchecking it discarded `min_width` and `height` instead of
  handing them back. It opens on the card's own height now.
- **[`text_shadow`][text_shadow]**: half width under `bar_position: background`,
  where it is alone on its row.
- **Invalid config**: the path shown on the card used commas
  (`watermark,low,value`) where the console used dots.
- **Validation messages**: a refused decimal announced "a valid decimal number"
  while the rule is a positive integer; four codes saying the same thing to a
  user became one.
- **[`bar_position`][bar_position]** `background`: the ripple zone sat below
  both the bar and the content, so hover and press feedback never appeared. It
  paints above them, where every other position already had it.
- **[`bar_position`][bar_position]** `background`: a shape shown on purpose
  ([`force_circular_background`][force_circular_background] or an icon action)
  kept its 20% opacity and disappeared into a fill of the same color. It reads
  against the card's color now, at full opacity.
- **[`frameless`][frameless]** and the entities/vertical-stack embeds: only
  `ha-card::before` was neutralized against a glass theme's chrome. `::after` is
  now too, both with `!important`.
- **[`reverse_secondary_info_row`][reverse_secondary_info_row]** had no effect
  on a Multi row: it was reset on every save. It applies now, on the row's own
  horizontal layout.
- **Multi editor**: a shared default no row carried any more was never dropped
  from the card level.
- **Multi editor**: adding, deleting or reordering a row left the shared level
  as it was - a value the remaining rows now agreed on didn't rise.
- **[`height`][height]**: switching the field into its custom mode overwrote the
  length that was set, and leaving the mode cleared it. The value is put aside
  and handed back instead, like every other toggle in the editor.
- **Entity-driven thresholds**: a watermark or an alert bound whose value comes
  from another entity now refreshes the card as soon as that entity moves,
  instead of waiting for an unrelated update.
- **Themes**: picking a built-in theme right after a custom one could leave the
  card colouring against the wrong value until a reload.

### 🧹 Under the hood

- The editor's dropdown table moved to its own module and `status_label`'s two
  enums are read off the live schema, so every select now offers exactly what
  the schema accepts - asserted per dropdown.

- The shipped file, measured on the published assets:

  | Version    | Raw    | Gzipped | Translations |
  | ---------- | ------ | ------- | ------------ |
  | 1.6.2      | 648 KB | 155 KB  | 48%          |
  | 1.6.3-rc2  | 678 KB | 162 KB  | 47%          |
  | this build | 573 KB | 142 KB  | 37%          |

  253 → 194 translation keys along the way. Worth noting what the first two rows
  say: this cycle had grown the file well past 1.6.2 while adding the Multi
  editors, the peak markers and `density: single_line` - it now ships smaller
  than the release it follows, features included.

- Labels several fields share moved to an `editor.shared` group; option values
  naming something the field list already names borrow it instead of storing a
  second copy.

## What's new (1.6.3-rc2)

### ✨ New

#### 📊 `peak_marker.range`: the span, not just its ends

A fourth mark on the bar: the band from the minimum to the maximum measured over
the window — what the value actually travelled, filled, instead of two lines to
join by eye. Takes `area`, `blended` or `striped` (default `area`), with its own
`color`/`opacity` falling back to the family's.

It needs neither `min` nor `max` to be drawn — both are measured whether or not
their own marks are shown — so a band alone is a valid config.

```yaml
peak_marker:
  window: 1d
  range:
    type: striped
    color: dodgerblue
    opacity: 0.25
```

### 🔧 Improvements

- **[`color`][color]** and **[`bar_color`][bar_color]**: the editor's color
  picker declares `state` as its default entry ("State (Default)") instead of
  showing an empty box, and `color: state` is dropped from the saved config —
  the state color is what an unset field already draws.
- **Default attribute per domain**: `valve` → `current_position`, `humidifier` →
  `current_humidity`, `water_heater` → `current_temperature`, `media_player` →
  `volume_level`, and `brightness` (0-255) / `volume_level` (0-1) are normalized
  to 0-100 by the card. Home Assistant's entity-first picker (2026.6+) resolves
  off that same table and now covers `water_heater`, `media_player` and
  `weather` too. See [`attribute`][attribute].
- **[`peak_marker`][peak_marker]**: a mark takes the same six shapes as a
  [`watermark`][watermark] now — `area`, `blended` and `striped` fill a region
  besides `line`, `round` and `triangle`. A filled `min` covers everything below
  it, a filled `max` everything above: the zones the value never reached.
- **Editor**: `decimal` pairs with `unit` and the two unit-placement fields
  share the next row, the trend's `up`/`down` colors share one, and an **Icon**
  heading separates the icon fields from the theme ones.

### 🐛 Fixes

- **[`bar_segments`][bar_segments]**: the gaps between cells painted a copy of
  the card's own background color, which only reads as a cut while the card
  really is that color — on a translucent card they showed as opaque strips, and
  with [`frameless`][frameless] they vanished into the bar's own track. They are
  holes now, showing whatever is actually behind the bar.
- **[`frameless`][frameless]**: a nested card — which every Multi row is — still
  drew chrome of its own under a glass theme. `--ha-card-backdrop-filter` is
  neutralised alongside the background, border and shadow it already cleared,
  and an `ha-card::before` decoration is dropped in the embedded contexts too.  
  ➡️ Discord @mooseBringer
- **[`peak_marker`][peak_marker]**: `window` has a default (`2h`) instead of
  being required. A `peak_marker` written without one had its whole block
  rejected, so the card drew no mark at all — including in this project's own
  demo dashboard, where twelve cards had been demonstrating peak-marker CSS
  hooks on bars that never had a mark to hook onto.
- A `light` added through Home Assistant's entity-first card picker rendered
  ~39% at full brightness: the suggestion wrote `max_value: 255` next to a
  `brightness` the card already normalizes to 0-100. No suggestion carries a
  `max_value` now, and an existing one matching its attribute's native scale is
  dropped on load and swept from the YAML by **Migrate config** — since 1.6.1.

### 📚 Documentation

- The demo dashboards are checked against the real schema now: every card must
  survive the card's own validation without losing an option it declared. Six
  options that silently did nothing — a missing `peak_marker` window, a
  `secondary_info` key that was never one, `badge_icon` on a badge that no
  longer takes it — are fixed.

### 🧹 Under the hood

- The card's default attribute and the entity picker's suggestions read one
  shared `HA_CONTEXT.attributeMapping` instead of two tables that had drifted
  apart; `resolveEntitySuggestion` gets its own test file.

## What's new (1.6.3-rc1)

### ⚠️ Breaking Changes

#### 🧹 `show_value` and `value_position` retired

**You can update right away — no extra action needed on your part.** Both were
Multi-only spellings for what the card already had. `show_value` collapses into
[`hide`][hide]: `show_value: true` migrates to `hide: [icon, name]` and
`show_value: false` adds `secondary_info`, which is exactly the look those rows
had. `value_position` becomes
[`reverse_secondary_info_row`][reverse_secondary_info_row] (`right` → `true`).
Both are auto-migrated for the session (console-warned) at the top level and per
row — use the editor's **Migrate config** button to update your YAML permanently
whenever you're ready, no rush.

Forced, not chosen: `multiRow` is `YamlSchemaFactory.card` minus the frame
fields, and its editor is the card's own field tree minus the same. An option
carried by both surfaces has to have one name, or the two spellings drift the
day either one changes.

### ✨ New

#### 📏 `density: single_line`

A third [`density`][density] value, on Card and Template. Lays icon, name,
secondary info and bar out as four siblings of one row, with the bar as the
row's last item rather than nested in `.secondary-info`. Forces
`layout: horizontal` and `bar_position: default`, and clears `multiline` — the
shape has no vertical equivalent. The name takes `.secondary-info-value`'s own
scale, weight and color (its `--epb-name-*` hooks still win), the two are joined
by `CARD.config.separator`, and the whole row shares one ellipsis context
instead of one per field.
[`reverse_secondary_info_row`][reverse_secondary_info_row] reverses the row
itself here — same meaning, one level up.

#### 🧩 A visual editor for both Multi cards

An [`entities`][entities] list editor, and a per-row editor opened from a pencil
— built from the card's own field tree minus what the row shape settles (the
layout panel, `bar_position`, `multiline`), never a hand-written second form.

Shared and per-row values are reconciled by an election: a value carried by two
or more rows moves to the top level and the rows stop repeating it; a value
carried once stays on its row; a shared value every row contradicts is dropped.
`entity`, `attribute`, `name` and `icon` never rise — a value whose job is
telling one row from another is not a default. A row losing a shared value
writes down what it was rendering, so the election never changes what a row
looks like.

#### 📏 `line_size` and `as` cascade over three levels

[`watermark`][watermark] and [`peak_marker`][peak_marker] resolve `line_size` —
and `as`, watermark only — from the mark's own value, then the family's global
one, then the schema default. `watermark.low`/`.high` and
`peak_marker.min`/`.max`/`.average` each accept both keys, and
`peak_marker.line_size` exists for the first time.

### 🔧 Improvements

#### Multi rows are `entity-progress-card` children

`multi.ts` no longer wraps a bare `entity-progress-feature` in a half-card of
its own: no more `.multi-value` span, `ValueTarget` bookkeeping or manual
unit/decimal formatting (−157 lines). Each row is a `density: single_line` card,
`frameless` and `marginless`, given its slice through `--card-height`.
`entity-progress-multi-feature` derives the icon, the text box, the type size
and the bar's own box from that slice, and drops what a few pixels of icon
cannot carry: the icon's gestures, `force_circular_background`, and `shape` as a
`hide` target. Its rows default to `hide: [icon, name]`; an explicit `hide: []`
lifts it. `trend_indicator`, `status_label`, `badge_icon`/`badge_color` and
`alert_when` leave `YamlSchemaFactory.multiFeatureRow` too, and the interactions
panel's own "+" picker loses the icon gestures it was still offering.

#### The editor gates options on `hide`

One table maps each [`hide`][hide] target to the fields it makes pointless —
`icon` takes `color`/`icon_animation`/`force_circular_background`/`badge_*` and
the icon's own actions, `progress_bar` takes the bar's appearance plus
`watermark.*`/`peak_marker.*`, and so on. Anything that still feeds the _number_
(`bar_stack`, `center_zero`, `bar_scale`, min/max) is deliberately left alone,
as is `theme`, which still colors the icon. Static `hide` only.

#### Static `hide` is structural, not cosmetic

`ViewCore.isStaticallyHidden` tells a settled `hide` array from a Jinja one: the
array's targets are left out of the markup instead of built and
`display: none`d. A bar-only card drops from 31 nodes to 15. The matching
`hide-*` class still goes on the card — it carries the layout compensation, not
just the hiding.

#### The Markers panel splits into four

`EditorFactory.markers()` returns four sections instead of one — `watermark`,
`peak_marker`, `indicators` (trend indicator, badge, status label) and `alerts`
— and a section a variant has no field for is dropped rather than rendered
empty: the Badge gets neither peak markers nor indicators.
`EditorDOMHelper.updateAll` skips collapsed panels, so editing a watermark no
longer re-evaluates every alert field on each keystroke.

#### A mark's fields follow what it draws

`line_size` shows only once the mark's effective type resolves to `line`, in the
row its type gives back; `as` sits with the threshold it reads instead of among
the drawing options; a mark's placeholder shows the value it inherits from its
family, `color` included; and a "Shared defaults" heading opens each family's
global block.

- **Panel order**: `Layout & Sizing` is the last section of every editor now,
  and its own fields read shape (`layout`, `density`) → size → frame.
- **`density`**: the picker drops `single_line` while `layout` is vertical, and
  picking vertical on a `single_line` card resets the density to `default` —
  `EntityProgressModeChips` takes a config-dependent list for it.
- **`trend_indicator`**: the first switch to Advanced writes `window` alongside
  the threshold it already carried over from Simple.
- **`bar_max_width`** stays in `multiRow`'s schema, and `applyBarMaxWidthRule`
  reads the defaults for `layout`/`bar_position` when the variant has no such
  key — a row deletes both, so the rule used to wipe the width it had just been
  given. In `single_line` the bar takes it as a fixed basis (`flex: 0 0`) and
  the text takes the rest.

#### Field widths are the engine's job

`.panel-body` packs its own rows — `flex: 1 1 calc(50% - 4px)` fits two and
stretches whichever is left alone — so the eleven width functions computing "do
I have a neighbour right now?" per variant are gone, and with them
`EditorDOMHelper.updateWidth`'s pass on every keystroke. No half-empty row left
across seven variants × sixteen configurations. Spacing follows
`ha-form`/`ha-form-grid`/`config-elements-style` (24px/8px/12px), with
`--ha-input-padding-bottom` and `--expansion-panel-content-padding` zeroed so
Home Assistant's own insets stop stacking on ours.

### 🐛 Fixes

- **`watermark.line_size`** was saved as a literal `"watermark.line_size"` key
  instead of nesting under [`watermark`][watermark], so the schema never saw it
  and the line stayed at `1px` — since 1.6.2. `EditorFactory.lengthField` walks
  the dot path now, and `#sendConfig` drops any top-level dotted key on its way
  out: none is ever a valid option here.  
  ➡️ Teams Benjamin D
- `--mdc-icon-size` was set only on the badge's own icon, so `--epb-icon-size`
  resized `.icon`'s box while the inner `ha-state-icon` stayed at Home
  Assistant's 24px default. Invisible at the default (the two match), obvious at
  any other size.
- `alert_when.highlight: 'label'` left the pill on its grey CSS fallback:
  `render()` also runs from `setConfig`, before insertion, where
  `getComputedStyle` reads nothing — and the color cache recorded that failed
  attempt, so every later repaint matched it and bailed.
- A `peak_marker` mark drawn as a line read `--watermark-line-size` through the
  shared `.wm-line` rule: `.watermark`'s own declaration beat each mark's on
  source order, so `peak_marker.line_size` did nothing. The five mark classes
  are qualified by `.watermark` now.
- A mark following its family's `type` resolved against the raw config, where
  the key stays absent until set explicitly — the select rendered empty while
  the card drew the default.
- `factorizeGlobalOverride`/`pruneGlobalOverride` counted a hidden mark as
  disagreeing, so `peak_marker` factorised nothing with one of its three marks
  off, and rewriting a hidden mark switched it back on (`high: false` came back
  as `{ value: 20 }`).
- `trend_indicator`'s `threshold: 0`, the object form's own schema default, let
  a delta of exactly `0` fall through to `down` — `Math.abs(0) < 0` is false. A
  value that never moved reads `flat` now.
- `layout: vertical` clips its own container, and since 1.6.1 a vertical card is
  exactly as tall as its parts — leaving the badge's `--badge-offset` overhang
  nowhere to go except under `.vertical.default`'s own padding, which is why
  only that one bar position looked right. The container stops clipping while a
  badge is shown.  
  ➡️ Discord @mooseBringer

### 📚 Documentation

- [`trend_indicator`][trend_indicator] now says what it measures — the bar's own
  percentage, not the entity's raw state — and what each `basis` compares:
  `average` against the window's mean, `edge` against its oldest sample, `slope`
  against a line fitted through all of them. The three are identical without a
  `window`, which wasn't written down anywhere either.
- The Multi section says what a row actually accepts, announces both visual
  editors, and `show_value`/`value_position` join the deprecated-options table
  with what replaces them.
- The demo dashboard splits in two: `demo-dashboard.yaml` is the showroom,
  `demo-dashboard-dev.yaml` keeps it plus the regression and deprecated-option
  benches.

### 🧹 Under the hood

- `YamlSchemaFactory` gains `multiRow`/`multiFeatureRow`/`multiCard`/
  `multiFeature`, and both aggregators validate through a `MultiConfigHelper` —
  closing `multi.ts`'s own `TODO(schema)`. Rows are passed through rather than
  re-validated: their child card already runs the full card schema,
  `postProcess` included.
- A logic suite for the shared/per-row election (`multi-cascade.ts`, pure and
  DOM-free) and DOM coverage for the two Multi editors, their row editors and
  the `single_line` structure.
- A logic suite for `TrendTracker`: the threshold boundary, what each `basis`
  computes over the same window, and the buffer's own rules (two samples without
  a window, eviction with one, `seed()` sorting and replacing).
- Three dead exports and one orphan translation key removed.

## 1.6.2

**This release finally gives your bars a memory — and your alerts a brain.**

Another big one: `alert_when` gains a Jinja-driven trigger, `trend_indicator`
and the new `peak_marker` finally get a real history-backed memory instead of
comparing against whatever was on screen a moment ago, `bar_segments` gets
rebuilt from the ground up — real cells, real gaps, and working correctly with
`center_zero` for the first time — and the Tile Feature finally gets a full
visual editor of its own, no more YAML-only. Documentation gets a full overhaul
too — a new Cookbook of copy-paste recipes, every `--epb-*` CSS hook finally
documented and tested, and all 12 built-in themes get a real screenshot. A
couple of config shapes changed along the way (`watermark.low`/`.high`,
`icon_animation: none`), fully backward-compatible — see
[Breaking Changes](#️-breaking-changes) below.

### ⚠️ Breaking Changes

#### 🧹 `watermark.low`/`.high` reshaped

**You can update right away — no extra action needed on your part.**
`low_color`/`high_color`/`disable_low`/`disable_high` and `low_as`/`high_as` are
gone. Both sides now live on `low`/`high` directly: `false` hides a side, a
plain value shows it with the default look, and
`{ value, as, type, opacity, color }` overrides just that one side. Old configs
keep working exactly as before — auto-migrated for the session (console-warned)
— use the editor's **Migrate config** button to update your YAML permanently
whenever you're ready, no rush. See [`watermark`][watermark].

#### 🧹 `icon_animation: none` retired

**Nothing to do — already migrated for you.** An unset `icon_animation` has
meant "no animation" since 1.6.1; the explicit `none` value has done nothing
since then except linger as a documented no-op. It's no longer accepted —
auto-migrated for the session (console-warned), use the editor's **Migrate
config** button to update your YAML permanently whenever you're ready, no rush.

### ✨ New

#### 🎯 `alert_when` goes Advanced: trigger it from a Jinja condition

A new Simple/Advanced chip in the editor switches `alert_when` between the
static `above`/`below` thresholds and a single `jinja` condition that replaces
them entirely — polymorphic like `status_label`/`badge_icon`: return a plain
`true`/`false` to trigger the alert with its existing
`color`/`highlight`/`animation`/`label`, or an object with any of those four
keys to override just that push, falling back to the static value for whatever's
left out. See [`alert_when`][alert_when].

`alert_when` also reaches Template and Badge Template for the first time —
Jinja-only there (no `above`/`below`, no static fields to fall back to), so the
object return is the only form worth using.

#### 🎨 The full CSS styling API, finally documented and tested

All 60 `--epb-*` CSS custom properties are documented now, each with its own
demo-dashboard card isolating exactly what it does. See
[CSS hooks](docs/theme.md#css).

New this release: `--epb-icon-shape-opacity` and — Card and Template —
`hide: [shape]` remove the circular shape behind the icon, replacing the
`card_mod` override that broke in 1.6.1. `--epb-icon-color`/
`--epb-icon-shape-color` recolor the icon and its background independently;
`--epb-icon-shape-hover-color` sets a clickable icon's hover color straight from
a theme. `--epb-ping-color`/`--epb-ping-spread` set the color and the reach of
the `ping` ring burst, shared by `alert_when`'s border and label modes and by
`icon_animation: ping`.  
➡️ [Feature]: Configuration possibility for the icon background visibility #136
(@RkcCorian)

#### 🛡️ Better Jinja protection

A half-typed template is no longer reported as an error while you edit a card,
and an unfinished one (`{{ x` with no closing `}}`) never reaches Home Assistant
at all. A template HA rejects isn't re-sent until it changes, and the console
now names the field and the reason, in the same shape as the deprecation
notices.

#### 🔢 Three new ways to format the displayed value

All opt-in, Card and Badge: [`value_compact`][value_compact] abbreviates large
numbers (`1250000` → `1.3M`, locale-aware, `decimal` caps the digits without
forcing trailing zeros); [`unit_position`][unit_position] moves the unit before
the value for currency-style display (`$100`); [`value_sign`][value_sign] forces
an explicit `+`/`-`, handy on `center_zero`/`bar_stack: { mode: net }` deltas.

#### 📈 `trend_indicator` finally has a real memory

Backed by a real sample buffer now, instead of just comparing the last two
readings — no more flipping on a single tick of sensor noise, or resetting to a
meaningless "flat" on every reload. `window` (`'5min'`, `'2h'`, `'1d'`…) sets
how far back to look, `basis` picks `average`/`edge`/`slope`, and `threshold`
sets a dead zone in percentage points; eligible entities (sensor/number, no
`attribute` override) seed the window from Home Assistant's own history on load.
`colored: true` tints the arrow with the icon's current color;
`up_color`/`down_color`/`flat_color` override per direction. The plain
`trend_indicator: true` boolean still works exactly as before, now with a small
built-in dead zone. See [`trend_indicator`][trend_indicator].

#### 🎯 `peak_marker`: min, max, and average, right on the bar

Born from the same history read as `trend_indicator` above: marks the minimum,
maximum, and average value observed over a `window` directly on the bar — reads
at a glance where the current value sits relative to its own recent history, no
separate helper or template needed. `min`/`max`/`average` are each opt-in:
`true` for the default look, a color string as shorthand, or
`{ type, opacity, color }` to override just that one mark, falling back to
`peak_marker`'s own top-level `type`/`opacity` for the rest. Same eligibility as
`trend_indicator`'s history seeding (sensor/number, no `attribute`, not
timer/counter), Card and Tile Feature only. See [`peak_marker`][peak_marker].

#### 🧹 `watermark` cleaned up, inspired by `peak_marker`

Building on the reshape above, `type`/`opacity`/`color` are now also top-level
`watermark` defaults — the same shape `peak_marker` just introduced: whichever
side doesn't set its own falls back to them, and once **both** sides have their
own value for one of these three, the shared default quietly drops out of the
config (nothing reads it anymore). The editor's "Show low"/"Show high" toggles
replace the old disable switches, with per-side Type/Opacity/Color fields
alongside the existing per-side value/unit ones. See [`watermark`][watermark].

#### 🎛️ The editor never looked this close to native Home Assistant

- **Editor: the main mode toggles are now segmented pills** instead of separate
  chips or a plain switch, styled straight from Home Assistant's own design
  tokens instead of one-off colors. Found along the way: `icon_animation`'s own
  toggle had never been translated correctly — every language showed the literal
  placeholder "Trigger via template".
- **Editor: interactions get a "+ Add interaction" picker** — HA's optional
  actions are now revealed one at a time instead of a "show all" toggle, the
  same picker `ha-form`'s own `optional_actions` field offers.

#### 🧩 The Tile Feature gets its own visual editor

Previously YAML-only, `entity-progress-feature` now has a full visual editor —
entity, min/max value, appearance, watermark, and now `peak_marker` too. Its
entity field is optional: leave it blank and the feature automatically shows
whichever entity the parent Tile card is already using.

### 🔧 Improvements

- **Editor**: placement and width of several appearance fields are more
  consistent now (Card, Badge).
- **`status_label` accepts a plain string** — shorthand for `{ jinja: '...' }`,
  covering most cases, same pattern `badge_icon`/`badge_color` already use. The
  Map form works exactly as before whenever `position`/`color_source` are also
  needed. See [`status_label`][status_label].
- **`bar_segments` now works properly with `center_zero`**: each arm segments
  independently (`bar_segments: 10` gives both the positive and negative side
  their own 10-cell breakdown, meeting cleanly at zero) instead of sharing one
  set of dividers across the whole bar. Not available together with
  `bar_color_mode: rainbow_full` or `bar_stack` — both now clear `bar_segments`
  automatically instead of a meaningless combination.
- **`density: compact` now works with `layout: vertical` too**: previously it
  only narrowed the column in horizontal — vertical has no equivalent narrow
  shape, so compact instead hides `name`/`secondary_info` and shrinks the card
  to a single row (icon and a thin bar only). The editor reflects this:
  `name`/`secondary_info` show as forced-hidden under Hide once compact is on,
  and `value`/`unit` drop out of the Hide picker entirely.  
  ➡️ [Bug]: Misaligned icon #139 (@RkcCorian)

### 🐛 Fixes

- **`bar_color_mode: rainbow_full`'s marker size could ignore your chosen
  `bar_size`** when the bar was positioned at the top or bottom (also
  `overlay`/`background` on Card) — always looked like the largest size instead.
- Changing the bar's position could leave an invisible, unused size setting
  behind in your saved configuration — cleaned up automatically.
- **Template/Badge Template never migrated `watermark.low`/`.high`'s legacy
  forms** (bare entity-id string, `low_as`/`high_as`/`low_color`/
  `high_color`/`disable_low`/`disable_high`) — an entity-sourced
  `watermark.high` silently ignored the entity, despite a console warning
  claiming it had been migrated. Now shared by every variant.  
  ➡️ [Bug]: watermark.high renders at the wrong position when set to an entity,
  correct when hardcoded #140 (@Gunth)
- `status_label`'s own Jinja pill stayed permanently hidden once
  `alert_when.highlight: 'label'` was configured, even while the alert itself
  was inactive — the pill is now handed back to `status_label` whenever the
  alert isn't currently triggered.
- The editor's "Alert" toggle used to wipe the whole `alert_when` config
  (including a typed `alert_when.jinja` template) every time it was switched off
  — now preserves a draft, like `status_label`'s own toggle already did.
- Same bug on the "Markers" toggle: switching it off used to permanently discard
  the whole `watermark` setup (type, thresholds, colors, …) instead of just
  hiding it — now preserves a draft too. `bar_max_width`'s toggle had the milder
  version of the same issue (lost a custom value, fell back to the 300px
  default) — fixed the same way.
- **Editor field labels are now translated in all 39 supported languages** —
  several had silently stayed in English since the day they shipped, invisible
  to the usual checks. The short Jinja field hints ("Returns String…") are still
  English-only for now.
- **`theme: critical_when_low`'s editor label listed "disk" as an example
  alongside battery** — misleading: the disk sensor most people actually have
  (`disk_use_percent`, % used) belongs to `critical_when_high` instead, already
  listed there. Removed from `critical_when_low`, across all 39 languages and
  `docs/theme.md`.
- `layout: vertical` with `bar_position: top`/`bottom`/`background` and a hidden
  `name`/`secondary_info` could squeeze the icon into whatever space was left
  over under a small explicit `height:`, instead of centering it.  
  ➡️ [Bug]: Misaligned icon #139 (@RkcCorian)
- **`bar_segments`: a marker (watermark, peak marker, or the zero mark) landing
  on a segment boundary is no longer hidden.**  
  ➡️ Discord @RKT62
- **`watermark`/`peak_marker` with `low_as`/`high_as: 'percent'` could land on
  the wrong side of [`center_zero`][center_zero]'s midpoint** (Template/Badge
  Template: always, values are shaped that way there) — now lands on the same
  side as the value it represents.
- **Several editor fields showed with no label at all** (the free-text fallback
  under `min_width`/`height`/`watermark`'s line thickness, and the status-pill
  text input under `alert_when`) — labelled now, across every language.
- **A handful of editor labels stayed on outdated English wording in every
  language but English**, left behind after the English text itself was later
  reworded — corrected across all 38 non-English languages.
- **`decimal`'s editor label** now uses Home Assistant's own wording, "Display
  precision", translated in 36 languages.
- **`layout: horizontal`** no longer carries a "(default)" suffix in the editor,
  across all 39 languages.
- **Round watermark and peak marks sat 1px low**, flush with the bar's bottom
  edge at `bar_size: xsmall` — exactly centered now.
- **Editor labels named the wrong thing in 15 languages.** Swedish, Danish,
  Norwegian, Indonesian, German and Ukrainian called the progress bar a drinks
  bar, a toolbar strip or a panel; Swedish, Estonian and Latvian called an
  entity a device, an object or a unit; Macedonian's unit label read as "unity";
  Bengali and Hindi left `attribute` in English mid-sentence. Czech, Slovak,
  Slovene and Greek each used two different words for the bar in the same editor
  — one each now.  
  ➡️ Discord @mooseBringer
- **[`show_value`][multi-show_value] ignored the entity's own display
  precision** in Multi-Card and Multi-Feature, always showing two decimals. It
  now follows `display_precision` like a standalone card, and shows none for
  timer, counter and duration entities or for a percentage.

### 📚 Documentation

- **New: a Cookbook** ([`docs/cookbook.md`](docs/cookbook.md)) — copy-paste YAML
  recipes for every visual effect, layout option, and card variant, each with a
  screenshot and a companion demo-dashboard card.
- **New:
  [Value shapes & shortcuts](docs/configuration.md#value-shapes--shortcuts)** in
  `configuration.md`'s Conventions — names, once, the value/entity/Jinja shape
  shared by `min_value`/`max_value`/`alert_when`/`watermark`'s value, and
  explains why `watermark`'s and `peak_marker`'s one-word mark shorthand each
  stand for something different (a value vs. a color) rather than looking like
  an inconsistency. Each option's own section now links back to it instead of
  re-deriving the pattern.
- The release notes' and CHANGELOG's own `graphic-effects-compatibility.html`
  links now point through `htmlpreview.github.io` instead of GitHub's raw blob
  view, so the page actually renders instead of opening as source code.
- [`configuration.md`](docs/configuration.md) gains `hide`'s `shape` option,
  `alert_when`'s Advanced mode with new examples, `value_compact`,
  `unit_position`, and `value_sign`.
- `hide: [shape]`'s editor label translated across all 39 languages + template —
  a descriptive phrase ("Icon's circular background") rather than the bare
  English word, matching how the option is described in [`hide`][hide].
- **All 12 built-in themes now have a real screenshot** in
  [`docs/theme.md`](docs/theme.md#predefined-theme) — 7 were text-only before.
  Every theme (plus `custom_theme`/`bar_color_mode` right after) follows the
  same shape now too: image, description, collapsible YAML, collapsible ranges
  table, note — matching the Cookbook's own visual-effect entries.
- Corrected a stale claim in `docs/theme.md`: `bar_color_mode` was documented as
  having no effect under `center_zero` — it does, and `rainbow_full`
  specifically was built with `center_zero` in mind (each arm keeps its own
  always-full gradient, marker crossing the visual center at zero).
- `docs/theme.md`'s DOM reference gains `peak_marker`'s own mark elements
  (`.peak-min`/`.peak-max`/`.peak-avg`), missing since that feature shipped
  above; the `ViewCore.minGridRows` description updated for the new single-row
  case (`layout: vertical` + `bar_position: top`/`bottom`/ `background` +
  `name`/`secondary_info` both hidden).
- **`docs/troubleshooting.md`** updated: a version that still looks old right
  after updating usually means HACS is lagging behind — use **⋮ →
  Redownload**.  
  ➡️ Configuration Error on mobile devices #137

### 🧹 Under the hood

- Badge's own schema silently accepted `hide: [shape]` even though Badge has no
  shape to hide in the first place (Badge Template already excluded it) — now
  consistently blocked for both.
- More duplicated code across the card and editor internals was consolidated
  (CSS repaint, Jinja-pushed-number handling, Badge/Badge Template's shared
  schema, stylesheet selectors, several editor toggle/mode-picker fields).
- Editor translation keys are organized more consistently, and a handful nothing
  in the editor ever actually read were removed.
- A handful of editor fields that happened to carry the exact same label as a
  neighboring one (`bar_position`/`unit_position` both said "Position",
  `alert_when_mode`/`icon_animation_mode` both said "Trigger mode") now share a
  single, shorter label instead of two redundant copies.
- A new automated test suite now runs on every change (schema validation,
  progress-bar math, theme color resolution, number/duration formatting,
  legacy-config migration) — nothing user-facing changes, but a regression in
  this internal logic gets caught automatically now instead of only during
  manual testing.
- Internal config defaults (watermark, peak marker, trend indicator, action
  buttons) are now read directly from the validation schema itself instead of a
  separate hand-maintained table that could silently drift out of sync with what
  actually validates.
- The visual editor's internal code was simplified and de-duplicated in several
  places (mode-toggle fields, field-update logic) — no visible change, just less
  code to maintain.
- Various internal code cleanup and performance optimizations — no visible
  change.
- The `ping` ring animation collapsed from six keyframe variants to one shared
  keyframe, and `bar_stack`'s four internal render variables moved off the
  public `--epb-*` prefix.
- Editor dropdowns and `hide`'s chip list read their allowed values off the
  schema that validates them, instead of a parallel list per variant.
- Duplicated logic consolidated across the card, schema and editor — no visible
  change.
- The Tile Feature's validation schema is derived from the Card's instead of
  being written out separately — a new option reaches every variant the same
  way.
- A DOM test suite now mounts every card, badge, feature and editor on each
  release build, and CI builds the shipped bundle on every push.

> We care about getting the details right — but even so, something here might
> have slipped through. You don't need to be a developer to notice it. If
> something feels off, that's reason enough. Open a [GitHub issue]. Or say hi on
> [Discord]. We'd rather know than have you go looking for a workaround on your
> own.

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.6.1...1.6.2>

---

## What's new (1.6.2-rc6)

### 🐛 Fixes

- **Editor labels named the wrong thing in 15 languages.** Swedish, Danish,
  Norwegian, Indonesian, German and Ukrainian called the progress bar a drinks
  bar, a toolbar strip or a panel; Swedish, Estonian and Latvian called an
  entity a device, an object or a unit; Macedonian's unit label read as "unity";
  Bengali and Hindi left `attribute` in English mid-sentence. Czech, Slovak,
  Slovene and Greek each used two different words for the bar in the same editor
  — one each now.  
  ➡️ Discord @mooseBringer
- **[`show_value`][multi-show_value] ignored the entity's own display
  precision** in Multi-Card and Multi-Feature, always showing two decimals. It
  now follows `display_precision` like a standalone card, and shows none for
  timer, counter and duration entities or for a percentage.

### 🧹 Under the hood

- The Tile Feature's validation schema is derived from the Card's instead of
  being written out separately, so a new option reaches it the same way it
  already reached Badge and Template.
- A DOM test suite mounts all seven registered elements and builds all five
  editors against a real DOM (`happy-dom`), covering the half of the codebase
  the pure-logic tests cannot reach.
- The validation gates are named for when they run — `check:code` while coding,
  `check:github` in CI, `check:push` before pushing — each one containing the
  previous. CI now builds the shipped bundle on every push instead of only at
  release time, and never builds the dev bundle.
- Duplicated logic consolidated across the card, editor and schema internals:
  the stub-config builder, the secondary-info line renderer, gradient direction,
  DOM write helpers, duration units and the editor's field-element boilerplate.

---

## What's new (1.6.2-rc5)

### ⚠️ Breaking Changes

#### 🧹 `icon_animation: none` retired

**Nothing to do — already migrated for you.** An unset `icon_animation` has
meant "no animation" since 1.6.1; the explicit `none` value has done nothing
since then except linger as a documented no-op. It's no longer accepted —
auto-migrated for the session (console-warned), use the editor's **Migrate
config** button to update your YAML permanently whenever you're ready, no rush.

### ✨ New

#### 🎨 Two new CSS hooks for the `ping` ring

`--epb-ping-color` and `--epb-ping-spread` set the color and the reach of the
ring burst, shared by `alert_when`'s border and label modes and by
`icon_animation: ping`. See [CSS hooks](docs/theme.md#css).

#### 🛡️ Better Jinja protection

A half-typed template is no longer reported as an error while you edit a card,
and an unfinished one (`{{ x` with no closing `}}`) never reaches Home Assistant
at all. A template HA rejects isn't re-sent until it changes, and the console
now names the field and the reason, in the same shape as the deprecation
notices.

### 🐛 Fixes

- **The `status_label` pill showed with no color at all when `interpolate: true`
  was active** — a 1.6.2-rc4 regression. The interpolated `color-mix()` value
  now resolves to a real color instead of silently failing.  
  ➡️ Discord @RKT62
- **Several editor fields showed with no label at all**: `min_width`'s and
  `height`'s "custom value" text fallback, `watermark.line_size`, and
  `alert_when.label`'s status-pill text input never had a translation key to
  resolve — all four are labelled now, across every language.
- **A handful of editor labels stayed on old English wording in every language
  but English**, left behind after the English text itself was later reworded:
  `badge_color_toggle`, `height_custom_toggle`, `bar_stack`'s `proportional`
  mode, and `hide`'s `secondary_info` — corrected across all 38 non-English
  languages.
- The `min_value`/`max_value`/`watermark`/`alert_when` attribute picker showed
  the untranslated English word "Attribute" in Bengali and Greek only, instead
  of the properly translated word already used everywhere else in the editor.
- **`decimal`'s editor label** now uses Home Assistant's own wording, "Display
  precision", translated in 36 languages.
- **`layout: horizontal`** no longer carries a "(default)" suffix in the editor,
  across all 39 languages.
- **Round watermark and peak marks sat 1px low**, flush with the bar's bottom
  edge at `bar_size: xsmall` — exactly centered now.

### 🧹 Under the hood

- Duplicated code across the card and editor internals was consolidated in
  several places: the card/badge/feature CSS-repaint step, Jinja-pushed-number
  handling (`min_value`/`max_value`/`watermark`/`alert_when`), Badge/Badge
  Template's shared schema shape, the bar-effect stylesheet's repeated
  selectors, roughly a dozen near-identical editor toggle/mode-picker fields,
  and a few smaller patterns (timer throttling, watermark value resolution,
  repeated color-handling helpers).
- Editor translation keys are organized more consistently — every field's own
  label now resolves from one place instead of two overlapping conventions — and
  a handful of keys nothing in the editor ever actually read were removed.
- A handful of base classes (`HACore`, `ViewCore`, `EditorBase`, and others)
  used to build a full view/config-helper instance of their own even though
  they're never instantiated directly — only their concrete subclasses are — so
  every card and editor load did that construction once too often.
- The visual editor rebuilt an internal per-entity helper object on every
  keystroke and `hass` update while open, instead of reusing one.
- Watermark/peak-marker default colors and the progress bar's max-width variable
  now read from the same internal table the rest of the styling already uses,
  instead of a separate hardcoded copy that could silently drift out of sync —
  no visual change.
- `layout`'s fixed value on Badge/Badge Template/Tile Feature (all three only
  ever render horizontally) is now enforced by the validation schema itself
  instead of a separate forced rewrite after the fact — same result, one less
  special case.
- The `ping` ring's six keyframe variants are one shared keyframe now,
  parameterized by `--epb-ping-color`/`--epb-ping-spread`.
- `bar_stack`'s four internal render variables moved off the public `--epb-*`
  prefix to `--stack-gradient-pos`/`-neg` and `--stack-size-pos`/`-neg`.
- Editor dropdowns and `hide`'s chip list read their allowed values off the
  schema that validates them, instead of a parallel list per variant.
- Duplicated logic consolidated across the card, schema and editor: the
  secondary-info line renderer, deprecation messages, watermark side checks,
  `density: compact`'s position list, `bar_stack`'s modes, the interaction field
  list and the watermark entity paths.

---

## What's new (1.6.2-rc4)

### ✨ New

#### 🧩 The Tile Feature gets its own visual editor

`entity-progress-feature` was YAML-only until now — the visual editor now covers
entity, min/max value, theme/appearance (`bar_color_mode`, `center_zero`,
`bar_effect`, …), watermark, and `peak_marker` (new to Feature, same
history-backed `window`/`type`/`opacity` as Card's own). `entity` is optional:
when omitted, the feature reads it from the parent Tile card's own entity
automatically (`LovelaceCardFeatureContext`) — set it only to show a different
one.

### 🔧 Improvements

- Editor: placement and width of several appearance fields are more consistent
  now across `bar_color_mode`/`bar_position` combinations (Card, Badge).

### 🐛 Fixes

- **Tile Feature**: `bar_color_mode: rainbow_full`'s marker always rendered at
  `bar_size: xlarge`'s width/ring thickness regardless of the `bar_size`
  actually configured, whenever `bar_position` was `top`/ `bottom` (also
  `overlay`/`background` on Card) — `applyBarSizeConflictRule` discarded the
  configured `bar_size` before the marker's own per-size rule ever saw it.
- Editor: switching `bar_position` to `top`/`bottom`/`overlay`/ `background` hid
  the `bar_size` field but left its value sitting unused in the saved config,
  reappearing the moment `bar_position` changed back.

### 🧹 Under the hood

- A new automated test suite now runs on every change (schema validation,
  progress-bar math, theme color resolution, number/duration formatting,
  legacy-config migration) — nothing user-facing changes, but a regression in
  this internal logic gets caught automatically now instead of only during
  manual testing.
- Internal config defaults (watermark, peak marker, trend indicator, action
  buttons) are now read directly from the validation schema itself instead of a
  separate hand-maintained table that could silently drift out of sync with what
  actually validates.
- The visual editor's internal code was simplified and de-duplicated in several
  places (mode-toggle fields, field-update logic) — no visible change, just less
  code to maintain.

---

## What's new (1.6.2-rc3)

### 🔧 Improvements

#### `bar_segments` now works properly with `center_zero`

Each [`center_zero`](docs/configuration.md#center_zero) arm segments
independently now, instead of sharing one set of dividers across the whole bar —
`bar_segments: 10` gives each arm its own 10-cell breakdown, meeting cleanly at
the zero point. Forbidden with `bar_color_mode: rainbow_full` and `bar_stack`
(neither has a single fill fraction for cells to represent) — both now clear
`bar_segments` automatically instead of rendering something meaningless.

### 🐛 Fixes

- **`bar_segments` no longer hides watermark/peak_marker/zero markers that land
  on a segment boundary.** Dividers were a layer painted over the fill (rebuilt
  twice already for this exact class of bug, see the 1.6.1 entries above) — now
  built from real fill cells with genuine gaps between them instead.  
  ➡️ Discord @RKT62
- **`watermark`/`peak_marker` could land on the wrong side of
  [`center_zero`](docs/configuration.md#center_zero)'s midpoint** with
  `low_as`/`high_as: 'percent'` (Template/Badge Template: any value, always this
  shape there) — sitting on the opposite arm from where its own value would
  actually fill. Now applies the same 50/50 recentering the bar's own value
  already gets under `center_zero`.
- **`theme: critical_when_low`'s editor label listed "disk" as an example
  alongside battery** — misleading: the disk sensor most people actually have
  (`disk_use_percent`, % used) belongs to `critical_when_high` instead, already
  listed there. Removed from `critical_when_low`, across all 39 languages and
  `docs/theme.md`.

---

## What's new (1.6.2-rc2)

### ⚠️ Breaking Changes

- **`watermark.low`/`.high` reshaped**: you can update right away — no extra
  action needed on your part. The `low_as`/`high_as`/`low_color`/ `high_color`
  sibling keys are gone, replaced by `as`/`color` inside
  `{ value, as, type, opacity, color }`; `disable_low`/`disable_high` are
  replaced by `low`/`high: false`. `type`/`opacity`/`color` are also new
  top-level `watermark.*` defaults, cascading to whichever side doesn't set its
  own (dropped once both do). Old configs auto-migrate for the session
  (console-warned) — no YAML edits required; use the editor's **Migrate config**
  button to update permanently whenever convenient.

### ✨ New

- **`watermark.low`/`.high` gain per-side `type`/`opacity` overrides** on top of
  the reshape above. New CSS hooks
  `--epb-low-watermark-opacity`/`--epb-high-watermark-opacity` (the existing
  `--epb-watermark-opacity` still overrides both when set). Editor: per-side
  toggle/color/unit fields updated for the new shape, plus new per-side
  Type/Opacity fields.
- **`--epb-icon-color`/`--epb-icon-shape-color`**: new CSS hooks — the icon and
  its circular background can now take different colors. Both override
  `--epb-icon-and-shape-color` at just their own spot; the combined hook keeps
  working exactly as before for the common "recolor both at once" case.  
  ➡️ [Feature]: Configuration possibility for the icon background visibility
  #136 (@RkcCorian)
- **`--epb-icon-shape-hover-color`**: new CSS hook — sets the shape's color on
  hover for a clickable icon. Unlike a `card_mod` `:hover` rule, it can be set
  as a plain value in a theme YAML. See
  [Icon and shape color](docs/theme.md#icon-and-shape-color).
- **`trend_indicator` gains a time-windowed mode**:
  `{ window, basis, threshold, colored, up_color, down_color, flat_color }` —
  `window` (`'5min'`/`'2h'`/`'1d'`…) compares against a real time window instead
  of just the last render, `basis` picks `average`/`edge`/`slope`, `threshold`
  sets a percentage-point dead zone. Seeds itself from HA's own history on load
  for eligible entities (sensor/number, no `attribute`, not timer/counter). The
  plain boolean form keeps working, now with a built-in dead zone so it doesn't
  flicker on sensor noise. Card and Card Template only. Full visual editor
  support (Markers panel): a toggle, a Simple/ Advanced pill, and — in Advanced
  — a reveal toggle for the optional `window` (number+unit slider, shared with
  `peak_marker`'s), plus `basis`/ `threshold`/`colored`/the 3 color overrides.
  See [`trend_indicator`](docs/configuration.md#trend_indicator).
- **`peak_marker`**: new, Card only —
  `{ window, type, opacity, color, min, max, average }` marks the
  min/max/average value over `window` directly on the bar. Each of
  `min`/`max`/`average` is opt-in: `true`, a color string, or
  `{ type, opacity, color }` to override just that mark, falling back to the
  top-level `type`/`opacity`/`color` otherwise. Reuses `trend_indicator`'s own
  history read, same eligibility (sensor/number, no `attribute`, not
  timer/counter). Full visual editor support (Markers panel): a toggle plus
  per-mark show/color/type/opacity, and `window` as a number+unit slider (capped
  at 7 days). The toggle is replaced by an explanation instead of offered for an
  ineligible entity. The editor also keeps the YAML minimal both ways: a field
  it writes to all 3 marks (or both `watermark` sides) moves up to the shared
  top-level default, and one it can no longer read from the shared default (a
  mark override diverges) drops back down — same behavior on both `watermark`
  and `peak_marker`. See [`peak_marker`](docs/configuration.md#peak_marker).
- **Editor: master toggles read as a pill now**: the Markers & Alerts panel's 5
  whole-feature switches (`watermark`, `peak_marker`, badge, status label,
  alert) render as a Disabled/Enabled segmented pill instead of a plain switch,
  distinct at a glance from the plain toggles nested under each once turned on.
- **`status_label` accepts a plain string** — shorthand for `{ jinja: '...' }`,
  covering most cases, same pattern `badge_icon`/`badge_color` already use. The
  Map form works exactly as before whenever `position`/`color_source` are also
  needed. See [`status_label`](docs/configuration.md#status_label).

### 🔧 Improvements

#### `density: compact` now works with `layout: vertical` too

Vertical has no matching narrow shape, so instead of horizontal's narrow-column
treatment, it hides `name`/`secondary_info` and drops to a single grid row
(icon + thin bar only). The editor's "Compact" toggle offers it either way,
greying `name`/`secondary_info` out under Hide (forced regardless of a Jinja
`hide` template's own result); `value`/`unit` drop out of the picker entirely,
moot once that row is gone.  
➡️ [Bug]: Misaligned icon #139 (@RkcCorian)

### 🐛 Fixes

- **`layout: vertical` with `bar_position: top`/`bottom`/`background`**: a
  hidden `name`/`secondary_info` could squeeze the icon into whatever space was
  left over under a small explicit `height:`, instead of centering it. A second
  pass: `.content` staying a flex item even once empty could still bias the icon
  off-center — generalized to `layout: horizontal` too, same three
  `bar_position` values (never reported there, but the same bug).  
  ➡️ [Bug]: Misaligned icon #139 (@RkcCorian)
- **Template/Badge Template never migrated `watermark.low`/`.high`'s legacy
  forms** (bare entity-id string, `low_as`/`high_as`/`low_color`/
  `high_color`/`disable_low`/`disable_high`) — routed through
  `BaseConfigHelper`'s no-op instead of `CardConfigHelper`'s real migration. An
  entity-sourced `watermark.high` silently ignored the entity, despite a console
  warning claiming it had been migrated. Now shared by every variant.  
  ➡️ [Bug]: watermark.high renders at the wrong position when set to an entity,
  correct when hardcoded #140 (@Gunth)

### 📚 Documentation

- **New: a Cookbook** ([`docs/cookbook.md`](docs/cookbook.md)) — copy-paste YAML
  recipes for every visual effect, layout option, and card variant, each with a
  screenshot and a companion demo-dashboard card.
- **New:
  [Value shapes & shortcuts](docs/configuration.md#value-shapes--shortcuts)** in
  `configuration.md`'s Conventions — names, once, the value/entity/Jinja shape
  shared by `min_value`/`max_value`/`alert_when`/`watermark`'s value, and
  explains why `watermark`'s and `peak_marker`'s one-word mark shorthand each
  stand for something different (a value vs. a color) rather than looking like
  an inconsistency. Each option's own section now links back to it instead of
  re-deriving the pattern.
- **All 12 built-in themes now have a real screenshot** in
  [`docs/theme.md`](docs/theme.md#predefined-theme) — `battery_adaptive`,
  `critical_when_low`/`_high`, `optimal_when_low`/`_high`,
  `critical_when_extreme`/`_center` never had one; `light`/`temperature`/
  `humidity`/`voc`/`pm25` got a fresh capture too. Every theme entry (plus
  `custom_theme`/`bar_color_mode` right after) restructured to the same shape:
  image, description, collapsible YAML, collapsible ranges table, note —
  matching the Cookbook's own visual-effect entries. Demo dashboard gained
  matching reference cards for every theme that didn't already have one
  (`critical_when_extreme`, `critical_when_extreme_center`, `battery_adaptive`,
  `pm25` — the last needed 5 new helper entities in
  `docs/demo-dashboard-helpers.yaml`, mirroring the existing `voc` ones).
- **The `--epb-*` CSS reference grows from 46 to 58 hooks**, all the new ones
  from the features above (`--epb-icon-color`/`--epb-icon-shape-color`/
  `--epb-icon-shape-hover-color`, `peak_marker`'s 6 mark hooks,
  `--epb-trend-icon-color`, watermark's per-side opacity hooks) — each gets its
  own card in the CSS hooks view of `docs/demo-dashboard.yaml`, same as the
  rest.
- Corrected a stale claim in `docs/theme.md`: `bar_color_mode` was documented as
  having no effect under `center_zero` — it's worked since 1.6.0-rc4, and
  `rainbow_full` specifically was built with `center_zero` in mind (each arm
  keeps its own always-full gradient, marker crossing the visual center at
  zero). Added a matching demo card for `critical_when_extreme_center`.
- `docs/theme.md`'s DOM reference gains `peak_marker`'s own mark elements
  (`.peak-min`/`.peak-max`/`.peak-avg`, always present alongside the `watermark`
  ones, missing since `peak_marker` shipped above); the `ViewCore.minGridRows`
  description updated for the new single-row case.
- Every `<img>` in `docs/theme.md` gets a real `alt` description instead of the
  leftover placeholder text ("Image title") every single one still had.
- `watermark`'s own section gains an example combining an entity-sourced `value`
  with `as`/`color` overrides — the exact shape behind #140, missing from the
  existing entity/Jinja/plain-value examples.

---

## What's new (1.6.2-rc1)

### ✨ New

- **`--epb-icon-shape-opacity`**: new CSS hook, `0` removes the circular shape
  behind the icon entirely. See [CSS hooks](docs/theme.md#css).
- **`hide: [shape]`**: same result as the hook above, without `card_mod` — Card
  and Template, Badge/BadgeTemplate have no shape by default.  
  ➡️ [Feature]: Configuration possibility for the icon background visibility
  #136 (@RkcCorian)
- **`alert_when.jinja`**: new Advanced mode (Simple/Advanced chip in the editor)
  — a Jinja condition replaces `above`/`below` as the trigger, returning
  `true`/`false` or an object overriding any of `color`/
  `animation`/`highlight`/`label` for that push. See
  [`alert_when`](docs/configuration.md#alert_when).
- **`alert_when` on Template/Badge Template**: new, Jinja-only — neither variant
  had `alert_when` in any form before. No `above`/`below`/`color`/
  `highlight`/`animation`/`label`, so the object return is the only form with a
  visible effect.
- **`value_compact`**: Card and Badge, opt-in — abbreviates large values using
  locale-aware suffixes (`1250000` → `1.3M`) instead of the full number.
  `decimal` still caps the fraction digits, trailing zeros are trimmed. See
  [`value_compact`](docs/configuration.md#value_compact).
- **`unit_position`**: Card and Badge, opt-in — moves the unit before the value
  instead of after (`$100` rather than `100$`) for currency-style display. See
  [`unit_position`](docs/configuration.md#unit_position).
- **`value_sign`**: Card and Badge, opt-in — forces an explicit `+`/`-` on the
  displayed value (zero stays unsigned), clarifying the direction of a
  `center_zero`/`bar_stack: { mode: net }` delta at a glance. See
  [`value_sign`](docs/configuration.md#value_sign).
- **Editor**: 2-mode chip selectors now render as a single fused segmented pill
  instead of two separate chips or a plain toggle - `theme_mode`
  (Preset/Custom), `alert_when_mode`/`bar_effect_mode`/`hide_mode`
  (Simple/Advanced, replacing their old boolean toggle), the new
  `icon_animation_mode` (Auto/Template, same replacement), and
  `force_circular_background_mode` (Auto/Forced, same replacement).
- **Editor**: `hold_action`/`double_tap_action`/`icon_hold_action`/
  `icon_double_tap_action` now stay hidden behind a "+ Add interaction" button,
  revealed one at a time — replaces the old "show all" toggle.

### 🐛 Fixes

- `status_label`'s own Jinja pill stayed permanently hidden once
  `alert_when.highlight: 'label'` was configured, even while the alert itself
  was inactive.
- The editor's "Alert" toggle wiped the whole `alert_when` config (including a
  typed `alert_when.jinja` template) every time it was switched off, unlike
  `status_label`'s own toggle — now preserves a draft, same pattern.
- Same bug on the "Markers" toggle: switching it off permanently discarded the
  whole `watermark` setup (type, thresholds, colors, …) instead of just hiding
  it — now preserves a draft too. `bar_max_width`'s toggle had the milder
  version (lost a custom value, fell back to the 300px default) — fixed the same
  way.
- The editor's "Compact" toggle (`density: compact`) stayed visible and
  clickable with `layout: vertical` selected, even though compact density only
  has a meaningful shape in horizontal — toggling it on silently forced layout
  back to horizontal instead. Now hidden while vertical.
- **Editor translations are now complete across all 39 supported languages** —
  several labels had silently stayed in English since the day they shipped,
  invisible to the usual checks.
- Translations are organized more consistently under the hood, with a welcome
  side effect: a noticeably lighter download.
- A few editor labels were simplified or clarified where two different fields
  ended up showing the exact same text.

### 📚 Documentation

- **The `--epb-*` CSS styling API is now fully documented.** Most of it was
  built during 1.6.1's browser-compat CSS rework, but stayed undocumented —
  there wasn't yet a test bench to confirm every hook actually did what it
  claimed. 13 previously-undocumented variables added to
  [`docs/theme.md`](docs/theme.md#css) (icon `battery-charging` bolt geometry,
  `bar_segments`/`progress-bar-min-width`, the `rainbow_full` marker set,
  `status_label` pill colors), backed by a new CSS hooks view in
  `docs/demo-dashboard.yaml` — one card per `--epb-*` variable, each isolating a
  single override.
- `graphic-effects-compatibility.html` links (release notes + CHANGELOG) now go
  through `htmlpreview.github.io` so the page renders instead of showing as raw
  source.
- [`configuration.md`](docs/configuration.md) updated: `hide`'s `shape` option,
  `alert_when`'s Advanced mode (with two new examples) and its reach onto
  Template/Badge Template, `value_compact`, `unit_position`, and `value_sign`.
- `editor.option.hide.shape` added to all 39 languages + template, using a
  descriptive phrase ("Icon's circular background") instead of a bare "Shape".
- `alert_when.jinja`'s editor labels/field-helper added to all 39 languages +
  template; two demo cards in `docs/demo-dashboard.yaml` (plain boolean, and an
  object with a partial override).
- One more demo card for Template's own `alert_when.jinja` — reuses the same
  translation keys, no new ones needed.
- `value_compact`'s editor label added to all 39 languages + template; three
  demo cards in `docs/demo-dashboard.yaml` (default, compact, compact with
  `decimal: 2`) on a new `input_number.epb_demo_total_energy` helper.
- `unit_position`'s editor label + `after`/`before` options, and `value_sign`'s
  editor label, added to all 39 languages + template; a currency-prefix demo
  card and a `center_zero` + `value_sign` demo card in
  `docs/demo-dashboard.yaml`.
- [`docs/troubleshooting.md`](docs/troubleshooting.md): a version check that
  still shows the old one right after updating is usually HACS lagging behind
  the actual release — use **⋮ → Redownload** to force a fresh install instead
  of assuming the update failed.  
  ➡️ Configuration Error on mobile devices #137

### 🧹 Under the hood

- `translations/template.json` (the structural reference file, never shipped) no
  longer picks up stray real text — it should only ever hold placeholders.
- Badge's schema silently accepted `hide: [shape]` even though Badge has no
  shape to hide in the first place (Badge Template already excluded it) — now
  consistently blocked for both.
- **Bundle down ~195 KB (-27%)**: the generated translations file used to repeat
  every key's full name in each of the 39 languages. Restated once, with each
  language's values kept separately — same translated text, same behavior,
  meaningfully less to download. Verified against the previous version
  value-by-value before shipping (9672 values × 39 languages, 0 mismatches). See
  [Internationalization](docs/development.md#internationalization).
- **A further ~32 KB shaved off on top of that**: a long tail of
  internally-duplicated text — the same word or sentence stored separately for
  half a dozen near-identical fields or error messages — now shares one entry
  instead of a copy each (mode-toggle option words like "Simple"/"Advanced", the
  Jinja-helper hints, several developer-console-only validation messages).
  Purely internal; nothing translated changed.
- **Net result: the full prod bundle (`dist/entity-progress-card.js`) ships ~109
  KB smaller than 1.6.1 (-16%)**, even after every feature and fix above —
  verified by comparing the built file between the two tags.
- A handful of editor fields that happened to carry the exact same label as a
  neighboring one (`bar_position`/`unit_position` both said "Position",
  `alert_when_mode`/`icon_animation_mode` both said "Trigger mode") now share
  one, shorter label instead of two redundant copies.

---

## 1.6.1

A bigger release than it looks: combine several bars into one card, themes and
per-icon animations reach Template, `status_label`/`badge_icon` can drive their
own color from a single Jinja condition, a proper keyboard/screen reader pass,
and a handful of layout options that couldn't quite do what people needed yet.
Fully backward compatible — nothing to change in your existing dashboards.

### ⭐ Highlights

#### 📊 Combine several bars into one card or Tile feature

`entity-progress-multi-card` / `entity-progress-multi-feature` stack several
full-featured progress bars (each with its own colors, state and tap actions)
into a single card or a single Tile feature row, instead of one card per entity
— handy for printer ink cartridges, a set of batteries, or any group of related
sensors. A new, thinner `bar_size: xsmall` helps fit more of them in a tight
space.

A small bar is enough on its own for something like a printer cartridge, but not
when the number itself matters. Set `show_value: true` to show each entity's own
value right next to its bar.

See [multi] and [show_value].

➡️ [Feature]: Multi-bar card/feature #126 (@EDelsman)

#### 📐 A more compact layout: `bar_position: compact_below`

`name` and the value now share one row (value right-justified), freeing the
progress bar to use the card's full width on its own row underneath — instead of
the bar and the value fighting for the same narrow space, or the value sitting
in empty, unused room. See [bar_position].

➡️ [Enhancement]: Display value above bar #123 (@davidcoulson)

#### 🎬 Trigger icon animations from a template

`icon_animation` now accepts a Jinja condition (`{ effect, jinja }`) instead of
relying only on automatic entity-state detection. See [icon_animation].

➡️ [Enhancement]: template/condition to trigger the icon animation directly #125
(@FoxP)

#### 🏷️ Status label pill

`status_label` draws a small rounded status pill in the card's corner
(`{ jinja, position, color_source }`) — colored automatically from whatever
color the progress bar currently shows by default (`color_source: icon` to
follow the icon instead), or set your own color directly by returning
`{label, color}` from the template instead of plain text.
`alert_when.highlight: 'label'` reuses the same pill to flash a fixed alert
label instead of tinting the border or background. See [status_label] and
[alert_when].

#### 🎫 One template, both badge icon and color

`badge_icon` can now return a `{icon, color}` object instead of just an icon
name — one condition drives both at once.

See [badge_icon].

#### 🌈 A hue-picker style bar: `bar_color_mode: rainbow_full`

The track always shows the theme's complete gradient end to end — not just the
filled portion, like `rainbow` already does — with a small marker sliding along
it to show where the current value sits, closer to a hue-picker strip than a
traditional progress bar. Works with `center_zero` too, each arm showing its own
half of the gradient in full.

See [bar_color_mode].

#### ⏱️ Smarter countdown refresh (and a fix for stalled Template timers)

A Template card's `now()`-driven countdown (e.g. a `secondary:` line ticking
down a timer) could freeze after its first render — Home Assistant only pushes a
fresh `now()`/`utcnow()` value once a minute on its own. Add
`fast_refresh: true` to opt that Template card into a forced per-second refresh
instead. Not automatic (it re-subscribes every second), and standard
cards/badges/features don't need it — they already self-correct on their own.
See [fast_refresh].

#### 🎨 A friendlier theme picker

The built-in theme list is reordered for readability: `battery_adaptive` (the
one most people reach for) comes first, and each `Critical when X`/
`Optimal when X` pair now sits together instead of being split into two separate
groups.

#### 🎯 A `center_zero`-aware "Critical when extreme" theme

`theme: critical_when_extreme_center` brings `critical_when_extreme`'s "danger
at both ends, safe in the middle" shape to
[`center_zero`](docs/configuration.md#center_zero) — green at zero, red at both
extremes, one continuous -100%/100% scale. Handy for a net power flow or a
deviation from a setpoint that can swing either way. See
[theme.md](docs/theme.md#critical-extreme-center).

#### 🖌️ Theme support for Template

`entity-progress-card-template` / `-badge-template` can now pick a built-in
[theme] instead of writing your own color Jinja by hand — the icon and bar color
follow your `percent:` value automatically. [bar_color_mode]
(`segment`/`rainbow`/`rainbow_full`) is available too, for a gradient look
instead of a flat color.

#### 📏 A hardened `height`

Card sizing got a real pass end to end: the `min-height`-as-a-floor protection
(never clip text when the OS/browser text-size accessibility setting is scaled
up) now applies consistently everywhere a card can live — Sections, Masonry, or
embedded in another card. An explicit `height:` now always wins outright as a
real, exact size everywhere too, instead of just another floor tall content
could still outgrow. See [`height`](docs/configuration.md#height).

➡️ [Bug]: Some parts of the card are not visible on Android #131 (@zkurzyns)

#### 🧹 Consistent `hide:` behavior

Hiding a field (`hide: [icon, name, secondary_info, progress_bar]`) now always
gives its reserved space back, the same way, in every layout — previously each
field followed its own inconsistent rule. An empty `value`/`unit` row now
collapses too, whatever made it empty. See [`hide`](docs/configuration.md#hide).

#### 📶 Sturdier `bar_segments`

`bar_segments: N`'s divider lines are real elements now, not a CSS gradient/mask
trick — all `N` segments are the same width now (the two end ones used to read
wider), and divider thickness can scale with the bar's own length instead of a
fixed size, tunable via `--epb-bar-segment-gap` [hook](docs/theme.md#css). See
[`bar_segments`](docs/configuration.md#bar_segments).

#### 📱 A compact `density`

`density: compact` shrinks the card to the smallest a _complete_ card (icon,
name, value, bar) can be in a Sections grid, in one toggle — instead of
hand-tuning `layout`/`bar_position`/`multiline` yourself. Flipping it on through
the visual editor also pins the card's size outright, restored automatically if
you switch it back off. See [`density`](docs/configuration.md#density).

#### 🃏 Show up when you pick an entity, not just when you search for a card

Home Assistant 2026.6 added an entity-first card picker: pick an entity, and
compatible cards show live previews right there instead of you having to search
for this card by name first. The Card and Badge now opt in — pick a compatible
entity (a numeric sensor, a `cover`, a `light`...) and they show up under
"Community" with a working config already filled in. Template/Badge Template
don't suggest themselves — they need a hand-written Jinja `percent:` to render
anything meaningful.

#### ✍️ More inline styles for Jinja-rendered text

`name`/`secondary`/`custom_info` templates now also accept `font-size`,
`font-weight`, `text-align`, `width`, `display`, `position` and `z-index` (on
top of the existing `color`/`background-color`) — enough to build simple
multi-column layouts directly in a template.  
➡️ [Enhancement]: JINJA Should accept more STYLE tags #129 (@emartoni)

#### ♿ Better keyboard and screen reader support

The card and its icon (when either has its own tap action) are now properly
reachable and understandable for keyboard and screen-reader users, not just
mouse/touch:

- Tab reaches the card, and separately the icon if it has its own distinct
  action (`icon_tap_action`) — each now announces something meaningful (the
  entity's name and current value for the card, "Icon action" for the icon)
  instead of a bare, unlabeled "button". A badge, where only the card itself is
  ever clickable, no longer exposes its icon as a confusing extra stop.
- Enter/Space activates each one, same as a mouse click.
- Tabbing to the card or the icon now shows a clear, colored outline (matching
  the entity's own color, following the card's rounded corners properly) instead
  of the browser's plain default rectangle.
- Fixed a structural issue where the card and its icon were both marked as
  "buttons" nested one inside the other — some screen readers and touch
  navigation handle that inconsistently. They're independent controls now, side
  by side rather than one inside the other.

### 🔧 Improvements

- The visual editor now remembers a field's value across a mode toggle
  (standard/entity/Jinja) instead of resetting it to blank — switch
  `min_value`/`max_value`/`watermark.low`/`.high`/`alert_when.above`/`.below`,
  `badge_icon`/`badge_color`, `bar_effect`, `hide`, `icon_animation`, or
  `status_label` away from Jinja and back, and your template is still there.
- Jinja-capable fields in the editor now show a short hint under the field for
  what the template is expected to return (a number, a boolean, a string, or an
  object with specific keys) instead of leaving you to guess from the docs.
- Several fields in the editor's theme panel (`icon`/`color`, `bar_orientation`,
  `bar_size`, `bar_segments`, `bar_scale`, `bar_color_mode`, `interpolate`)
  could end up alone in their row instead of sharing it with their usual
  neighbor, depending on which other options were active — all paired up
  correctly now.

### 🐛 Notable fixes

- The card could fail to load entirely on some older or embedded browsers (kiosk
  panels), even though 1.5.x worked fine there.  
  ➡️ [Browser Support]: #128 (@Slomo5)
- A renamed device (Settings → Devices → rename) wasn't reflected in the card's
  name.  
  ➡️ [Bug]: Friendly name is not used #130 (@zkurzyns)
- `bar_size: xlarge` (or `bar_position: below`) with the icon hidden could get
  squeezed into too small a space, cutting the bar off.  
  ➡️ [Bug]: Card not rendering correctly with xlarge bar and icon hidden #133
  (@Ascathon)
- `alert_when` with `animation: ping` and `highlight: background` silently
  stopped ringing.
- The bar could render as one flat color instead of the expected gradient with
  certain themes (`bar_color_mode: segment`/`rainbow`, real-value themes like
  `temperature`/`voc`/`pm25`, `custom_theme`, and `center_zero`'s negative half)
  — several related scaling bugs, all fixed.
- `center_zero` with a `theme` and `bar_color_mode` set could leave a gap in the
  fill instead of a clean edge, for any value past `max_value` (or below
  `min_value`) — the two arms' own gradient size wasn't capped at 100% the way
  the fill itself already is.
- The value/unit text next to the bar stayed capped at a narrow width with
  `bar_position: below`, `overlay` or `background`, even though the bar wasn't
  actually sharing that row anymore.
- A Jinja-templated countdown on a Template card could freeze after a few
  seconds instead of ticking — add [`fast_refresh: true`][fast_refresh] to get
  it ticking every second again (see the highlight above for why).  
  ➡️ Reported alongside [Bug]: "Run" status not catched #127 (@annaoskarson)
- A conditional [`badge_icon`](docs/configuration.md#badge_icon)/
  [`badge_color`](docs/configuration.md#badge_color) (only showing while some
  state holds) could flicker back on right after correctly hiding — any
  unrelated dashboard update was enough to force it back, ignoring the
  template's own current result.
- A Template card with an empty `percent` (e.g. still waiting on the entity it
  depends on) never painted its icon/bar/theme at all — now falls back to a
  plain 0% render instead of staying blank.
- Hiding `name` or `secondary_info` on a horizontal card left an empty gap
  instead of the card shrinking to fit.  
  ➡️ Follow-up to [Enhancement]: JINJA Should accept more STYLE tags #129
  (@emartoni)
- `icon_animation` silently never triggered on a Template card, even with a
  condition that always matched.
- On a narrow horizontal card, the progress bar could shrink to an invisible
  sliver while the text next to it never gave up any of its own space.
- Text could get clipped when the OS/browser font-size accessibility setting was
  scaled up (e.g. Android's system "Font size" option).  
  ➡️ [Bug]: Some parts of the card are not visible on Android #131 (@zkurzyns)
- A percent sensor with `custom_theme` zones extending past 100% (used on
  purpose as a color safety margin) could stop the bar from ever filling all the
  way, even at a real 100% reading.  
  ➡️ [Bug]: JINJA Should accept more STYLE tags #129 (@emartoni)
- Better height handling generally, `type: grid` and `type: entities` included
  (both had a hardcoded ~44.8px row-height guess — wrong the moment
  `secondary_info` isn't shown — now gone, replaced by real content-driven
  sizing; an explicit `height:` now wins outright there too, `square: false` for
  grid) — see the [📏 A hardened `height`](#-a-hardened-height) highlight
  above.  
  ➡️ Discord @RKT62
- The badge's `name` text could get its descenders (the tails on g, q, j, y)
  visually clipped — its line-height was pinned to exactly the font-size instead
  of leaving the same accessibility-safe margin the rest of the card's text
  already follows (issue #131). Unrelated to font _size_ itself — purely a
  line-height/clipping bug.
- The editor's **Migrate config** button never appeared for a config using the
  legacy bare-entity-string `watermark.low`/`watermark.high` (with a
  `low_attribute`/`high_attribute` sibling key) — it was already auto-migrated
  and console-warned like every other deprecated option, but the button's own
  detection check was missing those two specifically, so there was no one-click
  way to actually rewrite the YAML. See [Deprecated Options].
- The editor's `bar_position` dropdown still offered "Compact bar below" with
  `layout: vertical`, even though it only has a distinct effect with
  `layout: horizontal` and silently reverts to `default` on save - it's no
  longer in the list once `layout: vertical` is selected, instead of being
  offered only to be quietly rewritten away.
- `hide: value`/`hide: unit` never actually worked as a Jinja template — only
  the static `hide: [value, ...]` array form did. The template's live result was
  tracked correctly for `icon`/`name`/`secondary_info`/`progress_bar` (each has
  its own CSS class), but `value`/`unit` hide by leaving text out of the
  assembled string instead, and that check only ever read the _static_ config
  shape - silently blind to a Jinja result. Present since `hide` itself first
  accepted a Jinja template.
- The "nothing left to show, collapse the row" check for a `secondary_info`
  driven by `custom_info` (or a Template's `secondary`) relied on `:has()`
  (Firefox 121+), past this card's documented 94+ floor — silently left a small
  empty gap on an older browser instead of collapsing the row. Replaced with a
  JS-computed check, so it now degrades correctly all the way down to the
  documented floor instead of quietly depending on a newer one. Present since
  `icon_animation`'s washing-machine/battery-charging modes shipped.
- `bar_segments: N`'s divider lines relied on `round()` (Chrome/Edge 114+,
  Firefox 118+, Safari 16.4+), well past this card's documented 94+ floor — the
  whole divider layer silently failed to render at all below that, invisible
  dividers with no console warning or visual clue anything was wrong. Rebuilt
  without `round()`; see the
  [📶 Sturdier `bar_segments`](#-sturdier-bar_segments) highlight above. Present
  since `bar_segments` itself shipped.
- A horizontal card that doesn't need the bar's own width (e.g. icon+name/value
  only) still reported a Sections grid minimum sized for a full card with a bar
  — see the [📱 A compact `density`](#-a-compact-density) highlight above.  
  ➡️ [Enhancement]: Set minimum width to 3 #134 (@FoxP)
- Clicking the icon lit up the whole card too — fixed by rebuilding the
  click-feedback layering, modeled on Home Assistant's own native Tile card.
- `bar_effect: gradient`/`gradient_reverse`, the alert `blink` animation, and
  `icon_animation`/`alert_when`'s `ping` animation could each fail on an older
  browser (Chrome/Edge < 111, Firefox < 113, Safari < 16.2 — see issue #128) — a
  flat, un-lightened bar for the first, a glitchy mid-cycle color for the
  second, not starting at all for `ping`; all degrade gracefully now. The icon's
  circular background had the same issue, fixed by simplifying it to a technique
  that needs no fallback at all. See [graphic-effects-compatibility.html] for a
  full side-by-side of what changes on an older browser and how to test it
  yourself.
- Template's [`watermark`](docs/configuration.md#watermark) `low`/`high` in
  `{ jinja: ... }` mode never actually resolved — no subscription was ever wired
  for it, so the mark just silently never appeared (`entity`/plain-number modes
  were unaffected). Present since Template's `watermark` option shipped.
- `bar_color_mode: rainbow_full`'s marker didn't mirror with
  `bar_orientation: rtl` — the fill visually flipped, the marker stayed put and
  ended up on the wrong side of it. Present since `rainbow_full` itself shipped.
- `theme: humidity`'s comfort zone (40–60%) used to split into a washed-out
  `green`/`teal` band instead of one solid color, and a 95% reading (mold/
  condensation risk) landed on `deep-purple` — a color that doesn't read as
  "alert" the way a 15% reading's `red` does, understating the actual risk on
  the humid end. Ranges rebalanced to a symmetric 10/10/10/20 spread on each
  side of one solid green comfort zone. See
  [`theme: humidity`](docs/theme.md#humidity).
- The editor's watermark-related labels used the internal option name
  (`Watermark`, `Low/High watermark source`) instead of the everyday term for
  what they actually mark on the bar — relabeled to
  `Markers`/`Low/High marker source`. The `watermark:` YAML key itself is
  unchanged.
- `round`/`triangle` watermark markers didn't center precisely on their
  configured value — same pixel-rounding fix `bar_segments`'s own dividers
  already got.
- The visual editor's `height` field had no way to switch from the slider to a
  free-text value (e.g. `auto`, `calc(...)`) — that mode only ever activated if
  the config already held one, set through YAML. A toggle now exposes it
  directly.
- `bar_position: overlay`'s `name`/`secondary_info` text ran flush against the
  card's right edge, unlike the 7px of breathing room it already had on the left
  — now matches with 10px on the right too.
- A Jinja-driven `icon_animation: { effect, jinja }` could briefly fall back to
  automatic entity-based detection instead of staying off, right after the
  template's own result changed but before the next push resolved. Present since
  `icon_animation`'s Jinja mode shipped in `1.6.1-rc2`.
- Jinja-driven `badge_icon`/`badge_color`/`icon_animation` fields could get
  visually stuck on a value that never matched the final, settled state — a
  multi-step script/automation (e.g. turning on a helper, then picking an
  option) makes Home Assistant push one intermediate template result per entity
  change, not just once for the final state, since the entities an `and`
  condition depends on don't change atomically. Now debounced so only the last,
  settled result is ever rendered.  
  ➡️ [Bug]: Cached / invalid Jinja result? #135 (@FoxP)
- `climate`/`weather` entities used without an explicit `attribute:` rendered as
  a flat 0% — the card now defaults to the setpoint temperature for `climate`
  and the ambient temperature for `weather`, each shown with the correct unit
  (`climate`: the system's configured °C/°F; `weather`: the unit that specific
  attribute reports).
- Clearing `theme` in the editor could leave it silently stuck — it wrote an
  empty value instead of removing the key, which could wedge `bar_size`/
  `bar_segments`/`bar_color_mode`/`interpolate` as if a theme were still active,
  even on a config that was already saved that way.
- A `bar_effect`/`hide` chip that became incompatible or hidden while still
  selected (e.g. after changing `bar_color_mode`) stayed selected in the saved
  config with no way to remove it from the editor — it's dropped automatically
  now.

### 🧪 Try it: demo dashboard

[`docs/demo-dashboard.yaml`][demo-dashboard.yaml] is now a comprehensive,
interactive showroom covering essentially every option in this changelog, plus a
regression-test view (one card per closed issue) and a "README examples" view
reproducing the README's own recipes live. Import it with
[`docs/demo-dashboard-helpers.yaml`][demo-dashboard-helpers.yaml] as a drop-in
`homeassistant: packages:` file, and move the sliders to see everything react
live.

### 📚 Documentation

Wondering how any of this degrades on an older or embedded browser? The
[graphic-effects-compatibility.html] page is a standalone side-by-side of every
graphic effect (gradients, `ping`/`blink` animations, `rainbow_full`, …) at both
its modern and fallback tier — rendered live, open it directly in the browser
you want to check.

The docs got a pass of their own alongside the code this cycle:
[`docs/development.md`](docs/development.md) gains a Quick start chapter (clone,
install, build, where to actually see your change), a clearer explanation of why
the build targets `es2021`, and a couple of stale claims corrected;
[`docs/troubleshooting.md`](docs/troubleshooting.md)'s Browser Compatibility
section moved up front and got its own heading instead of being buried mid-page;
and [`docs/configuration.md`](docs/configuration.md)/
[`docs/contributing.md`](docs/contributing.md) were brought back in sync with
everything this release actually shipped.

Thanks to everyone who reported, tested and contributed 🙏

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.6.0...1.6.1>

---

## What's new (1.6.1-rc8)

### 🐛 Fixes

- A Jinja-driven `icon_animation: { effect, jinja }` could briefly fall back to
  the automatic entity-based detection instead of staying off — configuring
  jinja mode only ever overrode the automatic detection once a push had resolved
  to a real boolean; right after connect, or right after a config change reset
  the cache, it silently ran the automatic detection instead of just staying off
  until the real result arrived.
- Jinja-driven `badge_icon`/`badge_color`/`icon_animation` fields could get
  visually stuck on a value that never matched the final, settled state — a
  multi-step automation/script (e.g. turning an `input_boolean` on, then picking
  an `input_select` option right after) makes Home Assistant re-evaluate a
  template once per intermediate state, not just once for the final one, since
  the entities referenced by an `and` condition don't change atomically. Applied
  immediately, that transient push could render (and get stuck showing) a value
  nothing in the final state actually supports. Every Jinja field now settles
  for ~80ms before rendering, so only the last, settled push of a rapid burst is
  ever shown.  
  ➡️ [Bug]: Cached / invalid Jinja result? #135 (@FoxP)

### 🧰 Internal

- Continuing 1.6.0's TypeScript hardening pass (`Hass` → `HomeAssistant`,
  removing hand-maintained `any` blobs): `Config` is now derived directly from
  the YAML validation schema instead of a separately maintained type — one less
  place for the two to silently drift apart. No behavior change.

---

## What's new (1.6.1-rc7)

### ✨ New

- **Card/Badge suggest themselves in Home Assistant's entity-first card picker**
  (HA 2026.6+, "Pick a card, any card") — pick an entity there and, for a
  compatible one, the card/badge shows up under "Community" with a live preview
  already wired to it: entities whose own state is a plain number (`sensor`,
  `number`, `input_number`, `counter`), `timer` (native support), and entities
  whose _value_ lives in an attribute (`cover`/`valve`'s `current_position`,
  `fan`'s `percentage`, `light`'s `brightness`, `humidifier`'s
  `current_humidity`). Deliberately conservative — anything more
  context-dependent (climate targets, a text sensor...) is left out rather than
  guessed, so the suggestion never shows up somewhere it'd render empty or
  nonsensical. Template/Badge Template don't suggest themselves: they need a
  hand-written Jinja `percent:` to render anything meaningful.

### 🔧 Improvements

- **Template/Badge Template gained `theme`** (percentage-based themes only —
  `battery_adaptive`, `critical_when_low`/`_high`, `optimal_when_low`/`_high`,
  `critical_when_extreme`/`_center`, `light`, `humidity`) and `bar_color_mode`
  (`segment`/`rainbow`/`rainbow_full`) — drives icon/bar color straight off the
  `percent:` Jinja field, no manual color Jinja needed.
- **New theme: `critical_when_extreme_center`** — `critical_when_extreme`'s own
  shape, built for `center_zero` specifically (green at zero, red at both ends,
  one continuous -100%/100% scale instead of the same zones mirrored onto each
  arm).
- **`status_label.jinja` can return `{label, color}`**, and **`badge_icon` can
  return `{icon, color}`** — one Jinja condition drives text/icon and color
  together, instead of two separate fields kept in sync by hand.
- **New `status_label.color_source`** (`bar` default, or `icon`) — picks which
  color the pill falls back to when its own `jinja` doesn't return an explicit
  `{label, color}`.
- `badge_icon`/`badge_color` moved to the editor's Markers panel (were in
  Theme/appearance) — same "reacts to a condition" grouping as
  `watermark`/`status_label`/`alert_when`. New toggle shows/hides both together.

### 🐛 Fixes

- A conditional `badge_icon`/`badge_color` (only showing while some state holds)
  could flicker back on right after correctly hiding — any unrelated dashboard
  update was enough to force it back, ignoring the template's own current
  result.
- `bar_color_mode: rainbow_full`'s marker got clipped near a value close to
  0%/100% (or either end with `center_zero`) - it's centered on its own
  position, so at the extremes part of it pushed past the bar row's own boundary
  and got cut off by the card's `overflow: hidden`. Its position now clamps to
  stay fully inside instead. A second, unrelated clip also showed at the bottom
  regardless of value, `bar_position: default` included - the marker's soft
  shadow wasn't accounted for in the vertical room reserved for it; now sized
  off the same variable that room already comes from.
- A Template card with `percent: ''` (empty, e.g. still waiting on the entity it
  depends on) never painted its icon/bar/theme at all - an empty `percent` was
  never subscribed to in the first place, so nothing ever called the code that
  renders them. Now falls back to a plain 0% render instead of staying blank.
- `badge_icon`'s own `{icon, color}` object (see the highlight above): if a
  later push kept the icon but dropped `color`, the badge's background stayed on
  whatever color it last showed instead of clearing.
- `center_zero` with a `theme` and `bar_color_mode` set (`segment`/`rainbow`/
  `rainbow_full`) could leave a gap in the fill instead of a clean edge, for any
  value past `max_value` (or below `min_value`) — the two arms' own gradient
  size wasn't capped at 100% the way the fill itself already is.
- Template's `watermark.low`/`.high` in `{ jinja: ... }` mode never resolved —
  no subscription was ever wired for it, so the mark just never appeared.
  `entity`/plain-number modes were unaffected.
- `bar_color_mode: rainbow_full`'s marker didn't mirror with
  `bar_orientation: rtl` — the fill visually flipped, the marker stayed put and
  ended up on the wrong side of it.

---

## What's new (1.6.1-rc6)

### 🔧 Improvements

- **`watermark` editor labels reworded to "marker(s)"** (issue #133, @Ascathon)
  — `Watermark` toggle → `Markers`, `Low/High watermark source` →
  `Low/High marker source`. Editor wording only, the `watermark:` YAML option
  itself is unchanged.
- **`round`/`triangle` watermark markers now center precisely on their value**,
  same pixel-rounding fix `bar_segments`' own dividers already got.
- **Browser-compat fallbacks (`round()`/`color-mix()`) cleaned up and extended**
  across the file — same graceful-degradation behavior, less duplicated CSS to
  maintain. Turned up several real gaps along the way, see Fixes.
- New `--epb-alert-background-opacity` [hook](docs/theme.md#css) tunes the
  `alert_when.highlight: background` tint on browsers using the fallback above
  (defaults to matching the same look modern browsers already get).
- **New theme: `critical_when_extreme_center`** — `critical_when_extreme`'s own
  shape, built for `center_zero` specifically (green at zero, red at both ends,
  one continuous -100%/100% scale instead of the same zones mirrored onto each
  arm). See the highlight above.

### 🐛 Fixes

- The icon's circular background could disappear entirely on an older browser
  (Chrome/Edge < 111, Firefox < 113, Safari < 16.2 — see issue #128) —
  simplified to a technique that renders the same way on every supported
  browser, so there's no gap left to fall back from.
- `bar_effect: gradient`/`gradient_reverse` could silently do nothing on the
  same class of browser — now falls back to a softly lightened bar instead of a
  flat, un-lightened one.
- The alert `blink` animation's background color could glitch mid-cycle on the
  same class of browser — now falls back consistently.
- `icon_animation: ping` and `alert_when`'s `ping`/`blink` animations could fail
  to start at all on the same class of browser — not just lose the color
  blending like the others above, the animation itself never ran. Same fallback
  approach applied there too.
- **Clicking the icon also lit up the whole card** — a real double-ripple,
  confirmed and fixed by rebuilding the click-feedback layering after comparing
  directly against Home Assistant's own native Tile card. The icon now gives its
  own visual feedback (a quick highlight/scale) instead of triggering a second
  ripple.

### ♿ Accessibility

A full pass on keyboard and screen-reader support for the card and its icon:

- The card (and its icon, when it has its own separate `icon_tap_action`) are
  now correctly announced as buttons with a real, specific name — the entity's
  own name and current value for the card, "Icon action" for the icon — instead
  of a generic, unlabeled one. A badge (only ever the card itself is clickable
  there) no longer exposes its icon as a confusing extra keyboard stop.
- The icon's own action, when it has one, is now reachable and activatable from
  the keyboard (Tab, then Enter/Space) — previously mouse/touch only.
- Tabbing to the card or the icon now shows a clear, colored focus outline (the
  entity's own color, following the card's rounded corners correctly) instead of
  the browser's plain default rectangle.
- Fixed the card and its icon being marked as two "buttons" nested one inside
  the other — inconsistent handling on some screen readers/touch navigation.
  They're independent, side-by-side controls now.

---

## What's new (1.6.1-rc5)

### 🔧 Improvements

- **Hardened `height` handling.** Left unset, the card's height has always been
  a _floor_ rather than a fixed size on purpose (issue #131 - it lets the card
  grow instead of clipping text when the OS/browser text-size accessibility
  setting is scaled up). The gap: an explicit `height:` used to become that same
  floor too, so it could be silently outgrown by the card's own content (a
  bigger font-scale setting, a taller theme, `secondary_info` wrapping...) with
  no way for a deliberate value to actually pin an exact size — a "sometimes my
  height isn't respected" report that traced back to exactly this.
  - **Left unset** — unchanged: still a floor, can still grow past it,
    everywhere (Sections, Masonry, embedded in any other card).
  - **Set explicitly** — now wins outright as a real, exact height, everywhere,
    no exceptions. The trade-off (clipping if the value is too small for the
    actual content) is the user's to make once they've set it on purpose, not
    something the card second-guesses for them.
  - First attempt at this only applied inside a handful of containers the card
    could auto-detect via a class a [card_mod] convention injects (`entities`,
    `picture-elements` - not native HA, needs card_mod installed) - `type: grid`
    looked like a good next candidate (confirmed live: `hui-grid-card` does mark
    itself the same way) until a live DOM dump showed that marker never actually
    reaches this card's own `ha-card`. Rather than chase down containers one at
    a time, `height:` set explicitly is now unconditional - it doesn't need to
    detect anything about its surroundings anymore, so it works the same
    everywhere, `type: grid`/`custom:combined-card` (which never got
    auto-detected at all) included. The one exception: `type: grid` with
    `square: true` (the default) forces a 1:1 cell regardless of any height,
    explicit or not - see the [`height`](docs/configuration.md#height) note and
    the
    ["Inside another Lovelace card"](docs/theme.md#inside-another-lovelace-card)
    table.
  - `entities`'s hardcoded ~44.8px row-height guess for the _unconfigured_
    default (based on a Tile row with `secondary_info` shown - not a real HA
    constant, and wrong the moment `secondary_info` is hidden) is gone too,
    replaced by ordinary content-driven sizing there by default.  
    ➡️ Discord @RKT62
  - That entities default surfaced two more edge cases live-tested inside a real
    `entities` row: `bar_size: xlarge` and `bar_position: background` were both
    getting squeezed down to the tiny default bar thickness instead of their own
    dedicated size, since they shared the same override slot the new default was
    feeding - both excluded now.
  - `bar_orientation: up` combined with `bar_position: overlay` lost the
    vertical room it needs to actually show a vertical bar. Root cause: the
    overlay bar is `position: absolute`, so it never contributed to the card's
    own auto-height in the first place - harmless under the old unconditional
    `height: 100%` fallback, exposed once unset height became genuinely
    content-driven (`auto`) above. That specific combination now gets its own
    `100%` fallback instead of `auto`, everything else unaffected.
- **`label` renamed to `status_label`.** It shared its name with
  `alert_when.label` (a different field - a fixed string, not a Jinja template)
  despite both driving the same status pill, an ambiguity made more visible now
  that the two live in the same editor panel (see below). Safe to rename now:
  `status_label` only ever shipped in a 1.6.1 release candidate,
  `alert_when.label` has been stable since 1.6.0 and keeps its name. See
  [`status_label`](docs/configuration.md#status_label).
- The visual editor's "Look & Feel" panel had regrown to ~28 fields, the same
  size that justified splitting `watermark`/`alert_when` into their own "Markers
  & Alerts" panel earlier. `status_label` moves into that same panel too - it's
  the same "react to a condition" status-pill marker
  `alert_when.highlight: label` reuses, not core entity/display content.
- **`hide:` reclaims space consistently everywhere**, not just in the cases each
  field happened to already handle:
  - `hide: icon` with `layout: horizontal` - `.content`'s width formula
    (`calc(100% - 56px)`) deducted a fixed 56px column for the icon
    unconditionally, on purpose, matching how Mushroom/Tile-style cards keep
    name/value aligned to the same column with or without an icon shown. Traded
    that alignment for consistency instead - the 56px is given back once the
    icon is hidden, same as every other field below.
  - `hide: name`/`hide: secondary_info` with `layout: vertical` - only
    `layout: horizontal` zeroed the hidden row's height term before (issue
    #129's fix never got a vertical equivalent).
    `layout: vertical + bar_position: default` stacks name/secondary-info/bar as
    3 independent rows (unlike horizontal's default, which shares one row
    between secondary-info and the bar) - safe to always zero either one's
    height term with no conditional needed, unlike horizontal's own exception
    just above it.
  - `hide: progress_bar` - only ever hid the fill (`.bar`), never
    `.bar-container` itself, which kept its own `height`/`min-width`
    regardless - an empty box wherever `bar_position` gave the bar a dedicated
    row (`below`/`top`/`bottom`), or extra reserved width sharing
    `secondary_info`'s row by default. `.bar-container`'s height now reads from
    `--current-specific-progress-container-height` (the same dedicated
    top-priority override slot `.bar-container` already checked first for
    everything else) whenever `hide: progress_bar` is set, so this one rule
    collapses it the same way regardless of `bar_position` or layout,
    `min-width`/`flex-grow` reset alongside it.
  - `layout: vertical + bar_position: default`'s own `padding-top` (proportional
    to `--progress-size`, pushes the icon+content group down so it stays
    visually centered against just the text once the bar renders below it) now
    drops to 0 once the bar itself is hidden - nothing left below to stay
    centered against. Left untouched by `hide: icon`: that padding was never
    about the icon, so it stays regardless.
  - `hide: value`/`hide: unit` closed the same way, but differently: neither has
    a CSS class (both are a pure text-level omission, see
    `ViewBase#secondaryInfoMain`), so reclaiming an empty row needs the _parent_
    to react to that emptiness - not something plain CSS can do at this card's
    documented browser floor without `:has()` (Firefox 121+ vs. the 94+ floor -
    see the Prerequisites table in [README.md], and note that `styles.ts`'s
    existing `.info-multiline` collapse rule already relies on it anyway, an
    inconsistency worth revisiting separately). Solved with a JS-computed flag
    instead, following the pattern the rest of `hide:` already uses:
    `_processStandardFields` (the one place `secondaryInfoMain`'s final string
    is both computed and written) pushes `--detail-height: 0px` inline on
    `ha-card` whenever that string comes out empty, `removeStyle` otherwise -
    content-driven, not config-driven, so it reclaims the row regardless of
    _why_ it's empty.
- **`hide: value`/`hide: unit` as a Jinja template never actually worked** -
  found while building the reclaim logic above. Root cause: no single source of
  truth for "what's hidden right now". `_handleHiddenComponents` toggled CSS
  classes straight from a Jinja push and threw the resolved list away afterward;
  `hasComponentHiddenFlag` (which `secondaryInfoMain`'s value/unit omission and
  `minGridRows`'s icon check both call) independently re-read `config.hide`
  directly, which only ever works for the static array shape - a Jinja _string_
  silently fails `is.array()`, so the check always came back "nothing hidden",
  regardless of what the template actually resolved to.
  - New `ViewCore#resolvedHide` (a `Set<string> | null`, `null` until a real
    Jinja push writes to it via the new `setResolvedHide()`, reset on every
    `set config`) is now the one state everything reads.
    `hasComponentHiddenFlag` checks it first, falling back to `config.hide`
    directly only when it's still `null` - which is also exactly what a plain
    static `hide: [...]` array leaves it at forever, so one code path now covers
    both shapes with no branching.
  - `_baseJinjaHandlers.hide` now also calls `_processStandardFields()` after
    `_handleHiddenComponents(content)` - `icon`/`name`/`secondary_info`/
    `progress_bar` are purely visual (CSS class, no text to recompute), but
    `value`/`unit` need the assembled string itself redone the moment the
    template's result changes, not just on the next unrelated entity refresh.
  - `minGridRows` (Sections grid row reservation) reads the same resolved state
    now too, but stays effectively static-only regardless: it's computed once at
    config negotiation, and HA's own `getGridOptions()` isn't reactive - a Jinja
    `hide: icon` was never going to resize the grid reservation live, before or
    after this fix. Not a regression, a pre-existing ceiling.
- **Two `:has()`-based CSS rules replaced with a JS-computed check** - found
  while reviewing this card's own browser-compat floor (Firefox 94+ per
  [README.md]) against features actually in use. Both collapsed
  `.secondary-info-wrapper` (`display: none`) once every line inside it
  (`custom_info`/Template's `secondary`, single- or multi-line) had gone empty,
  using `.secondary-info-extra-1:empty`/`.secondary-info-extra-2:empty`/
  `.secondary-info-main:empty` chained through `:has()`/`:not(:has())` -
  `:has()` itself needs Firefox 121+, well past the documented floor; below that
  version the rule was just silently invalid, leaving a small empty gap instead
  of collapsing.
  - `HABase#_secondaryInfoEmpty` (`{ extra1, extra2, main }`) is the new shared
    state, updated at each of the three places that already write that content -
    `EntityProgressCardBase#_renderCustomInfo`/`EntityProgressTemplateBase #_renderSecondary`
    for extra1/extra2, `_processStandardFields` (the same hook as the
    `--detail-height` reclaim above) for main -
    `_updateSecondaryInfoWrapperVisibility` then toggles one
    `.secondary-info-blank` class on `ha-card` from the combined result.
  - `main` defaults to `false` ("not empty", blocking) rather than `true`:
    Template has no `secondary-info-main` element at all, so
    `_processStandardFields` never touches it there - staying permanently
    `false` reproduces the old `:has(main:empty)` chain's exact behavior for
    that shape (a nonexistent element can never satisfy `:empty` either).
  - Emptiness is judged on the raw line content, not the HTML actually written
    to the DOM: single-line mode's trailing `&nbsp;` spacer (kept for layout,
    see `_renderCustomInfo`) meant the element itself was never truly `:empty`
    once the handler had run at all, regardless of whether the real content was
    blank - reading the pre-spacer value sidesteps that entirely instead of
    inheriting it.
  - Present since `icon_animation`'s washing-machine/battery-charging modes
    shipped (`a6708dd`) - a real gap in every 1.6.0/1.6.1 release so far, not
    something this RC introduced.
- **`bar_segments: N` rebuilt around real divider elements, not a CSS
  gradient/mask** - found while reviewing this card's browser-compat floor, same
  pass as the `:has()` entry above: the divider gap width used
  `round(nearest, ..., 2px)` to keep it an even px (needed so halving it for
  centering never lands on a sub-pixel value) - `round()` is CSS Values 4
  (Chrome/Edge 114+, Firefox 118+, Safari 16.4+), well past the documented 94+
  floor, and a browser without it fails the whole `calc()` at computed-value
  time - the entire divider layer silently never rendered at all, no console
  warning, nothing to see wrong except dividers that just never showed up.
  - First fix (drop `round()`, keep the gradient) surfaced a second, independent
    bug: with only `N-1` internal dividers and none at the bar's own two edges,
    each internal divider borrows half its width from both neighboring segments
    while the two end segments only have one real neighbor to borrow from - they
    read visibly wider than the rest. Not new, just never visible before (the
    whole layer never painted).
  - Rebuilt as `N+1` real `.segment-divider` elements (the `N-1` internal
    boundaries plus the bar's own two edges, closing the width gap above),
    grouped in a `.bar-segments` wrapper instead of loose alongside the
    watermark/zero/value marks - built once per `render()`
    (`HABase#_buildSegmentDividers`), percent-positioned via a per-divider
    `--segment-position` custom property so orientation/RTL/resize all keep
    working the same way everything else on the bar already does.
  - Divider width is now a fixed odd px value (was a `calc()` ratio of
    `--progress-size`) - odd on purpose: each divider centers on its boundary
    via a whole-pixel offset (`(gap - 1px) / 2`, not
    `transform: translateX(-50%)`, which for an odd width is itself a fractional
    half-pixel shift), and an even width only has a symmetric half/half split
    available - fractional either way a boundary doesn't land on a whole device
    pixel itself.
  - A `repeating-linear-gradient` alternative without the mask was tried in
    between (a gradient sized to exactly `N` repeats includes the two edge
    boundaries "for free", no extra elements needed) - reverted, it rendered
    inconsistently in practice and wasn't worth the fragility over the explicit
    DOM version.
  - New: divider thickness can scale with the bar's own _length_
    (`100% / --bar-segments`, i.e. how much room a segment actually has) instead
    of only a fixed size tied to `--progress-size` (the bar's thickness) -
    `round()`/`mod()` again, so this specific enhancement is itself gated the
    same way: declared twice at each consuming property (the fixed value first,
    the length-relative one second), an engine that can't resolve
    `round()`/`mod()` fails the second declaration and silently keeps the first,
    same graceful-degradation shape as `color-mix()` elsewhere in this file.
  - New `--epb-bar-segment-gap` override hook, same pattern as
    `--epb-progress-bar-radius`/`--epb-progress-bar-min-width` - checked first
    in both declarations above, so it wins outright regardless of engine or
    which tier would otherwise apply. See [`docs/theme.md`](docs/theme.md#css)
    ("CSS hooks", renamed from "CSS variables" for accuracy while touching this
    section anyway).
  - Present since `bar_segments` itself shipped, well before 1.6.0 - not
    something this RC introduced, just the first time anyone could actually see
    it broken.
- **New `density: default | compact`** (Card/Template only) - a preset for the
  smallest useful footprint (icon, name/value, thin bar), instead of hand-tuning
  every option that gets in the way one at a time.
  - Started life scoped to issue #134's specific report (`hide: progress_bar` +
    `layout: horizontal` still reported a 6-column Sections minimum, sized for
    the bar it no longer shows) - generalized once it became clear the same
    "smallest useful card" shape applies whether or not the bar itself is
    hidden, `hide: progress_bar` included but no longer the trigger.
  - `applyDensityRule` (`schema.ts`, runs first in the `postProcess` pipeline so
    every other rule sees its resolved output) forces `layout: horizontal`,
    falls `bar_position` back to `top` unless it's already `top`/`bottom`/
    `background`, and clears `multiline`. `status_label`/`trend_indicator` are
    left alone - both still fit fine in a narrow card's corner. `bar_max_width`,
    `bar_size`, and `reverse_secondary_info_row` don't need their own rule
    either - each already turns itself off outside `bar_position: default`/
    `layout: horizontal`, which `compact` never allows once the above has run.
  - Editor: a plain on/off `density_toggle` switch (virtual field, resolves to
    `density === 'compact'`, writes `'compact'`/`undefined` back) instead of a
    two-option dropdown for what's really a binary choice - same shape as
    `status_label_toggle`/`watermark_toggle`. Sits above `layout` on purpose:
    flipping it immediately narrows `layout`/`bar_position`'s own choices right
    below it, cause before effect. `layout`'s box-select swaps to a
    `vertical`-less variant and `bar_position`'s select swaps to a
    `top`/`bottom`/`background`-only variant while it's on - same "restricted
    select-type variant" pattern as
    `bar_orientation_no_up`/`bar_position_no_compact_below` - instead of
    offering a choice the schema immediately overrides on save. `multiline`'s
    field hides outright. `density_toggle`'s own `onVirtualChange`
    (`applyDensityConstraints`) fixes up an already-saved `layout: vertical`/
    invalid `bar_position` the instant it's switched on, so flipping it doesn't
    leave a stale value sitting in the config unseen until the next unrelated
    save.
  - `ViewCore#cardLayoutOptions` also sets `grid_rows`/`grid_columns` and new
    `grid_max_rows`/`grid_max_columns` (not just the existing `_min_`
    counterparts) to `minGridRows`/`minGridColumns` under `density: compact` - a
    compact card is meant to be born at its smallest useful size **and** capped
    there, not just resizable down to it - `getGridOptions()` (`core.ts`) only
    reports `max_rows`/`max_columns` at all once they're actually set
    (`undefined` outside `compact` reads as "no ceiling" to HA, same as before).
    New optional `grid_max_rows`/`grid_max_columns` fields on
    `CARD.layout.orientations[...].grid` (`card-config.ts`), typed in from the
    start rather than left absent, so `cardLayoutOptions` can assign a real
    number into them without TypeScript narrowing the property away.
  - All of the above only ever affects `getGridOptions()`'s/
    `getLayoutOptions()`'s own **computed** default/min/max - a card with its
    own explicit `grid_options` already in its config keeps that size regardless
    (same "explicit wins" precedent as `height`), and in practice almost every
    already-placed Sections card carries one (HA writes it in the moment a card
    is first added, or the user drags it to a size) - computed values alone were
    never going to visibly resize an existing card, only a freshly added one.
    `density_toggle`'s `onVirtualChange` covers that gap directly instead:
    switching it on pins `grid_options: { columns: 3, rows: 1 }` onto the config
    outright - the same 1-column-of-3/1-row `minGridColumns`/`minGridRows`
    always resolve to under `compact` (never config-dependent - compact forces
    `layout: horizontal` and `bar_position` out of `below`, the only two things
    that could otherwise change either number), so this is exactly what a user
    resizing the card by hand to its allowed floor would produce themselves.
    Whatever `grid_options` held before is stashed in a new ephemeral
    `_grid_options_draft` (stripped before save, same pattern as
    `custom_theme`'s own `_theme_draft`) and restored automatically the instant
    `compact` is switched back off. `density: compact` set directly in YAML
    (bypassing the editor) only ever gets the computed-default side of this -
    documented as a real, deliberate asymmetry rather than silently left
    unmentioned.
  - `ViewCore#minGridColumns` (mirrors the existing `minGridRows`) reports a
    real 1-column-of-3 (issue #134's original 3/12) Sections minimum instead of
    the class default's 2-of-3 (6/12) whenever `density: compact` is active.

### 🐛 Fixes

- The visual editor's `height`/`min_width` slider produced the literal string
  `"undefinedpx"` in the saved config when the numeric field was cleared,
  instead of unsetting the option.
- `bar_position: compact_below` had a stray, undocumented `margin-top: 2px` on
  its progress bar row, left over from early development with no real
  justification - removed.
- The badge's `name` text could get its descenders (the tails on g, q, j, y)
  visually clipped. Its wrapper already reserved the right amount of room
  (`max(10px, 1.2em)`, the same accessibility-safe floor pattern issue #131 uses
  everywhere else), but the text itself hardcoded a flat `10px` line-height - a
  1.0 ratio, tighter than a 10px font's own ascent+descent - overriding that
  reserved space instead of matching it.
- The editor's **Migrate config** button (`EditorBase.#hasDeprecatedOptions`)
  never showed up for a config using the legacy bare-entity-string
  `watermark.low`/`watermark.high` form -
  `BaseConfigHelper.#logDeprecatedOption` and
  `CardConfigHelper._migrateLegacyOptions` both already handled it (console
  warning + auto-migration for the session), but the button's own detection list
  checked `max_value`/`disable_unit`/`additions`/
  `navigate_to`/`show_more_info`/theme aliases only, watermark never made the
  list. Found while building a dedicated regression-test view for every
  documented deprecated option (see below) - present since the button itself
  shipped (`56809fc`), so a real gap in every 1.6.0/1.6.1 release so far, not
  something this RC introduced.
- The editor's `bar_position` dropdown still offered "Compact bar below" with
  `layout: vertical` selected, even though it only has a distinct effect with
  `layout: horizontal` (`schema.ts`'s `applyCompactBelowRule` already silently
  rewrites it to `default` on save, `resetCompactBelowIfInvalid` already reset
  it on a `layout` change away from horizontal) - the option itself just never
  stopped being offered in the dropdown. New `bar_position_no_compact_below`
  select type, swapped in dynamically once `layout: vertical`, mirrors
  `bar_orientation_no_up`'s exact same pattern for `bar_orientation: up`.

### 🧪 Try it: demo dashboard

The new "Real-world example — `bar_position: compact_below` (#123,
@davidcoulson)" card (Aggregation & card_mod view) — a `custom:combined-card`
recipe combining a Mushroom entity row with two `compact_below` bars — switched
from a `card_mod`/`.progress-bar-inner` selector hack (which never matched
anything; the real fill class is `.inner`) to the native
[`bar_color`](docs/configuration.md#bar_color) Jinja option, and from a fixed,
unitless `height: '20'` to `height: auto`, matching this release's own `height`
hardening.

New "EP Demo - Deprecated options" view in
[`docs/demo-dashboard.yaml`][demo-dashboard.yaml] (and its
[`-dev`][demo-dashboard-dev.yaml] mirror) - one card per option in the
[Deprecated Options] table, written in its old syntax on purpose: console
warning, auto-migration, and the "Migrate config" button, each checked live.
Found the `watermark.low`/`watermark.high` button gap above while building it.

New "EP Demo - README examples" view, same two files - reproduces the README's
own real-world recipes live wherever that's actually possible: "Follow the sun"
(Template card, `sun.sun`, no helper needed), the litter-box min/max example,
the `auto-entities`/`device_class: battery` dashboard recipe (both plain and
wrapped in `vertical-stack-in-card`), the `card_mod` icon animation, and a
native `vertical-stack` + `visibility` combo. Two more `device_class: battery`
template sensors added to
[`docs/demo-dashboard-helpers.yaml`][demo-dashboard-helpers.yaml] so the
`auto-entities` recipes have more than one card to actually lay out. The
brand-specific/system-dependent recipes (washing machine × 2, the print-job
helper example, SSL certificate expiry) stay reference-only - reproduced
verbatim in a markdown card, not runnable without entities this demo can't
fabricate.

`docs/configuration.md`'s [`hide`](docs/configuration.md#hide) section didn't
say a Jinja `hide` template could return a plain comma-separated string
(`secondary_info, progress_bar`, the only form actually shown in its own
example) _or_ a native Jinja list (`{{ ['secondary_info', 'progress_bar'] }}`)

- both work, now both are documented.

New "`density: compact` — smallest useful footprint (#134)" section in the
"Layout & bar_position" view, same two files - non-compact vertical and
horizontal cards next to several `density: compact` variants
(`bottom`/`background` `bar_position`, `status_label` combined with
`hide: secondary_info`), side by side.

---

## What's new (1.6.1-rc4)

### ✨ New

- **New `bar_position: compact_below`** — `name` and the secondary info
  (state/value) now share one row, with the value right-justified, and the
  progress bar takes the full width of its own row underneath instead of
  squeezing next to the text. Reclaims the dead space that used to sit empty to
  the right of `name` on a horizontal card, and lets the bar grow to the card's
  full width. Horizontal-only — with `layout: vertical`, where there's no such
  row to reuse, it silently falls back to `default`. See
  [`bar_position`](docs/configuration.md#bar_position).  
  ➡️ [Enhancement]: Display value above bar #123 (@davidcoulson)
- **New `status_label`** — a small rounded status pill in the card's corner
  (`{ jinja, position }`), colored automatically from whatever color the icon
  currently shows (theme, `custom_theme`, or a plain `color` override).
  `alert_when.highlight: 'label'` reuses the same pill to flash a fixed alert
  label instead of tinting the border or background. See
  [`status_label`](docs/configuration.md#status_label) and
  [`alert_when`](docs/configuration.md#alert_when).
- **New `bar_color_mode: rainbow_full`** — the track always shows the theme's
  complete gradient end to end, not just the filled portion, like a hue-picker
  strip — with a small marker sliding along it to show where the current value
  sits. Works with [`center_zero`](docs/configuration.md#center_zero) (each arm
  shows its own half of the theme in full, the marker crosses the visual center
  at zero). Falls back to plain `rainbow` with
  [`bar_stack`](docs/configuration.md#bar_stack) — several entities, no single
  position for one marker. See
  [`bar_color_mode`](docs/configuration.md#bar_color_mode).

### 🐛 Fixes

- `icon_animation`'s `{ effect, jinja }` docs didn't warn that `jinja` must be a
  bare `{{ ... }}` expression — a `{% if %}` block or a literal string like
  `"true"` renders back as text instead of a native boolean, and silently falls
  back to automatic detection instead of erroring.
- `layout: vertical`'s min-height formula for the name/value/bar column never
  accounted for the small gaps between those three rows, so the card's real
  rendered height consistently ran a couple pixels taller than the formula
  claimed — harmless on its own (nothing clipped), but it meant
  `grid_options: rows: auto` could never land on a clean Sections grid row
  multiple.

### 🧪 Try it: demo dashboard

[`docs/demo-dashboard.yaml`][demo-dashboard.yaml]'s "Layout & bar_position" view
got a `compact_below` card in both the horizontal and vertical "every
bar_position" galleries (the vertical one shows the fallback to `default`), plus
a new "Série 2 — compact_below, hide progressif (#123)" section walking through
`hide` combinations on top of it. The "bar_color_mode, custom_theme, alert_when,
trend" view gets new `status_label` demo cards (custom-theme-based,
built-in-theme-based, `position: left`, and `alert_when.highlight: label`), a
"Full rainbow" section showing `rainbow_full` at every `bar_size`, and a
showcase section covering different temperatures/layouts/`center_zero`
combinations with labels enabled. The "Sunset" real-world example (#60) gets a
second, alternate version contributed by @WarC0zes (HACF).

---

## What's new (1.6.1-rc3)

### ✨ New

- **`entity-progress-multi-card`/`entity-progress-multi-feature` can now show
  each entity's own value next to its bar** (`show_value: true`, shared or per
  item) — a bare bar is enough on its own for something like a printer
  cartridge, but not for values where the number itself matters (energy in
  Watts, a tank in liters…). The bar gives up part of its width for the value
  instead of an overlay - a bare feature bar is already thin enough that
  overlaid text would fight it for contrast. `decimal`/`unit`/`disable_unit`/
  `unit_spacing` all work the same as on the standard card.
  `value_position: left`/`right` (default `left`) picks which side it sits on,
  and every value takes up the same fixed width instead of sizing to its own
  text, so bars meant to read as comparable actually line up regardless of digit
  count. See [`show_value`](docs/configuration.md#multi-show_value).
- **The built-in `theme` picker (dropdown and docs) is reorganized for
  readability**: `battery_adaptive` now sits first (it's the one most people
  reach for), and each `critical_when_*`/`optimal_when_*` pair sits together
  (`Critical when low` next to `Optimal when low`, `Critical when high` next to
  `Optimal when high`) instead of all the criticals then all the optimals.
  `Optimal when low`/`Optimal when high`'s labels also drop their parenthetical
  examples (`(CPU, RAM...)`/`(Battery...)`) — plain text now, matching every
  other theme's label. No config keys changed, purely a picker/docs reordering.
  See [`theme`](docs/theme.md#predefined-theme).

### 🐛 Fixes

- **`icon_animation: { effect, jinja }` never actually triggered the animation
  on a Template card** (`entity-progress-card-template` and its badge), even for
  a template that always resolves `true`. Every other Jinja-driven option
  re-applies whatever it just changed itself right after resolving (e.g.
  `min_value`/`max_value` call `_updateCSS()`, `alert_when` calls
  `_applyAlertClasses()`) - `icon_animation`'s own handler was missing this and
  only ever set the resolved value, relying on some _other_, unrelated refresh
  to happen to re-check it afterward. A standard card gets one soon enough from
  its regular entity-driven updates, masking the bug there, but a Template card
  has no such incidental refresh to piggyback on, so the animation never
  started. It now re-applies its own CSS classes right after resolving, the same
  way every other option already does.  
  ➡️ [Enhancement]: template/condition to trigger the icon animation directly
  #125 (@FoxP)

- **`center_zero`'s negative arm with `bar_color_mode: segment`/`rainbow` and a
  theme (or `custom_theme`) could render as a single flat color instead of a
  gradient** — e.g. `theme: temperature` with `center_zero: { value: 20 }`
  showed solid blue (or another single theme color) across the whole negative
  arm instead of fading through the zones its actual range covers. Two
  independent bugs combined here, both pre-existing and never exercised until
  now (not related to the `min_value`/`max_value`/theme-scope changes above):
  - The negative arm's projection window is reversed (it grows away from center,
    toward the scale's own low end), which flips the zones' position order
    relative to their value-ascending declaration order (e.g. temperature's
    coldest zone ends up at the _highest_ local position). CSS `linear-gradient`
    clamps any stop whose position is lower than the previous one up to that
    same position — once one out-of-order stop hit, every stop after it
    collapsed onto it. Zones are now sorted by their projected local position
    before building gradient stops (a no-op for the normal, non-reversed
    direction), keeping stops properly ordered either way.
  - Separately, the negative arm's CSS grows in the opposite direction from
    every other bar (it slides toward the low end instead of away from it),
    which puts its "current value" and "zeroValue" ends on the opposite box
    edges from what the gradient math assumes - the real color transitions ended
    up computed entirely outside the visible portion, leaving only a single
    held-flat color showing. The gradient is now painted in the mirrored CSS
    direction for this arm specifically, which corrects this without changing
    any of the position math itself.
- **On a compressed horizontal card, the progress bar could shrink to a
  near-invisible sliver (or get pushed out past the card's edge entirely) while
  the name/secondary-info text next to it never gave up any of its own space.**
  The bar had no minimum width at all, while the text already had one (45px) -
  every bit of horizontal squeeze landed on the bar alone instead of being
  shared. The two now hold coupled, proportional floors: the bar keeps a `30px`
  minimum (`--epb-progress-bar-min-width`, overridable via `card_mod` for anyone
  who wants a different balance) and the text keeps `45px`, but each caps at a
  fraction of the row (33% for the bar, 25% for the text - the bar gets the
  bigger guaranteed share, since a squeezed bar loses its whole purpose as a
  progress indicator while squeezed text still has ellipsis to fall back on)
  once the row can't fit both floors at once, so they can never sum past the
  row's width and force one or the other to overflow. The gap between them (10px
  by default) shrinks the same way under pressure, freeing a few more pixels
  right where the text and bar floors are already fighting for room.
- **The card could clip `name`/`secondary_info` text when the OS or browser's
  own font-size accessibility setting was scaled up** (e.g. Android's system
  "Font size" option) — text rendered larger than the fixed-height row it sat
  in, and got cut off mid-glyph instead of the row growing to fit. `name`/
  `secondary_info` rows now hold a `min-height` (not a fixed `height`) with a
  `line-height` that only ever grows past the default (`max(default, 1.2em)`)
  - identical look at the default font scale, but room to grow instead of clip
    once the actual font is genuinely larger. Not applied to
    `layout: vertical` + `bar_position: overlay` + `bar_orientation: up`: there,
    the text row is a flex item competing with the icon section
    (`flex-shrink: 0`) for space, and letting it grow broke that specific layout
    (confirmed via DevTools computed styles) - it keeps its original
    fixed-height behavior for now (see [`docs/ideas.md`](docs/ideas.md) for a
    possible follow-up).  
    ➡️ [Bug]: Some parts of the card are not visible on Android #131 (@zkurzyns)
- **A percent-based sensor (`unit_of_measurement: "%"`) with `custom_theme`
  zones could stop filling the bar all the way at 100%**, if any zone's `max`
  went past 100 (e.g. a top zone of `80-120` used purely as a color buffer for
  values that might drift slightly above 100). 1.6.1-rc2 had `max_value`
  auto-default from the active theme's/`custom_theme`'s own top zone bound
  whenever left unset, so it picked up `120` here and used it as the bar's own
  fill scale - a `100.0` reading only filled to `100/120 ≈ 83%`. `custom_theme`
  is now dropped from that auto-default entirely - its zones are user-defined
  and may extend past the entity's real range on purpose, with no reliable way
  to tell that apart from a genuine `max_value`. A built-in theme with
  real-world value zones (`temperature`, `voc`, `pm25`) keeps the auto-default
  for `max_value` only - picking one of them is already a deliberate, specific
  choice, so the theme's own top bound is safe to assume as the entity's real
  range; `min_value` stays at its own default (`0`, or the theme's own lowest
  bound with `center_zero` - see [`max_value`](docs/configuration.md#max_value)
  for the full explanation). `bar_color_mode: segment`/`rainbow` always projects
  a theme's zones onto `[min_value, max_value]` - the visible "scope": a
  mismatch between an entity's real range and its theme's/`custom_theme`'s own
  zone scale now only ever clips or shifts which zones are reachable, never the
  fill percentage itself.  
  ➡️ [Bug]: JINJA Should accept more STYLE tags #129 (@emartoni)

### 🧪 Try it: demo dashboard

[`docs/demo-dashboard.yaml`][demo-dashboard.yaml] got several new sections worth
a look:

- **"Error / edge-case states"** — what the card looks like when things go
  wrong: an entity that's `unavailable`, one that's `unknown`, one that doesn't
  exist at all, and a request for an attribute the entity doesn't have. Useful
  to check before reporting something as a bug — it might just be one of these.
- **"Compare with tile"** — the same entity shown with this card side-by-side
  with Home Assistant's own built-in Tile card, across several kinds of entities
  (fan, battery, cover, light, timer, counter), so you can see how the two
  compare at a glance.
- **"custom_theme — use cases"** — color-only zones, color + a per-zone icon
  override, and a full negative/positive range (shown standalone, then with
  `center_zero` at two different zero points), right next to the built-in theme
  examples.

The "Energy (consumption vs production)" example also got a fix: its "Net" bar
now shows the actual balance (production minus consumption) as a single value,
instead of showing both raw numbers stacked on top of each other, which never
actually matched what "Net" was supposed to mean.

Almost every section across the whole dashboard now starts with a small YAML
snippet showing the config it's demonstrating, plus a short note on what changes
from one card to the next — meant to make the dashboard readable on its own, not
just clickable.

## What's new (1.6.1-rc2)

### ✨ New

- **`icon_animation` can now be triggered by a Jinja condition instead of entity
  state** — `{ effect, jinja }`, where `jinja` resolves to `true`/`false` and
  fully replaces the automatic entity-based detection. Covers cases like a plain
  numeric `sensor` with no active/inactive concept at all, which nothing in the
  automatic detection could ever match. See
  [`icon_animation`](docs/configuration.md#icon_animation).  
  ➡️ [Enhancement]: template/condition to trigger the icon animation directly
  #125 (@FoxP)
- **The refresh rate of an active timer's countdown is now driven by what's
  actually displayed, and self-corrects against real time instead of drifting.**
  Standard cards/badges/features refresh every second when `unit` shows seconds
  (`s`/`timer`/`flextimer`), once a minute otherwise (`min`/`h`/ `d`/natural
  format) — replacing the old fixed duration-based formula. Template cards get
  this once-a-minute refresh for free from Home Assistant's own push (no extra
  subscriptions); a new `fast_refresh: true` opts into a forced once-a-second
  refresh for a real ticking `MM:SS` countdown, at a real cost (see
  [`fast_refresh`](docs/configuration.md#fast_refresh)) — not tied to `entity`
  being a `timer`, any `now()`-driven countdown benefits the same way (e.g. a
  sunrise/sunset countdown against `sun.sun`). Every tick, standard or template,
  now lands on a round second/minute boundary and re-aligns itself on every
  cycle, instead of drifting from whatever moment the card happened to load.
  Each tick also does only the minimal work its own display actually needs (the
  bar + value for cards/badges, the bar alone for Tile features, a forced Jinja
  resubscribe for templates) instead of the full
  icon/badge/shape/trend/Jinja-processing pipeline - lighter, and less prone to
  per-tick timing jitter from that pipeline's own variable cost. The bar-only
  part is shared by every card type (defined once, not duplicated per type)
  since it's the one thing a ticking timer always needs to repaint, regardless
  of what else a given card type shows on top. The countdown text itself now
  writes to the DOM immediately instead of through the usual RAF batching (new
  `DOMHelper.setTextNow`, mirroring the existing `setStyleNow`) - a RAF callback
  runs at the next display frame, whose cadence isn't aligned to our
  wall-clock-second scheduling, so batching it reintroduced up to a frame's
  worth of per-tick unevenness on the one thing a ticking countdown makes
  visible (a discrete text jump, unlike the bar's own width change, which
  already glides on its CSS transition regardless of paint timing).
- **Timer/duration seconds were rounded instead of truncated
  (`NumberFormatter.formatTiming`), unlike the hours/minutes next to them, which
  already floored.** A timer at 332.847s truly elapsed floored to minute 5 but
  rounded its seconds to "33", showing `05:33` up to ~500ms before the 33rd
  second had actually passed - a real-value discrepancy against any reference
  that floors (e.g. HA's own Tile), not a timing/jitter issue like the fixes
  above. Seconds now floor the same way hours/minutes do.

### 🐛 Fixes

- **`bar_size: xlarge` (or `bar_position: below`) with the icon hidden got
  squeezed into a single grid row instead of the extra row that size/position
  needs**, cutting the bar off. A 1.6.0 regression - hiding the icon and needing
  an extra row for a large bar were wrongly treated as mutually exclusive
  instead of composing. Fixed for Home Assistant's own Sections grid, and also
  for everywhere else the card can be placed (Masonry, embedded in another
  card) - that fallback sizing had a second, independent copy of the same
  row-count logic (a hardcoded "always 1 row (horizontal) / always 2 rows
  (vertical)"), so the identical squeeze could still happen there even after the
  Sections-only fix, just never reported. Both now read the same row count from
  one place.  
  ➡️ [Bug]: Card not rendering correctly with xlarge bar and icon hidden #133
  (@Ascathon)
- **`bar_size: xsmall` wasn't treated the same as `small` in the card's
  height/grid-row calculation**, even though it's the smaller of the two - a
  vertical card with `bar_size: xsmall` still reserved the extra row meant for
  medium/large/xlarge bars, unlike `small`, which never needed it.
- **`alert_when` with `animation: ping` and `highlight: background` silently
  degraded to `static`** instead of ringing. `ping` animates a `box-shadow`
  around the whole card, independent of `highlight`'s border-color/
  background-color - the two combine fine, the fallback was based on a wrong
  assumption that no matching CSS rule existed.
- **`bar_color_mode: segment`/`rainbow` collapsed to a single flat color with a
  theme whose zones are real-world values instead of `%` (`temperature`, `voc`,
  `pm25`…), or with `custom_theme`, unless `max_value` happened to already match
  the theme's own scale.** Each zone boundary is projected onto the
  `min_value`/`max_value` window to paint the bar - left at the flat `100`
  default while the theme's zones went into the thousands (`voc`), every zone
  past the first got clamped to zero width and filtered out, leaving one color
  for the whole bar. `max_value` now defaults to the active theme's (or
  `custom_theme`'s) own highest zone bound instead of `100` whenever it's left
  unset, so the fill and the color zones share one coherent scale out of the
  box - an explicit `max_value` always overrides this and is used as-is. See
  [`max_value`](docs/configuration.md#max_value).
- **Secondary info (unit/state text) stayed capped at its narrow bar-sharing
  width budget (45px–60%) with `bar_position: below`, `overlay` or
  `background`**, even though the bar renders elsewhere for those positions and
  isn't actually competing for room in that row. `top`/ `bottom` were already
  exempted from that cap; `below`/`overlay`/ `background` share the exact same
  "bar renders elsewhere" condition (see
  `StructureElements.createSecondaryInfo`) but were missing from the CSS rule
  that lifts it.
- **A Jinja-templated countdown (e.g. `secondary: {{ now() - ... }}`) froze
  after a few seconds instead of ticking every second.** Home Assistant only
  pushes a fresh render for a `now()`/`utcnow()` template once a minute on its
  own, absent a state change on a tracked entity - the 1.6.0 rewrite removed an
  incidental resubscribe-on-every-hass-update that used to paper over this on
  Template cards/badges. Fix: a new opt-in,
  [`fast_refresh: true`](docs/configuration.md#fast_refresh), forces a
  per-second resubscribe instead - it isn't automatic (Template's display is
  arbitrary Jinja text, not a fixed field the card can key a local tick off of
  the way standard cards do for an active timer), so it needs to be added
  explicitly to any Template card with a `now()`-driven countdown.  
  ➡️ Reported alongside [Bug]: "Run" status not catched #127 (@annaoskarson)
- **Hiding `name` or `secondary_info` on a horizontal card left an empty gap
  where the hidden row used to be, instead of shrinking the card.** The content
  area's height was a fixed name+detail sum regardless of which rows were
  actually visible. Fixed for horizontal layout - vertical's ring-shaped bar
  still needs that reserved space, so it's unchanged for now. For a card
  embedded outside Home Assistant's own grid sizing (e.g. as a
  `custom:button-card` field), combine this with `height: auto` (an existing,
  previously-undocumented valid value) and `frameless: true` to get a card that
  shrinks fully to its content instead of stretching to fill the surrounding
  element. With the default `bar_position`, the bar itself shares that row with
  the secondary-info text rather than living in its own container - the first
  pass at this fix zeroed the row's height whenever `secondary_info` was hidden
  regardless, which starved the still-visible bar and shrank the name above it
  too (flex-shrink pulling from the wrong row). Now that height is only
  reclaimed when the row actually goes empty (bar elsewhere, or also hidden via
  `hide: [progress_bar]`).  
  ➡️ Follow-up to [Enhancement]: JINJA Should accept more STYLE tags #129
  (@emartoni)

### 🔧 Improvements

- **The `height` field in the visual editor now has a toggle to switch between
  the slider and a free-text value** (e.g. `auto`, `calc(...)`). Previously that
  mode only activated if the config already held a non-number+unit value (set
  through YAML) - there was no way to reach it from the visual editor alone.
- **`theme: humidity`'s ranges rebalanced.** The comfort zone (40–60%) is now
  one solid `green` band instead of a `green`/`teal` split that read as a
  washed-out green rather than a distinct color, and the remaining ranges now
  mirror symmetrically around it (10/10/10/20 on each side) instead of the old
  lopsided split - a 95% reading (mold/condensation risk) used to land on
  `deep-purple`, which doesn't read as "alert" the way a 15% reading's `red`
  does, understating the actual risk on the humid end. See
  [`theme: humidity`](docs/theme.md#humidity).
- **`bar_position: overlay`'s `name`/`secondary_info` text now keeps 10px of
  breathing room on the right edge**, matching the existing 7px it already had
  on the left, instead of running flush against the card's edge.

### 🧪 Try it: demo dashboard

[`docs/demo-dashboard.yaml`][demo-dashboard.yaml] got a full rebuild — a
comprehensive showroom covering essentially every option in this changelog
(themes, watermarks, `bar_effect`, `icon_animation`, `center_zero`, `bar_stack`,
aggregation, `card_mod`/UIX styling…) plus a regression-test view with one card
per statically-reproducible closed issue. Import it and move the helper sliders
to see everything react live. Two companion files ship alongside it:
[`docs/demo-dashboard-dev.yaml`][demo-dashboard-dev.yaml] (same dashboard,
targeting the `-dev` build for local testing) and
[`docs/demo-dashboard-helpers.yaml`][demo-dashboard-helpers.yaml] (all the demo
helper entities as a drop-in `homeassistant: packages:` file, instead of
creating them one by one).

---

## What's new (1.6.1-rc1)

### ✨ New

- **`entity-progress-multi-card` / `entity-progress-multi-feature`**: aggregate
  several progress bars — each a real, fully-featured bar (its own colors,
  state, more-info tap) — into a single card or a single Tile feature, instead
  of one bar per entity. See
  [Configuration Reference](docs/configuration.md#multi).
- **`bar_size: xsmall`**: a new, thinner bar size (6px) — mainly useful to fit
  more bars in a tight space, e.g. inside `entity-progress-multi-feature`. See
  [`bar_size`](docs/configuration.md#bar_size).
- **Jinja-rendered `name`/`secondary`/`custom_info` now accept more inline
  styles**: `font-size`, `font-weight`, `text-align`, `width`, `display`,
  `position` and `z-index`, on top of the existing `color`/`background-color` —
  enough to build simple multi-column layouts directly in a template.  
  ➡️ [Enhancement]: JINJA Should accept more STYLE tags #129 (@emartoni)

### 🐛 Fixes

- **The card could fail to load entirely on older/embedded browsers** (e.g.
  Chromium-based kiosk panels), even though it worked fine on 1.5.x. The 1.6.0
  build pipeline could emit ES2022-only syntax that these engines can't even
  parse - the whole module failed silently, showing an error card instead of the
  progress bar. The build now targets ES2021 (matching what 1.5.x actually
  required), and a new release-time check (`npm run check:es-target`) catches
  this class of regression before it ever ships again.  
  ➡️ [Browser Support]: chromium 92.0.4515.98 / After upgrade to 1.6.0 it
  stopped working on chromium #128 (@Slomo5)
- **`name: { type: device }` ignored a renamed device.** It only read the
  device's original/manufacturer name, never the name you set yourself in
  Settings → Devices → rename (`name_by_user`) — now it follows the same
  precedence Home Assistant's own UI uses.  
  ➡️ [Bug]: Friendly name is not used #130 (@zkurzyns)

---

## 1.6.0

The biggest release yet for the Entity Progress Card: it now lives **inside Tile
cards**, taps feel native, the bar can be **styled straight from your theme**,
and there's a whole set of new coloring, layout and alerting options — plus more
built-in themes and eleven new languages. Almost all of it can be set up
straight from the visual editor.

### ⚠️ Known issues (fixed in the upcoming 1.6.1 stable release)

- The card can fail to load entirely on older/embedded browsers (Chromium-based
  kiosk panels) — fixed in **1.6.1-rc1**.  
  ➡️ [Browser Support]: chromium 92.0.4515.98 / After upgrade to 1.6.0 it
  stopped working on chromium #128 (@Slomo5)
- `bar_size: xlarge` (or `bar_position: below`) with the icon hidden can get
  squeezed into too small a space, cutting the bar off — fixed in
  **1.6.1-rc2**.  
  ➡️ [Bug]: Card not rendering correctly with xlarge bar and icon hidden #133
  (@Ascathon)
- Countdown Jinja templates on Template cards can freeze after a few seconds
  instead of ticking — fixed in **1.6.1-rc2** (new `fast_refresh: true`
  option).  
  ➡️ Reported alongside [Bug]: "Run" status not catched #127 (@annaoskarson)

All three fixes are already merged and will be part of the **1.6.1** stable
release. In the meantime, you can test them ahead of time via the
[1.6.1 pre-releases](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/releases)
— see the [safe testing guide](docs/rc-testing.md) for how to try a release
candidate without disrupting your main dashboard.

### ⭐ Highlights

#### 🧩 Put a progress bar inside a Tile card

The card now works as a native **Tile feature**: add it to any Tile card, or
anchor it to the top/bottom edge as a slim overlay. See [Card types].

➡️ [Feature]: Adding the progress bar as a feature in a card #95 (@Gunth)

#### 🖱️ Taps and gestures feel native

Tap, hold and double-tap now use Home Assistant's own gesture system — same
behavior as official cards, on every device.

#### 🎨 Style it from your theme

Friendly `--epb-*` style variables you can set from your theme or via `card_mod`
— no hacks needed. See the [Theme Guide].

#### 🌈 New bar coloring styles

With a theme active, choose how the bar is painted: distinct blocks (`segment`),
a smooth gradient (`rainbow`), or keep the current look (`auto`). Both `segment`
and `rainbow` now also pair with `center_zero`, theming each arm on its own half
of the range. See [bar_color_mode].

### 🧘 Breaking Changes (Don't Panic)

A few options have a new, clearer syntax. **Your dashboards keep working as they
are** — the card understands the old syntax and converts it on the fly. You'll
just see a gentle reminder in the browser console; update your YAML whenever you
feel like it.

- `max_value: <entity id>` / `max_value_attribute` → folded into [max_value]
- `disable_unit` → folded into [hide]
- `additions` → renamed to [bar_stack]

Prefer not to wait? Open the editor and a **Migrate config** button rewrites
your YAML for you. See [Deprecated Options].

### 🚀 New Features

#### 🔋 Battery-style segmented bar

Display the bar as separate blocks — like battery cells or signal bars. See
[bar_segments].

#### 📊 Bar stack: combine several entities in one bar

`bar_stack` (formerly `additions`) combines several entities into one bar, with
three modes, per-entity colors, and `center_zero` support. See [bar_stack].

#### 🌀 Animated icons

Eight styles are now available (`spin`, `pulse`, `bounce`, `shake`, `ping`,
`reveal`, `washing_machine`, `battery_charging`). Most are active-state only,
but `washing_machine` and `battery_charging` also auto-detect a same-device
entity when `entity` itself doesn't carry the signal — e.g. Tesla Fleet's
separate `sensor.<car>_charging_state`, or a Home Connect/Miele appliance where
`entity` is the progress % and the running state lives on another sensor.
`battery_charging`'s fill sweep even self-adjusts when the shown icon is a
`battery-charging*`/`battery-bluetooth*` MDI variant, so it lines up with that
icon's own glyph instead of assuming a plain `mdi:battery`. See
[icon_animation]. Displaying a real progress percentage for these appliances
(Home Connect, Miele) has its own recipe under [max_value].

#### 🎨 More built-in themes

Beyond the existing presets, 1.6.0 adds a family of **generic threshold themes**
— `critical_when_low`, `critical_when_high`, `critical_when_extreme` — for
anything where only the low end, the high end, or both extremes are a problem
(battery / free disk space, CPU/RAM usage, tank levels, deviation from a
setpoint…). There's also a **virtual `battery_adaptive` theme** that switches on
its own between `critical_when_extreme` while charging (li-ion batteries age
faster held at 100%, so the safe zone is the 30–70% middle) and
`critical_when_low` once unplugged — reusing the same charging detection
`icon_animation: battery_charging` relies on, with no extra entity to configure.
And a new `light` theme rounds things out, with its own palette and a lightbulb
icon that brightens as the value climbs. See the [Theme Guide].

#### 🚨 Get alerted at a glance

Have the card call for attention when a value crosses a limit — a pulsing border
or a tinted background, in the color of your choice, with a `static` / `blink` /
`ping` animation. The threshold itself can be a fixed number, another entity, or
a template. See [alert_when].

➡️ alert_when Function #120 (@AndyDann)

#### 📉 Dynamic min & max

The bar's range no longer has to be fixed numbers: min and max can each follow
another entity or a template. See [min_value] / [max_value].

#### 🎯 Center the bar on any value

`center_zero` can now center the bar on a nominal value other than 0, and
display the deviation as a percentage. See [center_zero].

➡️ [Feature]: Add a possibility to set a zero value #115 (@aremishevsky)

#### 💧 Simpler watermarks

Set `low`/`high` thresholds directly in the sensor's own unit, follow a template
like min/max, or point them at another entity — using the same
`{ entity, attribute }` shape as `min_value`/`max_value`, rather than a bare
entity id paired with a separate attribute key. See [watermark].

➡️ [Enhancement]: Support number entities for watermark low/high values #111
(@Gunth, @GauthierDumont)

#### 📈 Logarithmic bar scale

`bar_scale: log` maps the value to the bar's width on a log scale instead of
linear, for sensors spanning several orders of magnitude. See [bar_scale].

#### 🫥 Hide elements dynamically

`hide` now also accepts a template, so parts of the card can appear and
disappear based on conditions. See [hide].

➡️ [Feature]: Allow dynamically hiding/showing the progress bar #112 (amaurylam)

#### 📐 Better layouts

- Overlay mode (text on the bar) looks much better, especially on vertical
  cards.
- New `background` position: the bar fills the whole card.
- The card automatically matches your theme's corner roundness.

#### 📝 Two-line secondary info

Add `multiline: true` and insert a `<br>` in `custom_info` (or `secondary` on
Template cards) to split it across two lines instead of one — name and progress
bar layout stay untouched. See [multiline].

### 🎨 A friendlier visual editor

Almost every option can now be configured without touching YAML:

- clear mode chips for min/max values (Fixed value / Entity / Template),
- custom color zones (`custom_theme`) — previously YAML-only — now have their
  own row editor, with a chip switch between Preset and Custom theme,
- an Interactions panel that shows what the default action actually is, and
  keeps rarely-used actions out of the way until you need them,
- a more native Home Assistant look & feel throughout.

### 🩺 Something wrong? Ask the card

Run `EPB_DIAG.dump()` in your browser console: it prints everything useful for a
bug report (versions, browser, common installation problems) — and it even
detects on its own whether the card is accidentally installed twice.

### 🧪 Try it: demo dashboard

Import [`docs/demo-dashboard.yaml`][demo-dashboard.yaml] and move the sliders to
see the features live.

### ♿ Accessibility

The card now exposes its progress bar using proper ARIA attributes, while
decorative elements are hidden from assistive technologies. Screen readers can
navigate directly to the card and announce progress values correctly.

### 🌐 New Languages

This release adds eleven new languages: ca, es-419, et, hu, lt, lv, pt-BR, sk,
sl, zh-Hans, and zh-Hant — contributions welcome!

### 🛡️ Fixes

Compatible with Home Assistant 2026.2+. The notable fixes over 1.5.2:

- No more crashes with unusual entities (template sensors without an ID, timers
  restoring after a Home Assistant restart, sensors with odd units, timers
  longer than 24 h…) — the card shows a clear message instead of a red error
  screen.
- Tapping a card no longer fires its action twice after navigating between
  views.
- Badge icon and color no longer flicker during state changes.
- A `fan` on a dynamic preset (e.g. `auto`) showed the same grey color as a
  stopped fan — the default color now follows the entity's actual state instead
  of its percentage attribute, which a fan can report as `0` while genuinely on.
- Trend arrows no longer get stuck on template cards.
- A timer card with a watermark configured used to freeze entirely, the bar
  never updating — the combination now works.
- `center_zero` with no `min_value` set used to leave the negative half with no
  range at all — nothing could ever show there. It now defaults `min_value` to
  `-max_value` automatically.  
  ➡️ [Bug]: wrong watermark positions in center_zero mode #114 (@aremishevsky)
- Ripple effect on template cards.  
  ➡️ [Bug]: Ripple effect for hover and tap animations doesn't work on the
  template card. #110 (@WarC0zes)
- Color mappings updated for the built-in themes.  
  ➡️ Merge pull request #116 (@vemboy200)
- The card respects your number format setting (e.g. Swiss format).
- Noticeably faster and lighter on dashboards with many cards.
- Text formatting from templates keeps working, but scripts can no longer be
  injected through entity names or media titles (see [Supported HTML]).
- Badge `min_width` given as a percentage no longer overflows and overlaps
  neighbouring badges — on a badge, `%` is now relative to the badge's default
  width (`120%` = 1.2× the normal size). Cards and templates keep the standard
  CSS `%`. (Existing badge `%` values change meaning — they rendered broken
  before.)  
  ➡️ [Bug]: Bug with minimum width #124 (@vemboy200)
- Changing a sensor's display precision now updates the card immediately,
  instead of only taking effect after a full browser reload.
- The card now loads correctly even when its resource is registered as a classic
  **"JavaScript"** type instead of **"JavaScript Module"**. That deprecated type
  could stop the card from loading and freeze pop-ups opened by browser_mod; the
  card is now safe either way, and prints a console warning when it detects the
  classic type so you can switch it to "JavaScript Module".  
  ➡️ [Bug]: freeze on webawesome / browser_mod pop-ups #108 (@LiMEntal)

### 🧹 Under the hood

- The redundant "(overlay)" hint was dropped from several option labels
  (`bar_orientation: up`, `bar_single_line`, `text_shadow`,
  `bar_position: top`/`bottom`) across all 39 languages — the editor already
  only shows them in the relevant context.
- **The editor gained two more panels** — "Markers & Alerts" (watermark +
  alert_when) and "Layout & Sizing" (frameless / marginless / height / min_width
  / layout) — carved out of "Look & Feel", which had grown to hold most of the
  card's options. Collapsing an unrelated panel now actually skips re-evaluating
  its fields on every keystroke, instead of the whole editor re-walking every
  field regardless of which panel is open — noticeably snappier on large
  configs.
- **The single-file `entity-progress-card.js` monolith is gone.** The card is
  now built from a proper module tree under `src/` (`utils` / `card` / `editor`)
  and assembled by `scripts/build.js` (esbuild bundle + CSS-in-JS minification)
  into the same shipped output — no behavior change intended; card/badge/feature
  registration and the console banner are unchanged.
- **`src/` is now TypeScript**, which caught a handful of latent bugs at compile
  time before they could ever ship.
- **The release process is sturdier**: a `build:prod` mode that forces every
  dev/debug flag off regardless of source state (guarded by
  `npm run check:release-flags`), auto-formatting and linting on every commit
  (Prettier + a pre-commit hook), and HACS distribution served purely from the
  tagged release asset — the same pattern larger HACS plugins use.

Thanks to everyone who reported, tested and contributed 🙏

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.5.2...1.6.0>

---

## What's new (1.6.0-rc4)

### 🐛 Fixes

- **`theme: temperature` had a false "yellow → green → yellow" artifact in
  `bar_color_mode: rainbow`**: the 16-20°C range alternated
  green/light-green/green, a repeat that only ever mattered for single-zone icon
  coloring but read as a visual reversal once several zones are shown together
  in a continuous gradient. Zones simplified and rebalanced (symmetric around
  the 0°C freezing point, 9 zones instead of 13).
- **`bar_color_mode: rainbow` washed out wide zones almost instantly** instead
  of showing their real color for any visible stretch - each zone's color now
  peaks at its own midpoint instead of only at its starting edge, so e.g. a
  40-point-wide green band actually looks green in its middle instead of fading
  toward the next color from the first pixel.
- Card-picker preview (`getStubConfig`'s `getStubEntity`) could throw if
  `hass.states` wasn't populated yet when HA builds the "Add Card" gallery - now
  falls back safely instead of a synchronous exception.
- `HassProviderSingleton.getSameDeviceEntities` had a narrow missing-optional-
  chain gap (distinct from the one already fixed in rc3) that could throw if
  `hass.entities` itself was momentarily unavailable.
- `icon_animation: battery_charging`'s shifted-icon detection was too loose
  (`/charging|bluetooth/i` matched the substring anywhere) - tightened to
  `-charging-` as its own segment and `-bluetooth` only at the end of the icon
  name, matching the actual MDI variants that need the fill-wipe compensation.
- `icon_animation: battery_charging`'s fill-wipe alignment on
  `battery-charging-*`/`battery-bluetooth-*` icon variants recalibrated - a new
  `--epb-charge-y1` CSS var (alongside the existing x1/x2) lets the vertical
  position be tuned independently, not just horizontal.
- Editor: `center_zero` (and `center_zero_value`/`center_zero_growth_percent`)
  no longer disappears once a non-`auto` `bar_color_mode` is selected - see the
  new center_zero + themed gradient support below.
- Template card/badge: updating the watermark from a Jinja push called the
  view's `refresh()` with no `hass` argument, silently skipping the hass-side
  half of that refresh instead of actually updating it.
- A themed watermark's type/disable flags were read from two separate,
  uncorrelated checks (`hasWatermark` then a second `watermark` lookup) -
  consolidated into one read so the two can't disagree.

### ✨ New

- **`bar_color_mode: segment`/`rainbow` now works together with `center_zero`**
  (previously mutually exclusive): each arm gets its own themed gradient, scoped
  to its own half of the `min_value`/`max_value` range.
- **Three new generic themes**: `critical_when_low`, `critical_when_high`,
  `critical_when_extreme` - for anything where only the low end, the high end,
  or both extremes are a problem (battery/free disk space, CPU/RAM usage, tank
  levels, deviation from a setpoint...), as opposed to
  `optimal_when_low`/`optimal_when_high`'s evenly-split bands.
- **New virtual theme `battery_adaptive`**: automatically switches between
  `critical_when_extreme` while charging (li-ion batteries age faster held at
  100%, so the safe zone is the 30-70% middle rather than the top) and
  `critical_when_low` once unplugged (only running out matters then) - reuses
  the same charging-state detection `icon_animation: battery_charging` already
  relies on, no extra entity to configure.

### 🧹 Under the hood

- `getStubConfig`/`getCardSize` are now `async`, matching the official
  `custom-card-helpers` `LovelaceCard` interface contract
  (`getCardSize(): number | Promise<number>`) - any future exception here
  becomes an isolated rejected promise instead of a synchronous throw that could
  interrupt HA's own iteration over every registered card type.
- `customElements.define()` calls (main registration plus several editor
  sub-components) now go through one shared, try/catch-protected
  `defineElement()` helper instead of some call sites being guarded and others
  not.
- Battery-charging detection (`isBatteryCharging`) is now computed once per
  refresh - only for cards actually using `icon_animation: battery_charging` or
  `theme: battery_adaptive` - instead of live on every access, which could
  repeat the same same-device entity scan up to 3x per `hass` update.
- The `Hass` type (`utils/hass-provider.ts`) renamed to `HomeAssistant` and
  given a real structural shape (`states`/`entities`/`devices`/`areas`/
  `floors`/`config`/`locale`/`connection`, still permissive via a trailing
  `& Record<string, any>`) instead of a fully opaque blob - caught and fixed
  several missing-optional-chaining bugs immediately once TypeScript could
  actually check field access against it.
- `EntityState` (`hass.states[entityId]`) given the same treatment: a typed
  envelope (`entity_id`/`state`/`last_changed`/`last_updated`/`context`) around
  `attributes`, left as `Record<string, any>` since it genuinely varies per
  domain - the same split Home Assistant's own websocket client uses internally
  (`HassEntityBase` + untyped `attributes`).
- `_cardView` (the base card/badge/feature classes' reference to their own view
  instance) was typed `any` throughout `core.ts`/`cards.ts`, deliberately (some
  concrete views extend `ViewBase`, others extend `ViewCore` directly, so no
  single non-`any` type used to cover every one of them). Now typed as
  `ViewCore` at the shared base with each concrete subclass narrowing it further
  (`ViewBase`, or the new `TemplateView` type for the two template views) -
  surfaced the two bugs above, plus a `Config`/`LovelaceConfig` mismatch in the
  Jinja-number callbacks.
- `RawConfig` renamed to `LovelaceConfig` - matching `custom-card-helpers`' own
  `LovelaceCardConfig` (what `setConfig()` actually receives) rather than a name
  that didn't say what it was raw _from_.
- **The two largest source files were split into focused modules** with no
  change at any import site: `card/value-helpers.ts` (~1770 lines) and
  `utils/parameters.ts` (~980) each became a thin barrel that re-exports from
  per-responsibility siblings (formatting / value primitives / progress math /
  theme manager / entity helpers…, and meta / HA context / card config /
  themes). Verified behavior-neutral - the `value-helpers` split produces a
  byte-identical production bundle. `EPB_DIAG` likewise moved out to its own
  `utils/diagnostic.ts`.

### 🔧 Dev / debug tooling (URL-driven)

- **`dev` and `debug` are now read from the served URL** instead of being edited
  into the source and rebuilt: a `…_dev.js` filename (or `?dev`) enables dev
  mode, and `?debug=area1,area2` turns on per-area console logging at runtime.
  Eight debug areas, including three new probes aimed at issue #108
  (`registration`, `instances`, `interference`) and two previously-dead ones now
  wired (`editor`, `interactionHandler`). A console warning is printed whenever
  a non-shipped configuration is active; normal prod loads stay quiet.
  - Users: how to turn on logging to diagnose an issue →
    [troubleshooting.md](troubleshooting.md#enable-debug-logging-debug).
  - Maintainers: the full mechanism, all areas, and how to add one →
    [development.md](development.md#logging--debugging).
- **New `?noRegistration` diagnostic mode**: loads the whole module (banner,
  `EPB_DIAG`) but defines zero custom elements and registers nothing with HA — a
  clean A/B for issue #108 (freeze gone with the module inert ⇒ our
  registration; freeze persists ⇒ the mere bundle load). It also fires
  `EPB_DIAG.dump()` automatically right after the banner, since nothing renders
  to prompt for it.
- **Dev builds are now fully isolated from a co-installed prod build**: the
  seven editor sub-components (chips, list editors) were the last elements still
  registering under un-suffixed names, so a `…_dev.js` loaded next to the
  shipped file silently reused prod's copies. They now take the same `-dev`
  suffix as every other element, so dev and prod never share a live class.
- `EPB_DIAG.dump()`'s constructed-CSS line now probes the browser's real
  capability (`supported, none built yet` vs a genuine legacy fallback) instead
  of misreading "no card rendered yet" as a per-card fallback.

---

## What's new (1.6.0-rc3)

### 🐛 Fixes

- Editor: the `hide` chips control let Template/Badge Template select `Unit` — a
  choice their schema always rejected (silently dropped on save, the same "looks
  configurable, silently ignored" trap as elsewhere). Removed for those two.
- Editor: `bar_size` was still offered when `bar_position` is `top`/`bottom`/
  `overlay`/`background` — all four override the bar's thickness themselves, so
  the option had no effect there. Hidden in that case; `bar_color` now takes the
  freed-up width instead of sitting half-empty.
- `bar_max_width` only ever worked with `layout: horizontal` +
  `bar_position: default` + `bar_size` other than `xlarge` — now enforced at the
  config level (cleared automatically outside that combination, not just hidden
  in the editor), so a hand-written YAML config can't end up with a
  silently-ignored value either. See [bar_max_width].
- `bar_orientation: up` now only appears as a choice in the two combinations
  where it actually does anything (`layout: vertical` + `bar_position: overlay`,
  or `bar_position: background` with either layout) — and resets to `ltr`
  automatically if a config drifts outside that. See [bar_orientation].
- `text_shadow` now also applies with `bar_position: background` (previously
  `overlay` only). See [text_shadow].
- `bar_color_mode` (`segment`/`rainbow`) and `interpolate` silently did nothing
  without an active theme (or with `center_zero` on) — both are now cleared
  automatically instead of quietly having no effect. See [bar_color_mode] /
  [interpolate].
- `reverse_secondary_info_row` is now actually functional on Badge and Badge
  Template — a strict equality check meant it could never match their config
  shape, making the option permanently inert there despite validating fine.
- Custom theme editor: adding a new zone was effectively impossible — the row
  vanished the instant you started filling it in, before `min`/`max` were both
  set, because the editor re-read the already-validated (and therefore
  incomplete-zone-stripped) config on every keystroke instead of what you'd
  actually typed.
- `bar_color_mode: segment`/`rainbow` and `bar_stack` color gradients always
  painted left-to-right, even when the bar itself fills bottom-to-top
  (`bar_orientation: up` with `bar_position: overlay` or `background`) — the
  gradient direction now follows the bar's actual fill direction.
- **The fallback icon for an unresolvable entity never rendered.** It was
  reading `HA_CONTEXT.helpCircleOutline` instead of the actual
  `HA_CONTEXT.icons.helpCircleOutline` path, so the "unknown entity" placeholder
  silently ended up with no icon at all. Found by the TypeScript conversion
  below — the wrong path doesn't exist on the real shape, so the compiler
  flagged it immediately.
- Two defensive gaps in `HassProviderSingleton` (`getSameDeviceEntities`,
  `language`) could throw if called in the narrow window before `hass` is ever
  set — both now short-circuit the same way every other accessor here already
  does. Same discovery route as above.
- **Custom theme editor: reopening a card with an incomplete zone (`min` set,
  `max` never filled in) showed `theme_mode` stuck on "Preset"** even though the
  zone list was right there and visible. The schema drops an all-invalid-zones
  `custom_theme` entirely on validation, and the mode chip's very first render
  read the validated config instead of the saved YAML — so it disagreed with the
  zone list (which reads the YAML directly) until the next edit silently fixed
  it. Now reads the same source the zone list always did.
- **`watermark.low`/`watermark.high`'s entity form is now symmetric with
  `min_value`/`max_value`**: `{ entity: ..., attribute: ... }` instead of a bare
  entity-id string paired with a separate `low_attribute`/`high_attribute` key —
  the same explicit-shape reasoning `max_value` already had. The earlier RC form
  is auto-migrated for this session with a console warning. See [watermark].
- **A Jinja-driven watermark or `alert_when` threshold could make the whole card
  falsely report itself unavailable**, hiding the bar entirely — the
  availability check treated any non-entity form (including `{ jinja: ... }`)
  the same as a broken entity reference.
- Editor: `icon_animation` no longer offers `None` as an explicit, oddly
  unlabeled choice in the dropdown - clearing the field (its native selector is
  not required) does the same thing `None` used to.
- **`bar_segments` grid lines could clip through watermark markers, drift out of
  phase with the fill the more segments separated them from the start, and land
  visibly off-center on their own boundary** - the underlying rendering was
  rebuilt around a single, untransformed overlay so the lines stay anchored to
  the bar regardless of the current value, with sizing that scales with
  `bar_size` and is centered precisely on each boundary.

### ✨ New

- **`alert_when.above`/`alert_when.below` can now come from an entity or a Jinja
  template**, not just a fixed number: `{ entity: ..., attribute: ... }` or
  `{ jinja: ... }`, same explicit shape as `min_value`/`max_value`/
  `watermark.low`/`watermark.high`. Existing fixed-number configs keep working
  unchanged. See [alert_when].

### 🧹 Under the hood

- Removed the redundant "(overlay)" hint from several option labels
  (`bar_orientation: up`, `bar_single_line`, `text_shadow`,
  `bar_position: top`/`bottom`) across all 39 languages — the editor already
  only shows them in the relevant context.
- **Editor split into two more panels**: "Markers & Alerts" (watermark +
  alert_when) and "Layout & Sizing" (frameless/marginless/height/min_width/
  layout), both pulled out of "Look & Feel" - which had grown to hold most of
  the card's options. Collapsing an unrelated panel now actually skips
  re-evaluating its fields on every keystroke elsewhere in the form, instead of
  the whole editor re-walking every field regardless of which panel is open.
- A Jinja push to `alert_when`/`min_value`/`max_value`/`watermark` now only
  recomputes the part of the render pipeline it can actually affect (the bar,
  the value label, or the alert's own classes) instead of the full pipeline
  every time.
- `will-change: box-shadow` added to the alert/icon "ping" animations - a ring
  burst that size isn't a compositor-only effect, so this hints the browser to
  isolate the repaint cost up front instead of discovering it on the first
  animated frame.
- **The single-file `entity-progress-card.js` monolith is gone.** The card is
  now developed as a proper module tree under `src/` (`utils`/`card`/`editor`)
  and assembled by `scripts/build.js` (esbuild bundle + CSS-in-JS minification)
  into the same shipped output — no behavior change intended, card/badge/feature
  registration and the console banner are unchanged. Two build modes:
  `build:test` (dev mode, as committed) and `build:prod` (forces dev/debug flags
  off regardless of source state — see `npm run check:release-flags` and
  `scripts/lib/release-flags.js`).
- **HACS distribution changed accordingly**: `hacs.json` no longer declares
  `content_in_root` — there's nothing to serve at the repo root anymore. Tagged
  installs are unaffected (already served from the release asset `release.yaml`
  uploads); this only removes the now-nonexistent default-branch-tracking
  fallback. Same pattern other HACS plugins use (e.g. Mushroom: `src/` +
  release-only, no root file).
- **Class documentation standardized** across all of `src/` to plain JSDoc:
  dropped the old banner-style headers that just repeated the class name, the
  redundant `@class`/`@description` tags, and decorative emoji prefixes. Several
  docblocks left orphaned by the split (describing a class defined in a
  different file than the one they ended up in) were relocated to the right
  place.
- **Two long-standing ESLint complexity warnings fixed** (`schema.js`'s config
  `postProcess`, `factory.js`'s `theme()` field builder) by extracting each
  independent rule/section into its own small named function — same behavior,
  `eslint` now reports 0 warnings.
- **Linting hardened**: `eqeqeq` (smart — bans `==`/`!=` except the `x == null`
  idiom), `no-console` (only the few deliberate uses allowed), strict blank
  lines between every class member, and `eslint-plugin-import-x`'s `no-cycle`
  (no circular imports today; now guarded going forward as `src/` grows).
- **Prettier now formats the JS source too**, not just Markdown — and a
  pre-commit hook (`husky` + `lint-staged`) auto-formats/lints staged files on
  every commit, so this stays consistent without anyone having to remember to
  run it.
- `docs/contributing.md` clarified: comment guidance now matches the project's
  actual terse-comments convention (was previously telling contributors the
  opposite), and the translations section explicitly separates "new language"
  from "fixing an existing one" with a no-coding- required note for
  translation-only contributors.
- **`src/` is now TypeScript** (22 of 23 files; `utils/translations.js` stays
  plain JS — it's generated data with no logic). Mixed `.ts`/`.js` via
  `tsconfig.json`'s `allowJs` and esbuild's native resolution, no separate
  compile step; `npm run type-check` (`tsc`) is wired into `npm run validate`.
  Every conversion was checked against its pre-conversion behavior — the
  data-heavy files and the runtime view/card classes were verified
  byte-identical or behaviorally identical via bundled A/B comparisons, not just
  "it still builds". A handful of small "phantom brand" types (`Hass`/
  `EntityState` in `utils/hass-provider.ts`; `RawConfig`/`Config`/`FieldDef` in
  the new `utils/types.ts` — `RawConfig` being the as-saved YAML, `Config` the
  post-schema-validated one) catch an argument-order mixup between adjacent
  same-shaped bags at compile time without forcing a full interface onto
  genuinely dynamic runtime shapes - which is exactly what surfaced the
  `theme_mode` bug above (`editor/base.ts` was quietly passing the wrong one of
  the two into a field's initial-value resolver).

---

## What's new (1.6.0-rc2)

### 🐛 Fixes

- **Tile Feature: timer progress bar was frozen.** A running `timer` entity
  doesn't push a new state every second — the standard card already simulated
  that tick locally, the Feature never did. Fixed.  
  ➡️ [Bug]: two issues with the timer feature #95 (@GauthierDumont)
- **Tile Feature: a sibling feature (e.g. a native `fan-speed` control) could
  disappear** after navigating away and back. Root cause: the overlay
  (`top`/`bottom`) row-size correction was computed once and frozen forever,
  silently clamping any later legitimate growth in a sibling feature's own
  space. It's now recomputed live against HA's own value each time.  
  ➡️ [Bug]: `fan-speed` disappearing with `bar_position: bottom` #95 (@Gunth)
- **Tile Feature: `bar_size: small` looked lost** in a fixed-height row.
  Feature's row height no longer scales with `bar_size` (HA's own
  `--feature-height`), and the default is now `xlarge` to match.  
  ➡️ #95 (@GauthierDumont, @Gunth)
- **Template card: `percent` above 100% (or below -100% with `center_zero`)
  rendered with an empty gap on one side** instead of a full bar — a regression
  from the switch to a GPU-friendly transform-based fill. Clamped, same as the
  standard card already was. ➡️ [Bug]: Progress bar renders incorrectly when
  percent exceeds 100% #121 (@Gunth)
- **Timer entities: watermark could cover the whole bar while idle**, or jump
  position when the timer started. An idle timer's placeholder range collapsed
  to `[0, 0.1]` instead of `[0, 100]`; separately, a raw watermark value doesn't
  mean anything stable against a timer's own duration (it changes every run) —
  `auto` now behaves like `percent` for timers, so the position stays put
  regardless of state or run length.
- Fixed a case where `bar_size: xlarge` on a Feature could silently force an
  invalid `bar_position: 'below'` into the config.
- Editor: `bar_size`, `bar_segments` were incorrectly hidden for Badge/Badge
  Template despite being fully supported; `bar_scale` was incorrectly shown for
  Template/Badge Template despite having no effect there (the same "looks
  configurable, silently ignored" trap as `min_value`/`max_value` on a template
  card).
- Editor: the watermark section was entirely missing for Template/Badge
  Template, even though the schema has always supported it identically to the
  standard card.  
  ➡️ [Enhancement]: Support number entities for watermark low/high values #111
  (@Gunth, @GauthierDumont)

### ✨ New

- `alert_when.animation`: `static` / `blink` / `ping`, on top of the existing
  `highlight: border/background`. See [alert_when].  
  ➡️ alert_when Function #120 (@AndyDann)

### 🧹 Under the hood

- Card/Template height in a Sections dashboard now follows HA's own
  `--ha-section-grid-row-height` live instead of a hardcoded copy.
- `getGridOptions()` (the current HA sizing API) implemented natively, alongside
  the legacy `getLayoutOptions()` kept for HA < 2024.11.
- A handful of dead CSS variables and a leftover commented-out code block
  removed.

---

## What's new (1.6.0-rc1)

This update is a major evolution for the Entity Progress Card: deeper Home
Assistant integration, a faster rendering engine, and a brand-new CSS API for
effortless styling. Everything below can be set up from the visual editor.

### ⭐ Highlights

#### 🧩 Put a progress bar inside a Tile card

The card now works as a native **Tile feature**: add it to any Tile card, or
anchor it to the top/bottom edge as a slim overlay. See [Card types].

➡️ [Feature]: Adding the progress bar as a feature in a card #95 (@Gunth)

#### 🖱️ Taps and gestures feel native

Tap, hold and double-tap now use Home Assistant's own gesture system — same
behavior as official cards, on every device.

#### 🎨 Style it from your theme

Friendly `--epb-*` style variables you can set from your theme or via `card_mod`
— no hacks needed. See the [Theme Guide].

#### 🌈 New bar coloring styles

With a theme active, choose how the bar is painted: distinct blocks (`segment`),
a smooth gradient (`rainbow`), or keep the current look (`auto`). See
[bar_color_mode].

### 🧘 Breaking Changes (Don't Panic)

A few options have a new, clearer syntax. **Your dashboards keep working as they
are** — the card understands the old syntax and converts it on the fly. You'll
just see a gentle reminder in the browser console; update your YAML whenever you
feel like it.

- `max_value: <entity id>` / `max_value_attribute` → folded into [max_value]
- `disable_unit` → folded into [hide]
- `additions` → renamed to [bar_stack]

Prefer not to wait? Open the editor and a **Migrate config** button rewrites
your YAML for you. See [Deprecated Options].

### 🚀 New Features

#### 🔋 Battery-style segmented bar

Display the bar as separate blocks — like battery cells or signal bars. See
[bar_segments].

#### 📊 Bar stack: combine several entities in one bar

`bar_stack` (formerly `additions`) combines several entities into one bar, with
three modes, per-entity colors, and `center_zero` support. See [bar_stack].

#### 🌀 Animated icons

8 styles now available (`spin`, `pulse`, `bounce`, `shake`, `ping`, `reveal`,
`washing_machine`, `battery_charging`) — most are active-state only, but
`washing_machine` and `battery_charging` also auto-detect a same-device entity
when `entity` itself doesn't carry the signal (e.g. Tesla Fleet's separate
`sensor.<car>_charging_state`, or a Home Connect/Miele appliance where `entity`
is the progress % and the running state lives on another sensor).
`battery_charging`'s fill sweep also self-adjusts when the shown icon is a
`battery-charging*`/`battery-bluetooth*` MDI variant, so it lines up with that
icon's own glyph instead of assuming a plain `mdi:battery`. See
[icon_animation]. Displaying a real progress percentage for these appliances
(Home Connect, Miele) has its own recipe under [max_value].

#### 🚨 Get alerted at a glance

Have the card call for attention when a value crosses a limit — a pulsing border
or a tinted background, in the color of your choice. See [alert_when].

#### 📉 Dynamic min & max

The bar's range no longer has to be fixed numbers: min and max can each follow
another entity or a template. See [min_value] / [max_value].

#### 🎯 Center the bar on any value

`center_zero` can now center the bar on a nominal value other than 0, and
display the deviation as a percentage. See [center_zero].

➡️ [Feature]: Add a possibility to set a zero value #115 (@aremishevsky)

#### 💧 Simpler watermarks

Set `low`/`high` thresholds directly in the sensor's own unit, or follow a
template like min/max. See [watermark].

#### 📈 Logarithmic bar scale

`bar_scale: log` maps the value to the bar's width on a log scale instead of
linear, for sensors spanning several orders of magnitude. See [bar_scale].

#### 🫥 Hide elements dynamically

`hide` now also accepts a template, so parts of the card can appear and
disappear based on conditions. See [hide].

➡️ [Feature]: Allow dynamically hiding/showing the progress bar #112 (amaurylam)

#### 📐 Better layouts

- Overlay mode (text on the bar) looks much better, especially on vertical
  cards.
- New `background` position: the bar fills the whole card.
- The card automatically matches your theme's corner roundness.

#### 📝 Two-line secondary info

Add `multiline: true` and insert a `<br>` in `custom_info` (or `secondary` on
Template cards) to split it across two lines instead of one — name and progress
bar layout stay untouched. See [multiline].

### 🎨 A friendlier visual editor

Almost every option can now be configured without touching YAML:

- clear mode chips for min/max values (Fixed value / Entity / Template),
- custom color zones (`custom_theme`) — previously YAML-only — now have their
  own row editor, with a chip switch between Preset and Custom theme,
- an Interactions panel that shows what the default action actually is, and
  keeps rarely-used actions out of the way until you need them,
- a more native Home Assistant look & feel throughout.

### 🩺 Something wrong? Ask the card

Run `EPB_DIAG.dump()` in your browser console: it prints everything useful for a
bug report (versions, browser, common installation problems) — and it even
detects on its own whether the card is accidentally installed twice.

### 🧪 Try it: demo dashboard

Import [`docs/demo-dashboard.yaml`][demo-dashboard.yaml] and move the sliders to
see the features live.

### ♿ Accessibility

The card now exposes its progress bar using proper ARIA attributes, while
decorative elements are hidden from assistive technologies. Screen readers can
navigate directly to the card and announce progress values correctly.

### 🌐 New Languages

This release adds eleven new languages: ca, es-419, et, hu, lt, lv, pt-BR, sk,
sl, zh-Hans, and zh-Hant — contributions welcome!

### 🛡️ Fixes

Compatible with Home Assistant 2026.2+. Among the notable fixes:

- Fixed: No more crashes with unusual entities (template sensors without an ID,
  timers restoring after a Home Assistant restart, sensors with odd units,
  timers longer than 24 h…) — the card shows a clear message instead of a red
  error screen.
- Fixed: A tap could sometimes trigger an action twice after navigating between
  views
- Fixed: Badge icon and color no longer flicker during state changes.
- Fixed: A `fan` on a dynamic preset (e.g. `auto`) showed the same grey color as
  a stopped fan — the default color now follows the entity's actual state
  instead of its percentage attribute, which a fan can report as `0` while
  genuinely on.
- Fixed: Trend arrows no longer get stuck on template cards.
- Fixed: Watermarks are now placed correctly in `center_zero` and for
  `number`/`counter` entities.
- Fixed: A timer card with a watermark configured used to freeze entirely (the
  bar never updated); the combination now works.
- Fixed: A timer's watermark could land at the wrong spot, or cover the whole
  bar while the timer was idle. Timer watermarks are now a stable percentage,
  regardless of the entity's state or how long any given run actually lasts.
- Fixed: `center_zero` with no `min_value` set used to leave the negative half
  with no range at all (nothing could ever show there). It now defaults
  `min_value` to `-max_value` automatically.  
  ➡️ [Bug]: wrong watermark positions in center_zero mode #114 (@aremishevsky)
- Fixed: Ripple effect on template cards. ➡️ [Bug]: Ripple effect for hover and
  tap animations doesn't work on the template card. #110 (@WarC0zes)
- Color mappings updated for the built-in themes  
  ➡️ Merge pull request #116 (@vemboy200)
- The card respects your number format setting (e.g. Swiss format).
- Noticeably faster and lighter on dashboards with many cards.
- Text formatting from templates keeps working, but scripts can no longer be
  injected through entity names or media titles (see [Supported HTML]).

Thanks to everyone who reported, tested and contributed! 🙏

---

## 1.5.2

### What's new

A lot has changed under the hood — and on the surface. From a fully
WebAwesome-compatible editor to live watermarks, smoother animations, and
cleaner docs, this release makes the card feel right at home in any Home
Assistant setup.

I would have loved to include more features in this release, but the WebAwesome
migration forced me to prioritize and ship this update sooner than originally
planned.

#### 🧩 WebAwesome Compatibility

Starting with HA 2026.2.x, Home Assistant introduced significant changes as part
of the migration to Webawesome. With 2026.3.x, the select component in the
visual editor is broken — options can no longer be selected. **Cards/badges are
not affected by this Home Assistant update.** The visual editor has been updated
to use the latest Home Assistant UI components, fully compatible with the new
WebAwesome framework introduced in recent HA versions.

What this means for you:

- The editor now looks and feels consistent with the rest of Home Assistant's UI
- Fields respond correctly to your HA theme (light/dark mode, accent colors)
- Full compatibility with both the old and new HA frontend architecture

➡️ [Bug]: Cannot select a theme from the dropdown #109 (@Ascathon)

#### ⚡ Faster Tap Response

Immediate action on single tap ! Previously, every tap was delayed by 300ms to
wait for a potential double tap — even when no double_tap_action was configured.
This caused a noticeable lag when opening more-info or triggering any tap
action. The card now detects at startup whether a double tap action is
configured. If not, tap actions fire immediately with no delay, matching the
responsiveness of native HA cards.

#### ✨ Smoother Interactions

Better click & tap feedback: The card now uses Home Assistant's native ripple
effect for hover and tap animations.

The effect can be disabled with card_mod:

```yaml
card_mod:
  style: |
    ha-ripple {
      display: none;
    }
```

➡️ [Feature]: Make the hover effect configurable to be able to deactivate #102
(@RkcCorian, @WarC0zes)

#### 🎨 Smooth Color Transitions

New `interpolate` option for custom themes: When using a custom_theme, you can
now enable smooth color transitions between steps. Instead of jumping abruptly
from one color to the next, the icon and progress bar will gradually blend from
one color to the other as the value changes.

➡️ [Enhancement]: Smooth color interpolation between custom_theme ranges #96
(@diegocjorge)

#### ✨ New Bar Effects: shimmer_reverse and gradient_reverse

Two new visual effects are now available as companions to the existing `shimmer`
and `gradient` effects.

- `shimmer_reverse` — same shimmering animation as shimmer, but running in the
  opposite direction.
- `gradient_reverse` — same color gradient as gradient, but fading in the
  opposite direction.

These new effects are independent from `bar_orientation` — you can combine them
freely to achieve the exact visual result you want.

#### 💧 Dynamic Watermarks: Compare your entity against another sensor

Watermark values (low and high) can now be set to any HA entity instead of a
fixed number. This means you can, for example, display your indoor temperature
as a progress bar and mark the current outdoor temperature as a reference line —
updated live as conditions change.

```yaml
watermark:
  low: sensor.outside_temperature
  high: sensor.target_temperature
```

Optionally, you can read from a specific attribute:

```yaml
watermark:
  low: sensor.weather_station
  low_attribute: temperature
```

➡️ [Enhancement]: Make watermark accept a dynamically updating value. #62
(@YamanKoudmani)

#### 📏 Progress Bar Max Width (bar_max_width)

Control the width of your horizontal progress bars ! You can now cap that width
to keep bars more compact or visually balanced.

```yaml
type: custom:entity-progress-card
bar_max_width: 120px
```

➡️ Discord @RKT62

#### 🛠️ Other improvements

- Fix text ellipsis overflow

- Refactor bar effect

- Add Watermark and bar effect on vertical layout and style improvements

  ➡️ [Feature]: bar position #80 (@NfxGT)

- Clean space when a text slot is empty, better space management for the badges

  ➡️ [Bug]: Unable to have secondary info and progres bar at the same time in
  Template Badge #97 (@peyn)

  ➡️ [Bug]: Incorrect styling when secondary info hidden from badge #107
  (Ascathon)

- Better police management on overlay layout

  ➡️ [Bug]: When Bar_position is set to Overlay the overlaid text ends up fuzzy.
  #99 (@bengy70)

- Better card background color management to avoid issue with "glass" theme

  ➡️ [Feature]: Make the hover effect configurable to be able to deactivate #102
  (@RkcCorian)

- Better badge lifecycle management

  ➡️ [Bug]: Badge not cleared #103 (@tieskuh)

- Fix Temperature theme

  ➡️ [Bug]: Temperature theme not always applied #105 (@sgofferj)

- Fix `last_updated`/`state_content` informations

  ➡️ [Bug]: last_updated/last_changed is declared unknown in state_content #106
  (MatzeKitt)

- refactor badge styles

#### 🌍 Multilingual support: Easier to contribute

All translations have been moved to dedicated JSON files under
`./translations/`. If you'd like to add a new language or fix an existing
translation, you no longer need to touch any code — just edit or create a simple
JSON file and submit a pull request.

➡️ Want to help translate the card into your language? Check out the
`contributing.md` guide for instructions.

#### 💥 Breaking change

Some users reported fuzzy text in overlay mode caused by theme-related issues
(light/dark). In certain cases, the shadow was not helpful and could actually
degrade readability.

The text shadow now follows the light/dark theme and is **no longer applied by
default**, giving users full control over this visual effect.

To re-enable the text shadow, add the following to your YAML configuration:

```yaml
type: custom:entity-progress-card
...
bar_position: overlay
text_shadow: true
```

#### 📚 Documentation

- update documentation

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.5.1...1.5.2>

---

## 1.5.1

### What's new

This release is a quick patch based on user feedback. Version 1.5.0 brought
major improvements, and thanks to our testers’ hard work, most issues were
caught—but a few minor glitches still slipped through.

- Improved card styling for better integration with built-in Home Assistant
  cards.
- Fixed background, box-shadow, borders, padding, and margins for a cleaner
  look.
- Enhanced support for frameless and marginless cards.
- Prevented text overflow in top, bottom, and overlay sections.
- Minor visual tweaks for smoother display in various layouts.

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.5.0...1.5.1>

---

## 1.5.0

### What's new

**Better, faster, clearer**: new features, enhanced usability, and a full docs
overhaul to make setup and customization effortless.

<img width="494" height="325" alt="image" src="https://github.com/user-attachments/assets/bb528241-11ee-4902-b376-b785880b5223"
/>

#### 🆕 New Feature

- Badge Template: Added  
  ➡️ [Feature]: Entity Progress Badge Template #79 (@Pulpyyyy)
- Progress Bar Positioning  
  New parameter: `bar_position` with the following options:
  - `default`: standard position
  - `top`: at the top of the card
  - `bottom`: at the bottom of the card
  - `overlay`: overlaid on top of the content

  ➡️ [Feature]: Add option to show progress bar along bottom (or top) border of
  card #73 (@Valdorama)  
  ➡️ [Enhancement]: Style for XL bar #76 (@yduke)  
  ➡️ [Feature]: bar position #80 (@NfxGT) (soon!)

- `bar_effect`: added support for `center_zero` (effect: 'radius', 'glass',
  'gradient')
- Single-Line Mode for Overlay Bars  
  New parameter: `bar_single_line` (for overlay mode bars only)

- Trend Indicator New parameter: trend_indicator (boolean) Displays trend icons:
  - mdi:chevron-up-box: upward trend
  - mdi:chevron-down-box: downward trend
  - mdi:equal-box: stable trend Automatically positioned at the top right of the
    card

  ➡️ [Feature]: trend indicator #82

- Enhanced validation system added:
  - YAML is fully analyzed and failback applyed.
  - Many new error messages have been introduced to handle cases such as:
    - Missing properties,
    - Invalid types (string, number, boolean, array, object),
    - Malformed entity IDs,
    - Discontinuous or inconsistent ranges (min > max),
    - Invalid theme, icon, or state contents,
    - Automatic application of default values.
  - deprecated parameters: Warn in JavaScript console when using deprecated
    parameters.

- Multilingual support: Extended and fixed
  - Extended: All new error messages have been translated into over 20
    languages, including now
    - 🇻🇳 Vietnamese (vi)
    - 🇷🇺 Русский (ru)
    - 🇹🇭 Thai (th)
    - 🇮🇩 Indonesian (id)
    - 🇺🇦 Ukrainian (uk)
    - 🇮🇳 Hindi (hi)
    - 🇨🇿 Czech (cs)
    - 🇧🇩 Bengali (bn)
  - Fix Small/Medium/Large translation
- Card Template: Added the `force_circular_background` option in the template  
  ➡️ [Feature]: Add force_circular_background: true in the template card options
  #83
- Editor: Added new `xlarge` size option for the bar.
- Accessibility: respects the “Reduce Motion” setting (iOS/macOS, Android,
  Windows) to limit animations and prevent dizziness, migraines, or
  distractions.

#### 🎨 Style Improvements

##### Major CSS Refactoring

- **Complete CSS reorganization**: Restructured the entire stylesheet with clear
  section headers and improved organization
- **CSS Custom Properties migration**: Converted hardcoded values to CSS custom
  properties for better maintainability and theming
- **Modular approach**: Split CSS into logical sections (Base Card, Main
  Container, Progress Bar, etc.)

##### Enhanced Layout System

- **Flexible container system**: Introduced variables for dynamic layout control
- **Improved vertical/horizontal layouts**: Better separation of concerns
  between orientation-specific styles
- **Responsive design improvements**: Enhanced responsiveness across different
  card types and sizes
- **Enhanced center_zero support**: Improved bar effects (radius, glass,
  gradient) compatibility with center_zero mode
- **Effect rendering**: Better handling of gradient and glass effects for both
  positive and negative progress values

#### Performance

- **Optimized CSS**: More efficient CSS structure with reduced redundancy
- **Better rendering**: Improved layout calculations and rendering performance

#### 🐞 Bug Fixes

- **Fixed** [Bug]: icons not loading in the application #86 (@jarzebski)
- **Fixed** [Bug]: Card shows “Configuration error” when conditionally
  re-displayed via visibility and input_text helper #87
- **Fixed** [Bug]: Icon container not found for _showIcon #88 (@golles)
- **Fixed** duplicate registration error during upgrade: Resolved "Failed to
  execute 'define' on 'CustomElementRegistry': the name has already been used"
  by adding existence check before registration
- **Improved** error handling: Added null safety check to prevent "Cannot read
  properties of null (reading 'addEventListener')" errors

#### 📚 Documentation

- **migrate** `doc/` to `docs/`
- **Improved** Navigation:
  - New simplified table of contents
  - Clearer titles and structure throughout
    - Description + Features → Description & features
    - All card types (Standard, Template, Badge) now live under one section
  - YAML options now shown in smart tables
  - Collapsible sections to keep things clean
- **Added**: 🙏 Credits
- **Added**: Theme documentation - `docs/theme.md`
- **Added**: Full Configuration Reference - `docs/configuration.md`
  - full update with conventions, matrix, description to use it efficiently
- **Added**: Troubleshooting Guide - `docs/troubleshooting.md`
- **Added**: Contributing guide - `docs/contributing.md`
- **Added**: Release Candidate Guide - `docs/rc-testing.md`
- **Added**: Code of Conduct - `docs/code_of_conduct.md`
- Update README.md by @jam3sward in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/84>
- typo fix: optionnal > optional by @blobberbun in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/90>

This docs update dramatically improves usability:

- Easier for newcomers
- More maintainable
- Looks great across all devices

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.12...1.5.0>

---

## 1.4.12

### What's new

This release includes support for Jinja templates in bar_effect, bug fixes
related to the editor, and several internal refinements to prepare the upcoming
1.5 release.

#### 🆕 New Feature

**Jinja support for `bar_effect`** (card, badge and template card)

- You can now use [Jinja2](https://jinja.palletsprojects.com/) templates in the
  `bar_effect` configuration.
- This allows for dynamic visual effects based on entity states or conditions.

**Example:**

```yaml
bar_effect: |-
  {% if states(xxx) | float > 22 %}
    shimmer, gradient
  {% else %}
    gradient
  {% endif %}
```

#### 🐞 Bug Fixes

- A test was incorrectly adapted during the refactor in version 1.4.11, leading
  to a bug in the editor UI where the max_value field was not handled properly.
  This has now been fixed and validated.

#### 🧼 Code Refactoring

- Minor refactors around conditional checks and effect rendering functions.
- Prepare the 1.5 version ^^

#### 📚 Documentation

- Updated README.md to reflect the new Jinja capability for bar_effect, with
  usage examples.
- See: <https://github.com/francois-le-ko4la/lovelace-entity-progress-card>

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.11...1.4.12>

---

## 1.4.11

### What's new

#### 🆕 New Features

- **Zero Marker (`zeroMark`) for `zero_center` mode**  
  Visually marks the center point (zero) on the progress bar.  
  Especially useful for cards configured with `zero_center` layout.
  [[Feature]: Centered Zero Point](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/50)
  (@Rijswijker)

- **Support for `entity_picture` in template cards**  
  Template-based cards can now properly display entity pictures, improving
  customization and context.
  [[Feature]: Add entity picture option](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/77)
  (@WarC0zes)

- **Enhanced Jinja templating support**  
  The Jinja rendering context now includes `entity` automatically.  
  Icon rendering via Jinja is more robust with improved error fallback on first
  load.
  [[Feature]: template card; add entity variable](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/78)
  (@golles)

#### 🎨 UI/UX Improvements

- **CSS refactor using `:is(...)` and cleanup**  
  Simplified and maintainable CSS with better browser compatibility and fewer
  redundant selectors.

- **Unified progress bar sizing**

- **Improved layout behavior**  
  Better alignment and spacing in both vertical and horizontal orientations.  
  Enhanced readability in compact or dynamic configurations.

#### 🐞 Bug Fixes

- Fixed graphical glitches in certain layouts or edge cases.
  [[Bug]: Bar Effect: Radius, doesnt apply to lower corner on small and medium bar size](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/75)
  (@Duncan1106)

- Resolved icon rendering issues with some template-based entities.
  [[Bug]: Icon - Priority of entity icon higher than specified onebug](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/70)
  (@nicknol)

- Removed unused or outdated visibility-related styles.

- Fixed fallback behavior when a Jinja-rendered icon is invalid or missing.

#### 📚 README Updates

- Content Updated

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.10...1.4.11>

---

## 1.4.10

### What's new

This version introduces numerous visual, technical, and functional improvements
for greater display flexibility and enhanced stability.

#### ✅ New Features

- Progress Bar XL Size A new parameter value (`bar_size` = xlarge) for the
  progress bar provides enhanced visual clarity. ➡️ The progress bar can now be
  displayed below the main content, especially in horizontal layout. ➡️ The card
  automatically adjusts its size to fit this new layout seamlessly.
  <img width="363" alt="image" src="https://github.com/user-attachments/assets/093793a6-b480-40cf-8c3f-9ca9bed9e572"
  />

#### 🛠 Improvements

- `center_zero` Enhancement When `center_zero` is enabled, the default
  `min_value` is now `-100`, offering a clearer and more intuitive display.
- Icon Support Improved rendering of entity icons and support for custom images.
  [[Bug]: Icon - Priority of entity icon higher than specified onebug](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/70)
  (@nicknol)
- Data Handling Better compatibility with various data types (string, number,
  etc.) for more robust configuration.
- Design & Responsiveness ➡️ Smoother and more adaptive layouts, especially in
  vertical orientation. ➡️ Refactored for greater flexibility and
  future-proofing.
- Code Optimization Cleaner structure, reusable utilities, and improved
  maintainability.

#### 🐞 Fixes

- Card Height Fixed an issue where the card height didn’t adjust correctly due
  to a CSS typo.
- Badge Resolved visual glitches in the badge editor preview and badge
  rendering.
- WebSocket to restart update process Improved initialization and management for
  enhanced stability.

#### 📚 README Updates

- Content Updated — refreshed documentation on `bar_size` and `min_value`
- Update browser compatibility matrix
  [[Bug]: Chrome WebView 92.0.4515.105 on Android 10 ReferenceError: structuredClone is not defined](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/74)
  (@WarC0zes)

  |                             Platform                             |                                             Browsers                                              |                                                                                             |                                                                                                      |                                                                                                   |                                                                                                |
  | :--------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------: |
  | ![HA](https://avatars.githubusercontent.com/u/13844975?s=64&v=4) | ![Chrome](https://raw.githubusercontent.com/alrra/browser-logos/main/src/chrome/chrome_64x64.png) | ![Edge](https://raw.githubusercontent.com/alrra/browser-logos/main/src/edge/edge_64x64.png) | ![Firefox](https://raw.githubusercontent.com/alrra/browser-logos/main/src/firefox/firefox_64x64.png) | ![Safari](https://raw.githubusercontent.com/alrra/browser-logos/main/src/safari/safari_64x64.png) | ![Opera](https://raw.githubusercontent.com/alrra/browser-logos/main/src/opera/opera_64x64.png) |
  |                        **Home Assistant**                        |                                            **Chrome**                                             |                                          **Edge**                                           |                                             **Firefox**                                              |                                            **Safari**                                             |                                           **Opera**                                            |
  |                            `2024.0+`                             |                                               `98+`                                               |                                            `98+`                                            |                                                `94+`                                                 |                                              `15.4+`                                              |                                             `84+`                                              |

➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.9...1.4.10>

---

## 1.4.9

### What's new

This nightly update brings useful improvements and important fixes to enhance
stability and customization.

#### ✨ Improvements

- height: added. Sets the height (e.g., 120px, 10em, 30%) for the card. Useful
  for ensuring consistent layout in horizontal stacks or grids.

#### 🐞 Bug Fixes

- Fix warning on Chrome: mouse event / passive: true
- [[Bug]: Secondary info cannot be a sensor value](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/71)
  (@vogtmh)
- [[Bug]: disable_unit: true messing up custom theme](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/68)
  (@nicknol)
- [[Enhancement]: Changing the height of the card](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/64)
  (@DaN660)
- [[Bug]: blank dashboard](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/66)[bug](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/66)
  (@Cptkex82, @awlobo, @vogtmh)

Thank you @mooseBringer for your help on discord.

#### 📚 README Updates

- Content Updated — refreshed documentation for better clarity and accuracy.
- Reorganized Structure — improved layout for easier navigation and
  understanding. Update README.md by @Duncan1106 in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/69>

#### 🚀 New Contributors

- @Duncan1106 made their first contribution in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/69>

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)
➡️ **Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.8...1.4.9>

---

## 1.4.8

### What's new

This update brings a cleaner look, smarter layout options, and more control
through new YAML parameters. Small tweaks, big impact—your cards just got more
powerful and more flexible.

#### ✨ Improvements

- Zero-centered progress bars (card/template) Easily display values that move
  around zero—perfect for showing deltas, gains/losses, or directional trends.
  Watermarks have been adjusted to support center_zero mode. 🔧 New YAML option:
  `center_zero` 📄 [Feature]: Centered Zero Point #50 (@Rijswijker)
  <img width="254" alt="Screenshot 2025-06-29 at 01 50 02" src="https://github.com/user-attachments/assets/fce9ca77-8493-4a22-a066-3e695d2b2962"
  />
- Multiple entities support (card) Group several entities into a single card,
  complete with auto-totaling and dynamic gradient coloring to visualize each
  contribution. 🔧 New YAML option: `additions` 📄 [Enhancement]: Visualization
  of Total and Partial Values in Single Bar #61 (@jam3sward)
  <!-- markdownlint-disable-next-line MD013 -->
  <img width="245" alt="Screenshot 2025-06-29 at 01 41 53" src="https://github.com/user-attachments/assets/383f7c2d-7cd7-4198-92a6-c4905b6a76ad" />
- Multiline secondary info (template) Support for line breaks in secondary info
  using `br` tag, letting you display richer, clearer context. 📄 [Enhancement]:
  Multiline Secondary for entity-progress-card-template #60 (@Duncan1106)
  <img width="237" alt="Screenshot 2025-06-29 at 01 39 23" src="https://github.com/user-attachments/assets/6b07ecf9-47eb-4e39-9106-aa89532d6fda"
  />
- Marginless mode (template/card) Remove vertical padding for a more compact
  look. 🔧 New YAML option: `marginless` 📄 [Enhancement]: Changing the height
  of the card #64 (@DaN660)
  <img width="796" alt="Screenshot 2025-06-29 at 01 46 15" src="https://github.com/user-attachments/assets/ee2e8ad7-6fcd-4f6e-93b6-11d09bd3e8a8"
  />

#### 🐞 Bug Fixes

- `unit_spacing`: regression fixed Units are now correctly spaced next to values
  again.
- Custom minimum width (template/card/badge) Set a minimum card width to ensure
  consistent layouts. 🔧 New YAML option: `min_width` 📄 [Bug]: hiding the name
  hides the bar #63 (@dougyip)
  <img width="490" alt="Screenshot 2025-06-29 at 01 43 36" src="https://github.com/user-attachments/assets/4ade5a82-be8e-4096-86ae-39a8ed6947b2"
  />
- 💅 Minor CSS refinements for better alignment in vertical layouts.

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.7...1.4.8>

---

## 1.4.7

### What's new

#### 🌈 New Visual Effects for Progress Bars

##### outer border-radius

Normalized outer border-radius based on component size (small, medium, large).

<img width="765" alt="image" src="https://github.com/user-attachments/assets/28df779d-b77d-434c-87c6-ce7c5381765b"
/>

##### Visual Styles for Progress Fill

You can now customize the look of the progress bar using new visual styles:

- `radius` – rounded corners
- `glass` – frosted glass effect
- `gradient` – soft color gradients
- `shimmer` – animated shimmering

![image](https://github.com/user-attachments/assets/bb77ee07-2ff7-4273-8da2-c09fc8549669)

👉 Enable with the new `bar_effect` option.  
➡️ **Documentation**:
[the bar_effect docs](https://github.com/francois-le-ko4la/lovelace-entity-progress-card?tab=readme-ov-file#bar_effect)

#### 💧 Redesigned Watermarks

New watermark types provide more visual flexibility:

- `blended` (default): A subtle colored overlay that merges with the bar’s
  colors for a more integrated look.
- `area`: A soft transparent shape placed over the bar, without blending into
  the bar's colors.
- `striped`: Diagonal stripes for a patterned effect.
- `triangle`: Triangle shapes as a watermark.
- `round`: Rounded shapes applied as a watermark.
- `line`: Vertical lines pattern (like a hatch effect).

👉 Cleaner and more dynamic rendering.

<img width="517" alt="image" src="https://github.com/user-attachments/assets/95eb30fd-cd8a-4779-ac0b-3b7e80dfcb64"
/>

👉 Request:

- #57 Watermark: opacity (@WaterInTheLake)
- #58 Watermark: line width (@WaterInTheLake)

➡️ **Documentation**:
[the watermark docs](https://github.com/francois-le-ko4la/lovelace-entity-progress-card?tab=readme-ov-file#watermark-)

#### 🧩 Technical Improvements

##### 🏗 Full Refactor

- Modular rewrite for both cards and badges
- New config system with automatic validation

##### ⚙️ Better Maintainability

- Reduced code duplication
- Dynamic CSS class handling for flexibility
- Foundation laid for future features

#### 🔧 Migration Notes

No changes required to existing configurations.

To use new effects, add this to your card config:

```yaml
type: 'custom:entity-progress-card'
entity: sensor.battery_level
bar_effect:
  - shimmer
  - radius
```

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.6...1.4.7>

---

## 1.4.6

### What's new

#### 🎨 Editor Improvements

- Cleaned the editor logic with proper separation of **rendering methods**.
- Improved **accordion sections** animation
- Improved behavior of **toggle switches** and dynamic `hide` logic in the
  config editor.

#### 🏷️ Badge Component

- Standardized dimensions (width/height),
- Improved icon and text alignment,
- Better visual consistency in compact layouts.

#### 🐞 Bug Fixes

- #56 Text on Badge is nearly unreadable (@sphings79)
- Resolved potential **duplicate event listener** issues in the editor.

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.5...1.4.6>

---

## 1.4.5

### What's new

#### 🚀 Improvements

##### 🎨 `entity-progress-card`

If the entity has an entity_picture attribute then a picture is shown, instead
of an icon.

- #55 Allow image instead of icon (@netsoft-ruidias)

##### 🎨 `entity-progress-card` & `template`

`reverse_secondary_info_row`: added. Reverses the order of the progress bar and
the secondary info when using a horizontal layout.

- #52 add options to display values on right side and adjust font size
  (@jamesvert)

##### 📖 Extended support for frameless

- Enhanced documentation now details compatibility with various card types
  (entities, vertical-stack, etc.).
- Clearer guidance on when this option needs to be explicitly set.

##### ⚙️ CSS Optimizations

- Improved vertical layout handling:
  - Adjustments to margins, heights, and alignments.
  - Centered and responsive display.
- Renaming from formats like hide_icon → hide-icon for better consistency.
- Refactoring of CSS variables (--epb-*) for improved clarity and customization.
- manage all ellipsis with the same methodology

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.4...1.4.5>

---

## 1.4.4

### What's new

#### 🚀 Improvements

🎨 Enhanced Frameless Mode Integration:

- Better compatibility with `entities` and `vertical-stack-in-card` cards when
  using frameless mode.
- Automatic detection with `entities` card and aligned look & feel
- Shadow has been removed to avoid glitch [Feature]: Add entity_row option -
  frameless #45

🎨 Major CSS Optimizations

- Complete CSS reorganization
- Enhanced entity support
- Better orientation handling
- Optimized transitions
- Improved accessibility

✏️ Editor Improvements

- Redesigned user interface 💫 with a more modern design
- Centralized CSS variables 🎛️ for easier maintenance
- Bug fixes 🐛 (typo align-item → align-items)
- Better organization 📁 of accordion styles

⚡Performance Optimizations

- Advanced throttling system 🚦 to limit frequent updates
- Enhanced resource management 🔧 with optimized ResourceManager
- Reduced unnecessary re-renders 🎯 through better change tracking

🔄 CI/CD Configuration

- Added GitHub workflow 🔄 for automatic stale issue management
- Automatic closure after 15 days of inactivity with reopening capability ⏰

🐞 Bug Fixes

- [Bug #53] Fixed an issue where custom theme icons were not displaying
  correctly.
- Improved Jinja processing 🔧 for templates During the copy-paste operation,
  the embedded template card displayed the Jinja syntax rather than the rendered
  output.
- Better validation ✅ of configuration fields
- Fixed demo mode handling 🎮

✅ Take away

- Enhanced user experience 😊 in the editor
- Better compatibility 🤝 with different Home Assistant card
- Improved performance 🚀 through throttling and optimized resource management
- Easier maintenance 🔧 with clearer CSS structure

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.3...1.4.4>

---

## 1.4.3

### What's new

This update brings you more control and clarity under the hood:

- Updated internal code documentation for better clarity and maintainability.
- Changed logging strategy in development mode for enhanced debugging.

🧪 Feature Enhancements

- Performance improvements: finer tracking of state changes before triggering
  updates. Added a ChangeTracker class to detect and handle changes in the hass
  state efficiently.
- Reworked theme and color management with a cleaner, more dynamic ThemeManager.
  Vertical layout icons with hidden icons now support a single-line display.
  This new feature may cause automatic resizing if your layout is not fixed and
  you intend to maintain two or more rows without icons. **Don't panic!** You
  can adjust your grid setup to your requirements in the card editor. request:
  @Lemonadel
  [#47](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/47)

🎨 UI/UX Improvements

- Added structured comments, emoji tags (🛠️, 📦, ✅), and well-documented class
  sections (// === SECTION ===) to improve readability.
- Improved the configuration editor (EntityProgressCardEditor) with:
  - Better event handling
  - Clear mapping of editor fields
  - Automatic updates and validation
- Introduced demo mode for templates (EntityProgressTemplate), simulating entity
  values for preview.

🔄 CI/CD Configuration

- Updated the release.yaml workflow to:
  - Automatically clean up .js files from logger/debug-related patterns.
  - Enforce code style (e.g., removing trailing spaces).

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.2...1.4.3>

---

## 1.4.2

### What's new

Transform your dashboard experience with the latest Entity Progress Card – where
beautiful design meets powerful functionality, giving you the tools to create
interfaces that truly reflect your vision.

### 🎯 New "Badge" Mode

A more compact version of the card is now available: perfect for badge-style
views (e.g., in previews or condensed dashboards). It displays key information
in a smaller, cleaner format.

- request: @peyn
  [#43](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/43)
- Documentation:
  [the entity-progress-badge docs](https://github.com/francois-le-ko4la/lovelace-entity-progress-card?tab=readme-ov-file#entity-progress-badge)

### 🖼 "Frameless" Option

- `frameless`: added You can now enable a frameless mode without borders and
  background (frameless) for even smoother integration into your existing card.
  - request: @davidlb
    [#45](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/45)
  - Documentation:
    [the frameless docs](https://github.com/francois-le-ko4la/lovelace-entity-progress-card?tab=readme-ov-file#frameless-)

### 🎨 Extended Color Customization

Custom themes can now handle separately: added

- icon color (icon_color)
- progress bar color (bar_color)
- background color (color)
  - request: @LeCreepyboy
    [#49](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/49)
  - Documentation:
    [the custom_theme docs](https://github.com/francois-le-ko4la/lovelace-entity-progress-card?tab=readme-ov-file#custom_theme-)

💅 Visual Improvements

- Better color management with transparency support
- Icon is now better positioned and more visible
- Shrink card if icon is hidden and layout is vertical
  - request: @Lemonadel
    [#47](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/47)

⚙️ Performance and Reliability

- Faster and smoother rendering thanks to optimized DOM management
- Better compatibility with Home Assistant dynamic updates
- Improved error handling (standard error + network)
  - bug: @mooseBringer
    [#48](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/48)

To enjoy all these new features, remember to clear your browser cache if
necessary after the update. Need help or a configuration example? Check out the
updated documentation or ask questions!

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.1...1.4.2>

---

## 1.4.1

### What's New

We're excited to roll out a new update for the Entity Progress Card Template,
continuing our mission to make your dashboards more flexible, expressive, and
visually refined.

#### 🌈 Improvements

This release brings several key enhancements:

- Improved display in the card gallery Your card now integrates more smoothly
  into the card selector interface, with a cleaner, more informative preview.
- New standard parameters support We’ve introduced additional layout and style
  customization options to better fit your UI needs:

  | Variable        | Description                                               |
  | --------------- | --------------------------------------------------------- |
  | bar_orientation | Define the direction of the progress bar (e.g., ltr, rtl) |
  | bar_size        | Customize the size or thickness of the progress bar       |
  | layout          | Adjust the overall layout (e.g., horizontal, vertical)    |

Stay inspired, and keep building ✨

➡️ **Documentation**:
[entity-progress-card GitHub repo](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.4.0...1.4.1>

---

## 1.4.0

### What's new

🆕 New Card: Entity Progress Card Template

We’re excited to introduce a powerful new addition to our card library: the
Entity Progress Card Template.

This card is designed to handle more advanced use cases that aren't fully
supported by the base card. It avoids the need for custom helpers by allowing
you to implement your desired mathematical modeling directly through templating.

🧠 Why Use This Card?

This card is ideal for situations where:

- You want to show calculated progress (e.g., level, usage, battery life)
- You need to apply dynamic logic or math modeling directly in the card
- The base card doesn't offer the required level of customization

➡️ **Documentation**:
[the entity-progress-card-template docs](https://github.com/francois-le-ko4la/lovelace-entity-progress-card?tab=readme-ov-file#entity-progress-card-template)  
➡️
**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.14...1.4.0>

---

## 1.3.14

### What's new

Small improvements to prepare the future.

- Code optimizations across the application.
- Fixed a side effect introduced by a previous optimization that affected select
  fields.
- Preparation for version 1.4 to support upcoming changes.

---

## 1.3.13

### What's new

Some users have reported issues with toggle components not behaving as expected
in certain cases.

🔧 update to enhance the stability and reliability of toggle functionality
across the interface. 🔧 reduce DOM update during YAML edit

This improvement addresses inconsistencies and ensures a smoother, more
predictable user experience.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.12...1.3.13>

---

## 1.3.12

### What's new

**`min_value` Strikes Back**

Turns out, `min_value` went undercover due to a sneaky little typo. It almost
got away with it too—until we caught it red-handed in the middle of a bug
report.

Apologies to anyone who tried to set a minimum value and got a maximum headache
instead.

---

## 1.3.11

### What's new

🛠️ Bug Fix

- Default Icon Handling: Fixed an issue where, in certain cases, the displayed
  icon no longer matched the entity when its state changed.
- Default name Handling
- Minification

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.10...1.3.11>

---

## 1.3.10

### What's new – _Clicks Under Control_

This patch release fixes the click chaos introduced in 1.3.8. Turns out, one
misbehaving variable caused a few taps to go on strike.

#### 🐛 What was broken in 1.3.8/1.3.9

- `icon hold` didn’t hold up
- `icon double tap` double-failed
- regular `double tap` got confused

All thanks to a variable that thought it was smarter than it really was.

#### 🔧 What’s fixed

- Corrected the logic to properly fallback to the card-level action when icon
  actions are set to `none` or not defined.

#### 🕵️‍♂️ Special thanks

Big thanks to **@Duncan1106** for catching the
[issue](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/40)
before it spiraled further.  
My tests clearly need a caffeine upgrade. ☕

Back to clicking with confidence!

---

## 1.3.9

### What's new

**Crafted, tested, tuned, and rethought...**

#### 🔢 Improved Attribute Handling

Better support for attributes containing numeric values, including strings that
represent value.

#### 🛠️ Accordion (Editor) – Smoother Animation

Refined animation behavior with adjusted speed and removal of visual glitches.

#### 📚 Documentation Update

Updated final card for the advanced guide: “Cracking a Complex Case with a
Simple Helper.”

#### ⚙️ General Optimization

Code cleanup and performance improvements.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.8...1.3.9>

---

## 1.3.8

### What's new

Bringing clarity, consistency, and control — this update refines the experience
from card display to editor behavior, introduces smarter defaults, and empowers
developers with targeted debugging tools. Let’s dive into what’s new.

#### 🚀 Features & Improvements

- 🗺️ Card
  - Ellipsis: fixed only one ellipsis is now displayed in the information
    section.
  - Font / Font Size: uses global variables to ensure consistent styling across
    the interface.
- 🛠️ Editor
  - GUI Update from YAML: fixed deletions made in YAML are now correctly
    reflected when switching to the graphical editor.
  - Attribute Selection: disabled for Counter, Number, Timer, and Duration
    entities.
  - YAML to entity-progress-card Conversion: fixed no more errors, and the
    graphical editor is correctly generated.
  - Accordion: improved more natural opening behavior.
- 🔢 Number: added added support for number value.
- 📈 max_value: Improved now properly supports Counter, Number, and Duration
  entities.
- 🎯 xyz_action: defaults added
  - tap_action: `more-info`
  - hold_action: `none`
  - double_tap_action: `none`
  - icon_tap_action:
    - `toggle` if the entity is a `light`, `switch`, `fan`, `input_boolean`, or
      `media_player`
    - `none` otherwise
  - icon_hold_action: `none`
  - icon_double_tap_action: `none`

#### 📚 Documentation

- Added new section: "Percentage Calculation"
- Added advanced example: Don't Let It Expire!
- Added new section: "Token Color"
- Simplified option descriptions
- Standardized typing using Home Assistant conventions
- Replaced color definitions with token color
- Minor cosmetic adjustments

#### ⚙️ Optimization

- More robust handling of default values
- More reliable editor updates
- Debug mode: can be selectively enabled for card, editor, or resource manager

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.7...1.3.8>

---

## 1.3.7

### What's new

This release focuses on improving visual consistency, usability, and
performance, with better icon support, refined animations, enhanced
configuration handling, and updated documentation.

#### 🚀 Features & Improvements

- Entity Icon Handling
  - Improved icon retrieval: certain MDI icons previously not displayed
    correctly are now fully supported when defined in Home Assistant.
  - Enhanced clickable area: better interaction zone around the icon.

- decimal Handling Anticipates formatting needs without requiring manual
  configuration.

- Editor: Accordion Animation Refined animation for a smoother and more natural
  transition.

- Editor: Select Fields  
  Fixed display and behavior of select fields in the card editor.

#### ⚙️ Optimization

- Simplified internal icon handling logic.
- Improved code syntax for better readability and maintainability.
- Removed unused variables.
- Optimized conditional checks for performance.

#### 📚 Documentation

- Updated content to reflect recent changes and improvements.
- Refreshed screenshots to match the latest UI and features.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.6...1.3.7>

---

## 1.3.6

### What's new

We’ve added a new configuration option: unit_spacing, allowing you to control
the presence of a space between numeric values and their units (e.g., %, °C, €,
etc.).

This enhancement gives users more flexibility and control over how numeric units
are formatted — whether you want to follow locale standards or override them
explicitly.

```yaml
unit_spacing: 'auto' | 'space' | 'no-space'
```

- `auto` (default) — Automatically applies the correct spacing based on the
  user’s locale (e.g., 80 % in French, 80% in English-US).
- `space` — Always adds a space between number and unit (e.g., 80 %), regardless
  of locale.
- `no-space` — Always removes the space (e.g., 80%), even if the locale normally
  includes it.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.5...1.3.6>

---

## 1.3.5

### What's new

**🌱 A Fresh Breath for a Growing Card**

As this card continues to evolve and gain more features, it became clear that a
bit of housekeeping was long overdue. With every added function, keeping the
codebase clean, efficient, and aligned with Home Assistant standards is
essential—not just for performance, but for maintainability and user experience.
This release is a step in that direction.

#### 🧾 Improved Unit Formatting

The separator between the value and its unit now uses a standard space instead
of a non-breaking space, aligning the display behavior with Home Assistant’s
native cards for a more consistent look.

#### 🧩 Refined Accordion Effect

The accordion animation and behavior have been optimized for a smoother, more
polished interaction experience.

#### 🧹 Code Quality Boost (ESLint + DeepSource)

- Function Splitting & Performance Optimization A function that had grown too
  complex over time was split into smaller, more manageable parts. This
  structural change not only improves current performance but also lays a safer
  foundation for future releases.
- Significant code clean-up and optimization have been carried out. To maintain
  a high-quality codebase, we use ESLint locally during development and we've
  integrated DeepSource for static analysis. DeepSource now performs an
  additional validation step upon each commit, helping prevent bugs before any
  release process begins.

---

## 1.3.4

### What's new

This release focuses on performance refinement and intelligent memory
management, making your interface lighter, faster, and more responsive. With an
internal resource manager now steering the card's behavior, we aim to
future-proof its evolution while keeping it lean.

#### 🚀 Improvements

- Memory Optimization – Enhanced The progressive addition of new concepts now
  requires a dedicated internal resource manager. This change significantly
  optimizes how resources are handled, resulting in better performance and lower
  memory usage.

- Icon Detection – Smarter Automatic icon selection has been improved for
  several device classes: `curtain`, `blind`, `garage`, `gate`, `shutter`,
  `window`, `door`, `shade`, and `damper`. These now visually reflect their
  real-world state with greater accuracy.

#### 🐞 Bug Fixes

- Precision Regression – Fixed Addressed a regression that affected the accuracy
  of displayed values.

- Color Handling – Resolved Fixed a bug causing incorrect color rendering in
  certain states.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.3...1.3.4>

---

## 1.3.3

### What's new ?

**A smarter, more human, and more intuitive card.**

This version marks a major step toward a card that’s easier to configure, more
aligned with Home Assistant standards, and richer in features. We worked to make
it "speak your language" — less manual setup, more intelligence by default, and
an ever-stronger attention to detail.

Thank you all for your feedback and support! 🚀

#### 🔥 New Features

- `state_content`: Added
  - Allows you to add Home Assistant attributes before the main value directly
    through a simple YAML description.
  - Complements the `custom_info` field by offering a quick, native method.

- Duration: Added
  - Displays durations in a human-readable format, e.g., 3h 4min instead of
    11,040s. (@mill1000
    [feature request #33](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/33))

- Unit Typography : Fixed
  - Automatically adds the correct typographic space between the value and unit
    (5 s instead of 5s).
  - Respects local conventions according to Home Assistant's language settings.
    If you notice any issues, please let us know via Discord or GitHub!

#### 🔄 Improvements

- Hide
  - Added the ability to hide both the value and the unit when `state_content`
    or `custom_info` is enough.
  - Enables customized displays without redundancy.
- Timer
  - Default behavior updated to avoid manual configuration:
    - Reverse countdown (`reverse` = true) is now the default to match the
      "Tile" style.
    - Progress bar orientation is now RTL (right-to-left) by default.
- Unit
  - Unit detection improved:
    - Counter: `unit` disabled by default to avoid unnecessary clutter.
    - Duration: support for timer and flexTimer. (@mill1000
      [feature request #33](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/33))
    - Timer: now displays by default in flexTimer, with an inactive state
      instead of showing 0 s.
- Error Messages
  - Lighter DOM by default for better performance.
  - Home Assistant color codes are now used for visual consistency.

#### 📚 Documentation

- Added all the new parameters (state_content, etc.).
- New advanced guide: "Washing Machine example" (@erikgeurts) to show how to use
  it with multiple entities.
- Clarified unit management between automatic and manual modes.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.2...1.3.3>

---

## 1.3.2

### What's new

_“Details matter. It’s not just what it looks like and feels like. Design is how
it works.” – Steve Jobs_

This release focuses on giving you more **control** over the look of your card
and **flexibility** in how your data is presented — all while keeping the card
clean and intuitive.

#### 🎨 Color Parameter Support

You can now customize the bar's background color using **theme-aware color
variables**:

- `--epb-progress-bar-background-color`

This allows for:

- Deeper theme integration
- Better readability with custom Theme
- More consistent appearance across your dashboard

#### 🏷️ `name_option` Parameter

A new `name_option` parameter is introduced to control how the **entity name**
is rendered. It’s ideal for:

- Appending dynamic context via Jinja
- Displaying a more descriptive label

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.1...1.3.2>

---

## 1.3.1

### What's new

**Small details make great experiences.**

The badge option has been split into two distinct and more flexible parameters:

- `badge_icon` – Defines the icon to display (e.g. mdi:battery), supports Jinja
  templating.
- `badge_color` – Controls the background and icon color, also supports Jinja
  and CSS color values.

This change brings the configuration closer to the standard used by cards like
Mushroom Template, ensuring more consistency and customization freedom.

✅ You can now:

- Dynamically adjust the icon based on entity state
- Define custom background/icon colors for better visual feedback

_Example:_

```yaml
badge_icon: >-
  {% if is_state('binary_sensor.piglet_charging','on') %}
    mdi:battery-charging
  {% endif %}
badge_color: >-
  {% if is_state('binary_sensor.piglet_charging','on') %}
    green
  {% else %}
    gray
  {% endif %}
```

(@erikgeurts
[feature request #26](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/26))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.3.0...1.3.1>

---

## 1.3.0

### What's new

**Express More, With Less Effort !**

As this card continues to evolve, the mission remains the same: simplicity
first, flexibility when you need it. With version 1.3.0 and beyond, we’ve opened
the door to greater expressiveness—without sacrificing ease of use.

🚀 This release introduces new capabilities designed to offer more control and
customization right where you need it most: the visual layer.

✨ Say hello to:

- `disable_low` and `disable_high` for watermarks (@erikgeurts
  [feature request #31](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/31))
- The `custom_info` option for dynamic inline text (@pterisaur
  [feature request #25](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/25))
- The `badge` option for icon overlays driven by real-time state (@erikgeurts
  [feature request #26](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/26))

These new options empower you to present context-sensitive data beautifully and
meaningfully, while keeping your card configuration clean.

🙏 Big shoutout to everyone dropping feature requests and steady feedback on
github/discord — you're the real MVPs making this card smarter, slicker, and
better every version! 💪✨ Special thanks to: @meoller, @mill1000, @Ascathon,
@harmonie-durrant, @nortuzar, @Jezza34000, @hanfreakingsolo, @Duncan1106,
@pterisaur, @ond000, @meirlo, @afkdk, @c4weddell, @saya6k, @erikgeurts,
@FrankJaco, @ripvega, @poiromaniax 🙌

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.8...1.3.0>

---

## 1.2.8

### What's new ?

#### 🚀 Features & Improvements

- 🎨 Improved color blending for watermark overlays (@erikgeurts
  [feature request #28](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/28))
  Enhanced visual mix between the progress bar and watermark zones for better
  clarity and aesthetics.
- 🧩 Added "simple line" style for watermark (@erikgeurts
  [feature request #28](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/28))
  New visual option to display threshold zones using clean vertical lines.

#### 🐛 Bug Fixes

- 🔧 Fixed attribute handling logic (@hanfreakingsolo
  [issue #30](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/30))
  Corrected an issue where non-numeric attributes could interfere with rendering
  or calculations.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.7...1.2.8>

---

## 1.2.7

### What's new ?

#### Watermark

The `entity-progress-card` just got **smarter** with a new update to the
`watermark` feature! 🎉

You can now define `low` and `high` watermark thresholds using either:

- ✅ **Absolute values** (e.g., 3.7 for volts)
- ✅ **Percentages** (e.g., 20%)

Thanks to automatic **unit detection**, the card intelligently interprets your
thresholds depending on the entity’s native unit.

- If the entity unit is V or °C, absolute values like 3.7 will be interpreted
  directly.
- If you use a %, it’ll be treated as a percentage of 0–100.

This makes the card way more flexible:

- 🔋 For battery sensors, use percentages (20%, 80%)
- 🌡️ For temperatures or voltages, use real-world values (18°C, 3.7V, etc.)

📦 This update enhances readability and customization while keeping your config
intuitive and powerful.

#### 🧹 Bonus: Cleaner Build for Production

The build process now automatically removes debug calls that aren't used &
needed in production, making the file lighter and cleaner.

Enjoy the boost! 🚀💚

(@erikgeurts
[feature request #28](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/28))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.6...1.2.7>

---

## 1.2.6

### What's changed ?

We're excited to introduce **`watermark` support** in `entity-progress-card`!  
This feature adds visual **threshold indicators** directly into the progress
bar, making it easier to understand when a value is outside of a recommended
range.

#### 🔧 YAML Configuration

```yaml
watermark:
  high: 80
  high_color: red
  low: 10
  low_color: yellow
```

#### 🧩 What it does

- 🎯 Highlights the low zone (e.g., <10%) and high zone (e.g., >80%) directly on
  the bar.
- 🎨 Fully customizable colors for each zone.
- ✨ Brings visual awareness to optimal operating ranges — especially useful for
  batteries, sensors, and more.

#### ✅ Example Use Case

For a battery:

- 🔻 Under 10%: background turns yellow → needs charging!
- 🔺 Over 80%: red overlay → avoid charging further to preserve battery health.

This makes it super clear where the value stands at a glance!

(@afkdk
[feature request #21](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/21))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.5...1.2.6>

---

## 1.2.5

### What's changed ?

Full Support for All User Actions on Cards 🎉

We're excited to announce that in this update, all user actions on cards are now
fully supported! 🥳 Every possible interaction is covered, offering complete
flexibility to customize card behaviors to fit your needs. Here’s a quick
overview of the actions now fully available:

- `tap_action`: 🎯 Defines the action when a user taps the card. Perfect for
  quick interactions!
- `double_tap_action`: 👆 Double tap for a distinct action, allowing for even
  more interaction possibilities.
- `hold_action`: ⏳ Trigger an action when the user holds down on the card. A
  great way to enable long-press functionality.
- `icon_tap_action`: 🌟 Tap the icon on the card to trigger a special action.
  Customization at your fingertips!
- `icon_double_tap_action`: 💥 Double tap the icon to perform a unique action.
  More options, more fun!
- `icon_hold_action`: ✋ Hold the icon to execute an action. For those who like
  to press and hold!

All these actions can now be configured to do awesome things like:

- Displaying more info 📚
- Navigating to different pages 🚀
- Executing custom commands ⚡️ ...

This update boosts the customizability and rich interactions of your cards, so
you can personalize your experience like never before! 🔧🔮

(@Duncan1106
[feature request #27](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/27))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.4...1.2.5>

---

## 1.2.4

### What's changed ?

This patch fixes an issue affecting the icon_tap_action behavior in the previous
version.

🐞 Bug Fix: icon_tap_action Handling (@Duncan1106
[issue #27](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/27))
The previous version only triggered the more-info action, regardless of the
configured icon_tap_action. Despite thorough testing, this bug slipped through
and went unnoticed until now. It has been fully resolved, and custom tap actions
are now handled as expected.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.3...1.2.4>

---

## 1.2.3

### What's changed ?

We’re excited to announce a new release focused on code quality improvements and
enhanced user interaction. This update marks an important step toward
industrializing the package for more efficient distribution and maintenance,
while also improving usability.

#### 🏭 Package Industrialization

- Code Minification: The source code is now minified, resulting in faster load
  times and a more optimized deployment.
- Automatic Code Deployment: The latest code is now automatically published,
  streamlining the release process and reducing the risk of inconsistencies.

#### 🖱️ Mouse Handling Fix

- Improved Mouse Support: Enhanced mouse handling logic to better cover a wider
  range of user interactions and edge cases. (@Duncan1106
  [issue #27](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/27))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.2...1.2.3>

---

## 1.2.2

### What's changed ?

This release brings significant improvements in interaction customization,
visual consistency, and language support. It also aligns with the latest Home
Assistant 2025.3 standards while simplifying configuration for both users and
developers.

#### 🆕 New Interactions

- New interaction options offer more flexibility in how the card responds to
  user input:
  - hold_action – Defines the behavior when the card is long-pressed. (@meirlo
    [feature request #22](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/22))
  - icon_tap_action – Defines the behavior when the icon is tapped. (@meirlo
    [feature request #22](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/22))

#### 🎨 Look & Feel Enhancements

Visual improvements bring the card in line with Home Assistant’s current design
standards:

- 🌈 Default use of Home Assistant color names, making them easier to integrate.
  (@pterisaur
  [feature request #24](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/24))
- 🔵 The circular background behavior now matches HA 2025.3's updated visual
  norms.
- 🌀 force_circular_background – New property that forces a circular icon
  background, helpful to override Home Assistant's automatic behavior.
  (@pterisaur
  [feature request #24](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/24))

#### 🌍 Language Support

Eight new languages have been added to improve accessibility and localization:

- 🇹🇷 Turkish (tr)
- 🇰🇷 Korean (ko)
- 🇸🇦 Arabic (ar)
- 🇨🇳 Chinese (zh)
- 🇯🇵 Japanese (ja)
- 🇬🇷 Greek (el)
- 🇫🇮 Finnish (fi)
- 🇷🇴 Romanian (ro)

#### 📚 Documentation Updates

The documentation has been expanded and improved:

- Includes new properties: hold_action, icon_tap_action, and
  force_circular_background.
- Clear explanations of behavior and configuration options.
- Updated examples and visuals reflecting the new look and features.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.1...1.2.2>

---

## 1.2.1

### What's changed ?

This update introduces several improvements to the card component, enhancing
user interaction, visual design, and integration with Home Assistant's features.
Key improvements include better handling of colors, improved spacing between
components, streamlined code for easier maintenance, and more comprehensive
support for `tap_action` events. Below is a detailed breakdown of the changes.

#### 🎨 Color & Bar Color: _Improved_

- ✅ Added **Reset (✕)** button to revert to the default color.
- ✅ Display of **current color** (live preview).
- ✅ Support for **YAML-defined colors**: displayed when specified.
- ✅ Improved **dropdown placement and size** for a smoother user experience.
  (@erikgeurts
  [issue #20](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/20))

#### 📐 Space Between Components: _Improved_

- ✅ Consistent spacing between all components.
- ➕ Enhanced readability and overall layout.

#### 👆 `tap_action`: _Improved & Complete_

- ✅ **Full Home Assistant action support**:
  - 💡 Proper handling of tap action. (@meirlo
    [feature request #22](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/22))

#### 🧹 Unnecessary descriptions: _Removed_

- ✅ Cleaned up the GUI.
- 🔍 **Improved readability** through clearer and more descriptive labels.

#### 🧹 Code cleanup and improvement

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.2.0...1.2.1>

---

## 1.2.0

### What's changed ?

**Please, read this release note before upgrade...**

#### 🚀 Important Change: `tap_action` Replaces `navigate_to` and `show_more_info`

##### Why ?

This update brings significant improvements (@meirlo
[feature request #22](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/22)),
allowing for:  
✅ **Better scalability** for future enhancements  
✅ **A more natural user experience**, reducing confusion  
✅ **Easier migration** from another card to this one

We have merged the functionalities of `navigate_to` and `show_more_info` into
`tap_action`. As a result, these two options are now **deprecated**,
**disabled**, and **will no longer be maintained** in future updates.

##### 🔄 Impact on Updates

This change requires updating any configuration that currently uses
`navigate_to` or `show_more_info` to instead use `tap_action`.

**Default behaviors remain unchanged**—by default, `tap_action` will still show
the `more_info` dialog.

⚠️ **To ensure a smooth transition**, we recommend updating your configuration
**as soon as possible after upgrading**.  
If you want to keep all features intact, you can add the `tap_action` parameter
**before the upgrade**. You’ll find all the necessary details in the README.

This update required a lot of **time and testing** to make sure you'll enjoy it!
🎉  
If you encounter any issues, feel free to open a request on **GitHub** or join
the **Discord** community for discussions.

---

##### 🎨 Theme Management

We've improved the decision criteria for selecting the appropriate theme
behavior (based on **value** or **percentage**).  
This allows for greater flexibility and better coverage of various use
cases—without requiring complex setup! (@ond000
[feature request #23](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/23))

---

### ❓ FAQ

#### **Q: Why wasn’t this done from the start? / Why make this change now?**

Originally, there were **fewer features to manage**. However, as the card
evolved far beyond my initial expectations, it became clear that a **deeper
overhaul** was needed.  
The complete **revamp of the card editor** now allows for **better functionality
coverage** and **more efficient configuration management**.

#### **Q: What’s the concrete impact if I update?**

The old configuration parameters are now **deprecated** and **no longer usable**
in this version.  
The best solution is to use the **editor** to update your settings easily after
the upgrade or through the YAML editor before the upgrade.

#### **Q: What happens if I don’t update my configuration?**

If your configuration still contains navigate_to or show_more_info, it will no
longer work after this update.

#### **Q: How do I migrate from navigate_to to tap_action?**

If your previous configuration used:

```yaml
navigate_to: /lovelace/view
```

You should replace it with:

```yaml
tap_action:
  action: navigate
  navigation_path: /lovelace/view
```

Check the README for more migration examples!

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.11...1.2.0>

---

## 1.1.11

### What's changed ?

**Enhancements**

- Field Select Sizing We have adjusted the dimensions of select fields to ensure
  they have reasonable sizes on screen. This prevents any clipping or overflow,
  providing a better user experience, especially across various screen
  resolutions.

**Removals**

- Removal of "battery", "cpu", and "memory" themes in the graphical editor The
  "battery", "cpu", and "memory" themes have been removed from the graphical
  editor. This change helps streamline the interface and eliminates redundant
  elements that are no longer used in the current version of the product. if you
  are still using this themes, the card will automatically select the right
  theme to avoid breaking change.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.10...1.1.11>

---

## 1.1.10

### What's changed ?

🔢 Intelligent Number Formatting

Numbers are displayed based on your regional preferences (@erikgeurts
[feature request #20](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/20)),
using:

- Your selected language settings (auto)
- Your specific format (manual selection)
- Or the system-defined format from your Home Assistant user profile
  (system/browser language)

By default, the card uses standard Arabic numerals (0-9) for maximum
compatibility.

This modification ensures that all needs are covered.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.9...1.1.10>

---

## 1.1.9

### What's changed ?

This update improves the way numbers are formatted by taking into account both
the language and number format preferences set in Home Assistant. Previously,
only the language setting was considered, which could lead to inconsistencies in
numerical displays.

Now, the system dynamically applies the correct number format based on the
user's locale settings, ensuring a more accurate and localized experience.
(@erikgeurts
[feature request #20](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/20))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.8...1.1.9>

---

## 1.1.8

### What's changed ?

We enhanced the efficiency of theming by introducing two generic themes that
cover more use cases while simplifying customization. Instead of defining
multiple specific themes (e.g., battery, CPU, memory), we now provide with
1.1.7:

- `optimal_when_low` → Best when values are low (e.g., CPU/memory usage).
- `optimal_when_high` → Best when values are high (e.g., battery charge).

These new parameters allow for a more flexible and scalable way to define
themes, reducing redundancy while improving user control over the look and feel
of the card. (@erikgeurts
[feature request #20](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/20))

📌 Support for Entities Without a Unit is live now !

In addition to these optimizations, we now extend theme compatibility to
entities without a unit of measurement. This means that even entities that do
not report a percentage or specific unit can still benefit from the new
optimal_when_low and optimal_when_high themes, ensuring broader support across
various Home Assistant entities.

✔️ Entities without a unit of measurement (e.g., status indicators, counters).
✔️ Entities where the unit is disabled (giving users more control over their
display).

These improvements make the card more adaptable, efficient, and user-friendly
while maintaining backward compatibility. 🎨🚀 (@erikgeurts
[feature request #20](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/20))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.7...1.1.8>

---

## 1.1.7

### What's changed ?

This update focuses on improving the visual customization of the card by
introducing new theme parameters. These changes are aimed at providing users
with more flexible and generic theme options, making it easier to manage the
appearance of the card across different scenarios. By adding these new theme
options, we aim to simplify the customization process and offer themes that can
cover a broader range of use cases, especially for devices or entities like
battery, CPU, and memory.

#### New Parameters

- **`optimal_when_low`**: A new theme parameter indicating that the optimal
  state occurs when the value is low (e.g., for memory or CPU usage, where lower
  values are better).
- **`optimal_when_high`**: A new theme parameter indicating that the optimal
  state occurs when the value is high (e.g., for battery, where a higher charge
  is better).

These new parameters replace the previous, more specific themes (e.g.,
`battery`, `cpu`, and `memory`), allowing users to define themes with less
redundancy and more flexibility. (@erikgeurts
[feature request #20](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/20))

#### Modifications to the README

- **Introduction of New Parameters**: The README has been updated to reflect the
  introduction of the new `optimal_when_low` and `optimal_when_high` parameters.
  These changes were made to improve the explanation of the theme system and
  highlight the benefits of using these more general parameters.
- **Updated Example Code**: The README now includes updated example code
  demonstrating how to use the new parameters in the configuration. This makes
  it easier for users to see how to implement the new themes in their setups.
- **Icon Handling Clarification**: We clarified that icons are automatically
  retrieved from the entity but can be overridden using the `icon` parameter.
  This allows users to customize the icon based on their preferences, providing
  greater flexibility in the visual presentation.

#### Deprecations

- **`battery`, `cpu`, and `memory` themes**: These themes are now deprecated and
  should no longer be used. While these parameters are still valid, they must be
  replaced by `optimal_when_low` or `optimal_when_high` in future
  implementations.
- **Reason for Deprecation**: The introduction of `optimal_when_low` and
  `optimal_when_high` eliminates the need for multiple, specific theme
  definitions. These new parameters are more versatile and can handle a wider
  range of use cases, simplifying the overall theme system.

---

## 1.1.6

### What's changed ?

As part of ongoing improvements, several key optimizations and fixes have been
implemented to enhance code quality, maintainability, and performance.

- decimal: Improved. Default value for timer is now 0. Because, well… it
  probably should have been from the start! 😆
- Glitch fixes:
  - Standard entity errors (Unknown, Not Found, Unavailable): Handle ellipsis
    for better readability.
  - Parameter errors (max_value, entity required...): Adjust vertical layout
- Code optimization
  - Test optimization to secure the code
  - Strengthened encapsulation to support future evolution
  - Changed tab size from 4 to 2 characters to reduce file size
  - Overall cleanup
- README: Updated.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.5...1.1.6>

---

## 1.1.5

### What's changed ?

This update brings several visual and functional enhancements to optimize the
user experience and streamline management within the editor. The following
changes have been added or improved:

- Cosmetic glitch: Fixed.
  - Updated the documentation link to ensure a consistent appearance (light
    mode).
  - Smoothened accordion animation for better transitions.
  - Improved element layout when one of the elements is hidden.
- New Editor Features:
  - `hide`: Added. This feature allows elements to be hidden within the editor,
    providing more flexibility in content management.
  - `disable_unit`: Added. This option enables the disabling of specific units
    in the editor, offering greater control over the displayed.

<img width="499" alt="Screenshot 2025-03-22 at 17 06 32" src="https://github.com/user-attachments/assets/f4058079-8625-40c0-96c3-1f86616cb3e2"
/>

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.4...1.1.5>

---

## 1.1.4

### What's changed ?

- Auto `attribute`/`max_value_attribute`: Added. The default attribute is now
  automatically selected based on the defined entity.
- Cosmetic glitch: Fixed. Updated the accordion background, color, and border
  radius for a consistent appearance.
- `decimal`: Fixed (regression). When the decimal value was set to 0, it would
  not properly override the default HA value. (@Ascathon
  [issue #7](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/7))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.3...1.1.4>

---

## 1.1.3

### What's changed ?

🌟 New Editing Interface with Integrated Accordions

I have completely redesigned the editing card by introducing an accordion system
to group options more efficiently and intuitively. 💡 Benefits:

- 📌 Closer to "tile" cards: The appearance and organization are now more
  consistent with other "tile" style cards.
- ✅ Easier to use: The interface is clearer, and settings are more accessible.
- 📈 Improved scalability: This new system is designed to facilitate adding new
  options in the future without compromising the user experience.

The code has been entirely rethought and optimized to provide an even more
efficient user experience. 🚀

- `max_value_attribute`: Added - (@saya6k
  [feature request #18](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/18))
- `attribute` list: Fixed
- `null issue`: Fixed - (@c4weddell
  [issue #19](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/19))

![editor](https://github.com/user-attachments/assets/54a2c147-fb28-4150-b9b7-bc051de6b87d)

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.2...1.1.3>

---

## 1.1.2

### What's changed ?

We’re rolling out this update to the error messages on the cards to reflect the
new style. This change brings a cleaner, more consistent look that aligns with
the latest updates in Home Assistant 2025.3. You’ll notice updated error
messages for cases like "unavailable," "not found," and "unknown" now presented
in a more compliant manner.

- Specific message (decimal error...) remains the same.
- “Unavailable”, “Not Found”, and "Unknown" states follow the design policy.

This is just another step in making your experience with this card more polished
and consistent!

![image](https://github.com/user-attachments/assets/485bb518-7fd4-4079-9b4e-509e373ec454)

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.1...1.1.2>

---

## 1.1.1

### What's changed ?

- `decimal`: Fixed. When the decimal value was set to 0, the Editor did not
  update correctly and displayed an empty string (''). Additionally, the decimal
  value was not properly applied to the card.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.1.0...1.1.1>

---

## 1.1.0

### What's changed

🥳 We are finally moving to version **1.1.0** (about time!) since the core
features planned for this card have been developed, and now we're diving into
more advanced features and use cases. It also marks the shift to the new Home
Assistant 2025.3 look & feel, with support for multiple entities: battery,
cover, timer, counter, fan, sensor... basically, if it exists, we probably
support it. 😉

- `Default action`: `more info` now works by default!
- `Shape`: Fixed. Aligned with the shiny new Home Assistant tile policy.
- `Default color` / `default icon`: Improved for `battery`, `cover`, `timer`,
  `counter`, `fan`, `sensor`...
- `Default bar color`: Matches the default icon color, because consistency is
  classy.

The result (entity-progress-card / tile):
<img width="509" alt="image" src="https://github.com/user-attachments/assets/1c2d240e-a2d9-442c-beb7-982dcbe99ebd"
/>

#### FAQ

- **Is there a breaking change?** No, none at all. All functionalities remain
  intact.
- **If I update, will my settings be ignored?** Nope! I’ve put a lot of effort
  into refining the default settings. The look has subtly evolved to be more
  consistent, but everything is still fully customizable through your color/icon
  settings.
- **Great, but if I update, I want my setup to match the example. How can I do
  that?** To match the example, you need to adjust the tap action configuration
  and set it to the default to enable standard shape handling. If you want to
  use the default colors/icons, you’ll need to remove your custom settings,
  allowing the card to decide and then fine-tune based on your needs.
- **I actually prefer having the shape all the time. How can I achieve that?**
  According to the new policy, the shape is meant to indicate interaction. For
  instance, using more_info will ensure the shape is displayed.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.52...1.1.0>

---

## 1.0.52

### What's changed

From the very beginning of this card, one of the core principles was to align as
closely as possible with the look & feel of HA cards. Since the latest HA
version 2025.3, there have been numerous valuable changes. One seemingly minor
change is the way icon shapes are handled: a shape will now be displayed around
the icon if it has a clickable action assigned. To stay aligned with the HA look
& feel while maintaining compatibility with previous versions, this update
handles the following cases:

- If HA < 2025.3 → No changes
- If HA ≥ 2025.3 → The shape will be visible if you define a click behavior
  (`navigate_to`, `show_more_info`).

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.51...1.0.52>

---

## 1.0.51

### What's changed

- bug fix: fix a null value with unavailable entity

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.50...1.0.51>

---

## 1.0.50

### What's Changed

- `disable_unit`: Fixed. (@erikgeurts
  [issue #15](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/15))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.49...1.0.50>

---

## 1.0.49

### What's Changed

- `disable_unit`: Added. (@erikgeurts
  [issue #15](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/15))
  - Disables the display of the unit when set to true. If not defined or set to
    false, the unit will be shown.
- `update documentation`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.48...1.0.49>

---

## 1.0.48

### What's Changed

- `hide`: Added Defines which elements should be hidden in the card. The array
  can contain any of the following values:
  - icon → Hides the entity's icon.
  - name → Hides the entity's name.
  - secondary_info → Hides secondary information related to the entity.
  - progress_bar → Hides the progress bar display.
- `update documentation`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.47...1.0.48>

---

## 1.0.47

### What's Changed

- `Timer support`: Improved.
  ([issue #14](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/14))
  - add `bar_orientation`: Allows the progress bar to be displayed from right to
    left, useful for timers.
- `hover effect`: Added.
  - The background color now changes when the mouse hovers over the card,
    dynamically using the icon's color.
  - This effect applies only if the card has a `navigate_to` or `show_more_info`
    parameter, ensuring a visual cue for interactive elements.
- `documentation update`
- `code cleanup`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.46...1.0.47>

---

## 1.0.46

### What's Changed

- `Timer support`: Improved.
  ([issue #14](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/14))
  - fix timer display
- `icon`: Improved. Better default icon management.
- `documentation update`
- `code cleanup`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.45...1.0.46>

---

## 1.0.45

### What's Changed

- `Timer support`: Improved. (request from @FrankJaco,
  <!-- markdownlint-disable-next-line MD013 -->
  [issue #14](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/14))
  - unit management
  - `%`: show the ratio
  - `s`: show the seconds
  - `timer`: show HH:MM:SS (standard)
  - `flextimer`: same than timer but truncate the display according to the
    current value
- `Documentation update`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.44...1.0.45>

---

## 1.0.44

### What's Changed

- `Timer support`: Improved. (request from @FrankJaco here:
  [issue #14](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/14))
  - `unit`: % or s. (fix ms issue)
  - `Badge` management: Added. Play/Pause icon according to the timer state.
  - `reverse` parameter: Added. reverse parameter to allow a countdown.
- `Documentation update`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.43...1.0.44>

---

## 1.0.43

### What's Changed

- `Timer support`: Added. Manage the timer entity state and animate the bar
  accordingly. (request from @FrankJaco here:
  [issue #14](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/14))
- `CSS`: Improved. Remove hardcoded values using parameters
- `Documentation update`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.42...1.0.43>

---

## 1.0.42

### What's Changed

- `Multi-Language Support`:
  - Added. 🇭🇷 🇵🇱 🇳🇱 🇲🇰 🇵🇹 🇩🇰 🇳🇴 🇸🇪
  - The language selection, previously handled in the server configuration, is
    now managed in the user configuration to support multilingual usage.
- `Card height`: Fixed. Occasionally appears "squashed" with @poiromaniax. (see
  [issue #12](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/12))
- `Code cleanup`:
  - Reorganize parameters for better structure.
  - Remove duplicate or unnecessary code.
  - Refactor class for improved readability and understanding.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.41...1.0.42>

---

## 1.0.41

### What's Changed

- `icon`: Added flexibility. Default icon is also selected with device_class
  _Order of Priority for the Icon:_
  - Theme/Custom Theme: The icon derived from the theme or style applied to the
    item.
  - Icon Parameter: A custom icon specifically defined for the item.
  - Icon Associated with the Entity: The icon directly linked or representative
    of the entity.
  - Icon Associated with the Entity's device_class: temperature, humidity...
  - Default: The icon used by default if no other is specified.
- `badges`: Improved. The badge system has been enhanced for better handling of
  three distinct states:
  - Description:
    1. **Unavailable**:
       - **Badge Color**: Orange
       - **Icon Color**: Grey
       - **Additional Info**: Secondary information displayed.

    2. **Not Found**:
       - **Badge Color**: Red
       - **Icon Color**: Grey
       - **Additional Info**: Secondary information displayed.

    3. **Unknown**:
       - **Badge Color**: None (no badge shown)
       - **Icon Color**: Blue
       - **Additional Info**: Secondary information displayed.
  - Example
    <img width="256" alt="badges" src="https://github.com/user-attachments/assets/ce7b186b-4baa-4d48-9ebe-9b2fc7421b35"
    />

- `Code optimisation`

---

## 1.0.40

### What's Changed

- `icon`: Added flexibility. TY @Jezza34000
  - `icon` defined in custom_theme is now optional _Order of Priority for the
    Icon:_
    - Theme/Custom Theme: The icon derived from the theme or style applied to
      the item.
    - Icon Parameter: A custom icon specifically defined for the item.
    - Icon Associated with the Entity: The icon directly linked or
      representative of the entity.
    - Default: The icon used by default if no other is specified.
- `discord server`: Created. Link in the README

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.39...1.0.40>

---

## 1.0.39

### What's Changed

- `Vertical Layout`: Fixed a minor regression (on 1.0.38) affecting the vertical
  layout styling.
- `Theme Selector`: Improved. Better design for a better experience.
- `CSS Optimization`: Added a dedicated icon class in the CSS (editor) to
  minimize unnecessary DOM modifications and improve styling consistency.
- `Code Cleanup`: Enhanced code readability and maintainability:
  - Reformatted arrays for consistency.
  - Removed unecessary comments
  - Removed last hardcoded values to improve flexibility.
  - Resolved minor syntax issues for cleaner execution.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.38...1.0.39>

---

## 1.0.38

### What's Changed

- `Entity Statuses`: Added handling for `unavailable` and `unknown` statuses.
  - Displays the status text instead of the percentage when the entity is
    unavailable or unknown.
  - Icon is greyed out, and an orange badge with an exclamation mark is shown
    for unavailable entities.

- `Error Message Style`: Fixed
  - Fixed an issue where error messages were difficult to read in themes other
    than dark mode.

- `CSS`: Improved styling by using more dynamic CSS rather than relying on
  JavaScript.

- `Performance`:
  - Offloaded more responsibilities to CSS, reducing unnecessary HTML DOM
    modifications.
  - Optimized stored objects to reduce RAM usage.
  - Added additional checks to determine if HTML updates are needed, improving
    efficiency.

- `Code Cleanup`: Improved code for better readability and maintainability.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.37...1.0.38>

---

## 1.0.37

### What's Changed

- `custom_theme`: Fixed. Under rare (and slightly amusing) circumstances, the
  evaluated value could exceed the theme's defined limits, or your custom
  theme's min/max intervals could have accidentally become incorrect, breaking
  your theme's interval continuity. 😅
  - Validation that `min` < `max`: No more topsy-turvy intervals—each range must
    make logical sense now!
  - Validation of `min`/`max` continuity: Every `max` max should flow seamlessly
    to the next min without any annoying gaps or overlaps.
  - Graceful boundary handling: If the evaluated value falls below the theme's
    defined intervals, we’ll gracefully default to the lowest definition.
    Similarly, values exceeding the theme will align with the highest
    definition.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.36...1.0.37>

---

## 1.0.36

### What's Changed

- Vertical/Horizontal `Layout`: Fixed. Simplified styles and minor bug fixes for
  better consistency.
- Horizontal `Layout`: Fixed. Now more aligned with a tile-based theme.
- `Percentage`: Fixed. Negative percentages previously caused some fun but
  unexpected visual behaviors, which have now been fixed.
- `Performance`: Improved. Optimizations for improved efficiency on bar
  animation.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.35...1.0.36>

---

## 1.0.35

### What's Changed

- `theme`: Added temperature range (temperature theme) to get a beter color
  management between -50°C and 8°C.
- `cleanup`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.34...1.0.35>

---

## 1.0.34

### What's Changed

- `custom_theme`: Added. Anticipating every possible theming need is
  unrealistic. While predefined themes cover common use cases, some scenarios
  require greater flexibility. To accommodate this, I have introduced this
  option for advanced use cases, enabling users to define custom themes tailored
  to their specific requirements.
- `Vertical layout`: Fixed. Fine-tuned to manage the vertical layout using CSS
  mechanisms.
- `JS vs CSS`: Improved. Now handles component visibility (Show/Hide) using CSS,
  reducing JavaScript execution, improving performance, and enhancing
  maintainability by leveraging native browser rendering optimizations.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.33...1.0.34>

---

## 1.0.33

### What's Changed

- Mouse pointer fix: Fixed a bug where the pointer incorrectly indicated that
  the card was clickable regardless of the configuration.
- Error handling: Added an error message when an attribute is incorrect.
- Code and performance improvements:
  - Enabled Shadow DOM for the editor to prevent style conflicts.
  - Improved CSS for better readability and maintainability.
  - Optimized some checks to speed up processing.
  - Removed the last hardcoded values.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.32...1.0.33>

---

## 1.0.32

### What's Changed

- `Theme`: Added CPU/RAM themes. Feature requested in "Consumption theme /
  battery inverse colors" by @nortuzar (see
  [issue #9](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/9))

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.31...1.0.32>

---

## 1.0.31

### What's Changed

- Performance: Avoid DOM updates when values remain unchanged.
- Customization: Added bar_size parameter.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.30...1.0.31>

---

## 1.0.30

### What's Changed

- `Theme`: Added support for `°F` in the `temperature` theme.
- `Unit`: Added automatic unit configuration based on entity attributs.
- `Documentation`: Updated and enhanced.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.29...1.0.30>

---

## 1.0.29

### What's Changed

- `Theme`:
  - Improved Temperature/Humidity themes
  - Added VOC/PM 2.5 themes
- `Documentation`: updated and improved

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.28...1.0.29>

---

## 1.0.28

### What's Changed

- `Language support`: Fixed Italian language 🇬🇧 🇪🇸 🇩🇪 🇮🇹 🇫🇷
- `Theme`: Added Temperature/Humidity theme

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.27...1.0.28>

---

## 1.0.27

### What's Changed

- `Language support`: Added Italian 🇬🇧 🇪🇸 🇩🇪 🇮🇹 🇫🇷
- `Attribute support` : Added attribute support for cover, light, fan, climate,
  humidifier, media_player, vacuum, device_tracker, and weather.
- `Code optimization`: Perform code cleanup to enhance readability, remove
  redundant code, and optimize performance.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.26...1.0.27>

---

## 1.0.26

### What's Changed

- `Editor`:
  - `Language support`: Added translated labels for Theme choices to support
    multiple languages 🇬🇧 🇪🇸 🇩🇪 🇫🇷
  - `Documentation` : Added a direct link to access the documentation.
- `Theme` improvements:
  - Fix the color scheme to match the existing battery theme.
  - When the entity provide a `battery*` icon, we use the device's charging icon
    to display its current charging status. This will provide a more visually
    informative representation of the battery level.
- `Card` Improvements: Adjust the card's corner radius to align with the
  standard Home Assistant card radius for a consistent look and feel.
- `Error Handling`: Implement more robust error handling to catch and manage
  potential errors effectively.
- `Code optimization`: Perform code cleanup to enhance readability, remove
  redundant code, and optimize performance.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.25...1.0.26>

---

## 1.0.25

### What's Changed

- `Language support`: Added translated labels for color choices to support
  multiple languages 🇬🇧 🇪🇸 🇩🇪 🇫🇷
- `Icons for Layout Options`: Added meaningful icons (`mdi-`) for layout choices
  to improve user experience.
- `Code optimization`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.24...1.0.25>

---

## 1.0.24

### What's Changed

- `Fix`: Resolved the issue described in "Card editor does one update and
  nothing else unless opened again" by @harmonie-durrant (see
  [issue #8](https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/8)).
  - Split configuration management to enhance safety and prevent conflicts.
  - Simultaneous update management
- `Code Optimization`: Improved overall code performance and reduced complexity.
- `Debug mode`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.23...1.0.24>

---

## 1.0.23

### What's Changed

- `navigate_to`: fix a security-related issue when using navigate_to with an
  external URL (e.g., <http://example.com/>).

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.22...1.0.23>

---

## 1.0.22

### What's Changed

- `YAML Editor`: Dynamically refresh the visual editor with accurate parameters
  sourced from the YAML editor.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.21...1.0.22>

---

## 1.0.21

### What's Changed

- `Editor`: Reorganized configuration settings for better clarity
- `Editor`: Consolidated all settings within the visual editor, including:
  - Added `min_value`
  - Added `max_value`
  - Added `decimal`
  - Added `unit`
- `README`: Updated to reflect the changes accordingly

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.20...1.0.21>

---

## 1.0.20

### What's Changed

- `navigate_to`: add this parameter to specifie a URL to navigate to when the
  card is clicked.
- `decimal`: ⚠️ default value as been changed. ⚠️
  - Why? The default values for decimal have been carefully chosen to balance
    both functionality and aesthetics, ensuring the card remains visually
    appealing and easy to read in most cases. For percentage-based measurements,
    such as battery levels, the default is set to 0, as it is rarely meaningful
    to know the battery level down to a tenth of a percent (e.g., 82.3% vs.
    82%). This avoids unnecessary precision, keeping the display clean and
    focused. In contrast, for other units like temperatures (°C) or energy
    consumption (kWh), the default is set to 2 to provide more detailed
    information where it might actually be relevant or actionable (e.g., 23.45
    kWh). This distinction ensures that the data displayed aligns with typical
    expectations and practical usage, while allowing users the flexibility to
    customize the precision if their specific use case requires it.
  - Impact? No **real** impact if you use the decimal or HASS precisision
    parameter. The default value can be override with `decimal` parameter to
    change and customize it.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.19...1.0.20>

---

## 1.0.19

### What's Changed

`min_value`: add this parameter to define the minimum value to be used when
calculating the percentage

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.18...1.0.19>

---

## 1.0.18

### What's Changed

`More info`: Added the ability to click on the card to display additional
information. (discussion with @mill1000 & @Ascathon in
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/5>)
`Animation`: Expose the `ha-icon` and `ha-shape` elements to enable proper card
animation.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.17...1.0.18>

---

## 1.0.17

### What's Changed

- `decimal`: fix this parameter to define the number of decimal places to
  display for numerical values. Discussion with @Ascathon in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/7>

Defines the number of decimal places to display for numerical values. The
decimal value will be determined based on the following priority:

- Display Precision from the entity (if defined in Home Assistant).
- decimal setting in the YAML configuration.
- Default Value (if no other value is set).

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.16...1.0.17>

---

## 1.0.16

### What's Changed

- `decimal`: add this parameter to define the number of decimal places to
  display for numerical values. Discussion with @Ascathon in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/7>
- `code cleanup`: rebuild internal check to improve the scalability

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.15...1.0.16>

---

## 1.0.15

### What's Changed

- `CSS`: fix Extra padding around card when placed in section with width of 2 or
  more in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/6>
- `Language support`: translate the layout choice 🇬🇧 🇪🇸 🇩🇪 🇫🇷
- `Theme`: merge the logic btw `Battery` and `Light` and make it scalable
- `code cleanup`
- `repository cleanup`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.14...1.0.15>

---

## 1.0.14

### What's Changed

- `Unavailable status`: Check the current entity/entities status and display an
  unavailability message if the entity/entities is unavailable
- `Bug fix`: Fix the Theme logic to avoid issue with max_value
- `Bug fix`: Fix custom unit by @harmonie-durrant in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/4>
- `README`: Add README images by @harmonie-durrant in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/4>
- `README`: Improve parameter description
- `Code cleanup`

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.13...1.0.14>

---

## 1.0.13

### What's Changed

- `max_value`: use another entity to define dynamically the max_value requested
  in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/3>
- `unit`: we are able to change the default unit - '%' -> 'XYZ' (nice suggestion
  from @harmonie-durrant)
- `error message`: logic improvement
- `README`: Enhance the README by providing a clearer explanation of the
  parameter types and their expected values.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.12...1.0.13>

---

## 1.0.12

### What's Changed

- `Language Support`: Added German 🇩🇪 to the interface.
- `Editor Enhancements`: improved error messages.
- `Optimization`: Improved logic to eliminate unnecessary refresh.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.11...1.0.12>

---

## 1.0.11

### Bug fix

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.10...1.0.11>

---

## 1.0.10

### What's Changed

- Language: take current language information from HA config 🇬🇧 🇪🇸 🇫🇷
- Percentage label: Limit 2 digits digits after the decimal point. TY Hypfer !
- max_value: to manage a stndard value and build a percentage.
- New theme: Add light theme 💡 by @harmonie-durrant in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/2>

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.9...1.0.10>

---

## 1.0.9

### What's Changed

- Automatically adapts to the user's language for error messages and
  descriptions, ensuring a localized experience. 🇬🇧 🇪🇸 🇫🇷
- HACS better support by @harmonie-durrant in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/1>

### New Contributors

- @harmonie-durrant made their first contribution in
  <https://github.com/francois-le-ko4la/lovelace-entity-progress-card/pull/1>

TY!

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.8...1.0.9>

---

## 1.0.8

### What's New and Improved

- `CSS`: Resolved CSS issues for the vertical layout, ensuring better display
  and functionality.
- `Layout size`: Synchronized `getCardSize()` and `getLayoutOptions()` to ensure
  the layout size dynamically adapts to the selected layout for improved
  consistency and accuracy.
- `Enhanced README Documentation`: Added a YAML example demonstrating how to
  configure the vertical layout for easier implementation.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.7...1.0.8>

---

## 1.0.7

### What's New and Improved

- `Added layout Parameter`: Now you can customize the arrangement of elements
  within the card! Choose between a `horizontal` or `vertical` layout to match
  your design preferences and create visually appealing displays. Whether you
  prefer a side-by-side layout or a stacked configuration, the choice is yours.

- `Enhanced README Documentation`: We've expanded the README with practical use
  cases and detailed examples to help you get the most out of the card. Whether
  you're new to Home Assistant or a seasoned user, these additions will guide
  you through configuring and customizing your card effortlessly.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.6...1.0.7>

---

## 1.0.6

### What's New and Improved

- Editor: Enhanced YAML management, automatically removing empty keys.
- Entity (Editor): Use ha-entity-picker for a smoother user experience.
- Theme (Editor): Added a theme selection dropdown.
- Theme: Improved theme management for better flexibility.
- Size: Improved the default card size for better appearance and usability.
- Code Cleanup: Refined code structure and removed redundancies.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.5...1.0.6>

---

## 1.0.5

### What's New and Improved

- Introduced a Battery Theme: Simplifies creating a battery dashboard by
  automatically applying appropriate iconography and colors without requiring
  Jinja2 coding.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.4...1.0.5>

---

## 1.0.4

### What's New and Improved

This version introduces significant changes aimed at improving performance,
error handling, and code readability. Below are the key updates:

- `Centralized DOM References`: Introduced the _elements property to store
  references to DOM elements. This allows for more efficient and organized
  updates to the card's components.
- `Optimized Card Construction`:
  - Added the _isBuilt flag to prevent unnecessary card reconstruction after the
    initial configuration.
  - The card's content is only built once, even during successive updates.
- `Dynamic Element Updates`
  - New _updateDynamicElements method to dynamically update card elements (icon,
    name, progress bar, percentage, etc.) based on the entity state.
  - New _updateElement method to centralize and simplify the logic for updating
    individual elements.
- `Improved Error Handling`: Added a ha-alert component to display user-friendly
  error messages if the specified entity is not found in the configuration.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.3...1.0.4>

---

## 1.0.3

### Improvements and Enhancements

This release introduces significant improvements to the codebase and user
experience:

- `Code`: Cleanup and refactoring
- `Enhanced Editor Interface`: Added a color list to pick a standard color.
  Improved performance with fragment strategy.
- `Browser console`: This module creates an info event to log the card's status,
  providing feedback on its version and README access.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.2...1.0.3>

---

## 1.0.2

### Improvements and Enhancements

This release introduces significant improvements to the codebase and user
experience:

- Code Cleanup: Streamlined the code by removing redundancies and improving
  structure for better maintainability and performance.
- Less Aggressive Rendering: Optimized the rendering process to reduce
  unnecessary refreshes, ensuring smoother performance.
- Enhanced Editor Interface: Updated the editing interface for a more responsive
  and natural user experience, improving usability and efficiency.

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.1...1.0.2>

---

## 1.0.1

- improve the README
- clean the code
- add hacs.json

**Full Changelog**:
<https://github.com/francois-le-ko4la/lovelace-entity-progress-card/compare/1.0.0...1.0.1>

---

## 1.0.0

**Full Changelog**:
<https://github.com/francois-le-ko4la/hass-entity-progress-card/commits/1.0.0>

<!-- Links -->

[Supported HTML]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#supported-html
[Theme Guide]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/theme.md
[Deprecated Options]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/troubleshooting.md#deprecated-options
[graphic-effects-compatibility.html]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/browser-compatibility.md
[bar_stack]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_stack
[Option map]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/option-map.md
[Feature hosts]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#feature-hosts
[RC testing]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/rc-testing.md
[compare-bundles.js]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/scripts/compare-bundles.js
[compare-hass-updates.js]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/scripts/compare-hass-updates.js
[max_value]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#max_value
[multi]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi
[show_value]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-show_value
[bar_position]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_position
[fast_refresh]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#fast_refresh
[demo-dashboard.yaml]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/demo-dashboard.yaml
[demo-dashboard-dev.yaml]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/demo-dashboard-dev.yaml
[demo-dashboard-helpers.yaml]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/demo-dashboard-helpers.yaml
[content_order]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#content_order
[multi-layout]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-layout
[density]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#density
[bar_aligned]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_aligned
[entities]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-entities
[reverse_secondary_info_row]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#reverse_secondary_info_row
[unit]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#unit
[decimal]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#decimal
[hide]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#hide
[Card types]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#standard
[bar_color_mode]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_color_mode
[attribute]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#attribute
[color]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#color
[bar_color]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_color
[kettle recipe]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/cookbook.md#effect-bar-effects
[theme alert]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/theme.md#alert
[theme bar]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/theme.md#progress-bar
[theme icon]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/theme.md#icon
[error handling]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/troubleshooting.md#error-handling
[unavailable entity]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/troubleshooting.md#when-an-entity-or-a-jinja-field-is-unavailable-unknown-or-not-found
[diagnostic]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/troubleshooting.md#run-the-built-in-diagnostic
[theme]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#theme
[badge_icon]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#badge_icon
[bar_segments]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_segments
[bar_effect]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_effect
[bar_ring]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_ring
[bar_single_line]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_single_line
[frameless]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#frameless
[marginless]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#marginless
[bar_size]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_size
[force_circular_background]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#force_circular_background
[height]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#height
[icon_animation]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#icon_animation
[xyz_action]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#xyz_action
[state_content]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#state_content
[alert_when]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#alert_when
[status_label]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#status_label
[min_value]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#min_value
[center_zero]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#center_zero
[watermark]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#watermark
[custom_theme]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#custom_theme
[bar_scale]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_scale
[multiline]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multiline
[bar_max_width]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_max_width
[name_info]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#name_info
[custom_info]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#custom_info
[bar_orientation]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#bar_orientation
[text_shadow]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#text_shadow
[text_effect]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#text_effect
[interpolate]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#interpolate
[unit_spacing]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#unit_spacing
[value_compact]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#value_compact
[unit_position]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#unit_position
[value_sign]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#value_sign
[trend_indicator]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#trend_indicator
[peak_marker]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#peak_marker
[multi-show_value]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#multi-show_value
[card_mod]: https://github.com/thomasloven/lovelace-card-mod
[README.md]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card#-prerequisites
[Discord]: https://discord.gg/tyMQ2SfyNG
[Browser Compatibility]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/browser-compatibility.md
[washing machine recipes]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/cookbook.md#washing-machine-recipes-by-integration
[performance report]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/performance.md
[GitHub issue]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues
[Turning an option off]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/docs/configuration.md#turning-an-option-off
