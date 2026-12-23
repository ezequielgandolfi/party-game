#!/usr/bin/env bash
# Installs Gandolfi's Game Night as a service on Debian, Ubuntu or Raspberry Pi OS (x86_64 or aarch64).
#
#   curl -fsSL https://raw.githubusercontent.com/ezequielgandolfi/party-game/main/install.sh | sudo bash
#   curl -fsSL https://raw.githubusercontent.com/ezequielgandolfi/party-game/main/install.sh | sudo bash -s -- --port 4800
#
# Running it again reinstalls over the current copy, keeping the data and settings.
set -euo pipefail

REPO="ezequielgandolfi/party-game"
DEFAULT_PORT=4700
# What Node's official builds need.
MIN_GLIBC=2.28

VERSION=""
FILE=""
PORT=""
HOST=""
UNINSTALL=false
PURGE=false

usage() {
  cat <<EOF
Usage: install.sh [options]

  --version <x.y.z>   Install this release instead of the latest
  --port <port>       Port to listen on (default $DEFAULT_PORT; only used on the first install)
  --host <address>    Address to listen on (default 0.0.0.0; only used on the first install)
  --file <tarball>    Install a release tarball from disk instead of downloading it
  --uninstall         Remove the game, keeping its data and settings
  --purge             With --uninstall, also delete the data and settings
EOF
}

info() { echo -e "\033[0;32m[party-game]\033[0m $*"; }
die() {
  echo -e "\033[0;31m[party-game]\033[0m $*" >&2
  exit 1
}

# In a function, so a download of this script that's cut short runs nothing.
main() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --version | --port | --host | --file)
        [ -n "${2:-}" ] || die "$1 needs a value"
        case "$1" in
          --version) VERSION="$2" ;;
          --port) PORT="$2" ;;
          --host) HOST="$2" ;;
          --file) FILE="$2" ;;
        esac
        shift
        ;;
      --uninstall) UNINSTALL=true ;;
      --purge) PURGE=true ;;
      -h | --help) usage && exit 0 ;;
      *) usage >&2 && exit 1 ;;
    esac
    shift
  done

  [ "$(id -u)" -eq 0 ] || die "Run the installer as root, for example: curl -fsSL … | sudo bash"

  if $UNINSTALL; then
    [ -x /opt/party-game/bin/party-game ] || die "The party game isn't installed"
    if $PURGE; then exec /opt/party-game/bin/party-game uninstall --purge; else exec /opt/party-game/bin/party-game uninstall; fi
  fi

  [ "$(uname -s)" = Linux ] || die "This installs on Linux only"
  command -v systemctl >/dev/null && [ -d /run/systemd/system ] || die "This needs systemd, and it isn't running"
  local os glibc
  # shellcheck disable=SC1091
  os="$(. /etc/os-release && echo "$ID ${ID_LIKE:-}")"
  [[ " $os " == *" debian "* || " $os " == *" ubuntu "* ]] || die "This supports Debian, Ubuntu and Raspberry Pi OS"
  case "$(uname -m)" in
    x86_64 | aarch64) ;;
    *) die "This runs on 64-bit x86_64 and aarch64 systems, not $(uname -m)" ;;
  esac
  glibc="$(getconf GNU_LIBC_VERSION | awk '{print $2}')"
  [ "$(printf '%s\n' "$MIN_GLIBC" "$glibc" | sort -V | head -1)" = "$MIN_GLIBC" ] ||
    die "This system is too old for Node.js 24 (glibc $glibc, needs $MIN_GLIBC). Debian 10 or newer works"
  [ -z "$VERSION" ] || [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "--version takes a version like 1.2.0"
  [ -z "$PORT" ] || { [[ "$PORT" =~ ^[0-9]{1,5}$ ]] && [ "$PORT" -ge 1 ] && [ "$PORT" -le 65535 ]; } ||
    die "--port takes a number from 1 to 65535"
  [ -z "$HOST" ] || [[ "$HOST" =~ ^[0-9A-Za-z.:-]+$ ]] || die "--host takes an address"

  local missing=() cmd
  for cmd in curl tar xz sha256sum flock ss; do command -v "$cmd" >/dev/null || missing+=("$cmd"); done
  if [ ${#missing[@]} -gt 0 ]; then
    info "Installing system packages"
    DEBIAN_FRONTEND=noninteractive apt-get update -qq
    DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl ca-certificates tar xz-utils coreutils util-linux iproute2 >/dev/null
  fi

  if [ ! -f /etc/party-game/party-game.env ] && ss -Hltn "sport = :${PORT:-$DEFAULT_PORT}" | grep -q .; then
    die "Port ${PORT:-$DEFAULT_PORT} is already in use. Pick another one with --port"
  fi

  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT

  if [ -n "$FILE" ]; then
    [ -f "$FILE" ] || die "There's no file at $FILE"
    cp "$FILE" "$tmp/party-game.tar.gz"
  else
    if [ -z "$VERSION" ]; then
      VERSION="$(curl -fsSL -H 'Accept: application/vnd.github+json' "https://api.github.com/repos/$REPO/releases/latest" |
        sed -n 's/.*"tag_name": *"v\([0-9][0-9.]*\)".*/\1/p' | head -1)" || true
      [ -n "$VERSION" ] || die "Couldn't find the latest release on github.com/$REPO"
    fi
    local name="party-game-$VERSION.tar.gz" base="https://github.com/$REPO/releases/download/v$VERSION"
    info "Downloading version $VERSION"
    curl -fsSL -o "$tmp/$name" "$base/$name" || die "Couldn't download version $VERSION from $base"
    curl -fsSL -o "$tmp/$name.sha256" "$base/$name.sha256" || die "Couldn't download the checksum of version $VERSION"
    (cd "$tmp" && sha256sum -c --quiet "$name.sha256") || die "The download is corrupted. Try again"
    mv "$tmp/$name" "$tmp/party-game.tar.gz"
  fi

  tar -xzf "$tmp/party-game.tar.gz" -C "$tmp" --no-same-owner
  [ -f "$tmp/party-game/deploy/update.sh" ] || die "That isn't a party game release"
  PARTY_PORT="$PORT" PARTY_HOST="$HOST" bash "$tmp/party-game/deploy/update.sh" --from-dir "$tmp/party-game"

  # shellcheck disable=SC1091
  . /etc/party-game/party-game.env
  local address="$HOST"
  [ "$address" = 0.0.0.0 ] && address="$(hostname -I 2>/dev/null | awk '{print $1}')"
  info "Ready. Open http://${address:-localhost}:$PORT on the TV"
  info "Manage it with: party-game status | party-game logs | sudo party-game restart | sudo party-game update"
}

main "$@"
