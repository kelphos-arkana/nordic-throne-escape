# Android APK build

This repository can build an Android APK wrapper around the published web game using Capacitor.

## Important: the game must be published first

The APK opens the game from a public HTTPS address. It is an Android app shell, but the game itself is still hosted online. An internet connection is required, and changes published to the website appear in the app without rebuilding the APK.

This first setup does not make the game playable offline. Offline support requires a separate project because the current app uses TanStack Start and is not configured as a static offline bundle.

## Build an APK with GitHub Actions

1. Publish the game from Lovable and copy its public HTTPS URL. Use the actual published URL, not an editor or preview URL that requires signing in.
2. Open the repository on GitHub.
3. Go to Actions and select Build Android APK.
4. Select Run workflow.
5. Paste the public HTTPS URL into app_url and start the workflow.
6. When the workflow finishes, open its run page and download the nordic-throne-escape-android artifact.
7. Extract the ZIP file. It contains app-debug.apk.
8. Send the APK to the Android phone and open it. Android may ask you to allow installation from that source.

## App identity

- App name: Nordic Throne Escape
- Android application ID: com.arkanacrafts.nordicthroneescape

The workflow builds a debug APK for personal testing. A signed release APK/AAB for Google Play can be configured later.
