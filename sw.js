// The app shell lives in one cache and the map tiles in another that is never emptied by an update
const SHELL='vivac-shell-v5',TILES='tiles-v1';
const FILES=['index.html','manifest.webmanifest','icon.png'];
// one cache key per file, whatever the query string; "/" is index.html
const key=u=>{const p=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;return u.origin+p};
// if any file fails, the install fails as a whole and the previous version stays in charge
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(SHELL);
  await Promise.all(FILES.map(async f=>{const u=new URL(f,self.registration.scope),r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(f+' '+r.status);await c.put(key(u),r)}));await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('vivac-shell-')&&x!==SHELL).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// the page that is still opening is not listed yet: wait for it
const announce=async()=>{for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,1500));const w=await self.clients.matchAll({type:'window'});if(w.length){w.forEach(x=>x.postMessage('nueva'));return}}};
const tag=r=>r.headers.get('etag')||r.headers.get('last-modified');
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.hostname.endsWith('ign.es')){ // map tiles: cache first
    e.respondWith(caches.open(TILES).then(c=>c.match(e.request.url).then(r=>r||fetch(e.request).then(res=>{if(res.ok)e.waitUntil(c.put(e.request.url,res.clone()).catch(()=>{}));return res}))));return}
  if(u.origin!==location.origin)return;
  // app shell: serve the saved copy at once, refresh it from the network and tell the app if it changed
  const k=key(u);
  e.respondWith(caches.open(SHELL).then(c=>c.match(k).then(r=>{
    const net=fetch(k,{cache:'no-cache'}).then(async res=>{if(!res.ok)return r||res;const copy=res.clone(),isNew=r&&k.endsWith('index.html')&&tag(r)&&tag(res)&&tag(r)!==tag(res);
      const save=c.put(k,copy).then(async()=>{if(isNew)await announce()}).catch(()=>{});e.waitUntil(save);return res}).catch(()=>r||Response.error());
    if(r)e.waitUntil(net);
    return r||net})));
});
