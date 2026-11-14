# Data rules
- Administrative extension records use admin-operations through store wrappers; server triggers preserve actor/audit history and subscription RPCs own entitlement changes so screens cannot invent authority.
- Office approval revocation removes historical marketplace reads and clears cached office history; expiration alone preserves approved-office history while blocking new distribution.
- Catalog options are deactivated, not deleted, to preserve historic IDs; edits remain verified-staff-only.
- Design previews use isolated fixtures without real sessions, persistence, cloud writes or analytics.
- Background refreshes use `changedOnly` and `visibleInterval`; location lists stay in `regions.ts` and English place names load lazily, so syncing never re-renders every screen.
- App images ship as WebP (logos lossless) for lighter pages with no visible quality change.
- Admin user list and client-to-office conversion use staff-only RPCs via store wrappers; an office_profiles row outranks a saved client role.
- An account-type choice made right before sign-in (roleIntent) is applied once by cloud restore and beats an older saved role; a real office_profiles row still wins.
