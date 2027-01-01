# 🚨 Errors, Deprecations & Troubleshooting

> [!IMPORTANT]
>
> A message on a card does not mean your dashboard is damaged. The card never
> changes your YAML on its own: only what you **Save** in its editor does.

Not sure what to do? Start with what you see:

- [The card shows a message](#the-card-shows-a-message), or is grey.
- [No message, but something looks wrong](#no-message-but-something-looks-wrong):
  the value, the bar, a color, an option without effect.
- [It started after an update](#it-started-after-an-update).
- [Go back to the previous version](#go-back-to-the-previous-version), right
  now.
- [The card or its editor doesn't load](#the-card-or-its-editor-doesnt-load).
- [Nothing moves, or the effects look simpler](#nothing-moves-or-the-effects-look-simpler).
- **You made a mistake in the editor**: close it with **Cancel**. Already saved?
  [Start again from a clean card](#start-again-from-a-clean-card).

Nothing helps? [Ask for help](#ask-for-help). For every case in detail, Jinja
and the browser console, go to [Advanced](#advanced).

<a id="error-handling"></a>

<a id="what-you-see-and-what-to-do"></a>

## The card shows a message

<!-- markdownlint-disable MD013 -->

### `Unavailable`

<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-unavailable-dark-dfc83a.png"><img src="images/error-unavailable-light-157b17.png" alt="Card showing: Unavailable" width="308"/></picture>

The card is grey: the device, or the integration that connects it, is not
answering. Check that the device is switched on and connected; there is nothing
to change on the card.

### `Unknown`

<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-unknown-dark-db4528.png"><img src="images/error-unknown-light-13a921.png" alt="Card showing: Unknown" width="308"/></picture>

The entity has no value yet. Wait for its first value, or check the integration.

### `<entity name> · Unavailable`

<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-max-entity-dark-19488a.png"><img src="images/error-max-entity-light-60e617.png" alt="Card showing: Battery, Limit · Unavailable" width="308"/></picture>

An entity in `min_value` or `max_value`, here `Limit`, gives no value. Fix that
entity, or use a fixed value.

### `Entity not found`

<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-not-found-dark-c06e88.png"><img src="images/error-not-found-light-a9269e.png" alt="Warning card showing: Entity not found" width="308"/></picture>

No entity has this ID: a typo, or a removed entity. Check the ID in **Settings**
➡️ **Devices & services** ➡️ **Entities**. Then pick the right entity in the
editor of the card. It can also be an entity in `min_value`, `max_value`,
`watermark`, `alert_when` or `bar_stack`: select **Edit dashboard**, and the
card names it: `max_value.entity · Entity not found`. While Home Assistant is
starting, the card shows its starting message instead, which goes away by
itself.

### `Configuration error`

<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-configuration-dark-9d237e.png"><img src="images/error-configuration-light-86ecab.png" alt="Error card showing: Configuration error" width="308"/></picture>

An option needs fixing. Select **Edit dashboard** (the pencil, top right), or
open the card in the editor, to read the full message, `option · problem`: fix
the option named first. On a Multi-Card or Multi-Feature, one message replaces
every row and names the first one to fix, such as
`sensor.living_room · Entity not found`: correct it in that row's own editor.

**`entity · Required property is missing`**  
<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-missing-entity-dark-30a6de.png"><img src="images/error-missing-entity-light-285c29.png" alt="In edit mode, card showing: Configuration error, entity · Required property is missing" width="308"/></picture>  
The card has no entity. Pick one in the editor, or add `entity:` to the YAML.

**`decimal · Expected type: positive integer`**  
<picture><source media="(prefers-color-scheme: dark)" srcset="images/error-invalid-value-dark-b32467.png"><img src="images/error-invalid-value-light-9babfa.png" alt="In edit mode, card showing: Configuration error, decimal · Expected type: positive integer" width="308"/></picture>  
An option has a value it can't use (here, a negative `decimal`).

**`attribute · Expected type: number`**  
The attribute holds text (`heating`), or a number with a decimal comma
(`"12,5"`). Pick a numeric attribute, or fix the value at its source, for
example `{{ value | replace(',', '.') | float }}` in its `value_template`.

### `max_value · JINJA unavailable`

The Jinja template (a value written between `{{ }}`) in `min_value` or
`max_value` gives no number: see [Jinja templates](#jinja-templates).

### `Div0`

`min_value` and `max_value` are equal. Give them different values, such as `0`
and `100`: in the editor, **Content** ➡️ **Minimum** and **Maximum**.

### `Custom element doesn't exist: entity-progress-card.`

Home Assistant hasn't loaded the card's file. On one device only?
[Reload the page without the cache](#reload-the-page-without-the-cache) there.
On all of them? See
[The card or its editor doesn't load](#the-card-or-its-editor-doesnt-load). In
YAML, also check the spelling of `type:`, here `custom:entity-progress-card`.

### On a badge

| What you see                                                  | What to do                                                                                      |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Red icon, `Entity not found` under an entity ID               | No entity has this ID: check it, as above                                                       |
| Red icon, `Entity not found` alone                            | The badge has no entity: pick one in the editor, or add `entity:` to the YAML                   |
| Red border, `Error`, then an option (`watermark.high…`)       | Click the badge to read the full message and its YAML, then fix the option named before the `·` |
| The badge, with `sensor.nope · Entity not found` as its value | Check this entity, in `min_value` or `max_value`                                                |

<!-- markdownlint-enable MD013 -->

<a id="other-problems"></a>

## No message, but something looks wrong

### First, let the card check itself

Open the card in the editor and click the bug icon (top left), then paste what
it copied in a text editor. In the YAML at the end, read the comments beside the
options.

**Beside each entity and each attribute**, what Home Assistant gives for it:

- `available · number`, `present · number`: all is well, the bar has its number.
  `available` alone is fine too: the card reads the attribute below it, or the
  template of a Template card.
- `available · automatic attribute current_position · number`: the card picked
  this attribute on its own, as it does for a cover, a light or a fan.
- `available · text`: on a sensor without an `attribute`, the bar stays empty
  and the card shows `0%`. Choose another entity, or an attribute that holds a
  number.
- `present · text read as a number`: the card keeps the number that starts it,
  `12` for `12 kg`.
- `unavailable`, `unknown`, `entity not found`: see
  [the messages](#the-card-shows-a-message).
- `not on the entity right now`: the attribute is missing, because of a typo or
  a device turned off.

**Beside an option with a problem**:

- `unknown option`: a typo, or an option your type of card does not take. Look
  for it in the first column of the [option map](option-map.md): `✕` under your
  type of card means not taken.
- `no effect`: it needs another option. Its name in the option map leads to
  which one. **Clean up config** takes it out.
- `not an allowed value`, `unknown theme`, `malformed`, `number expected`: the
  card cannot use this value. It takes the default, or shows an error when it
  has none. Its name in the option map leads to the values it accepts.
- `… is missing`: the card needs this option, such as `entity`.
- `dropped: wave`, beside `bar_effect`: this effect does not apply to this bar.
- `template failed · …`, `jinja not rendered here`: Home Assistant refused the
  template, or this option does not take one.
  [Test the template first](#test-your-template-first).
- `deprecated`: it still works. See
  [Migrate config](#the-editor-shows-migrate-config-or-clean-up-config).

No comment, but an option does nothing?

- The option is a color: check its spelling, the card does not check color
  names.
- The option takes a Jinja template:
  [test the template first](#test-your-template-first) in Home Assistant.

### Then, test the entity alone

This tells in a minute whether the problem is an option, or the entity. The
problem comes and goes? Do it while it is there:

1. Select **Edit dashboard** (the pencil, top right) ➡️ **Add card** ➡️
   **Manual**.
2. Replace the text in the box with these two lines, with your own entity ID
   (the next part says where to find it):

   ```yaml
   type: custom:entity-progress-card
   entity: sensor.your_entity
   ```

3. Look at the preview, then select **Cancel**: nothing is saved.

**The preview is wrong too**, with a full bar, an empty one or another number?
Look at [the entity itself](#look-at-the-entity-in-home-assistant).

**The preview is right, but your card is not?** An option of your card is the
cause: [find which one](#start-again-from-a-clean-card).

### Look at the entity in Home Assistant

The card draws what Home Assistant knows. The bug icon of the editor already
says whether each entity and attribute is there, and of which type
([the comments](#first-let-the-card-check-itself)). Check it with Home
Assistant's own tools too: you see the value itself, and a typo in an ID often
shows at once.

1. Select **Edit dashboard**, open your card in the editor and note its entity
   ID, such as `sensor.washing_machine_power`, and its attribute if it has one.
2. Go to **Settings** ➡️ **Tools** ➡️ **States** (**Developer tools** ➡️
   **States** on older versions).
3. Type the entity ID in the filter above the list. Its row shows its **state**,
   and its **attributes** beside it, one per line: `name: value`.
4. Compare the state, or the line of your attribute, with this table:

<!-- markdownlint-disable MD013 -->

| What you read there                                                 | What the card does                                        | What to do                                                                                                                                                                                               |
| ------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The entity is not in the list                                       | `Entity not found`                                        | Search for its name: the ID may have changed. Copy the right one into the card                                                                                                                           |
| `unavailable` or `unknown`                                          | The same word, empty bar                                  | Check the device, then its integration in **Settings** ➡️ **Devices & services**                                                                                                                         |
| A word as the state, such as `heating`                              | `0%`, empty bar                                           | The bar needs a number: look for one among the attributes and set its name in `attribute`, or choose another entity                                                                                      |
| A sensor above 100, such as `1500` W                                | The right value, but a full bar                           | In the editor, **Content** ➡️ **Maximum**: type the highest value you expect, such as `3000` (in YAML, [`max_value: 3000`](configuration.md#max_value)). Without it, most sensors are read from 0 to 100 |
| A small number, such as `0.4` kW                                    | The right value, but an empty-looking bar                 | Same as above, with a small `max_value`, such as `3`                                                                                                                                                     |
| The right number, but the card shows another                        | An old value, or a percentage for a sensor without a unit | Reload the page; for a percentage, set `unit`, such as `W`                                                                                                                                               |
| The right number, but the bar is full or empty at some hours        | A bar drawn on another scale                              | At that moment, look up in the same way the entity of `min_value` or `max_value`, if your card has one. Its number changes at those hours? That is the cause: choose another entity, or a fixed number   |
| A number that never changes, or not the one of the device's own app | The same number                                           | It comes from the integration of the device: check it in **Settings** ➡️ **Devices & services**, there is nothing to change on the card                                                                  |

<!-- markdownlint-enable MD013 -->

### Start again from a clean card

An option breaks your card, or you saved changes and no longer know which one?
The preview beside the editor shows each change at once, and nothing is saved
before you decide. Look first at
[what the card says of itself](#first-let-the-card-check-itself): a comment may
already name the option. Otherwise:

1. Open the card in the editor and select **Show code editor**. Copy everything
   into a text file.
2. Remove every line except `type:` and `entity:`, indented lines included: the
   preview shows a normal card.
3. Paste your options back from the text file, one at a time, such as
   `name: Washing machine`, and watch the preview. It goes wrong? The last one
   pasted is the cause: leave it out, or correct it.
4. Select **Save** when the preview is right, or **Cancel** to change nothing.

<a id="try-common-quick-checks-first"></a>

## It started after an update

Your dashboards are still there, and you can
[go back to the previous version](#go-back-to-the-previous-version). To find
what happened first, in this order:

### Reload the page without the cache

The page may still run the former version, or a mix of both. Press `Ctrl` + `F5`
(`Cmd` + `Shift` + `R` on a Mac); on a phone or a tablet, close and reopen the
app or the browser. Still the former version, or a wall panel without a
keyboard? Empty its cache: in Home Assistant's app, **Settings** ➡️ **Companion
app**, then **Troubleshooting** ➡️ **Reset frontend cache** (Android) or
**Debugging** ➡️ **Clear web view cache** (iPhone, iPad); in a browser, clear
the cached files in its settings. Do it on each device: one can be right while
another still has the former version.

This is also what to do when a new option is missing. To see which version runs,
read the `card version` line of the
[issue report](#copy-the-issue-report-from-the-card-editor).

### Read what changed on purpose

The [release note][latest release] lists what looks or behaves differently and,
when there is one, the way back to the former behavior.

<a id="deprecated-options"></a> <a id="how-migration-works"></a>

### The editor shows "Migrate config" or "Clean up config"

**Migrate config** rewrites an older option in today's words. The card looks the
same; only its YAML changes. We leave plenty of time, so that everyone can
migrate at their own pace: a deprecated option keeps working until its **End of
support** version, and most have none planned yet (see
[the table](#whats-removed-or-deprecated)). The next ones are `theme: battery`,
`cpu` and `memory`, replaced in `1.1.7`: from `1.6.7`, the card is drawn without
a theme.

**Clean up config** takes out an option that has no effect where it is set
([details](#what-clean-up-config-takes-out)).

Before you save, check that the card and its values still look right. **Changed
your mind?** Close the editor with **Cancel**. To be able to go back after
**Save** too, copy the YAML from **Show code editor** before you click.

<a id="roll-back"></a> <a id="go-back-to-the-previous-version-of-the-card"></a>

### Go back to the previous version

- **Marketplace** (Home Assistant 2026.11 and newer): **Settings** ➡️
  **Marketplace**, search for the card, then **⋮** ➡️ **Install another
  version**.
- **No Marketplace in your settings?** You have **HACS** (before 2026.11):
  search for the card, then **⋮** ➡️ **Redownload** ➡️ **Need a different
  version?**

Pick the version you had before the update, without `-rc` in its name ([all
releases] gives their dates), then reload the page without the cache. If you
clicked **Migrate config** since, check the **Since version** column of
[the table](#whats-removed-or-deprecated): a version older than that does not
know the new option. In that case, open **Show code editor** and put the former
option back: it is in the first column of the table.

Then [open an issue](#open-an-issue-on-github), so that the next version fixes
the problem. It may already be fixed in a pre-release: see [all releases] and
[Testing a Release Candidate](rc-testing.md).

## The card or its editor doesn't load

**The card**: a red `Custom element doesn't exist`, or nothing at all.

1. [Reload the page without the cache](#reload-the-page-without-the-cache).
2. Go to **Settings** ➡️ **Dashboards** ➡️ **⋮** ➡️ **Resources**. No
   **Resources** entry? Turn on **Advanced mode** in your user profile.
3. Look for `entity-progress-card.js`:
   - **not listed**: [install the card again](../README.md#installation);
   - **listed twice**: remove one of the two;
   - **listed with the type JavaScript**: open the entry, set **Resource type**
     to **JavaScript Module**. This changes only that entry, not your
     dashboards.
4. Reload the page again.

**Its editor**: Home Assistant shows its YAML editor instead. Reload the page
without the cache, and check as above that the card is not listed twice. On a
manual install, check that `entity-progress-card-editor.js`, from the same
version, is next to `entity-progress-card.js`.

**The Marketplace or HACS doesn't show the card**: clear your browser cache, or
restart Home Assistant.

Still not loading? The [browser console](#open-the-browser-console) says why.

<a id="browser-compatibility"></a>

## Nothing moves, or the effects look simpler

- **Nothing moves**: your device may ask for fewer animations. The card then
  stops its own. Look in the accessibility settings of the device: **Remove
  animations** on Android, **Reduce Motion** on an iPhone, an iPad or a Mac.
- **The effects look simpler**: an older browser draws some of them more simply.
  The value and the bar stay right, so nothing has to be changed. The [Browser
  Compatibility guide] shows what differs, version by version. Yours is in the
  [issue report](#copy-the-issue-report-from-the-card-editor).

The card needs Home Assistant 2024.0 or newer.

## Ask for help

You don't need to be a developer, and no question is too small: a problem you
report is one less for everyone. Three lines are enough:

- what you see, and what you expected;
- when it happens: always, at some hours, since an update;
- what you already tried.

Two places, each with a free account: [Discord] for a question or a first try,
[GitHub](#open-an-issue-on-github) for a problem to follow.

### Copy the issue report from the card editor

1. Open the card in the visual editor, click the bug icon (top left): it copies
   a report. On a Multi card, use the card's own icon, not a row's. If the copy
   is refused, use the [built-in diagnostic](#run-the-built-in-diagnostic).
2. Paste it in a text editor and read it: the issue will be public. It holds the
   versions of the card, of Home Assistant and of your browser, your language,
   and the card's YAML as you wrote it. Put `xxx` in place of what is private:
   names, tokens, any text you typed.
3. Paste it with your three lines, on Discord or in
   [an issue on GitHub](#open-an-issue-on-github).

### Open an issue on GitHub

Check the [existing issues] first: the problem may already be reported. If not,
[submit a new issue], with a free GitHub account: a form asks you the questions.
Without the report, give your Home Assistant version, your browser, the card's
YAML without what is private, and any error message (from the console or logs).

<details>
<summary><strong>Show the issue choices (click to expand)</strong></summary>
<!-- markdownlint-disable-next-line MD013 -->
<img src="images/create-issue-40db50.png" alt="GitHub's issue choices: Bug Report, Enhancement, Feature request" width="750px"/>
</details>

## Advanced

### Message types at a glance

<!-- markdownlint-disable MD013 -->

| Case                                                                                                                         | What you see                                                                             | Detail                                                                  | Browser console                                                      |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Home Assistant is starting                                                                                                   | Home Assistant's own starting message, instead of `Entity not found`                     | —                                                                       | —                                                                    |
| The card's entity is not found, or its ID is malformed (`entity: nope`)                                                      | `Entity not found`                                                                       | —                                                                       | warning, error if malformed                                          |
| A well-formed entity ID in `min_value`, `max_value`, `watermark`, `alert_when` or `bar_stack` is not found (`sensor.nope`)   | `Entity not found`                                                                       | Edit mode: `max_value.entity · Entity not found`                        | warning                                                              |
| An option is invalid (`decimal: -1`, no `entity`)                                                                            | `Configuration error`                                                                    | Edit mode: `decimal · Expected type: positive integer`                  | error                                                                |
| An attribute holds text (`heating`), in any option                                                                           | `Configuration error`                                                                    | Edit mode: `attribute · Expected type: number`                          | error                                                                |
| The entity is `unavailable` or `unknown`                                                                                     | The card, the state in place of the value, empty bar (orange badge if `unavailable`)     | —                                                                       | —                                                                    |
| The card's `attribute` is missing or reads `unknown` (device off)                                                            | The card, the entity's state (`Off`), empty bar                                          | —                                                                       | —                                                                    |
| The entity or attribute in `min_value` or `max_value` is `unavailable` or `unknown`                                          | The card, `<name> · Unavailable` as the value, empty bar (orange badge if `unavailable`) | —                                                                       | —                                                                    |
| A Jinja template in `min_value` or `max_value` fails                                                                         | The card, `max_value · JINJA unavailable` as the value, empty bar, orange badge          | See [Jinja templates](#jinja-templates)                                 | warning (none when it renders something that is not a number)        |
| `min_value` and `max_value` are equal                                                                                        | The card, `Div0` as the value                                                            | —                                                                       | —                                                                    |
| An entity in `watermark`, `alert_when` or `bar_stack` is `unavailable` or `unknown`, or its attribute is missing             | The card without that mark or threshold, or with that entity left out of the total       | —                                                                       | —                                                                    |
| `min_value`, `max_value`, `watermark`, `alert_when` or `bar_stack` can't be read (`{ entity: nope }`, `min_value: sensor.x`) | The card, that option ignored or at its default                                          | —                                                                       | info or warning (none for `watermark`)                               |
| A value the option doesn't know (`bar_size: huge`)                                                                           | The card, the option's default used instead                                              | —                                                                       | warning: `bar_size · Not an allowed value`                           |
| A deprecated option                                                                                                          | The card, unchanged                                                                      | Editor: **Migrate config** button                                       | warning (none for a `max_value` repeating its attribute's own scale) |
| An option that needs another one to have an effect (`text_effect` without an `overlay` or `background` bar)                  | The card, unchanged                                                                      | Editor: **Clean up config** button                                      | —                                                                    |
| A misspelled option, or one this variant doesn't take                                                                        | The card, unchanged                                                                      | No button: [`EPB.doctor.audit()`](#find-every-card-to-migrate) lists it | —                                                                    |

<!-- markdownlint-enable MD013 -->

<a id="unavailable-entities"></a>

### When an entity or a Jinja field is unavailable, unknown or not found

When the card's entity, `min_value` or `max_value` gives no value, the bar is
empty (0 %, grayed out unless the state is `unknown`). When several of them give
none, the card names the first of `entity`, `max_value`, `min_value`: fix it,
and the next one shows if it still has none.

A missing `attribute` is not an error: a device that is turned off often stops
reporting some of them (a TV no longer reports its `volume_level`). In
`min_value` or `max_value`, it counts as `unavailable`; elsewhere, see the table
above.

#### Jinja templates

A Jinja `min_value` or `max_value` can fail in four ways:

- Home Assistant refuses the template (a syntax error, an unknown filter).
- The template has an unclosed delimiter (`{{`, `{%` or `{#`): it is not sent to
  Home Assistant.
- Home Assistant reports an error while rendering it.
- It renders something that is not a number, such as `unavailable` or `unknown`
  (what `states('sensor.x')` returns for an entity without a value).

When the reason is known, it replaces `unavailable` in
`max_value · JINJA unavailable`: Home Assistant's own message, or
`unclosed delimiter`. A refused, failed or unclosed template is also written in
the browser console, once per template, and again when the template changes.

Until Home Assistant has answered for the first time, a Jinja range is
**waiting**: the bar is grayed and no value is shown. This is not an error, and
it goes away as soon as the template renders a number.

> [!NOTE]
>
> A timer ignores `min_value` and `max_value`: it runs on its own duration. They
> never put a timer in error.

<a id="a-template-that-does-nothing"></a>

#### Test your template first

Home Assistant has a tool for that: **Settings** ➡️ **Tools** ➡️ **Template**.

1. Paste the template alone, without the name of the option nor the quotes
   around it. The result changes as you type.
2. **An error?** It is the one the card receives: correct it there, then copy
   the template back into the card.
3. **No error?** Compare the result, and its **Result type**, with what the
   option waits for:

<!-- markdownlint-disable MD013 -->

| Option                                          | Must return                                    | Result type         |
| ----------------------------------------------- | ---------------------------------------------- | ------------------- |
| `min_value`, `max_value`, `percent`             | A number, such as `42`                         | `number`            |
| `icon_animation`, `alert_when`                  | True or false, or an object with its settings  | `boolean` or `dict` |
| `name`, `name_info`, `custom_info`, `secondary` | Text                                           | `string`            |
| `color`, `bar_color`, `badge_color`             | The name or the code of a color, such as `red` | `string`            |
| `icon`, `badge_icon`                            | The name of an icon, such as `mdi:check`       | `string`            |

<!-- markdownlint-enable MD013 -->

Still a doubt? Read the option again in the
[configuration guide](configuration.md): each one says what its template must
return.

**The result is `true`, but the type is `string`?** The template writes the
word, not the value: nothing happens, and there is no message.

```yaml
# writes a word: nothing happens
jinja: "{% if states('sensor.power') | float(0) > 3 %}true{% else %}false{% endif %}"
# gives the value: it works
jinja: "{{ states('sensor.power') | float(0) > 3 }}"
```

See
[Returning a native type](configuration.md#returning-a-native-type-not-just-text).

#### Find the cause

1. In the [browser console](#open-the-browser-console), run
   `EPB.doctor.cards()`: it numbers the cards. Its `entity state` column gives
   the state and, when it is not the card's own entity, the field at fault:
   `⏳ unavailable (max_value)`, or `⏳ unavailable (max_value, Jinja)` for a
   template. Then `EPB.doctor.jinja(2)`, with the number of the card, gives Home
   Assistant's last result or error for each template.
2. **Settings** ➡️ **Tools** ➡️ **States**: look the entity up. If it is
   missing, check the ID in the card's YAML. If it is `unavailable` or
   `unknown`, fix the integration or the device, not the card.
3. [Test the template](#test-your-template-first).

### What's removed or deprecated

- **Removed**: the option is ignored, with a console warning. Migrating deletes
  it.
- **Deprecated**: it still works, until the version in the **End of support**
  column (`—`: not planned yet), with a console warning.

From that version, the card no longer handles the option at all: no replacement,
no deprecation warning, no **Migrate config** button. Migrate before updating.

| Option / Value                                                                             | Status         | Replacement / Recommended Action                                     | Since version | End of support |
| ------------------------------------------------------------------------------------------ | -------------- | -------------------------------------------------------------------- | ------------- | -------------- |
| `navigate_to`                                                                              | **Removed**    | Use `tap_action: navigate`                                           | `v1.2.0`      | `v1.6.7`       |
| `show_more_info`                                                                           | **Removed**    | Use `tap_action: more-info`                                          | `v1.2.0`      | `v1.6.7`       |
| `theme: 'battery'`                                                                         | **Deprecated** | Use `optimal_when_high`                                              | `v1.1.7`      | `v1.6.7`       |
| `theme: 'cpu'`                                                                             | **Deprecated** | Use `optimal_when_low`                                               | `v1.1.7`      | `v1.6.7`       |
| `theme: 'memory'`                                                                          | **Deprecated** | Use `optimal_when_low`                                               | `v1.1.7`      | `v1.6.7`       |
| `max_value: <entity id>`                                                                   | **Deprecated** | Use `max_value: { entity: <id>, attribute: <optional> }`             | `v1.6.0`      | —              |
| `max_value_attribute`                                                                      | **Deprecated** | Fold into `max_value: { entity, attribute }`                         | `v1.6.0`      | —              |
| `disable_unit`                                                                             | **Deprecated** | Use `hide: ['unit', ...]`                                            | `v1.6.0`      | —              |
| `icon_animation: none`                                                                     | **Deprecated** | Omit the option — unset already means no animation                   | `v1.6.2`      | —              |
| `max_value` = the attribute's own scale (`255` for a light's brightness, `1` for a volume) | **Deprecated** | Omit it — the card already rescales to 0-100                         | `v1.6.3`      | —              |
| `show_value` (Multi-Card / Multi-Feature)                                                  | **Deprecated** | Use `hide: ['icon', 'name']`, plus `'secondary_info'` for `false`    | `v1.6.3`      | —              |
| `value_position` (Multi-Card / Multi-Feature)                                              | **Deprecated** | Use `reverse_secondary_info_row` (`right` → `true`)                  | `v1.6.3`      | —              |
| `additions`                                                                                | **Deprecated** | Use `bar_stack: { mode: 'proportional', entities: [...] }`           | `v1.6.0`      | —              |
| `watermark.low: <entity id>`                                                               | **Deprecated** | Use `watermark.low: { entity: <id>, attribute: <optional> }`         | `v1.6.0`      | —              |
| `watermark.high: <entity id>`                                                              | **Deprecated** | Use `watermark.high: { entity: <id>, attribute: <optional> }`        | `v1.6.0`      | —              |
| `watermark.low_attribute`                                                                  | **Deprecated** | Fold into `watermark.low: { entity, attribute }`                     | `v1.6.0`      | —              |
| `watermark.high_attribute`                                                                 | **Deprecated** | Fold into `watermark.high: { entity, attribute }`                    | `v1.6.0`      | —              |
| `watermark.low_as`, `low_color`, `disable_low` (and `high_*`)                              | **Deprecated** | Use `watermark.low: { value, as, color }`, or `false` to hide a side | `v1.6.2`      | —              |
| `text_shadow`                                                                              | **Deprecated** | Use `text_effect: shadow`                                            | `v1.6.4`      | —              |

<details>
<summary><strong>Show the console warnings (click to expand)</strong></summary>
<!-- markdownlint-disable-next-line MD013 -->
<img src="images/deprecated-a040a4.png" alt="Browser console listing deprecated option warnings" width="750px"/>
</details>

### What "Clean up config" takes out

An option, or a `bar_effect` value, that has no effect where it is set: for
example `text_effect` on a bar that isn't `overlay` or `background`. Until you
close the editor, it comes back if you undo the change that left it without
effect. For a row of a Multi-Card or Multi-Feature, use that row's own editor.
When a card also has older options, the button reads **Migrate and clean up
config**. If an older option and its new form are both there, the new one
counts: the old one is removed.

### Find every card to migrate

Run this in the [browser console](#open-the-browser-console) on any dashboard:

```js
EPB.doctor.audit();
```

It lists each card, on every dashboard, with its deprecated options, those
without effect, the keys it doesn't know (a typo), the values it refuses and the
templates in options it never renders. It also lists the Multi cards whose rows
switched to the 1.6.3 look (icon, name and value) because their config never
said otherwise. An account that may not list the dashboards gets the one on
screen only.

### Open the browser console

Press **`F12`** (Mac: **`⌘`** + **`⌥`** + **`I`**), then open the **Console**
tab. Safari needs its **Develop** menu first: see below.

<details>
<summary><strong>Each browser, step by step (click to expand)</strong></summary>

**Firefox**

- Keyboard: **`F12`** or **`Ctrl`** + **`Shift`** + **`K`** (Mac: **`⌘`** +
  **`⌥`** + **`K`**)
- Menu: the **`≡`** menu (top-right) ➡️ **More tools** ➡️ **Web Developer
  Tools**, then the **Console** tab

**Chrome / Chromium**

- Keyboard: **`F12`** or **`Ctrl`** + **`Shift`** + **`J`** (Mac: **`⌘`** +
  **`⌥`** + **`J`**)
- Menu: the **`⋮`** menu (top-right) ➡️ **More tools** ➡️ **Developer tools**,
  then the **Console** tab

**Safari**

- Keyboard: **`⌘`** + **`⌥`** + **`C`**
- Menu: enable the Develop menu first, in **Safari** ➡️ **Settings** ➡️
  **Advanced** ➡️ **Show features for web developers** (**Show Develop menu in
  menu bar** on older versions); then **Develop** ➡️ **Show Web Inspector**, and
  the **Console** tab

**Opera**

- Keyboard: **`Ctrl`** + **`Shift`** + **`I`** (Mac: **`⌘`** + **`⌥`** +
  **`I`**)
- Menu: the **O** menu (top-left) ➡️ **Developer** ➡️ **Developer tools**, then
  the **Console** tab

**Edge**

- Keyboard: **`F12`** or **`Ctrl`** + **`Shift`** + **`I`** (Mac: **`⌘`** +
  **`⌥`** + **`I`**)
- Menu: the **`⋯`** menu (top-right) ➡️ **More tools** ➡️ **Developer tools**,
  then the **Console** tab

</details>

`this resource is registered as a classic "JavaScript" type`: the card works,
but change its type: see
[The card or its editor doesn't load](#the-card-or-its-editor-doesnt-load).
Before 1.6.0, the same cause gave `Cannot use 'import.meta' outside a module`,
or a page that froze: update the card too.

### Run the built-in diagnostic

Run this in the [browser console](#open-the-browser-console) on any dashboard,
and paste the result into your issue:

```js
EPB.doctor.dump();
```

It prints the card and Home Assistant versions, browser, dark mode / reduced
motion status, registered card types, whether the required HA components
(`ha-card`, `ha-selector`, `action-handler`) are present, and where the visual
editor is loaded from and whether it loaded. Files are named by their path,
without the address of your Home Assistant. Chrome, Edge and Opera only give
their exact version and operating system over HTTPS.

- `duplicate load : ⚠️ YES — remove one of the resources: …`: the card is
  installed **twice**, for example through the Marketplace _and_ by hand, and
  can behave differently from one page load to the next. Remove the extra entry
  in **Settings** ➡️ **Dashboards** ➡️ **⋮** ➡️ **Resources** first.
- `sha-256`: the first 12 characters for the card and editor files your browser
  received. Compare them with the `sha256:` digest GitHub shows beside each file
  of the release to make sure you run the published one. They need HTTPS.

To look at one card in particular (the first command loads a small extra file,
so its answer can take a moment):

| Command                 | What it shows                                                                                                                                                                                                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EPB.doctor.cards()`    | The cards on the page, numbered, each with a `config` state (`✅ ok`, `❌ invalid`, `⚠️ deprecated`, `🧹 no effect`, `🎨 new look`), an `entity state` (`✅ ok`, `⏳ unavailable`, `❓ unknown`, `🚫 not found`), the findings in `details` and a `drawn` line (`min 0 · max 100 · value 42 · 42%`) |
| `EPB.doctor.inspect(2)` | Card 2: the value and the range its bar is drawn from, and the config it ended up with; `EPB.doctor.inspect($0)` takes the card picked in the DevTools' Elements tab                                                                                                                                |
| `EPB.doctor.jinja(2)`   | Card 2's Jinja fields, each with Home Assistant's last result or error                                                                                                                                                                                                                              |
| `EPB.doctor.history(2)` | The samples behind card 2's `trend_indicator` and `peak_marker`                                                                                                                                                                                                                                     |
| `EPB.doctor.copy(2)`    | An issue report for card 2, the same as the editor's bug icon, copied when the browser allows (otherwise run `copy(await EPB.doctor.copy(2))`)                                                                                                                                                      |

In the YAML of the issue report, comments give the state of each entity, the
type of each attribute and each problem (see
[the list](#first-let-the-card-check-itself)). No button fixes an error.
`# drawn from:` gives the bar's range and value.

`EPB.help()` lists every command. On a development build the helper answers to
`EPB_DEV` instead, and on a copy loaded with `?suffix=rc` to `EPB_RC`. The
former `EPB_DIAG.dump()` still works.

### Enable debug logging (`?debug=…`)

For harder cases, the card can print detailed per-area logs to the browser
console. Open the card's entry in **Settings** ➡️ **Dashboards** ➡️ **⋮** ➡️
**Resources**, keep its URL as it is and add `?debug=…` at the end (`&debug=…`
when the URL already has a `?`), e.g.:

```text
/local/community/lovelace-entity-progress-card/entity-progress-card.js?debug=card,registration
```

Reload the page without the cache. A console warning confirms which areas are
active. Available areas (comma-separated, or `all`):

| Area                 | What it logs                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `card`               | Card lifecycle — connect / disconnect / **document move** / config / refresh, with timing |
| `registration`       | Custom-element registration order, duplicates, and card-picker entries                    |
| `instances`          | A per-class object-creation counter (spot leaks / over-rendering)                         |
| `interference`       | When **another module** changes this card's host element from outside                     |
| `editor`             | The visual editor: config in, `config-changed` out                                        |
| `interactionHandler` | tap / hold / double-tap action resolution                                                 |
| `hass`               | First hass, HA core version, language changes                                             |
| `ressourceManager`   | Timers / listeners / template subscriptions (spelled as in the code)                      |

For a card that misbehaves only when other cards/modules are present,
`?debug=card,registration,interference` is the most useful combination. Copy the
console output into your issue.

Without access to the resource URL, run `EPB.debug('card,registration')` in the
console, then reload the page: the same areas stay on in this browser, across
reloads. `EPB.debug()` shows what is saved.

Both only turn logging on. Once you're done, remove the query, or run
`EPB.debug(false)`.

[latest release]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/releases/latest
[all releases]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/releases
[existing issues]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues
[submit a new issue]:
  https://github.com/francois-le-ko4la/lovelace-entity-progress-card/issues/new/choose
[Browser Compatibility guide]: browser-compatibility.md
[Discord]: https://discord.gg/tyMQ2SfyNG
