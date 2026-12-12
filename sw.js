const SHELL='vivac-shell-v2',TILES='tiles-v1';
const FILES=['./','index.html','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==SHELL&&x!==TILES).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.hostname.endsWith('ign.es')){ // map tiles: cache first
    e.respondWith(caches.open(TILES).then(c=>c.match(e.request.url).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request.url,res.clone());return res}))));return}
  if(u.origin!==location.origin)return;
  // app shell: serve cached copy at once, refresh it in the background
  e.respondWith(caches.open(SHELL).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>{
    const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}).catch(()=>r);
    return r||net})));
});
