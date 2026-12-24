#!/bin/bash
# How the live game is doing, read-only: dev/tools/health.sh [days, default 2]. Visits, games by device with smoothness, errors.
cd "$(dirname "$0")/../.." && D=$((${1:-2}))
q() { echo "== $1"; npx wrangler d1 execute ping --remote --json --command "$2" 2>/dev/null | python3 -c "import sys,json;[print('  '+'  '.join(f'{k} {v}' for k,v in r.items())) for r in json.load(sys.stdin)[0]['results']]"; }
q "Visits (page opens; opens with a game)" "SELECT day, n AS opened, ran AS played FROM visits ORDER BY day DESC LIMIT $D"
q "Games by device" "SELECT coalesce(json_extract(data,'\$.on'),'before reports') AS device, COUNT(*) AS games, COUNT(DISTINCT player) AS players, round(avg(json_extract(data,'\$.fps'))) AS fps, min(json_extract(data,'\$.fps')) AS lowest_fps, round(avg(json_extract(data,'\$.slowPct')),1) AS slow_pct, max(json_extract(data,'\$.worstMs')) AS longest_hitch_ms, round(avg(CASE WHEN json_extract(data,'\$.mode')='home' THEN NULL ELSE json_extract(data,'\$.dist') END)/20) AS avg_m_not_home FROM runlog WHERE at > (strftime('%s','now')-86400*$D)*1000 AND json_extract(data,'\$.input')<>'script' GROUP BY 1 ORDER BY 2 DESC"
q "Errors" "SELECT day, build, device, n, msg, place FROM errors WHERE day >= date('now','-$D day') ORDER BY day DESC, n DESC LIMIT 20"
