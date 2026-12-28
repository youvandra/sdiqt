#!/usr/bin/env bash
# Ship the watchtower bundle to the host and restart it. Builds on the Mac only;
# the host runs plain node and installs nothing.
#   deploy/deploy.sh [user@host]   (default ubuntu@47.130.216.202)
set -euo pipefail
HOST="${1:-ubuntu@47.130.216.202}"
cd "$(dirname "$0")/.."
# The host's key; rsync goes through the same ssh.
KEY="${SDIQT_SSH_KEY:-$HOME/.ssh/youvandev-box.pem}"
export RSYNC_RSH="ssh -i '$KEY'"

node apps/watchtower/scripts/bundle.mjs deploy/dist
rsync -az --delete deploy/dist/ "$HOST:/srv/sdiqt/app/"
rsync -az deploy/systemd/sdiqt-watchtower.service deploy/systemd/sdiqt-fleet.service "$HOST:/tmp/"
rsync -az deploy/caddy/sdiqt.caddy "$HOST:/tmp/sdiqt.caddy"
ssh -i "$KEY" "$HOST" 'set -e
  sudo install -m 644 /tmp/sdiqt-watchtower.service /etc/systemd/system/sdiqt-watchtower.service
  sudo install -m 644 /tmp/sdiqt-fleet.service /etc/systemd/system/sdiqt-fleet.service
  site=/etc/caddy/sites/sdiqt.caddy
  if ! sudo cmp -s /tmp/sdiqt.caddy "$site"; then
    # Shared host: a config that does not validate must never stay in place.
    old=$(mktemp)
    had=no
    if sudo test -f "$site"; then sudo cat "$site" > "$old"; had=yes; fi
    sudo install -m 644 /tmp/sdiqt.caddy "$site"
    if ! sudo caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile; then
      if [ "$had" = yes ]; then sudo install -m 644 "$old" "$site"; else sudo rm -f "$site"; fi
      echo "caddy config rejected, previous site restored" >&2
      exit 1
    fi
    sudo systemctl reload caddy
  fi
  sudo systemctl daemon-reload
  sudo systemctl enable --now sdiqt-watchtower
  sudo systemctl restart sdiqt-watchtower
  sudo systemctl enable --now sdiqt-fleet
  sudo systemctl restart sdiqt-fleet
  sleep 3
  systemctl is-active sdiqt-watchtower sdiqt-fleet'
