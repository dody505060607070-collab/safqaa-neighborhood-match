# Native release polish — 2026-12-07
- [x] Direct FCM/APNs delivery implemented and transport/JWT tests passed; live VPS delivery still requires credentials.
- [x] Capacitor 9, startup listeners, token refresh/cleanup and contextual permission sheet; lifecycle tested with mocked native plugin.
- [x] Native-only consent/promo/external-link/safe-area polish; browser presentation simulation passed, physical devices untested.
- [x] Public deletion page, EN/UR translations and shared site URL; desktop/mobile deletion → English → contact flow passed, sitemap and cron rejection verified.
- [x] Owner chose /contact support form only for deletion requests outside the app; no WhatsApp number/link or pending number setup.
- [x] Automated tests and browser verification completed; no login/domain/config changes or database migration.
- [ ] Deploy to VPS, configure direct push and verify actual device receipt/cold start, plus the stated 30-day backup retention: requires server credentials/deployment access, signed native builds and devices.

# App Store readiness — 2026-12-03 15:53 UTC
- [x] Implement opt-in reviewer phone/code sign-in with server-only secrets, timing-safe comparison, existing attempt limits and client-only identity; six mocked server-flow tests passed, real reviewer sign-in awaits configuration.
- [x] Add conversation/message reports and user blocking; real signed-in message report appeared and was closed in admin UI, block persisted and direct message insert was denied, unblock persisted after reload; test rows and temporary admin role removed.
- [x] Hide paid subscription prices/actions in the iOS native shell; neutral text replaces contract form and office subscription guidance, web form remains; browser verified the iOS/web contrast without runtime errors.
- [x] Update only /legal's requested draft/version line to version 1.0 and 3 December 2026; browser verified it.
- [x] Prepare a single repeatable SQL handoff for all three database changes, without real data; 136 tests passed and latest preview build is clean.
- [ ] Activate and verify real reviewer sign-in: REVIEW_PHONE and REVIEW_CODE are not configured; secure form was declined.
- [ ] Deploy code and apply the SQL on Hostinger VPS: requires the owner's deployment/database access; changes here update Lovable Cloud only, not the VPS.

# Previous request — 2026-12-03 02:15 UTC
- [x] Confirm new WhatsApp instance `safqa_new`: authenticated connection check returned HTTP 200 and state `open`.
- [x] Verify application flows: 122 tests passed; real temporary request/support save and UI readback succeeded, 49 signed-out and 20 admin routes had no page errors; temporary records/roles removed and read back absent.
- [x] Verify real login-code receipt: sent once through the app; owner confirmed the WhatsApp code arrived. Full phone-code verification/sign-in still needs the owner to enter their code in the app.
- [x] Restore missing managed dispatch schedule: `safqa-notifications-dispatch` active every minute; authenticated endpoint returned 200, unauthenticated caller rejected; native push receipt untested (no devices).
- [x] Prepare updated source/release handoff and dated readiness report without secrets; historical SQL retained separately as reference, not a current database export.
- [ ] Complete VPS migration and native-store upload: requires destination access, database/Storage exports, developer accounts and native signing/push configuration.

# Previous pairing request
- [x] Old stuck pairing session superseded by the owner's newly provisioned `safqa_new`; new phone session is now connected. No other EVO services were changed.

# Previous request — 2026-12-03 03:31
- [x] Review the duplicate 03:35 log; it contains the same checklist with no additional requirements.
- [x] Confirm every app map uses free OpenStreetMap; live request/coverage maps loaded tiles and search successfully with zero Google Maps requests.
- [x] Verify WhatsApp credentials and real admin QR generation; QR now refreshes automatically. Phone linking and real message delivery await the owner scanning a QR code.
- [x] Audit 49 signed-out routes, 41 isolated client/office screens and 20 admin routes; complete a real request and public-support flow, then delete every temporary record. All 122 tests pass and the build is clean.
- [ ] Restore remaining data: the three previously confirmed staff phones are restored. No data exports were uploaded and the source project's database is not accessible here; remaining records await the owner's CSV/database and Storage exports.

# Transfer package — 2026-12-03
- [x] Package current source and public media without secrets, repository metadata or generated output.
- [x] Provide Arabic transfer checklist and a ready-to-send Hostinger agent brief.
- [x] Validate package contents and checksums.
- [ ] Complete destination migration: blocked on owner database export, Storage downloads, destination access and replacement service credentials.

# Roadmap
## Log 2026-11-16 17:29
- [x] Office signup: real commercial registration or FAL license number + document required (no trial license)
- [x] Farm icon = palm trees only
- [x] Quick, elegant "مرحبًا، [name]" greeting right after sign-in
- [x] Request location page: old layout with collapsible arrows (city → town → districts); multiple districts outlined on map instead of pins
- [x] Office signup: remove map location; add logo + office photo
- [x] Modern Saudi wording (welcome tagline, replace «الميزانية», «طلبك النشط» → «طلبات عقارك», new-request button text & overlapping arrow)
- [x] Opening screen redesign, sharp high-quality logo, near-black (not grey) background
- [x] 5 generated premium background photos used instead of plain backgrounds
- [x] Welcome page: logo + tagline at top center
- [x] Home header logo bigger/nicer, high quality everywhere (same logo)
- [ ] Live checks still needed: office form with a real office account, greeting after a real WhatsApp sign-in (overlay itself verified)
## Log 2026-11-15 04:04
- [x] Whole-page English/Urdu translation (every rendered text incl. dashboard; 931 new dictionary entries incl. system notifications). Public pages checked in EN/UR; signed-in dashboard pages not opened (no admin session); AI-made translations need native review.
- [x] Dashboard night/day switch in the header
- [x] Office journey: intro + «تعاقد معنا» → one form → thank-you; admin office page: in-app message, WhatsApp, approve, set duration (not tested with a real account)
- [x] Office portal only: الطلبات، حسابي (office data, end date, areas)، مركز المساعدة
- [x] Seeker screens pure black, house photos/patterns removed, rounded corners everywhere
- [x] Log 2026-11-14 20:35: removed «كيف تعمل صفقة», office tasks/team/subscription pages (old links go to office home), added subtle gold line-art behind dark screens. Build OK, 86 tests pass.
- [x] Log 2026-11-14 20:21: dashboard split (seekers / offices pages + regrouped menu), single logo & language on desktop/mobile, removed nearby-offices section, owner-set trial/subscription durations, removed rooms/baths and extra-details step (also from dashboard), folding region chooser, hand-drawn animated request icons. 86 tests pass; signed-in dashboard screens not opened (no session).
- [ ] Log 2026-11-14 04:03: approved 35-item plan remains in progress, NOT complete. Added durable staff-only records, audit triggers, report/response/rating tables, subscription lifecycle RPC and reason validation, morning queue and Riyadh scheduling, period metrics RPC; workspace/quality pages, real operations/contracts, office selector, global office search, saved request filters, request reasons/office links, office history, private contract/docs, ticket assignment/priority/history/rating/templates, workload suggestion, legal/FAQ EN/UR and native URL fix. 69 tests pass; public signed-out/mobile guards and translated legal page checked, not authenticated save/read flows.
- [ ] Authenticated validation for all new operations requires user to sign in in preview: --self mint failed because requesting user's email has no matching auth account. No alternative account was selected. Multi-account permissions, billing/contract/ticket/file persistence remain unverified.
- [ ] Remaining approved-plan implementation: complete delegated office market permissions + UI, safe admin MFA/CSP, full translation review/editor, full paginated audit with employee lookup, server notification deadline scheduling, complete branch validation, automated multi-account fixtures, final schema checks. No background implementation runs after this turn.
- [ ] External approved-plan dependencies: real device/store developer accounts & FCM/APNs config; owner address/prices/legal approval; WhatsApp recipient consent/verified delivery; independent restore environment and backup. Docs added, actual restore and store publication NOT performed.
- [x] Log 2026-11-14 03:56: black/gold full-bleed opening with independently clipped original-logo SVG layers, house reveal, fixed RTL word slots, 4.75-second first / 1.35-second repeat modes and reduced motion; account routing preserved, consent hidden only during opening, native background matched. Desktop/mobile/reduced-motion and repeat navigation verified without runtime errors; 13 timing/auth tests pass, build OK. Source remains raster inside SVG masks, not an exact editable vector reconstruction; native-device launch still needs a store build.
- [x] Logs 2026-11-14 03:38/03:39: grouped desktop/mobile admin navigation; branded illustrated admin/office cards; 354 bilingual dictionary entries and shared translation fixes; 13 authenticated admin screens checked in English/Urdu, office preview and request drawer verified; 63 tests pass, build clean; three revoked-office access warnings fixed with restrictive RLS and cache refresh; unnecessary public/internal function execution revoked; 35 optional suggestions delivered in the Arabic report.
- [ ] Full translation still needs editorial review of legal/FAQ long copy, generated task descriptions, remaining office/client conditional states and location labels; not complete.
- [ ] Security revocation policies applied/read back and pure rules tested; role-specific database end-to-end check needs disposable approved/suspended office and customer fixtures. Remaining database advisor warnings reviewed at category level only (24 notices, including intentional public profile/authenticated functions).
- [x] Log 2026-11-14 03:20: 13 regions / 4,365 distinct city-settlement names and district source imported; admin choices saved/read back and deactivated with real owner session; office/client preview selectors and read-only fixtures, Urdu locale/RTL and shared translation wiring, canonical/sitemap correction and opt-in analytics; 59 tests pass, dependency scan clear, four private lookup exposures fixed.
- [ ] Full page-by-page English/Urdu translation completion and every preview-state verification remain unfinished; missing dictionary strings must be translated and reviewed, not claimed complete.
- [ ] Real Riyadh contact address and legal approval need owner-provided details; never invent an address or claim absolute security.
- [x] Logs 19:15: MotionSites connected and catalog consulted (full prompts blocked by account's exhausted free allowance); logo-gold identity with restrained green, enlarged original-logo full/mark/signature variants and shared motion applied; authenticated admin/account desktop/mobile and reduced-motion checks pass, no runtime errors.
- [x] Log 17:16: role-specific sign-in restore, existing-phone identity reuse, durable office contact/profile save, private office documents and real per-office metrics; owner navigation, signed-out guard and directory-to-detail flow verified on desktop/mobile, 52 tests pass; temporary office removed.
- [ ] End-to-end client/office phone-code sign-in and city-matched recipient delivery require a connected WhatsApp number; never report an accepted send as delivered.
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

- [x] تسريع التطبيق ومنع التعليق: حفظ مجمّع، تجاهل البيانات المكررة، إيقاف التحديث عند إخفاء الصفحة، صور WebP، تحميل قوائم المدن عند الحاجة.

- [x] صفحة المستخدمين في الإدارة + تحويل عميل إلى مكتب

- [x] Restore premium photos (welcome, home hero, partner card, offer rows) with new generated images
- [x] Slower, smoother opening; tagline typed letter by letter
- [x] Back arrow from sign-in returns to the explore page
- [x] Premium icons for request purpose/type/category
- [x] New/used question for apartment, villa, floor

## Log 2026-11-16 16:27
- [x] Remove thin gold vertical line (welcome); lighten black background and logo background slightly
- [x] Admin: offices page (click office → full detail → approve with period → WhatsApp notice); clients + requests page; delete requests/clients, suspend accounts
- [x] Admin: edit office coverage (cities/districts); office logo + contact numbers visible to admin
- [x] Property types: add استراحة، شاليه، مزرعة (استراحة/شاليه have new/used)
- [x] Cities only الرياض و القصيم, chip picker; districts of chosen city only; multiple districts → pins on map
- [x] Request form order: purpose → category → type → condition; compact, centered sticky step indicator, each step fits phone screen
- [x] Thank-you page: «استكشف الآن» button
- [x] Remove demo/sample content from the live site
- [x] Requests now notify admins + matching offices (server rule); [ ] live check needs a real request from a signed-in phone

## Log 2026-11-16 18:17
- [x] Fresh start: remove all requests, accounts and activity; keep admin numbers/emails as admins and settings
- [x] Admin numbers directory (seekers + offices) with a profile page per person
- [x] Admin can switch an account between seeker and office (both directions), reflected everywhere
- [x] Office WhatsApp: full request details + direct WhatsApp link to the seeker + app link
- [x] Office WhatsApp on signup («تم استلام طلبك من صفقة») and on approval
- [x] Store readiness: app address on main domain, release checklist updated
- [ ] Live check: a real office signup + approval + matching request to see the WhatsApp messages arrive (needs real accounts)

## Log 2026-11-16 19:00
- [x] Swipeable bottom tabs that follow the finger; floating glass tab bar with gliding pill
- [x] Glass + rounded surfaces, headers and footers across the phone app
- [x] Home: no generic «مرحبًا بك»; only «مرحبًا، [الاسم]» for a signed-in person
- [x] Feed-style content entrances, sliding screen changes, button motion; faster taps via link preloading

## Log 2026-11-19 02:03
- [x] Office signup: drop office logo and office photo uploads
- [x] Real public support page (support URL for the stores) with a contact form that reaches the admin dashboard
- [x] One app download link (safqa.website/app) that opens Google Play / App Store per device, «قريبًا» until the store pages exist
- [x] Store listing kit: icon, Play feature graphic, phone screenshots for both stores, Arabic/English descriptions
- [ ] Publish on Google Play / App Store, then fill the two store links (blocked: owner's Google Play + Apple developer accounts, store contact email, a test phone for store reviewers)
