# ADR-015: account age is counted in months from today; red only under 12 months

**Date:** 2026-12-01
**Status:** accepted. Supersedes the year bands of ADR-004.
**Context:** The age rule used fixed years: created after 2022 was red, 2016 to 2022 at most yellow (ADR-004,
the generative-AI era). J questioned it: an account from 2024, two years of LinkedIn, with 500+ connections
and verified, is plausible, yet it was red. A fixed year also gets harsher with time: in 2030 an account
from 2023, seven years old, would still be red. J asked for a line that moves: red when the account was
created in the last year.

## Decision

- The `account-age` rule reads `age`, the months since the join date counted from today (`~N months`, which
  `extract.js` already derives; the cache counts it again on reading, ADR-014). Under 12 months is **red**
  and a hard gate; 12 months or more only passes (weight 0, ADR-013). There is no yellow band.
- LinkedIn shows only the month and year joined, so "the last 365 days" is measured in whole months.
- The synthetic profile `new-account` is dated three months before the day the tests run, so it never ages
  out of the rule; `mid-example` became the yellow example (no verification).

## Rejected

- **Keep the fixed years:** red for accounts years old, and more of them every year.
- **A yellow band from 12 to 24 months** (the recruiter's criterion in `docs/examples/worst-signal-wins.json`,
  which keeps it): J chose that only the last year counts against a profile; after that, verifications and
  connections decide.

## Consequences

- Accounts from 2023 to late 2025 are no longer red or capped by age; a two-year-old, verified account with
  100 or more connections is green.
- Genuine members who joined in the last year are red, as before for anything after 2022.
- Saved settings keep the old year rule until **Reset to defaults** in the settings tab.
