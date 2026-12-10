# Safqa mobile apps (branch `mobile-app`)

This branch holds only the native shells (Capacitor) for iOS and Android.
The website itself lives on `main` (managed by Lovable). The apps open
https://safqa.website, so website changes reach the apps without a new build.

## Builds (GitHub Actions)
- iOS → TestFlight: push a commit to `mobile-app` whose message contains `[ios]` (needs secrets APPLE_TEAM_ID, ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8_BASE64)
- Android → signed .aab: push a commit to `mobile-app` whose message contains `[android]` (needs secrets ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD); download the .aab from the run's Artifacts.

Never commit keystores (*.jks), keystore.properties or *.p8 keys.

## Changing the domain later
1. Point the new domain at the VPS and keep https://safqa.website redirecting (301) to it, so already-installed apps keep working.
2. GitHub → Settings → Secrets and variables → Actions → Variables → add `APP_URL` = `https://new-domain`.
3. Push a commit with `[ios] [android]` in its message and submit the new builds.

## Android package
Google Play package name is `com.safqa.realestate` (the name `com.safqa.app` was already taken on Play).
iOS keeps the bundle ID `com.safqa.app`. Both are registered in the same Firebase project.
