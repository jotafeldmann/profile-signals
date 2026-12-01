# ADR-013: account age only limits, and green needs every rule green

**Date:** 2026-12-01
**Status:** accepted. Supersedes the weights and green threshold of ADR-004.
**Context:** J found a real profile, an account from 2013 with 1 connection and no verification, shown
**green**. Two causes. A bug: the About panel said, in a sentence, that the member "doesn't have any
verifications yet", and only "No verifications" was read as none, so the sentence counted as a verification.
And the model: account age had weight 5 of 10, so an old account carried the score by itself. J's point: an
old account is not a good sign on its own (accounts are bought, aged on purpose or abandoned), and a new
account with a verification is not one either. Green should mean every signal agrees.

## Decision

- **The phrases for "no verification"** include the sentences LinkedIn writes ("… doesn't have any
  verifications yet", straight or curly apostrophe, "não tem verificações"), in `verdict.js` and `extract.js`.
  "1 connection" in the singular is read too.
- **Account age only limits.** `account-created` keeps its bands (before 2016 passes, 2016 to 2022 caps at
  yellow, after 2022 red; replaced by months in ADR-015) with **weight 0**: passing it adds nothing, and the panel shows it grey with "no
  points". A passed gate never makes a profile green when no scored rule could be checked.
- **Verifications and connections decide**, weight 3 each.
- **Green only when every rule is green** (`verdict.greenOnlyIfAllGreen`, on by default, a switch in the
  settings tab). Below that, the score separates yellow (50% or more) from red. With the switch off, green
  starts at 75%.

## Rejected

- **Connections as a hard gate (red below 20):** fixes this profile, but keeps the old account as the main
  source of green everywhere else.
- **The worst signal decides** (every rule a gate): one yellow makes yellow and one red makes red, so a
  verified member with 1 connection is red. Still possible as settings: `docs/examples/worst-signal-wins.json`.
- **Only the score, with age at weight 0** (the first version of this change): an old account with 500+
  connections and no verification was green at 75%, one rule short of agreement.

## Consequences

- A member who never verified is never green, however old the account and large the network: many genuine
  people will be yellow. The switch in the settings tab turns this off.
- Settings saved before this version keep their old weights: **Reset to defaults** in the settings tab is
  needed to get these. Cached profiles are judged again with the current settings, so their color changes
  without collecting again.
- An account bought with a large fake network still passes these rules: nothing here sees that.
