// usage: node -e '...' or printed for CDP
function build(learned, want) {
  const learnedArr = JSON.stringify(learned);
  const wantLit = want ? JSON.stringify(want) : 'null';
  return `(() => new Promise(async (resolve) => {
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
  if (!location.pathname.includes('/boards/')) { resolve({ok:false,reason:'not-on-board',url:location.href}); return; }
  const learned=new Set(${learnedArr});
  const want=${wantLit};
  const ordered=[],seen=new Set();
  for (const a of document.querySelectorAll('a[href*="/pins/"]')) {
    const m=a.href.match(/\\/pins\\/(\\d+)/);
    if(!m||seen.has(m[1])) continue;
    const r=a.getBoundingClientRect();
    if (r.width < 80 || r.height < 80) continue;
    seen.add(m[1]); ordered.push({pin:m[1],el:a});
  }
  let next=(want&&ordered.find(x=>x.pin===want)) || ordered.find(x=>!learned.has(x.pin));
  if(!next){resolve({ok:false,reason:'no-next',visible:ordered.map(x=>x.pin)});return;}
  next.el.click();
  await sleep(1600);
  for(let i=0;i<50;i++){ if(location.pathname.includes(next.pin)) break; await sleep(200); }
  if(!location.pathname.includes(next.pin)){resolve({ok:false,reason:'nav-failed',want:next.pin,url:location.href});return;}
  const btn=[...document.querySelectorAll('button')].find(b=>(b.textContent||'').includes('查看大图'));
  if(btn) btn.click();
  else {
    const main=[...document.querySelectorAll('img')].filter(i=>(i.className||'').includes('transparent-img')&&i.naturalWidth>=200).sort((a,b)=>b.naturalWidth*b.naturalHeight-a.naturalWidth*a.naturalHeight)[0];
    if(main) main.click();
  }
  await sleep(1000);
  const similar=[...document.querySelectorAll('a')].find(a=>(a.getAttribute('href')||'').includes('/similar?'));
  if(!similar){resolve({ok:false,reason:'no-similar',pin:next.pin,title:document.title});return;}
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
  resolve({ok:true,pin:next.pin,key,metaW,metaH,w:metaW,h:metaH,ratio:+(metaH/metaW).toFixed(2),size:bytes.length,type:resp.headers.get('content-type')||'image/png',status:resp.status,title:document.title,b64:btoa(binary)});
}))()`;
}
const learned=['7336326544','7336326441','7336326216','7321687586','7321686628','7288327363','7078917523','7045993854','7045992620','6905461606'];
const want=process.argv[2]||'6905461198';
process.stdout.write(build(learned, want));
