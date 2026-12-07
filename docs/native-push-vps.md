# Native release configuration

The native shell must be rebuilt and synced with Capacitor 9 (including AppLauncher). Web code changes alone do not install native plugins. Preserve the existing domain, phone sign-in and optional reviewer sign-in.

## Server settings (VPS only, never commit values)
- `FCM_SERVICE_ACCOUNT_JSON`: service account JSON, either raw JSON or base64. Enable Firebase Cloud Messaging HTTP v1. Android uses FCM registration tokens.
- `APNS_KEY_P8`: Apple APNs signing key, raw PEM or base64; `APNS_KEY_ID` and `APNS_TEAM_ID` are required together.
- `APNS_BUNDLE_ID`: defaults to `com.safqa.app`; must match signing entitlements.
- `APNS_ENV`: `sandbox` for development-signed devices, otherwise production. iOS uses raw APNs device tokens, never the Firebase gateway.
- APNs HTTP/2 requires a real Node runtime on the VPS. The Lovable Worker preview skips this transport; it cannot prove iOS delivery.
- The existing Firebase gateway remains the fallback for FCM tokens when no direct Android service account is configured and both existing gateway secrets are present. Missing platform settings do not throw.
- `VITE_SITE_URL` is the shared browser/SSR public origin; `SITE_URL` is a server fallback. Keep both identical if setting the server fallback. Default remains the current domain.
- `VITE_SUPPORT_WHATSAPP`: official support phone, including country code. No support number has been invented; until supplied, deletion requests use `/contact`.

No database migration is needed: existing push token platform fields, RLS and account-deletion cleanup already cover this change. Keep the existing authenticated per-minute dispatch job and cron secret.

## Release checks on actual devices
1. Enable native push entitlements and Firebase Android configuration in the separate shell, sync Capacitor, rebuild/sign Android and iOS.
2. Sign in, submit the first request (or approve an office); the friendly permission sheet appears once. The privacy toggle remains available, including analytics consent.
3. Confirm token storage with `android`/`ios`, foreground/background delivery, sound and Android channel `safqa_default`.
4. Fully close the app, tap a notification, confirm its internal destination opens. Reopen with permission already granted: registration refreshes without a prompt.
5. Disable push or sign out: only this device's token is removed. Delete the account: existing authenticated cleanup deletes all owned tokens along with application data.
6. Verify notches, gesture bars, keyboard/chat composer, external phone/mail/WhatsApp/maps links and absence of store promos/cookie banner.

The public deletion page states the requested 30-day backup purge policy. This is a hosting retention obligation, not an automated backup purge implemented by this web change; configure and verify VPS backup retention accordingly. Legal retention depends on applicable statutory periods.

Deploy this code and configure these settings on Hostinger separately. No VPS deployment, credential installation, real device delivery or backup purge is claimed by changes in Lovable.