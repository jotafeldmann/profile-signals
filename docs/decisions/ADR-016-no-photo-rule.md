# ADR-016: no rule for a missing profile photo

**Date:** 2026-12-01
**Status:** rejected.
**Context:** A profile with no photo looks like a classic warning sign, and the recruiter's criteria behind
`docs/examples/worst-signal-wins.json` listed "no photo" as red. ADR-011 left it out until someone checked a
real profile. J checked: a 2nd-degree profile known to have a photo showed LinkedIn's default grey
silhouette, the same image as a member with no photo, and its **About this profile** panel had no "Profile
photo updated" line either. LinkedIn's help pages say a member chooses who sees their photo (1st-degree
connections only, their network, all members, or anyone; anyone by default), and that each viewer chooses
whose photos they see ("Show profile photos": no one, connections, network, or all members). They do not say
what replaces a hidden photo, nor how to tell a hidden photo from a missing one.

## Decision

No rule reads the profile photo. From outside a member's chosen audience, "no photo" and "photo hidden from
you" look the same, so a rule would mark members who only keep their photo to their connections, which is
common and legitimate. The "Profile photo updated" date is still collected and shown in the panel when
LinkedIn gives it, as information, not as a signal.

## Rejected

- **Red (or yellow) when the top card shows the default silhouette:** it cannot tell a missing photo from a
  hidden one, and it also depends on the viewer's own "Show profile photos" setting.
- **Using the absence of "Profile photo updated" as "no photo":** the line was also absent on a profile
  known to have a photo.
- **A photo rule only for 1st-degree connections:** the extension is for strangers' profiles; for a
  connection, the photo is already visible to the person looking.

## Consequences

- A fake profile with no photo is not flagged for that; account age, verifications and connections still
  apply.
- Should LinkedIn start showing whether a photo exists, this is the decision to revisit.

Sources: LinkedIn Help, "Settings for profile photo visibility" (answer a545557) and "View other members'
profile photos" (answer a1336818).
