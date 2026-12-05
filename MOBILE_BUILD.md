# Building Arrow Escape as a Native Android / iOS App (Capacitor + Google AdMob)

Arrow Escape is pre-configured with **Capacitor**, **Native Google AdMob (`@capacitor-community/admob`)**, **Native Haptics**, **Status Bar**, and **Android Hardware Back Button** support.

## 1. Prerequisites
- Node.js 20+
- **Android Studio** (for Android `.apk` / `.aab` Google Play builds)
- **Xcode** on macOS (for iOS App Store builds)

## 2. Build & Sync Web Assets into Native Projects
```bash
npm install
npm run build
npx cap add android
# Optional for iOS (macOS only):
# npx cap add ios
npm run cap:sync
```

## 3. Configure Your Google AdMob App ID (Required before release)
In `android/app/src/main/AndroidManifest.xml`, inside `<application>`, add your AdMob App ID:
```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
```

On iOS (`ios/App/App/Info.plist`), add:
```xml
<key>GADApplicationIdentifier</key>
<string>ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY</string>
```

## 4. Set Live AdMob Unit IDs & Google Analytics
Set the following environment variables in your production server / build environment:
- `AD_PROVIDER=admob`
- `AD_APP_ID=ca-app-pub-...`
- `AD_BANNER_UNIT_ID=ca-app-pub-.../...`
- `AD_INTERSTITIAL_UNIT_ID=ca-app-pub-.../...`
- `AD_REWARDED_UNIT_ID=ca-app-pub-.../...`
- `GA_MEASUREMENT_ID=G-XXXXXXXXXX`

## 5. Open in Android Studio / Xcode and Build APK or AAB
```bash
npm run cap:android
# or
npm run cap:ios
```
In Android Studio: **Build → Generate Signed App Bundle / APK** to publish to Google Play Console.

## 6. Cloud `.aab` Auto-Build (GitHub Actions — No Android Studio Needed)
This project includes `.github/workflows/build-aab.yml`. Push this repository to GitHub and open the **Actions** tab → **Build Android AAB (Play Store)** → **Run workflow**.

### Optional GitHub Repository Secrets (Settings → Secrets and variables → Actions)
- `ADMOB_APP_ID`: Your live AdMob App ID (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`)
- `VITE_API_BASE_URL`: Your deployed backend URL (so the native app loads live AdMob unit IDs from `/api/ads-config`)
- **For Play Store Signed `.aab`** (if omitted, an unsigned release `.aab` + debug `.apk` are built):
  - `ANDROID_KEYSTORE_BASE64`: Base64-encoded `.jks` / `.keystore` file (`base64 -w 0 release.keystore`)
  - `ANDROID_KEYSTORE_PASSWORD`: Keystore password
  - `ANDROID_KEY_ALIAS`: Key alias
  - `ANDROID_KEY_PASSWORD`: Key password

Once the workflow finishes, download **`arrow-escape-android-aab`** (`.aab` for Google Play Console) and **`arrow-escape-debug-apk`** (`.apk` for direct phone testing) from the **Artifacts** section at the bottom of the workflow run.

