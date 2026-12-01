# Rules: what makes a profile green, yellow or red

The defaults live in [`extension/rules.json`](../extension/rules.json). Change them in the **settings tab**
(Settings in the panel, or right-click the toolbar icon, **Options**). Saved settings override the file and
apply at once to open LinkedIn tabs; **Reset to defaults** returns to the file.

- **Priority** is the order of the rules: shown and checked top to bottom. ↑ ↓ reorder them.
- **Weight** is how much a rule counts. Each rule gives green (1 point), yellow (0.5) or red (0); the score is
  the weighted average of the rules that could be checked. A field LinkedIn did not show is left out of the
  score. Weight 0 makes a hard gate a pure limit: passing it adds nothing, and the panel shows it grey with
  "no points".
- **Green only when every rule is green** (on by default, ADR-013): a profile is green only when every rule
  that could be checked is green. Otherwise the score decides: 50% or more is yellow, lower is red. Turned off,
  75% or more is green.
- **Hard gate** lets one rule decide on its own: a red gate makes the profile red, a yellow gate caps it at
  yellow, and a gate that could not be checked also caps it at yellow. That is when the About panel was read without
  the field; when the panel could not be opened at all, there is no verdict: the dot is a grey **?** (ADR-012).

## Defaults

| Rule            | Weight | Hard gate | Green                       | Yellow     | Red              |
| --------------- | ------ | --------- | --------------------------- | ---------- | ---------------- |
| Account age     | 0      | yes       | 12 months or more (no points) | (never)  | under 12 months  |
| Verifications   | 3      | no        | any verification shown      | none shown | (never)          |
| Connections     | 3      | no        | 100 or more                 | 20 to 99   | fewer than 20    |

An old account is not a good sign by itself: accounts are bought, aged on purpose or left unused. So account
age only limits the color, never raises it, and green needs every rule green (ADR-013):

| Example                                  | Color  | Why                                              |
| ---------------------------------------- | ------ | ------------------------------------------------ |
| 10 years old, 500+, verified             | green  | every rule green                                 |
| 2 years old, 500+, verified              | green  | every rule green                                 |
| 10 years old, 500+, no verification      | yellow | verifications not green; score 75%               |
| 10 years old, 1 connection, verified     | yellow | connections red; score 50%                       |
| 10 years old, 1 connection, no verification | red | score 25%                                        |
| 5 months old, 500+, verified             | red    | the account-age gate                             |

Account age is counted in months from today, from the month and year LinkedIn shows, so "the last 12
months" moves with time instead of a fixed year turning every later account red (ADR-015).

`500+` counts as 500: LinkedIn does not show the exact number. Creator profiles may show only followers;
then the connections rule is left out of the score.

## Rule types

| `type`    | Reads                        | Settings                                   |
| --------- | ---------------------------- | ------------------------------------------ |
| `year`    | the first year in the field  | `greenBefore`, `redAfter` (strict)         |
| `number`  | the first number in the field | `greenAtLeast`, `redBelow`                 |
| `present` | whether the field has text   | `ifMissing`: the color when nothing is shown |

Fields: `created`, `age` (months since `created`, as `~30 months`), `connections`, `followers`, `mutual`,
`degree`, `photo`, `contact`, `verification`.

There is no rule for a missing profile photo, and none can be built from what LinkedIn shows: a member
chooses who sees their photo, and to everyone else a hidden photo shows the same grey silhouette as no photo,
with no "Profile photo updated" line in the About panel either (ADR-016). `photo` is that date, shown when
LinkedIn gives it.

## Share with your team

**Share my settings** in the settings tab downloads `profile-signals-config.json`, or copies the same text,
with your saved verdict and rules. A teammate opens **Load a teammate's settings**, picks the file or pastes the
text, reviews the form and clicks **Save**. Collection and cache are not shared: each person keeps theirs
(ADR-011).

[`docs/examples/worst-signal-wins.json`](examples/worst-signal-wins.json) is one such file: every rule is a hard
gate, so any red signal makes the profile red and green needs every rule green.

| Rule                 | Red          | Yellow     | Green          |
| -------------------- | ------------ | ---------- | -------------- |
| Account age (months) | under 12     | 12 to 23   | 24 or more     |
| Connections          | under 100    | 100 to 200 | more than 200  |
| Verifications        | none shown   | n/a        | any shown      |

Missing verification alone makes a profile red with it, and many genuine members never verify.

## Collection

- `collection.automatic: true` (default): the extension opens **More → About this member** on every profile
  you visit, reads it and closes it, in about 3 seconds. Read [privacy and limits](privacy.md).
- `collection.automatic: false`: nothing is opened by itself. The dot stays grey until you click
  **Collect now** or open that panel yourself.

## Cache

Each collected profile is kept for 30 days, keyed by its URL (`/in/<slug>`), so revisiting it shows the result
at once and opens nothing. The cache keeps what was read, never the color: the color is worked out again with
your current rules on every visit, so changing the rules needs no new collection. A cached result shows 🕘 on
the dot and the panel says when, and with which version, it was collected. An entry written by another version
of the extension is collected again on the next visit, since a new version may read the page differently, and
the account age is counted from today (ADR-014). **Refresh now** collects again. The settings tab changes the
days, turns the cache off, or clears it. Only profiles whose creation date was read are cached.
