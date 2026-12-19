# Madadkor — safer work migration planner

Madadkor is a multilingual (Tajik, Russian, English) web and Android app for planning work abroad. Users can enter education, skills, languages, work preferences, travel timing, and budget for AI-ranked destinations; the app also has visa checklists, live AI job search with source links, an AI review of job descriptions and screenshots, offline emergency contacts, and an assistant that accepts photos and voice messages and speaks replies.

For a detailed handoff covering the current architecture, screens, backend, data, separate Android prototype, and unfinished pieces, see [`client/PROJECT_GUIDE.md`](client/PROJECT_GUIDE.md).

Signed-in users can revisit their private assistant history and share workplace experiences in the Community room. Members can delete their posts or report posts to moderators. Reports are stored in `madadkor_reports` for manual review.

## App source

The shared Expo app is in [`client/`](client/). It builds for web and Android from one React Native codebase. The bundled country and SOS content comes from the original [`manifest.json`](manifest.json).

## Configure Supabase

1. Copy `client/.env.example` to `client/.env.local`, then fill in your Supabase project URL and **publishable** key. Never put a service-role key or Groq key in `EXPO_PUBLIC_*` variables.
2. The `madadkor_profiles_and_plans` migration has been applied to the selected project. It adds the Madadkor plan table and language field while retaining the project's existing profile columns.
3. In Supabase Auth, enable email sign-up and Google/GitHub providers. Add `madadkor://auth/callback` and the web URL (for local preview, `http://localhost:5173/**`) to the redirect allow list.
4. In the GitHub OAuth App settings, set the callback URL to `https://pjlnvsnzbkykpvhmtlye.supabase.co/auth/v1/callback`. The GitHub client ID/secret belong in Supabase Auth provider settings; the app requests `read:user user:email`.
5. The authenticated `migration-assistant` Edge Function is deployed. Add `GROQ_API_KEY` as a Supabase Edge Function secret to enable worldwide destination matching, live job search, photo analysis, and multilingual voice transcription. The Groq key stays on the server. Replies use the device's text-to-speech voices. Add it in Supabase Dashboard → Edge Functions → Secrets; do not put it in app environment variables.
6. Restart Expo after changing environment variables.

AI requests require the `GROQ_API_KEY` Edge Function secret. Account creation, saving plans, and community posts use Supabase directly. Google/GitHub provider credentials must also be added in Supabase Auth settings before those live integrations work. Do not ask users to upload passport or identity documents.

## Run

```bash
cd client
npm install
npm run web
```

For Android development, install Android Studio/SDK and run `npm run android`. To generate a debug APK locally:

```bash
npx expo prebuild --platform android
npm run android:apk
```

The resulting standalone APK is `client/android/app/build/outputs/apk/release/app-release.apk`. It is locally debug-signed for hackathon/demo installs; use a private release keystore before public distribution.
# madadkor
