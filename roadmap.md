# Roadmap
- [ ] Finish desktop and signed-in page audit (54 mobile routes checked in demo; admin account needed)
- [ ] Verify authenticated request/offer/chat journeys (needs signed-in preview account)
- [ ] Implement durable request/chat attachments (currently explicitly unavailable)
- [ ] Implement verified permanent account deletion (currently explicitly unavailable)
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
- [ ] Real SMS sign-in (deferred by user: email + Google sign-in for now)
- [ ] In-app card payment (deferred by user: manual contracts for now; Paddle recommended when ready)
- [x] Real notifications (offers, messages, requests, office status, contracts) + live bell
- [x] Admin insights: live presence, daily report, wins/losses, exits, CSV export; look preview; WhatsApp setup page
- [ ] WhatsApp via user's Hostinger server (needs server type, instance, API URL, key)
- [ ] Phone push notifications (needs Firebase account + native app build)
- [ ] Staff roles, task inbox, automations, morning report delivery by WhatsApp

## Production readiness (log 2026-11-13 12:45) — remaining
- [ ] Use `toSaudiE164` in all phone inputs/auth
- [ ] Server-side rate limits (login, request creation, contact reveal) — needs edge/KV choice
- [ ] Strict CSP after testing; MFA for admin accounts
- [ ] Idempotency key on request creation; pagination on market lists
- [ ] Performance measurement (LCP/INP/CLS) on real devices
