#!/usr/bin/env node
/**
 * CDP: CONTINUE learning — do NOT restart from board top.
 * Anchor = last pin in PIN_QUEUE → remount near it → click the next unlearned card after it.
 * Never touch 找更多 / 推荐 / similar.
 *
 * Usage:
 *   node scripts/learn_one_pin.js
 *   node scripts/learn_one_pin.js --want PIN
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
let queuePath = path.join(root, 'learnings/day-01/PIN_QUEUE.md');
let want = null;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--want') want = String(args[++i]);
  else if (args[i] === '--queue') queuePath = path.resolve(args[++i]);
}

const learned = [];
for (const line of fs.readFileSync(queuePath, 'utf8').split(/\n/)) {
  const m = line.match(/^(\d{3})\s+(\d+)/);
  if (m) learned.push(m[2]);
}
if (!learned.length) {
  console.error('empty queue');
  process.exit(1);
}
const anchor = learned[learned.length - 1]; // last learned — CONTINUE from here

const learnedArr = JSON.stringify(learned);
const wantLit = want ? JSON.stringify(want) : 'null';
const anchorLit = JSON.stringify(anchor);

const expr = `(() => new Promise(async (resolve) => {
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  if (!location.pathname.includes('/boards/')) {
    resolve({ok:false,reason:'not-on-board',url:location.href,path:location.pathname}); return;
  }
  // refuse 找更多 / 推荐 surfaces
  const selectedTab=[...document.querySelectorAll('[role="tab"],button,a')].find(el=>{
    const sel=el.getAttribute('aria-selected')==='true' || /selected|active/i.test(el.className||'');
    return sel && /找更多|推荐/.test(el.textContent||'');
  });
  if (selectedTab) {
    resolve({ok:false,reason:'on-recommend-tab',tab:(selectedTab.textContent||'').trim()}); return;
  }
  // force 采集 tab if visible
  const collectTab=[...document.querySelectorAll('[role="tab"],button')].find(el=/^\\s*采集/.test((el.textContent||'').trim()));
  if (collectTab && collectTab.getAttribute('aria-selected')==='false') {
    collectTab.click(); await sleep(600);
  }
  if ((location.href||'').includes('similarMaterial') || (location.search||'').includes('similar')) {
    resolve({ok:false,reason:'similar-surface',url:location.href}); return;
  }

  const learned=new Set(${learnedArr});
  const want=${wantLit};
  const anchor=${anchorLit};
  const pinOf=a=>{const m=(a.href||'').match(/\\/pins\\/(\\d+)/);return m?m[1]:null;};
  const isCard=a=>{const r=a.getBoundingClientRect();return r.width>=80&&r.height>=80;};
  const inForbidden=a=>{
    let el=a;
    for(let i=0;i<10&&el;i++){
      const t=(el.getAttribute && (el.getAttribute('aria-label')||'')) + ' ' + (el.className||'') + ' ' + (el.id||'');
      if(/recommend|similar|商用|找相似/i.test(t)) return true;
      el=el.parentElement;
    }
    // if card is under a heading that says 为你推荐 nearby
    const root=a.closest('section,div');
    if(root){
      const head=(root.querySelector('h2,h3,h4,[class*=title]')||{}).textContent||'';
      if(/为你推荐|相关推荐|找更多|猜你喜欢/.test(head)) return true;
    }
    return false;
  };

  const harvest=()=>{
    const ordered=[],seen=new Set();
    for(const a of document.querySelectorAll('a[href*="/pins/"]')){
      const pin=pinOf(a); if(!pin||seen.has(pin)||!isCard(a)||inForbidden(a)) continue;
      seen.add(pin); ordered.push({pin,el:a});
    }
    return ordered;
  };

  // CONTINUE: find anchor, do NOT scrollTo(0,0) restart
  let anchorEl=null;
  for(let step=0; step<80; step++){
    for(const a of document.querySelectorAll('a[href*="/pins/"]')){
      if(pinOf(a)===anchor && isCard(a)){ anchorEl=a; break; }
    }
    if(anchorEl) break;
    // only scroll down to remount forward; if not found, mild up-scan then down
    if(step<8) window.scrollBy(0, -400);
    else window.scrollBy(0, 500);
    await sleep(280);
  }
  if(!anchorEl){
    resolve({ok:false,reason:'anchor-not-mounted',anchor,visible:harvest().map(x=>x.pin)}); return;
  }
  anchorEl.scrollIntoView({block:'center'});
  await sleep(450);

  // walk forward from anchor: next unlearned after anchor in board harvest order
  let next=null;
  for(let step=0; step<40; step++){
    const ordered=harvest();
    const ai=ordered.findIndex(x=>x.pin===anchor);
    if(want){
      next=ordered.find(x=>x.pin===want)||null;
    } else if(ai>=0){
      next=ordered.slice(ai+1).find(x=>!learned.has(x.pin))||null;
    } else {
      // anchor visible via scroll but not in harvest filter — take first unlearned below anchor Y
      const ar=anchorEl.getBoundingClientRect();
      next=ordered.find(x=>{
        if(learned.has(x.pin)) return false;
        const r=x.el.getBoundingClientRect();
        return (r.top+window.scrollY) > (ar.top+window.scrollY-20);
      })||null;
    }
    if(next) break;
    window.scrollBy(0, 480);
    await sleep(300);
  }
  if(!next){
    resolve({ok:false,reason:'no-next-after-anchor',anchor,visible:harvest().map(x=>x.pin)}); return;
  }
  if(learned.has(next.pin)){
    resolve({ok:false,reason:'picked-learned',pin:next.pin}); return;
  }

  next.el.scrollIntoView({block:'center'});
  await sleep(400);
  next.el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
  try{ next.el.click(); }catch(e){}
  await sleep(2200);
  for(let i=0;i<60;i++){ if(location.pathname.includes('/pins/'+next.pin)) break; await sleep(200); }
  if(!location.pathname.includes('/pins/'+next.pin)){
    resolve({ok:false,reason:'nav-failed',want:next.pin,url:location.href}); return;
  }
  if((location.search||'').includes('similarMaterial')||(location.search||'').includes('from=similar')){
    resolve({ok:false,reason:'landed-similar',url:location.href,pin:next.pin}); return;
  }

  const btn=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').includes('查看大图'));
  if(btn) btn.click();
  else {
    const main=[...document.querySelectorAll('img')].filter(i=>(i.className||'').includes('transparent-img')&&i.naturalWidth>=200)
      .sort((a,b)=>b.naturalWidth*b.naturalHeight-a.naturalWidth*a.naturalHeight)[0];
    if(main) main.click();
  }
  await sleep(1100);
  const similar=[...document.querySelectorAll('a')].find(a=>(a.getAttribute('href')||'').includes('/similar?'));
  if(!similar){ resolve({ok:false,reason:'no-similar',pin:next.pin,title:document.title,url:location.href}); return; }
  const u=new URL(similar.href,location.href);
  const key=u.searchParams.get('key');
  const metaW=+u.searchParams.get('width');
  const metaH=+u.searchParams.get('height');
  const keyHead=key.split('-')[0];
  const authImg=[...document.querySelectorAll('img')].find(i=>(i.currentSrc||i.src||'').includes(keyHead));
  let src=authImg?(authImg.currentSrc||authImg.src):('https://gd-hbimg-edge.huaban.com/'+key);
  src=src.replace(/_fw\\d+webp?/,'');
  const lb=document.querySelector('.VFtkdxbR img');
  if(lb&&(lb.currentSrc||lb.src||'').includes(keyHead)) src=(lb.currentSrc||lb.src);
  const resp=await fetch(src);
  const buf=await resp.arrayBuffer();
  const bytes=new Uint8Array(buf);
  let binary=''; const chunk=0x8000;
  for(let i=0;i<bytes.length;i+=chunk) binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+chunk));
  resolve({
    ok:true, pin:next.pin, anchor, key, metaW, metaH, w:metaW, h:metaH,
    ratio:+(metaH/metaW).toFixed(2), size:bytes.length,
    type:resp.headers.get('content-type')||'image/png', status:resp.status,
    title:document.title, url:location.href, b64:btoa(binary)
  });
}))()`;

process.stdout.write(expr);
process.stderr.write(`continue-after=${anchor} learned=${learned.length} want=${want||'-'}\\n`);
