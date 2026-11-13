# Roadmap
- [x] Log 17:05: video-inspired glass dashboard, authenticated screenshots of admin pages, employee/task save/edit/upload/read/drag verification, package create/edit verification; 30 focused tests pass.
- [x] Log 2026-11-13 16:59: employee directory, detailed editable administration tasks (date/time, urgency, optional links/files), automatic WhatsApp queue, glass dashboard, packages and monitoring improvements, complete request details.
- [x] Verified new employee/task save, edit, private file upload/open, date/urgency/link persistence and status drag with owner's injected session; removed temporary test rows/files.
- [ ] WhatsApp recipient delivery is unverified: configured server reports disconnected; owner must link phone. Resend/history/review controls added; private message attachment URLs expire after 15 minutes.
- [x] Add verified-owner dashboard entry in account and return-to-app navigation (22 tests pass; signed-out access checked; owner session check needs preview sign-in)
- [ ] Complete launch audit requested in log 2026-11-13 13:08 (authenticated checks need preview sign-in; delegated marketplace access, strict CSP/MFA and device measurements remain pending)
- [ ] Finish desktop and signed-in page audit (54 mobile routes checked in demo; admin account needed)
- [ ] Verify authenticated request/offer/chat journeys (needs signed-in preview account)
- [x] Private request/chat attachments implemented; real-account upload/read remains unverified (needs preview sign-in)
- [x] Authenticated permanent account deletion implemented; destructive end-to-end check needs a disposable test account
- [x] Explain WhatsApp QR/instance integration; user chose to defer
- [x] Compare original design reference sheets with mobile pages
- [ ] WhatsApp notifications (deferred by user)
- [ ] App Store / Google Play packaging (needs developer accounts)
- [ ] Legal approval and final package prices (needs owner input)
- [x] Super admin role auto-assigned to the two owner phones after SMS verification (activates once SMS works)
- [x] Contract-request form for offices + owners' dashboard list
- [x] Packages editable by owners; "prices soon" state until set
- [x] Subscriptions + manual activation from dashboard
- [x] Logo + site icon
- [x] Shared marketplace (requests/offers/chats across accounts) + live updates + owners' office approval page
- [x] Phone-only sign-in via WhatsApp code; email and Google sign-in removed
- [ ] In-app card payment (deferred by user: manual contracts for now; Paddle recommended when ready)
- [x] Real notifications (offers, messages, requests, office status, contracts) + live bell
- [x] Admin insights: live presence, daily report, wins/losses, exits, CSV export; look preview; WhatsApp setup page
- [ ] WhatsApp via user's Hostinger server (needs server type, instance, API URL, key)
- [ ] Verify phone push delivery (Firebase connected; needs native app build and device)
- [x] Durable team invitations and task inbox; automatic office-review and contract-follow-up tasks
- [ ] Full delegated marketplace permissions for office staff (not yet implemented)
- [ ] Morning report delivery by WhatsApp (needs configured server and recipient consent)

## Production readiness (log 2026-11-13 12:45) — remaining
- [x] Use `toSaudiE164` in phone sign-in
- [ ] Server-side attempt limits — no standard limiter; needs agreement on limits and durable ad-hoc tradeoff
- [ ] Strict CSP and admin MFA (implementation pending; needs authenticated regression checks)
- [x] Retry-safe draft request identity and acknowledged cloud save; paginated request views and bounded market read batches
- [ ] Performance measurement (LCP/INP/CLS) on real devices
- [x] Owner emails granted admin (2 emails)
- [x] Phone push via Firebase (needs native build with google-services.json / APNs key)
- [x] Office team/task permissions enforced by database; invitations require confirmed email
- [ ] WhatsApp login codes: waiting for WhatsApp server details (link, instance, key) in admin → واتساب

## Log 2026-11-13 15:30
- [x] Remove email/Google sign-in; country picker for non-Saudi numbers
- [x] Admin page to add/remove owner and admin phones with roles
- [x] Complaints/support tickets reach the admin inbox with replies
- [ ] Owner to send the two final super-admin numbers (current: +201222576172, +966558654332)
- [ ] End-to-end city distribution check needs a real approved office account
- [ ] Extra admin features: waiting for owner approval of the proposed list
