#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."
android_dir=client/android
apk="$android_dir/app/build/outputs/apk/release/app-release.apk"
download=client/public/downloads/madadkor.apk

(cd "$android_dir" && ./gradlew :app:assembleRelease)
test -s "$apk"
mkdir -p "$(dirname "$download")"
if ! cmp -s "$apk" "$download"; then
    temp="$(mktemp "$(dirname "$download")/.madadkor-apk.XXXXXX")"
    trap 'rm -f "$temp"' EXIT
    cp "$apk" "$temp"
    chmod 644 "$temp"
    mv -f "$temp" "$download"
fi

git add -- "$download"
if ! git diff --cached --quiet -- "$download"; then
    git commit --only -m "Update Android APK download" -- "$download"
fi
printf '%s\n' 'APK ready. Run git push to publish it.'
