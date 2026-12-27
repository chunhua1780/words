#!/bin/sh
# Install netlimit on the router. Copy this folder to the router (e.g. /tmp/netlimit) and run: sh install.sh
set -e
cd "$(dirname "$0")"
command -v curl >/dev/null || { opkg update && opkg install curl ca-bundle; }
command -v nft >/dev/null || { echo "This router has no nftables (nft). Needs OpenWrt/ImmortalWrt 22.03 or later."; exit 1; }

install -m 755 netlimit /usr/sbin/netlimit
install -m 755 netlimit.cgi /www/cgi-bin/netlimit
install -m 644 netlimit.html /www/netlimit.html
install -m 755 netlimit.init /etc/init.d/netlimit
[ -f /etc/config/netlimit ] || install -m 600 netlimit.config /etc/config/netlimit
mkdir -p /etc/netlimit

# the parent token: random, made once
if [ -z "$(uci -q get netlimit.main.token)" ]; then
	uci set netlimit.main.token="$(head -c 18 /dev/urandom | hexdump -e '18/1 "%02x"')"
	uci commit netlimit
fi

# count every minute
grep -q '/usr/sbin/netlimit tick' /etc/crontabs/root 2>/dev/null || echo '* * * * * /usr/sbin/netlimit tick' >> /etc/crontabs/root
grep -q '/usr/sbin/netlimit progress' /etc/crontabs/root 2>/dev/null || echo '*/5 * * * * /usr/sbin/netlimit progress' >> /etc/crontabs/root
/etc/init.d/cron enable; /etc/init.d/cron restart

# keep these files across firmware upgrades
for f in /usr/sbin/netlimit /www/cgi-bin/netlimit /www/netlimit.html /etc/init.d/netlimit /etc/netlimit/; do
	grep -qx "$f" /etc/sysupgrade.conf || echo "$f" >> /etc/sysupgrade.conf
done

/etc/init.d/netlimit enable
/etc/init.d/netlimit start

# flow offloading lets established connections skip the firewall, so the time would not be counted
# and a rest would not cut off a video that is already playing
if [ "$(uci -q get firewall.@defaults[0].flow_offloading)" = 1 ]; then
	echo "NOTE: flow offloading is on. Turn it off for netlimit to work:"
	echo "  uci set firewall.@defaults[0].flow_offloading=0; uci set firewall.@defaults[0].flow_offloading_hw=0; uci commit firewall; /etc/init.d/firewall restart"
fi
echo "Installed. Parent token: $(uci get netlimit.main.token)"
echo "Children's page on the home network: http://$(uci -q get network.lan.ipaddr | cut -d/ -f1)/netlimit.html"
