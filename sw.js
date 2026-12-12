const SHELL='vivac-shell-v4',TILES='tiles-v1';
const FILES=['index.html','manifest.webmanifest','icon.png'];
// one cache key per file, whatever the query string; "/" is index.html
const key=u=>{const p=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;return u.origin+p};
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>Promise.all(FILES.map(f=>{const u=new URL(f,self.registration.scope);return fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(key(u),r)})}))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==SHELL&&x!==TILES).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.hostname.endsWith('ign.es')){ // map tiles: cache first
    e.respondWith(caches.open(TILES).then(c=>c.match(e.request.url).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request.url,res.clone());return res}))));return}
  if(u.origin!==location.origin)return;
  // app shell: serve the saved copy at once, refresh it from the network (bypassing the HTTP cache)
  const k=key(u);
  e.respondWith(caches.open(SHELL).then(c=>c.match(k).then(r=>{
    const net=fetch(k,{cache:'no-cache'}).then(res=>{if(res.ok)c.put(k,res.clone());return res}).catch(()=>r||Response.error());
    if(r)e.waitUntil(net);
    return r||net})));
});
