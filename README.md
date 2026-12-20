# Madadkor — safer work migration planner

Madadkor is a multilingual (Tajik, Russian, English) web and Android app for planning work abroad. Users can enter education, skills, languages, work preferences, travel timing, and budget for AI-ranked destinations; the app also has visa checklists, live AI job search with source links, an AI review of job descriptions and screenshots, offline emergency contacts, and an assistant that accepts photos and voice messages and speaks replies.

For a detailed handoff covering the current architecture, screens, backend, data, separate Android prototype, and unfinished pieces, see [`client/PROJECT_GUIDE.md`](client/PROJECT_GUIDE.md).

Signed-in users can revisit their private assistant history and share workplace experiences in the Community room. Members can delete their posts or report posts to moderators. Reports are stored in `madadkor_reports` for manual review.

## App source

The shared Expo app is in [`client/`](client/). It builds for web and Android from one React Native codebase. The bundled country and SOS content comes from the original [`manifest.json`](manifest.json).

## Configure Supabase

The web build includes the Madadkor project URL and a browser publishable key. To use a different project, set both `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in your hosting provider’s build environment, then redeploy. For local overrides and Android builds, copy `client/.env.example` to `client/.env.local` and fill in both values.

In Supabase Auth URL Configuration, add the deployed site's root URL with a trailing slash and the same URL with `?auth=recovery` to Redirect URLs. Keep any existing local and Android callback entries. On a dedicated project, set Site URL to the primary hosted origin. Users should request a fresh confirmation or reset email after the change.

Keep the service-role key and Groq key in Supabase. The `migration-assistant` Edge Function reads its Groq key from the `GROQ_BACKUP_API_KEY` Edge Function secret.

## Run

```bash
cd client
npm install
npm run web
```

For Android development, install Android Studio/SDK and run `npm run android`. From `client/`, generate the Android APK and publish it through Netlify:

```bash
npm run android:apk && git push origin main
```

If the native Android project is missing, run `npx expo prebuild --platform android` first. The build copies the resulting APK to `client/public/downloads/madadkor.apk` and commits that file if it changed. Netlify serves the updated APK after the push deploys. It is locally debug-signed for hackathon/demo installs; use a private release keystore before public distribution.
# madadkor
