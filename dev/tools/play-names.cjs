const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const fs=require('fs'),path=require('path'),os=require('os');
const c=os.homedir()+'/Library/Caches/ms-playwright';
const exe=fs.readdirSync(c).filter(d=>d.startsWith('chromium-')).sort((a,b)=>b.split('-')[1]-a.split('-')[1]).map(d=>{const f=(p,n)=>{if(n>6)return null;for(const e of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,e.name);if(e.isFile()&&/^(Google Chrome for Testing|Chromium)$/.test(e.name)&&q.includes('MacOS'))return q;if(e.isDirectory()&&!/Frameworks|Resources/.test(e.name)){const r=f(q,n+1);if(r)return r;}}return null;};return f(path.join(c,d),0)}).find(Boolean);
(async()=>{const b=await chromium.launch({executablePath:exe,headless:true});const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const posts=[];p.on('response',async r=>{if(r.url().endsWith('/api/score')){const q=JSON.parse(r.request().postData());posts.push([q.name,q.player.slice(0,5),(q.by||'').slice(0,5),q.run.score,r.status()])}});
await p.goto('http://localhost:8791/');await p.waitForTimeout(1500);
const fly=()=>p.evaluate(()=>new Promise(res=>{const g=window.__ping;const t0=performance.now();let last=0;const f=()=>{if(g.phase==='dead'){if(g.score>=100||performance.now()-t0>40000)return res(Math.floor(g.score));if(g.canRestart())g.input();return requestAnimationFrame(f)}if(g.phase==='ready'){if(g.ticket)g.input();return requestAnimationFrame(f)}
const X=g.px+45;let c=-1e9,fl=1e9;for(const s of g.cave.segs){if(s.maxX<g.px-20||s.minX>X+40)continue;const hi=Math.max(s.y1,s.y2),lo=Math.min(s.y1,s.y2);if(s.kind==='ceiling'||(s.kind==='spike'&&s.feat.top))c=Math.max(c,hi);else fl=Math.min(fl,lo)}
const aim=(c+fl)/2+(fl-c)*.12;if(g.score<112&&g.py>aim&&g.vy>-40&&performance.now()-last>120){last=performance.now();g.input()}requestAnimationFrame(f)};f()}));
const S=k=>p.screenshot({path:'shots/n-'+k+'.png'});const rank=()=>p.locator('#dp .rank').innerText();
let s1=await fly();await p.waitForTimeout(1200);const pre=await rank().catch(()=>'' );await S('1');
await p.locator('#startname input').fill('Margus T');await p.locator('#startname button').click();await p.waitForTimeout(900);const r1=await rank();await S('2');
await p.locator('#dp .again').dispatchEvent('pointerdown');let s2=await fly();await p.waitForTimeout(1200);const filled=await p.locator('#startname input').inputValue();await S('3');
await p.locator('#startname input').fill('Kati');await p.locator('#dp .again').dispatchEvent('pointerdown');await p.waitForTimeout(900);
let s3=await fly();await p.waitForTimeout(900);const filled2=await p.locator('#startname input').inputValue();await p.locator('#startname input').fill('margus t');await p.locator('#dp .board').click();await p.waitForTimeout(1300);await S('4');
const names=await p.locator('#lb .pc .n, #lb li .n').allInnerTexts();
console.log(JSON.stringify({s1,pre,r1,s2,filled,s3,filled2,names:names.slice(0,8),posts,left:await p.evaluate(()=>localStorage['ping.pending.v2']),errs},null,1));await b.close()})().catch(e=>{console.error(e.message);process.exit(1)})
