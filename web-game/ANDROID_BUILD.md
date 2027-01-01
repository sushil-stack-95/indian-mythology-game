# Website + Google Play Store Android Build Pipeline

This single `web-game/` project builds **both** your **playable Website** and your **Google Play Store Android `.aab`/`.apk`** (via Capacitor + Android Studio + AdMob):

## 1. Website Build (Browser Play & Testing)
```bash
npm install
npm run build   # Outputs static site to dist/
```
Deploy `dist/` to Vercel, Netlify, Cloudflare Pages, or AWS S3/CloudFront for instant browser testing and sharing.

## 2. Android Play Store Build (Capacitor + AdMob + Android Studio)
1. Install Capacitor & official AdMob plugin inside `web-game/`:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
   npm run build
   npx cap add android
   ```
2. Update `capacitor.config.ts` and `android/app/src/main/AndroidManifest.xml` with your real Google AdMob Android App ID.
3. Sync web assets & open Android Studio (already installed at `C:\Program Files\Android`):
   ```bash
   npm run build && npx cap sync android && npx cap open android
   ```
4. In Android Studio: **Build -> Generate Signed Bundle / APK -> Android App Bundle (`.aab`)** for Google Play Console upload.
