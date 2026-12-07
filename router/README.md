# netlimit: internet-time limits on the home router (ImmortalWrt / OpenWrt)

All the children's devices share one pool of time:
- Mon–Fri 90 minutes, Sat–Sun 180 minutes, plus bonus minutes from the parent
- after 30 minutes of use in a row, every device is cut off for a 15-minute rest
- when the day's minutes are used up, the devices are cut off until midnight

A minute counts when any child device moves more than `threshold_kb` (300 KB) in it.

Files: `netlimit` (all the logic, runs every minute from cron), `netlimit.cgi` (web API at `/cgi-bin/netlimit`),
`netlimit.html` (children's page on the home network: time left and "ask for more time"), `install.sh`.

The Family page (`family.html` → `net.js`) reaches the API through a Cloudflare Tunnel that only forwards
`/cgi-bin/netlimit` and is protected by Cloudflare Access (service token). Every change also needs the parent token.
Turn off flow offloading in the firewall, or established connections skip the counting and the rests.
