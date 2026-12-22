#!/bin/bash
# The bot job against the local database (wrangler dev --test-scheduled on 8787): made-up rows in, expected labels out, rows removed.
cd "$(dirname "$0")/../.."
Q() { npx wrangler d1 execute ping --local --json --command "$1" 2>&1; }
CLEAN="DELETE FROM scores WHERE player LIKE 'sweeptest%'; DELETE FROM runlog WHERE player LIKE 'sweeptest%'; DELETE FROM issued WHERE player LIKE 'sweeptest%'"
NOW=$(($(date +%s) * 1000)); B=$(sed -n "s/.*BUILD_ID = '\([^']*\).*/\1/p" src/config.ts)
M=$(node -p "let t=0;JSON.stringify({t:Array.from({length:150},(_,i)=>t+=i%3?84:91)})"); H=$(node -p "let t=0;JSON.stringify({t:Array.from({length:150},(_,i)=>t+=70+i*37%53)})")
Q "$CLEAN; INSERT INTO runlog (player,session,run,build,name,ip,at,data) VALUES ('sweeptest0','s',1,'$B','x','ipA',$NOW,'{\"input\":\"script\",\"score\":7777,\"durS\":150}');
INSERT INTO issued (nonce,player,ip,mode,at,used_at,used_by) VALUES ('sw1','sweeptest1','ipB','endless',$NOW,$NOW,'sweeptest1'),('sw2','sweeptest2','ipA','endless',$NOW,$NOW,'sweeptest2'),('sw3','sweeptest3','ipA','endless',$NOW,$NOW,'sweeptest3'),('sw4','sweeptest4','ipB','endless',$NOW,$NOW,'sweeptest4');
INSERT INTO scores (board,player,name,score,silence,seed,ticks,taps,at) VALUES ('sw','sweeptest1','same run',7777,1,1,18000,'$H',$NOW),('sw','sweeptest2','bot rhythm, bot connection',6000,1,1,17000,'$M',$NOW),('sw','sweeptest3','by hand, bot connection',6000,1,1,17000,'$H',$NOW),('sw','sweeptest4','bot rhythm, other connection',6000,1,1,17000,'$M',$NOW)" | grep -i error
curl -s -m 20 "localhost:8787/__scheduled?cron=*/5+*+*+*+*" > /dev/null; sleep 1
R=$(Q "SELECT group_concat(bot,'') AS r FROM (SELECT bot FROM scores WHERE board='sw' ORDER BY player)" | sed -n 's/.*"r": "\([01]*\)".*/\1/p')
Q "$CLEAN" > /dev/null
[ "$R" = 1100 ] && echo "sweep ok" || { echo "sweep FAIL: expected 1100, got '$R'"; exit 1; }
