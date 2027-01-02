#!/bin/sh
# Installs or updates the show player server on Raspberry Pi OS, Debian or Ubuntu (also inside an LXC container).
# Run it from the unpacked folder:   sudo sh install-linux.sh
# With a password:                   sudo SHOW_PLAYER_PASSWORD=secret sh install-linux.sh
set -eu
[ "$(id -u)" = 0 ] || { echo "Please run: sudo sh install-linux.sh"; exit 1; }
cd "$(dirname "$0")"
DIR=/opt/show-player
CONF=/etc/show-player.env
command -v python3 >/dev/null || { apt-get update && apt-get install -y python3; }
id show-player >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin show-player

mkdir -p "$DIR/server" "$DIR/music"
if [ "$(pwd -P)" != "$DIR" ]; then
  cp show-player.html obs-overlay.html obs-mics.html play.html "$DIR/"
  rm -f "$DIR/mics.html"                          # from older versions
  cp server/* "$DIR/server/"
  rm -rf "$DIR/examples"; cp -r examples "$DIR/"
  # Songs: add what is new, never replace what is already on this machine.
  cp -rn music/. "$DIR/music/" 2>/dev/null || true
fi
chown -R root:root "$DIR/server" "$DIR/examples" "$DIR"/*.html
chown -R show-player:show-player "$DIR/music"
chmod -R a+rX "$DIR/examples"; chmod 755 "$DIR" "$DIR/server"; chmod 644 "$DIR"/server/* "$DIR"/*.html

[ -f "$CONF" ] || { umask 077; : > "$CONF"; }
if [ -n "${SHOW_PLAYER_PASSWORD+x}" ]; then
  case "$SHOW_PLAYER_PASSWORD" in *[!A-Za-z0-9._-]*) echo "Use only letters, digits and . _ - in the password."; exit 1;; esac
  (umask 077; printf 'SHOW_PLAYER_PASSWORD=%s\n' "$SHOW_PLAYER_PASSWORD" > "$CONF")
fi

cat > /etc/systemd/system/show-player.service <<UNIT
[Unit]
Description=Show player
After=network.target

[Service]
User=show-player
EnvironmentFile=$CONF
ExecStart=/usr/bin/env python3 -B -u $DIR/server/server.py --port 8080
Restart=always
RestartSec=2
NoNewPrivileges=yes

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable show-player >/dev/null 2>&1
systemctl restart show-player
sleep 1
systemctl is-active --quiet show-player || { echo "The server did not start. See: journalctl -u show-player"; exit 1; }
echo "The show player is running and starts by itself after a reboot."
for ip in $(hostname -I); do case "$ip" in *:*) ;; *) echo "  http://$ip:8080";; esac; done
echo "Songs are in $DIR/music"
