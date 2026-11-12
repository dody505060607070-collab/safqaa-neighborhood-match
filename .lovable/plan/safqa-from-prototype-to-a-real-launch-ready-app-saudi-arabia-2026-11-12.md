# SAFQA: from prototype to a real launch-ready app (Saudi Arabia, Google Play + App Store)

Keep the current simple, fast, consistent look. Grow the product underneath it.

## 1. Real shared marketplace
- Customer requests, office offers, chats, saved items, reports and support tickets move from per-device demo data to shared cloud records.
- Offices receive matching customer requests automatically (same matching rules as today, run on the server).
- Live updates: new offers and chat messages appear without refreshing.
- Customer phone stays hidden from offices until the customer shares it (current rule kept).
- Demo data stays visible only while the app is empty, labelled «بيانات تجريبية».

## 2. Sign-in (phone + email/Google)
- Phone number with a real SMS code (needs an SMS provider connection: Twilio, or Unifonic for Saudi numbers). The demo code 123456 is removed once connected.
- Email/password and Google stay as alternatives.
- Account type: customer or real-estate office, chosen once.

## 3. Owners (Super Admin)
- +201222576172 and +966558654332 become Super Admins, but only after they sign in with a real SMS code to that number (so nobody can claim the number without owning it).
- Super Admin dashboard (desktop): overview numbers (users, offices, requests, offers, active subscriptions, revenue), full lists with search/filter, office approval/rejection with documents, users suspend/restore, reports and support tickets, subscription management, activity log.
- Super Admins can add/remove other admins.

## 4. Office subscriptions and contracting
- Only real-estate offices pay. Customers stay free.
- Two paths, both available:
  - Pay inside the app: monthly / yearly packages by card.
  - Contract request: office sends a "contract with us" form (company, contact, city, needs); owners see it in the dashboard, follow up, and activate a subscription manually with an end date.
- Free trial for new approved offices, then a clear "trial ended" state (already designed).
- Offices without an active subscription cannot see new requests or send offers.
- Prices are not decided yet: packages and prices become editable by owners from the dashboard; until set, the pay button shows "الأسعار قريبًا — تواصل معنا للتعاقد".

## 5. Ready for the stores (Saudi Arabia)
- Arabic-first, right-to-left, prices in SAR, Saudi phone format.
- In-app account deletion (store requirement) already exists; wire it to remove real data.
- Privacy / terms pages, app icon and splash prepared; packaging the app for the stores is done outside Lovable.
- Note: Apple may require office subscriptions paid inside the iPhone app to use Apple's own payment. The contract path avoids that; we decide before submission.

## What I will ask you to connect during the build
- SMS provider (Twilio or Unifonic) for phone codes.
- Payments: I will run the provider check and propose one; you approve the setup.
- Optional later: WhatsApp Business for notifications.

## Still needed from you
- Package names and prices (can be added later from the dashboard).
- Original logo.
- Legal review of terms and privacy.

## Technical section
- Tables: profiles, user_roles (admin, super_admin, office, client), offices, office_coverage, requests, offers, threads, messages, favorites, reports, tickets, contract_requests, plans, subscriptions, audit_log; RLS on all, grants per table; has_role security definer.
- Matching (`officeCanReceive`) moved into a server function / SQL view; office read access to requests gated by approved status + active subscription.
- Super admin seeding: trigger on phone confirmation assigns super_admin when `auth.users.phone` matches one of the two numbers (stored in a protected config table, not code).
- Store layer (`src/lib/store.ts`) swapped to query-based reads/writes; `user_state` sync kept only for drafts/preferences.
- Realtime on messages and offers with per-user filtering.
- Payments via Lovable built-in payments with webhook route under /api/public; subscriptions table updated from webhooks.
- Tests: matching, subscription gating, super-admin assignment rule.
