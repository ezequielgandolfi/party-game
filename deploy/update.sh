#!/usr/bin/env bash
# Installs and updates the party game. Installed as /opt/party-game/bin/party-game-update and run as root by
# party-game-update.service when the host screen asks, by the party-game command, or by install.sh.
#
#   party-game-update                     handle a request from the host screen: update to the latest release
#   party-game-update --update [version]  download a release (the latest by default) and deploy it
#   party-game-update --from-dir <dir>    deploy an extracted release
set -euo pipefail

REPO="ezequielgandolfi/party-game"
OPT=/opt/party-game
DATA=/var/lib/party-game
REQUEST="$DATA/update-request"
ENV_FILE=/etc/party-game/party-game.env
SYSTEMD=/etc/systemd/system
KEEP=3
HEALTH_TIMEOUT=45

TARGET_VERSION=""

log() { echo "[party-game] $*"; }

# Lives in a root-owned folder, so the game can read it but never redirect what root writes.
status() {
  local message
  message="$(printf '%s' "$2" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr '\n\t' '  ')"
  mkdir -p "$OPT"
  printf '{"state":"%s","version":"%s","message":"%s","at":"%s"}\n' \
    "$1" "$TARGET_VERSION" "$message" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >"$OPT/.status.new"
  chmod 644 "$OPT/.status.new"
  mv -f "$OPT/.status.new" "$OPT/status.json"
  log "$2"
}

fail() {
  status failed "$1"
  exit 1
}

latest_version() {
  curl -fsSL -H 'Accept: application/vnd.github+json' "https://api.github.com/repos/$REPO/releases/latest" |
    sed -n 's/.*"tag_name": *"v\([0-9][0-9.]*\)".*/\1/p' | head -1
}

ensure_system() {
  if ! id party-game &>/dev/null; then
    log "Creating the party-game user"
    useradd --system --user-group --home-dir "$DATA" --shell /usr/sbin/nologin party-game
  fi
  mkdir -p "$OPT/releases" "$OPT/bin" "$DATA" /etc/party-game
  chown party-game:party-game "$DATA"
  chmod 750 "$DATA"
  if [ ! -f "$ENV_FILE" ]; then
    sed -e "s/^HOST=.*/HOST=${PARTY_HOST:-0.0.0.0}/" -e "s/^PORT=.*/PORT=${PARTY_PORT:-4700}/" \
      "$1/deploy/party-game.env" >"$ENV_FILE"
    chmod 644 "$ENV_FILE"
  fi
}

# Installs the Node the release asks for next to the app, leaving the system's (or zflow's) alone.
ensure_node() {
  local version="$1" dir="$OPT/node-$1" arch tmp name
  [ -x "$dir/bin/node" ] && return 0
  case "$(uname -m)" in
    x86_64) arch=x64 ;;
    aarch64) arch=arm64 ;;
    *) fail "The party game runs on x86_64 and aarch64, not $(uname -m)" ;;
  esac
  log "Installing Node $version"
  tmp="$(mktemp -d)"
  name="node-v$version-linux-$arch.tar.xz"
  curl -fsSL -o "$tmp/$name" "https://nodejs.org/dist/v$version/$name" || fail "Couldn't download Node $version"
  curl -fsSL -o "$tmp/SHASUMS256.txt" "https://nodejs.org/dist/v$version/SHASUMS256.txt" ||
    fail "Couldn't download Node's checksums"
  (cd "$tmp" && grep " $name\$" SHASUMS256.txt | sha256sum -c --quiet -) || fail "Node $version failed its checksum"
  rm -rf "$dir.partial"
  mkdir -p "$dir.partial"
  tar -xJf "$tmp/$name" -C "$dir.partial" --strip-components=1 --no-same-owner
  mv "$dir.partial" "$dir"
  rm -rf "$tmp"
}

voice_dir() { echo "$OPT/voice-$(sha256sum "$1/voice/package-lock.json" | cut -c1-12)"; }

# The speech engine that records Norbert's lines. Shared between releases, and only downloaded when it changes.
# The game works without it, with subtitles, so a problem here never stops an update.
ensure_voice() {
  local source="$1" dir arch
  dir="$(voice_dir "$source")"
  [ -d "$dir" ] && return 0
  case "$(uname -m)" in x86_64) arch=x64 ;; *) arch=arm64 ;; esac
  status installing "Installing the voice tools"
  [ "$(df -Pk "$OPT" | awk 'NR==2 {print $4}')" -gt 1500000 ] || {
    log "Skipped: Norbert's voice needs 1.5 GB of free disk space. Free some and run: sudo party-game update"
    return 0
  }
  rm -rf "$dir.partial"
  mkdir -p "$dir.partial"
  cp "$source/voice/package.json" "$source/voice/package-lock.json" "$dir.partial/"
  # Without install scripts: one of them would download large graphics card drivers.
  if (cd "$dir.partial" && PATH="$2/bin:$PATH" timeout 480 npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
    --loglevel=error --cache "$dir.partial/.npm"); then
    rm -rf "$dir.partial/.npm"
    find "$dir.partial/node_modules/onnxruntime-node/bin" -mindepth 3 -maxdepth 3 -type d \
      ! -path "*/linux/$arch" -exec rm -rf {} +
    chmod -R u=rwX,go=rX "$dir.partial"
    mv "$dir.partial" "$dir"
  else
    rm -rf "$dir.partial"
    log "The voice tools couldn't be installed, so Norbert only has subtitles for now. Try: sudo party-game update"
  fi
}

healthy() {
  local deadline=$((SECONDS + HEALTH_TIMEOUT)) HOST=0.0.0.0 PORT=4700
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  case "$HOST" in 0.0.0.0 | :: | "") HOST=127.0.0.1 ;; esac
  while [ $SECONDS -lt $deadline ]; do
    [[ "$(curl -fsS "http://$HOST:$PORT/version" 2>/dev/null || true)" == "$1" ]] && return 0
    sleep 1
  done
  return 1
}

activate() {
  local dir="$1" unit
  ln -sfn "$dir" "$OPT/current"
  ln -sfn "$OPT/node-$(cat "$dir/deploy/node-version")" "$OPT/node"
  if [ -f "$dir/voice/package-lock.json" ]; then ln -sfn "$(voice_dir "$dir")" "$OPT/voice"; else rm -f "$OPT/voice"; fi
  for unit in party-game.service party-game-update.path party-game-update.service; do
    install -m 644 "$dir/deploy/$unit" "$SYSTEMD/$unit"
  done
  # Replaced by renaming, so a copy of this script that's running keeps reading the old file.
  install -m 755 "$dir/deploy/update.sh" "$OPT/bin/.update.new" && mv -f "$OPT/bin/.update.new" "$OPT/bin/party-game-update"
  install -m 755 "$dir/deploy/party-game" "$OPT/bin/.cli.new" && mv -f "$OPT/bin/.cli.new" "$OPT/bin/party-game"
  ln -sfn "$OPT/bin/party-game" /usr/local/bin/party-game
  systemctl daemon-reload
  systemctl enable party-game.service party-game-update.path >/dev/null 2>&1
  systemctl reset-failed party-game.service party-game-update.path party-game-update.service 2>/dev/null || true
  systemctl start party-game-update.path
  systemctl restart party-game.service
}

prune() {
  local current dir
  current="$(readlink -f "$OPT/current")"
  # shellcheck disable=SC2012
  ls -1dt "$OPT"/releases/*/ | tail -n +$((KEEP + 1)) | while read -r dir; do
    [ "$(readlink -f "$dir")" = "$current" ] || rm -rf "$dir"
  done
  for dir in "$OPT"/node-*; do
    grep -qxF "${dir##*/node-}" "$OPT"/releases/*/deploy/node-version || rm -rf "$dir"
  done
  local wanted=""
  for dir in "$OPT"/releases/*/; do [ ! -f "$dir/voice/package-lock.json" ] || wanted+="$(voice_dir "$dir") "; done
  for dir in "$OPT"/voice-*; do [[ " $wanted" == *" $dir "* ]] || rm -rf "$dir"; done
}

# Installs an extracted release beside the running one, then swaps them, going back if it won't start.
deploy() {
  local source="$1" dir old from
  TARGET_VERSION="$(cat "$source/VERSION")"
  from="$(cat "$OPT/current/VERSION" 2>/dev/null || true)"
  status installing "Installing version $TARGET_VERSION"
  ensure_system "$source"
  ensure_node "$(cat "$source/deploy/node-version")"
  ensure_voice "$source" "$OPT/node-$(cat "$source/deploy/node-version")"
  dir="$OPT/releases/$TARGET_VERSION-$(date -u +%Y%m%d%H%M%S)"
  cp -r "$source" "$dir"
  chown -R root:root "$dir"
  chmod -R u=rwX,go=rX "$dir"
  touch "$dir"

  status restarting "Restarting on version $TARGET_VERSION"
  old="$(readlink -e "$OPT/current" || true)"
  activate "$dir"
  if healthy "$TARGET_VERSION"; then
    prune
    status "done" "Version $TARGET_VERSION is running"
    return 0
  fi

  log "Last lines of the log:"
  journalctl -u party-game -n 20 --no-pager -o cat | sed 's/^/  /' >&2 || true
  [ -n "$old" ] || fail "Version $TARGET_VERSION didn't start. See: journalctl -u party-game"
  activate "$old"
  rm -rf "$dir"
  healthy "$from" || true
  fail "Version $TARGET_VERSION didn't start, so $from is back"
}

# Each release deploys itself with its own copy of this script.
update() {
  local tmp name base
  TARGET_VERSION="$1"
  [ -n "$TARGET_VERSION" ] || TARGET_VERSION="$(latest_version || true)"
  [[ "$TARGET_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || {
    TARGET_VERSION=""
    fail "Couldn't find the version to install"
  }
  status downloading "Downloading version $TARGET_VERSION"
  tmp="$(mktemp -d)"
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" EXIT
  name="party-game-$TARGET_VERSION.tar.gz"
  base="https://github.com/$REPO/releases/download/v$TARGET_VERSION"
  curl -fsSL -o "$tmp/$name" "$base/$name" || fail "Couldn't download version $TARGET_VERSION"
  curl -fsSL -o "$tmp/$name.sha256" "$base/$name.sha256" || fail "Couldn't download the checksum of $TARGET_VERSION"
  (cd "$tmp" && sha256sum -c --quiet "$name.sha256") || fail "Version $TARGET_VERSION failed its checksum"
  tar -xzf "$tmp/$name" -C "$tmp" --no-same-owner
  bash "$tmp/party-game/deploy/update.sh" --from-dir "$tmp/party-game"
}

[ "$(id -u)" -eq 0 ] || {
  echo "Run this as root (sudo)." >&2
  exit 1
}

# One at a time: the host screen, the command and install.sh can all start one.
if [ -z "${PARTY_UPDATE_LOCKED:-}" ]; then
  exec 9>/run/party-game-update.lock
  flock -w 1800 9 || {
    echo "Another update is still running." >&2
    exit 1
  }
  export PARTY_UPDATE_LOCKED=1
fi

case "${1:-}" in
  "")
    [ -e "$REQUEST" ] || exit 0
    # Deleted first: the path unit starts this again for as long as the file exists.
    rm -f "$REQUEST"
    update ""
    ;;
  --update) update "${2:-}" ;;
  --from-dir) deploy "$(cd "$2" && pwd)" ;;
  *)
    echo "Usage: party-game-update [--update [version] | --from-dir <extracted release>]" >&2
    exit 1
    ;;
esac
