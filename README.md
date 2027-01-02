<!-- Generated from .github/README.md by `npm run docs:readme`: do not edit. -->
<!-- markdownlint-disable MD013 -->
<picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/epc-logo/epc-icon-black-6f3254.svg">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/epc-logo/epc-icon-black-hdr-b063b4.jpg">
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/epc-logo/epc-icon-dc8ccf.svg">
  <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/epc-logo/epc-icon-hdr-dc49e7.jpg" alt="Entity Progress Card logo" width="120" align="right" />
</picture>
<!-- markdownlint-enable MD013 -->

# Entity Progress Card

[![Home Assistant][ha-badge]][ha-link]
[![Marketplace][marketplace-badge]][marketplace-link]
[![HACS Custom][hacs-badge]][hacs-link]
[![Latest stable release][release-badge]][release-link]
[![Documentation][docs-badge]][docs-link]
[![Discord][discord-badge]][discord-link]

A progress bar card for Home Assistant: a battery, a washing machine cycle or a
tank level, shown as a bar with its color and icon.

<!-- markdownlint-disable MD013 -->
<picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/showcase-still-dark-11d0a0.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/showcase-still-light-f26b07.png">
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/showcase-loop-dark-600b9f.png">
  <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/showcase-loop-light-196ea6.png" alt="A dashboard of Entity Progress Cards: room temperature, fan, light, batteries, energy, printer ink, washing machine and more" width="100%" style="max-width: 1000px;" />
</picture>
<!-- markdownlint-enable MD013 -->

How these cards are made, with their YAML: [Recreate the Showcase].

> Thousands of Home Assistant dashboards run this card, every day: on a
> wall-mounted tablet, a phone, a screen that never turns off. Read at a glance,
> from across the room.
>
> Add an entity and it's done: the right unit, the right icon, the right math,
> no YAML. Want more? The Template variants take a Jinja template in every
> field.
>
> Not another progress bar: the one that disappears, because it simply does what
> it's supposed to.

## 🚀 Features

- **7 variants, one card**: a dashboard card, a compact badge, a Tile Feature,
  or several bars stacked into one; most options carry over between them.
- **Visual editor**: every variant has one, styled like Home Assistant's own. No
  YAML needed to get started.
- **Suggested for you**: in Home Assistant's
  [entity-first card picker](https://developers.home-assistant.io/blog/2026/05/27/custom-card-suggestions/)
  (2026.6+), pick a sensor, light, cover, fan or timer, and the card is offered,
  already filled in.
- **Sensible defaults**: the unit, icon and percentage come from the entity
  itself, before you change anything.
- **Visual effects**: shimmer, glass, water, a boiling bar, rainbow or segmented
  bars, name and value over the bar, your own color zones, and icons that move
  with the entity's state ([`bar_effect`][config-bar_effect],
  [`custom_theme`][config-custom_theme],
  [`icon_animation`][config-icon_animation]). See them in the
  [Cookbook][cookbook-effects].
- **Timers that glide**: the bar of a running timer moves smoothly to its end.
- **Alerts**: past a threshold, the card glows, tints its background or shows a
  status pill ([`alert_when`][config-alert_when]).
- **Reference lines**: a mark at a low or high threshold, from a fixed value,
  another entity or a template ([`watermark`][config-watermark]).
- **History**: an ↑/↓ arrow for the trend, and the lowest, highest and average
  values marked on the bar, from Home Assistant's history
  ([`trend_indicator`][config-trend_indicator],
  [`peak_marker`][config-peak_marker]).
- **Templates**: the Template variants compute the percentage, color, icon and
  text with Jinja, Home Assistant's template language, without a helper sensor.
- **Styling**: every color, spacing and animation is a documented CSS variable,
  to set from your Home Assistant theme or card-mod/UIX ([Theme Guide]).
- **Accessible**: screen readers announce the value, and motion stops when your
  device asks for reduced motion ([details](#accessibility)).
- **42 languages**: the editor and the card's messages follow your Home
  Assistant language ([list](#-language--numbers)).

<a id="installation"></a>

## 📦 Installation

Requires Home Assistant 2024.0 or newer. The Home Assistant app and any recent
browser work; for an older tablet or wall panel, open the table below.

<a id="prerequisites"></a>

<details>
<summary><strong>Browser compatibility (click to expand)</strong></summary>

<!-- markdownlint-disable MD060 -->

| **Support level** | <img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/chrome/chrome_64x64.png" alt="" width="24"><br>**Chrome** | <img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/edge/edge_64x64.png" alt="" width="24"><br>**Edge** | <img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/firefox/firefox_64x64.png" alt="" width="24"><br>**Firefox** | <img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/safari/safari_64x64.png" alt="" width="24"><br>**Safari** | <img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/opera/opera_64x64.png" alt="" width="24"><br>**Opera** |
| ----------------- | :--------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------: |
| **Best effort**   |                                                               `92+`                                                                |                                                              —                                                               |                                                                   —                                                                   |                                                                 —                                                                  |                                                                —                                                                |
| **Supported**     |                                                               `98+`                                                                |                                                            `98+`                                                             |                                                                 `94+`                                                                 |                                                              `15.4+`                                                               |                                                              `84+`                                                              |
| **Full visuals**  |                                                               `125+`                                                               |                                                            `125+`                                                            |                                                                `147+`                                                                 |                                                               `26+`                                                                |                                                             `111+`                                                              |

<!-- markdownlint-enable MD060 -->

- **Best effort**: it works, with simpler visual effects.
- **Supported**: the card is built to be compatible from these versions on; some
  effects are drawn more simply.
- **Full visuals**: everything as designed.

To see how the card looks depending on the browser, see the [Browser
Compatibility guide].

</details>

`entity-progress-card` is available in [HACS](https://hacs.xyz) (Home Assistant
Community Store). Since Home Assistant 2026.11, HACS is built in as the
[Marketplace](https://www.home-assistant.io/integrations/marketplace): the steps
below stay the same, under **Marketplace**.

Use this link to go directly to the repository in HACS or the Marketplace:

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=francois-le-ko4la&repository=lovelace-entity-progress-card&category=plugin)

Or, step by step:

1. Open **HACS** (called **Marketplace** from Home Assistant 2026.11). No HACS
   yet? [Install it first](https://hacs.xyz/docs/use/download/download/).
2. Look up **Entity Progress Card**.
3. Click **Download**, then reload the page (**`CTRL`** + **`F5`** on a
   computer; on a phone or a tablet, close and reopen the app).
4. Add your first card: see [Usage](#-usage).

To go back to an earlier version, install the card again and pick that version:
**⋮** ➡️ **Redownload** ➡️ **Need a different version?** in HACS, **⋮** ➡️
**Install another version** in the Marketplace.

<details>
<summary><strong>Manual Installation (click to expand)</strong></summary>

1. Download these files from the [latest release][release-link] into
   `/config/www/`:
   - `entity-progress-card.js`: the card;
   - `entity-progress-card-editor.js`: the visual editor;
   - `entity-progress-card-<lang>.json`: your language, such as
     `entity-progress-card-fr.json` for French. English needs no file.
2. Go to **Settings** ➡️ **Dashboards**, open the three-dot menu (**`⋮`**) at the
   top right, then **Resources** ➡️ **Add resource**. **Resources** is missing?
   Turn on **Advanced mode** in your user profile.
3. Add the card only, the other files load by themselves:
   - URL: `/local/entity-progress-card.js`
   - Type: `JavaScript Module`
4. Save, then reload the page (**`CTRL`** + **`F5`** on a computer; on a phone or
   a tablet, close and reopen the app).

</details>

## 📝 Usage

Two ways in: pick the entity and let the card fill itself in, or write the YAML.

### From the card picker

Home Assistant 2026.6 or newer. On an older version, go to [In YAML](#in-yaml).

1. Open your dashboard, select **Edit dashboard**, then **Add card**, and search
   for your entity. Example: a battery. Type its name and pick it.

   <!-- markdownlint-disable MD013 -->
   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/card-picker-dark-ac20a4.png">
     <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/card-picker-light-64e882.png" alt="Entity-first card picker" width="764"/>
   </picture>
   <!-- markdownlint-enable MD013 -->

2. Click **Entity Progress Card**, under **Community**: it is already filled in.
   Not in the list? Open the **By card** tab, choose **Entity Progress Card**,
   then pick your entity in the editor.
3. Change what you like in the visual editor: almost every option has its own
   field. [Every drawer, explained][editor guide].

   <details>
   <summary><strong>Show the visual editor (click to expand)</strong></summary>

   <!-- markdownlint-disable MD013 -->
   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/editor-dark-79d5fc.png">
     <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/editor-light-e4d5c0.png" alt="Editor" width="764"/>
   </picture>
   <!-- markdownlint-enable MD013 -->

   </details>

4. Select **Save**: nothing changes on your dashboard before that.

### In YAML

Open your dashboard, select **Edit dashboard**, then **Add card** and
**Manual**. Replace the text in the box with this, with your own entity ID
(**Settings** ➡️ **Devices & services** ➡️ **Entities**), then **Save**. An
entity is one thing Home Assistant knows: a sensor, a light, a timer.

```yaml
type: custom:entity-progress-card
entity: sensor.washing_machine_progress
name: Washing Machine
icon: mdi:washing-machine
```

Time left on an appliance? See [Appliance progress].

Want the bar to turn red when a battery runs low? One more line does it: red
under 10 %, then orange and yellow, green from 30 %.

```yaml
type: custom:entity-progress-card
entity: sensor.phone_battery_level
theme: critical_when_low
```

Your own limits, red under 20 %? Write your zones ([custom theme]):

<!-- markdownlint-disable MD013 -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/theme-custom-example-dark-8a4d09.png">
  <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/main/docs/images/theme-custom-example-light-f7994a.png" alt="Battery cards: red at 15 %, green at 50 %, orange at 90 %" width="625"/>
</picture>
<!-- markdownlint-enable MD013 -->

<details>
<summary><strong>Show YAML (click to expand)</strong></summary>

```yaml
type: custom:entity-progress-card
entity: sensor.phone_battery_level
custom_theme:
  - min: 0
    max: 20
    color: red
  - min: 20
    max: 80
    color: green
  - min: 80
    max: 100
    color: orange
```

</details>

A battery you charge? `theme: battery_adaptive` also warns when it stays near
100 % on the charger. Every theme, with its colors, is in the [Theme Guide].

Colors, bar styles, alerts: most options work across all **7 variants** — Card,
Template Card, Badge, Badge Template, Tile Feature, Multi-Card, Multi-Feature.
The [option map] shows which ones each accepts.

## 📚 Guides

That's enough to get started. Past that, here's where the rest of the depth
lives — pick whichever guide matches what you're trying to do:

| Guide                                                             | What's in it                                                                                                                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🍳&nbsp;[Cookbook][cookbook]                                      | Ready-made recipes (washing machine brands, an SSL countdown, a sun-tracking bar), a screenshot of every visual effect, and each variant's options at a glance |
| 🖱️&nbsp;[Visual&nbsp;editor][editor guide]                        | Every drawer of the form, open, and what each field does                                                                                                       |
| 🎨&nbsp;[Theme&nbsp;Guide][Theme Guide]                           | All 12 built-in themes with their exact value ranges, the full `--epb-*` CSS API, and the DOM reference for card-mod/UIX styling                               |
| 📖&nbsp;[Configuration][FCR]                                      | Every option, every variant — type, default, and a working example                                                                                             |
| 🗺️&nbsp;[Option&nbsp;map][Option map]                             | Which options each of the 7 variants accepts, in one table                                                                                                     |
| 🚨&nbsp;[Troubleshooting][Troubleshooting Guide]                  | What each message means, what to do, and how to replace an old option                                                                                          |
| 🌐&nbsp;[Browser&nbsp;Compatibility][Browser Compatibility guide] | Which browsers are supported, and what an older one draws differently, in pictures                                                                             |
| 🧪&nbsp;[Testing&nbsp;an&nbsp;RC][RC testing]                     | How to try the next version early, and go back                                                                                                                 |

<!-- doc-version -->
These guides describe the latest stable release. Testing a release candidate,
or using an older release? Open the
[repository](https://github.com/francois-le-ko4la/lovelace-entity-progress-card)
on GitHub and pick its tag.
<!-- /doc-version -->

## 💬 They talk about it

Nothing makes us happier than seeing this card in someone else's home. These two
took the time to show it, and to explain it with care. **Thank you!**

- **BeardedTinker** was there early. In
  [More from HACS](https://www.youtube.com/watch?v=td3B5-VwxXQ&t=27s), he walks
  through the card with the curiosity that makes you want to try it yourself
  (February 2025, from 0:27 to 4:13). Thank you for believing in it so soon!
- **Felix Boecker** answers the question every home asks: is the laundry done?
  In [Laundry Progress](https://www.youtube.com/watch?v=renOfCx1FeU), he builds
  a washer and a dryer card step by step, and leaves nobody behind (December
  2025, 7 min). Thank you for making it look so easy!

Made a video, an article or a dashboard you are proud of? Tell us on [Discord]
or in [GitHub Issues]: we would love to see it, and to thank you here.

## 🚨 Errors, Deprecations & Troubleshooting

A message on a card tells you what to check. The rest of your dashboard keeps
working.

- `Unavailable` or `Unknown`: the entity is offline or has no value yet. The
  card is fine: check the device or its integration.
- `Entity not found`: the entity was renamed or removed, or its ID does not
  match any entity.
- `Configuration error`: an option needs fixing. Open the card in the editor to
  read which one; nothing changes until you save.
- Every message, with what to do: [Troubleshooting][unavailable-entities].
- Still stuck? Ask on [Discord] or open a [GitHub issue][GitHub Issues]: a
  screenshot is enough.

<a id="accessibility"></a>

## ♿ Accessibility

Screen readers announce the card's name and value, and its animations stop when
your device asks for reduced motion.

<details>
<summary><strong>Details (click to expand)</strong></summary>

- **Screen readers**: the progress bar exposes proper ARIA semantics
  (`role="progressbar"` with live `aria-valuenow`, including negative ranges in
  `center_zero` mode). Purely decorative elements (fill layers, watermarks, icon
  shape) are hidden from assistive technologies, so the card is announced once,
  with the right value.
- **Reduce Motion**: the card respects the system-level "Reduce Motion" setting
  (iOS/macOS, Android, Windows). When enabled, every animation and transition of
  the card stops, to prevent dizziness, migraines or distraction; colors and
  values stay.
- **Manual control**: animations can also be tuned or disabled per card or per
  theme through the CSS API — e.g. `--epb-progress-transition: none` (see the
  [Theme Guide]).
- **Interactions**: tap, hold and double-tap are handled by Home Assistant's
  native action system, so they behave consistently with official cards.

</details>

<a id="language-and-numbers"></a>

## 🌍 Language & numbers

The card uses the language of your Home Assistant profile and formats numbers
for that region. It is translated into **42 languages**, some of them with
translation tools: corrections are welcome, on GitHub or Discord.

<details>
<summary><strong>Full language list & number formatting (click to expand)</strong></summary>

**Supported languages**

<!-- markdownlint-disable MD060 -->

| Flag                                                                                                                                                          | Code    | Language (English / Native)                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------- |
| 🇸🇦                                                                                                                                                            | ar      | Arabic / العربية                                  |
| 🇧🇩                                                                                                                                                            | bn      | Bengali / বাংলা                                   |
| <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/refs/heads/main/docs/images/ca-927ea3.svg" alt="" width="20px" /> | ca      | Catalan / Català                                  |
| 🇨🇿                                                                                                                                                            | cs      | Czech / Čeština                                   |
| 🇩🇰                                                                                                                                                            | da      | Danish / Dansk                                    |
| 🇩🇪                                                                                                                                                            | de      | German / Deutsch                                  |
| 🇬🇷                                                                                                                                                            | el      | Greek / Ελληνικά                                  |
| 🇬🇧                                                                                                                                                            | en      | English / English                                 |
| 🇪🇸                                                                                                                                                            | es      | Spanish / Español                                 |
| 🌎                                                                                                                                                            | es-419  | Spanish (Latin America) / Español (Latinoamérica) |
| 🇪🇪                                                                                                                                                            | et      | Estonian / Eesti                                  |
| <img src="https://raw.githubusercontent.com/francois-le-ko4la/lovelace-entity-progress-card/refs/heads/main/docs/images/eu-032d4a.svg" alt="" width="20px" /> | eu      | Basque / Euskara                                  |
| 🇫🇮                                                                                                                                                            | fi      | Finnish / Suomi                                   |
| 🇫🇷                                                                                                                                                            | fr      | French / Français                                 |
| 🇮🇳                                                                                                                                                            | hi      | Hindi / हिन्दी                                    |
| 🇭🇷                                                                                                                                                            | hr      | Croatian / Hrvatski                               |
| 🇭🇺                                                                                                                                                            | hu      | Hungarian / Magyar                                |
| 🇮🇩                                                                                                                                                            | id      | Indonesian / Bahasa Indonesia                     |
| 🇮🇹                                                                                                                                                            | it      | Italian / Italiano                                |
| 🇯🇵                                                                                                                                                            | ja      | Japanese / 日本語                                 |
| 🇰🇷                                                                                                                                                            | ko      | Korean / 한국어                                   |
| 🇱🇹                                                                                                                                                            | lt      | Lithuanian / Lietuvių                             |
| 🇱🇻                                                                                                                                                            | lv      | Latvian / Latviešu                                |
| 🇲🇰                                                                                                                                                            | mk      | Macedonian / Македонски                           |
| 🇳🇴                                                                                                                                                            | nb      | Norwegian Bokmål / Norsk Bokmål                   |
| 🇳🇱                                                                                                                                                            | nl      | Dutch / Nederlands                                |
| 🇵🇱                                                                                                                                                            | pl      | Polish / Polski                                   |
| 🇵🇹                                                                                                                                                            | pt      | Portuguese / Português (Portugal)                 |
| 🇧🇷                                                                                                                                                            | pt-BR   | Portuguese / Português (Brazil)                   |
| 🇷🇴                                                                                                                                                            | ro      | Romanian / Română                                 |
| 🇷🇺                                                                                                                                                            | ru      | Russian / Русский                                 |
| 🇷🇸                                                                                                                                                            | sr      | Serbian (Cyrillic) / Српски (Ћирилица)            |
| 🇷🇸                                                                                                                                                            | sr-Latn | Serbian (Latin) / Srpski (Latinica)               |
| 🇸🇰                                                                                                                                                            | sk      | Slovak / Slovenský                                |
| 🇸🇮                                                                                                                                                            | sl      | Slovene / Slovenščina                             |
| 🇸🇪                                                                                                                                                            | sv      | Swedish / Svenska                                 |
| 🇹🇭                                                                                                                                                            | th      | Thai / ไทย                                        |
| 🇹🇷                                                                                                                                                            | tr      | Turkish / Türkçe                                  |
| 🇺🇦                                                                                                                                                            | uk      | Ukrainian / Українська                            |
| 🇻🇳                                                                                                                                                            | vi      | Vietnamese / Tiếng Việt                           |
| 🇨🇳                                                                                                                                                            | zh-Hans | Chinese (Simplified) / 中文（简体）               |
| 🇹🇼                                                                                                                                                            | zh-Hant | Chinese (Traditional) / 中文（繁體）              |

<!-- markdownlint-enable MD060 -->

More languages may be added in the future to enhance accessibility!

**Number formatting**

Numbers are displayed based on your regional preferences, using:

- Your selected language settings (auto)
- Your specific format (manual selection)
- Or the system-defined format from your Home Assistant user profile

By default, the card uses standard Arabic numerals (0-9) for maximum
compatibility.

</details>

## 👥 Contributing

Want more features? Want to improve this card? Contributions are welcome! 🚀

Check out the [Contributing Guide] to get started. The project is maintained by
[@francois-le-ko4la](https://github.com/francois-le-ko4la), with the help of its
contributors.

## 🧪 Code quality

[![CI][ci-badge]][ci-link] [![HACS validation][hacs-ci-badge]][hacs-ci-link]
[![DeepSource][deepsource-badge]][deepsource-link]
[![Dependabot][dependabot-badge]][dependabot-link]
[![TypeScript strict][ts-badge]][ts-link]
[![Code style: Prettier][prettier-badge]][prettier-link]

Every code change runs the lint, type-check, tests and build; releases run the
same checks. [DeepSource](https://deepsource.com) reviews the code, and
Dependabot keeps the GitHub Actions up to date.

## 🙏 Credits & Acknowledgements

- **Resources from Home Assistant**  
  ➡️ [Custom Card Documentation](https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/)

- **Resources from [@thomasloven](https://github.com/thomasloven)** – _thank
  you!_
  <!-- markdownlint-disable-next-line MD013 -->

  ➡️
  [PreLoading Lovelace Elements](https://github.com/thomasloven/hass-config/wiki/PreLoading-Lovelace-Elements)  
  ➡️
  [Custom Element Loader Gist](https://gist.github.com/thomasloven/5f965bd26e5f69876890886c09dd9ba8)

- **Inspired by [Mushroom](https://github.com/piitaya/lovelace-mushroom)**
  **(Apache-2.0 license) —** **Copyright © Paul Bottein
  ([@piitaya](https://github.com/piitaya))**  
  ➡️ For the look & feel

- **Inspired by [bar-card](https://github.com/custom-cards/bar-card)** **(MIT
  License) —** **Copyright © Lucas Bramlage
  ([@Gluwc](https://github.com/Gluwc))**  
  ➡️ No code was copied; this project is an original implementation.

- **Inspired by [superstruct](https://github.com/ianstormtaylor/superstruct)**
  **(MIT License) —** **Copyright © Ian Storm Taylor
  ([@ianstormtaylor](https://github.com/ianstormtaylor))**  
  ➡️ Structural validation ideas to manage inputs (v1.5+). This implementation
  is original and does not reuse code from the library.

- **Inspired by**
  **[hass-progress-bar-feature](https://github.com/ytilis/hass-progress-bar-feature)**
  **(MIT License) —** **Copyright © Yury Tilis
  ([@ytilis](https://github.com/ytilis))**  
  ➡️ override HA's default feature row sizing behavior, preventing card height
  increase when using overlay features.

- **Inspired by [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss)**
  **(MIT License) —** **Copyright © Tailwind Labs, Inc.**  
  ➡️ The `ping` animations take a similar approach to its `animate-ping`. No
  code was copied.

- **Special thanks to
  [@harmonie-durrant](https://github.com/harmonie-durrant)**  
  ➡️ PRs, HACS testing, debugging, the `Light` theme and the illustrations

- **Special thanks to [@jam3sward](https://github.com/jam3sward) &
  [@Duncan1106](https://github.com/Duncan1106)**  
  ➡️ README proofreading and improvements

- **Special thanks to [@mooseBringer](https://github.com/mooseBringer) & @RKT62
  from [Discord]**  
  ➡️ Discord activity  
  ➡️ Regular tests & feedbacks

- **Special thanks to all contributors** – including those who submitted pull
  requests, opened issues, and shared feedback ([GitHub Issues] / [Discord])!

## 📄 License

This project is licensed under the [GPL-3.0 license].

<!-- Links -->

[ha-badge]:
  https://img.shields.io/badge/Home%20Assistant-blue?style=flat&logo=homeassistant&logoColor=white&color=blue
[docs-badge]:
  https://img.shields.io/endpoint?url=https%3A%2F%2Ffrancois-le-ko4la.github.io%2Flovelace-entity-progress-card%2Fbadge.json&style=flat
[discord-badge]:
  https://img.shields.io/badge/Discord-%235865F2?style=flat&logo=Discord&logoColor=white&color=%235865F2
[hacs-badge]: https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=flat
[marketplace-badge]:
  https://img.shields.io/badge/Marketplace-2026.11%2B-41BDF5.svg?style=flat&logo=homeassistant&logoColor=white
[release-badge]:
  https://img.shields.io/github/v/release/francois-le-ko4la/lovelace-entity-progress-card?label=latest%20stable&style=flat&color=blue
[ci-badge]:
  https://img.shields.io/github/actions/workflow/status/francois-le-ko4la/lovelace-entity-progress-card/validate-js.yaml?label=CI&style=flat
[hacs-ci-badge]:
  https://img.shields.io/github/actions/workflow/status/francois-le-ko4la/lovelace-entity-progress-card/validate-hacs.yaml?label=HACS%20validation&style=flat
[deepsource-badge]:
  https://app.deepsource.com/gh/francois-le-ko4la/lovelace-entity-progress-card.svg/?label=active+issues
[dependabot-badge]:
  https://img.shields.io/badge/dynamic/yaml?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffrancois-le-ko4la%2Flovelace-entity-progress-card%2Fmain%2F.github%2Fdependabot.yml&query=%24.updates%5B0%5D.schedule.interval&label=Dependabot&logo=dependabot&style=flat
[ts-badge]:
  https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat&logo=typescript&logoColor=white
[prettier-badge]:
  https://img.shields.io/badge/code%20style-prettier-ff69b4?style=flat&logo=prettier&logoColor=white
[ha-link]: https://www.home-assistant.io
[hacs-link]: https://hacs.xyz
[marketplace-link]: https://www.home-assistant.io/integrations/marketplace
[release-link]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/releases/latest
[ci-link]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/actions/workflows/validate-js.yaml
[hacs-ci-link]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/actions/workflows/validate-hacs.yaml
[deepsource-link]:
  https://app.deepsource.com/gh/francois-le-ko4la/lovelace-entity-progress-card/
[dependabot-link]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/.github/dependabot.yml
[ts-link]: https://www.typescriptlang.org
[prettier-link]: https://prettier.io
[GPL-3.0 license]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/blob/main/LICENSE
[discord-link]: https://discord.gg/tyMQ2SfyNG
[docs-link]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/
[Discord]: https://discord.gg/tyMQ2SfyNG
[GitHub Issues]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues
[Troubleshooting Guide]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/troubleshooting/
[unavailable-entities]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/troubleshooting/#what-you-see-and-what-to-do
[Contributing Guide]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/contributing/
[Browser Compatibility guide]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/browser-compatibility/
[RC testing]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/rc-testing/
[Theme Guide]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/theme/
[custom theme]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/theme/#custom-theme
[cookbook]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/cookbook/
[editor guide]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/editor/
[cookbook-effects]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/cookbook/#effect-bar-effects
[Recreate the Showcase]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/cookbook/#recreate-the-showcase
[Appliance progress]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#appliance-progress
[Option map]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/option-map/
[FCR]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/
[config-alert_when]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#alert_when
[config-watermark]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#watermark
[config-custom_theme]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#custom_theme
[config-trend_indicator]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#trend_indicator
[config-peak_marker]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#peak_marker
[config-bar_effect]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#bar_effect
[config-icon_animation]: https://francois-le-ko4la.github.io/lovelace-entity-progress-card/configuration/#icon_animation
