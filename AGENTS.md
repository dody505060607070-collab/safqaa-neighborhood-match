<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Administrative employees are a staff-only contact directory, not platform roles; detailed tasks enqueue immutable WhatsApp payloads in task_deliveries, dispatched immediately and by the existing cron, with ambiguous sends retained for review rather than retried blindly.
- Administrative office counts and real-request eligibility read through store-backed admin-data.ts; eligibility is calculated by the existing server rule, while demo request matches remain explicitly labeled and never imply actual delivery.
- App state lives in `src/lib/store.ts`; screens read/write only through it. For signed-in accounts `src/lib/cloud.ts` mirrors personal settings to `user_state`, and `src/lib/market.ts` mirrors requests/offers/chat messages and the office profile to the shared `market_*` / `office_profiles` tables (with realtime), so screens never talk to tables directly.
- Admin rights come only from `user_roles` (checked in cloud sync), never from client-editable state, so a signed-in user can't grant themselves admin.
- Request-to-office distribution is enforced server-side by `office_can_receive()` (RLS on market tables) and mirrored client-side by the pure `officeCanReceive` in `src/lib/matching.ts` (with tests); change both together.
- Office status/approval and entitlement are server-authoritative (`office_profiles_guard` trigger, `office_entitlement()`); offices cannot approve themselves.
- Mobile screens wrap in `MobileFrame` (max 480px on phones, widening to 760px at md and 920px at lg, RTL); admin screens use `AdminShell` (desktop) and require role `admin`.
- Unconnected services (SMS OTP, payments, WhatsApp, file storage) must show an explicit "not activated / demo" state, never fake success.
- SMS demo role selection is restricted by `demoRole` to client/office; it cannot grant admin authority because only verified cloud roles authorize administration.

- Owner (super_admin) role is granted only by a DB trigger when a confirmed auth phone matches `owner_phones`; never from client code. Packages, subscriptions and contract requests live in their own tables managed from /admin.
- Language (ar/en) and light/dark theme live in `src/lib/prefs.ts` (device-local, applied to <html>); translate UI strings through its `useT()` dictionary so new screens can be translated incrementally.
- The native apps are a Capacitor shell (`capacitor.config.ts`) loading the published URL, so web publishes update the apps without store resubmission.
- Notifications are rows written only by DB triggers (`notify`/`notify_admins`, not client-callable); screens read them via `src/lib/notifications.ts` with realtime.
- Admin analytics come from `app_events` (logged by `src/lib/track.ts`) and the admin-only `admin_metrics()` RPC; live presence uses the shared `safqa-presence` channel.
- Route head metadata goes through `seo()` in `src/lib/seo.ts`: pages are noindex unless their path is in `PUBLIC_PATHS`, which also drives canonical URLs and `/sitemap.xml`, so private pages never leak into search.
- Phone numbers are normalized to E.164 via `toE164` (which uses `toSaudiE164` for Saudi numbers) in `src/lib/phone.ts` (tested) before storage or comparison.
- WhatsApp server credentials live in the admin-only `whatsapp_config` row and are used only inside admin-checked server functions (`src/lib/whatsapp.functions.ts`); the API key is never returned to the browser.
- Owner/admin can also be granted by confirmed email via `owner_emails` (DB trigger), mirroring `owner_phones`.
- Phone push: devices register FCM tokens in `push_tokens` (`src/lib/push.ts`, native only); a per-minute cron hits `/api/public/push/dispatch` (cron-secret auth) which sends unpushed `notifications` rows through the Firebase connector and marks `pushed_at`.

- Request submission uses a persistent draft identity and awaits the acknowledged market write before navigating; retries must not create a second row.
- Team and task screens access durable state through store wrappers backed by work.ts; membership RPCs and task RLS enforce permissions, and team roles never imply platform admin authority.
- Private attachment paths are stored on requests/messages; signed URLs are short-lived and Storage RLS follows the containing record's read access.
- Account deletion accepts only a literal confirmation, takes identity from authenticated middleware, removes owned files through Storage, cleans app rows transactionally, then deletes the auth identity; sign-out clears cached personal state.
- Phone sign-in uses WhatsApp codes (`src/lib/phone-auth.functions.ts`, rules in `src/lib/otp.ts`, service-only `phone_otps`); a verified code creates/uses a phone-confirmed account and returns a one-time magic-link token, so owner_phones admin rights come only from a really verified number.
- Sign-in is phone-only (WhatsApp code); `/auth/account` just redirects. Phones are normalized with `toE164` (Saudi default, other countries allowed) so non-Saudi staff numbers can sign in.
- Staff phones live in `owner_phones(phone, role)`; only super_admin may change them via `staff_phone_set/remove/list` RPCs, roles apply only to confirmed auth phones.
- Support tickets/complaints live in `support_tickets` (RLS: owner + staff); triggers notify admins on create and the user on reply. Screens use `src/lib/support.ts`.

- Restore personal state and server-verified roles before choosing accountDestination; office_profiles establishes returning office identity so device-local role cannot override an existing account.
- Per-office admin detail and safe public office profiles use scoped RPCs through store wrappers; measured activity labels distinguish views, sessions, conversations and offers rather than implying completed transactions.
- Phone OTP resolves an existing auth identity by normalized phone through a service-only RPC after code consumption, preserving returning-account data and roles.
- Office documents use private attachment storage and a staff-only linked-document read policy; notificationRecipient prioritizes the nominated office delivery phone.
- Performance: store skips unchanged data and batches saves; hidden tabs pause refreshes; big location data loads only where needed (see src/lib/AGENTS.md).
- Maps use the Google Maps connector: place display via Maps Embed (`src/lib/maps.ts`), office pin picking via Maps JS, geocoding only through the signed-in `geocodePlace` server function; maps are skipped on credential-bearing `-devserver-` hosts so preview keys never reach Google.
- Offices contact requesters through request-linked chats (client replies allowed once the office has written, enforced in market_messages RLS); retired offer/property routes redirect, and an empty office types/purposes list means "all" in both `office_can_receive()` and `matching.ts`.
