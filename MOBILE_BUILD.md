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
