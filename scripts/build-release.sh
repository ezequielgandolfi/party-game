#!/usr/bin/env bash
# Builds release/party-game-<version>.tar.gz, which install.sh and the updater download.
set -euo pipefail
cd "$(dirname "$0")/.."

version="${1:-}"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Usage: scripts/build-release.sh <x.y.z>" >&2; exit 1; }

APP_VERSION="$version" node scripts/build.mjs
rm -rf release/party-game
mkdir -p release/party-game
cp -R dist release/party-game/app
cp -R deploy release/party-game/deploy
mkdir release/party-game/voice
cp tools/voice/package.json tools/voice/package-lock.json release/party-game/voice/
echo '{ "type": "module" }' > release/party-game/package.json
echo "$version" > release/party-game/VERSION

name="party-game-$version.tar.gz"
COPYFILE_DISABLE=1 tar --no-xattrs -czf "release/$name" -C release party-game
rm -rf release/party-game
if command -v sha256sum >/dev/null; then sum=(sha256sum); else sum=(shasum -a 256); fi
(cd release && "${sum[@]}" "$name" > "$name.sha256")
echo "release/$name"
