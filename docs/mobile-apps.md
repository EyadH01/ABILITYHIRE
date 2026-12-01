# iOS and Android apps

The apps are the same React code inside Capacitor. The web must be finished first; the `ios/` and `android/` folders are added with these steps.

## Before you start

- Node 22. For iOS: a Mac with Xcode and an Apple Developer account. For Android: Android Studio and a Google Play Console account.
- Check `appId` in `frontend/capacitor.config.ts`. It cannot change after the first release.
- The production server must use HTTPS.

## Add the platforms

```bash
cd frontend
npm install @capacitor/core @capacitor/ios @capacitor/android
VITE_API_BASE_URL=https://your-server.example npm run build
npx cap add ios
npx cap add android
npx cap sync
```

`@capacitor/core`, `@capacitor/ios`, `@capacitor/android` and `@capacitor/cli` must have the same major version.

## Native functions

Create `frontend/src/platform/nativePlatform.ts` with the same `Platform` interface and `isNative: true`, and choose it in `frontend/src/platform/index.ts` with `Capacitor.isNativePlatform()`.

| Adapter | Plugin |
|---|---|
| `geolocation` | `@capacitor/geolocation` |
| `files` | `@capacitor/camera` and `@capawesome/capacitor-file-picker` |
| `share` | `@capacitor/share` |
| `openDirections` | `@capacitor/app-launcher` |
| `call` | `@capacitor/app-launcher` with `tel:` |
| `haptics` | `@capacitor/haptics` |
| `push` | `@capacitor/push-notifications` |
| `secureStorage` | `@aparajita/capacitor-secure-storage` (Keychain and Keystore) |
| `network` | `@capacitor/network` |
| `speech` | `@capacitor-community/text-to-speech` and `@capacitor-community/speech-recognition` |

Check that each plugin supports the installed Capacitor version, then run `npx cap sync`.

Permission texts, in English and Arabic:

- iOS `Info.plist`: `NSLocationWhenInUseUsageDescription`, `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSMicrophoneUsageDescription`, `NSSpeechRecognitionUsageDescription`
- Android `AndroidManifest.xml`: `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `CAMERA`, `RECORD_AUDIO`, `POST_NOTIFICATIONS`

## Sign-in

The apps send `X-AbilityHire-Client: native` and receive an access token (15 minutes) and a refresh token (30 days). The refresh token goes to `secureStorage`; each use replaces it, and using an old one signs that device out. The server already accepts the origins `capacitor://localhost` (iOS) and `https://localhost` (Android). Other origins go in `CORS_ORIGINS`.

## Deep links

Every screen has a stable URL. Install `@capacitor/app`, listen to `appUrlOpen` and pass the path to the router.

- iOS: add the Associated Domains capability `applinks:your-domain` and serve `/.well-known/apple-app-site-association`.
- Android: add an intent filter with `android:autoVerify="true"` and serve `/.well-known/assetlinks.json`.

## Run on a device

```bash
npm run build && npx cap sync
npx cap run ios --list      # shows the devices
npx cap run ios --target DEVICE_ID
npx cap run android --target DEVICE_ID
```

`npx cap open ios` and `npx cap open android` open Xcode and Android Studio. Choose your signing team in Xcode before the first run.

Test on a real device with VoiceOver and TalkBack, the largest system text size, reduced motion, both languages, and no connection.

## Icons

`npm run icons` creates every web icon and `public/icons/app-store-1024.png`. Use that file as the source for `npx @capacitor/assets generate`.

## Publish

### App Store

1. Create the app in App Store Connect with the same bundle ID.
2. In Xcode set the version and build number, choose Any iOS Device, then Product > Archive.
3. Distribute App > App Store Connect > Upload.
4. Test with TestFlight.
5. Fill in the privacy answers (location, documents, contact details), screenshots, the accessibility section, and both languages. Give the reviewers a test account.
6. Submit for review.

### Google Play

1. Create the app in Play Console.
2. In Android Studio: Build > Generate Signed App Bundle. Keep the upload key safe and out of the repository.
3. Upload the `.aab` file to Internal testing and test it.
4. Fill in Data safety, content rating, the store listing in both languages, and a test account.
5. Promote the release to Production.

Both stores require a way to delete an account from inside the app. The site does not have one yet.
