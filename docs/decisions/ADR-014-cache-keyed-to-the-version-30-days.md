# ADR-014: the cache is kept per extension version, for 30 days, with the age counted on reading

**Date:** 2026-12-01
**Status:** accepted. Changes the cache lifetime of ADR-005.
**Context:** J asked whether the cache should carry the extension version, since a new version changes the
rules. The rules need nothing: the cache keeps what was read (dates, counts, the verification text), never the
color, and the color is worked out again with the current settings on every visit. What a new version can
change is **how the page is read**: 0.6.0 reads "… doesn't have any verifications yet" and "1 connection",
which older entries may hold wrongly for up to 90 days. J also asked for a shorter lifetime, and the stored
account age (`~N months`) was the age on the day of collection.

## Decision

- Each entry stores the version of the extension that wrote it (`chrome.runtime.getManifest().version`). An
  entry from another version, or with none (every entry before 0.6.0), is not used: the next visit collects
  again, once. Every release changes the version in `manifest.json` (CI refuses a tag that does not match), so
  nobody has to remember a separate number.
- The default lifetime is **30 days** instead of 90. The creation date never changes and the network line is
  read live on every visit, so mainly verifications and the photo and contact dates go stale; a month catches a
  new verification within a typical hiring process.
- The account age is counted from today when an entry is read, not kept from the day it was collected.
- The panel's cache line names the version: "From cache, collected … with 0.6.0".

## Rejected

- **A "collection format" number raised by hand when `extract.js` changes:** fewer collections after a
  release, but forgetting it once keeps wrong readings for the whole lifetime.
- **7 days by default:** opens LinkedIn's menus by itself every week for profiles reviewed weekly (the risk of
  ADR-009) to refresh data that rarely changes. Still a setting.

## Consequences

- After every update, each profile already visited is collected again the first time it is revisited.
- While developing, editing `extension/` without changing the version keeps the cache: use **Refresh**.
