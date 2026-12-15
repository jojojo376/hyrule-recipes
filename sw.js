// Each game has its own self-contained page. Cloudflare also serves extensionless URLs.
const scope=self.registration.scope;
const cacheName='hyrule-recipes-76081410ba62';
const home=new URL('index.html',scope).href, tears=new URL('totk.html',scope).href;
const tearsUrl=self.location.hostname.endsWith('.pages.dev')?new URL('totk',scope).href:tears;
async function storeResponse(cache,key,r){
  if(!r.ok||r.type==='opaque')return;
  // A redirected response cannot be used to fulfill an offline navigation.
  const saved=r.redirected?new Response(r.clone().body,{status:r.status,headers:r.headers}):r.clone();
  try{await cache.put(key,saved)}catch{}
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await Promise.all([[home,scope],[tears,tearsUrl]].map(async ([key,url])=>{
    const r=await fetch(url,{cache:'reload'});
    if(!r.ok)throw Error('Page not available');
    await storeResponse(cache,key,r);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(/^hyrule-recipes-(v1|[a-f0-9]{12})$/.test(key)&&key!==cacheName)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(scope))return;
  const path=req.url.slice(scope.length).split(/[?#]/,1)[0];
  const key=path===''||path==='index.html'?home:path==='totk'||path==='totk.html'?tears:null;
  if(req.mode==='navigate'&&key){
    const cache=caches.open(cacheName);
    // Follow the canonical page URL directly, also when a tab adds #cat or #mix.
    const fresh=fetch(key===home?scope:tearsUrl,{cache:'no-cache'}).then(async r=>{
      if(!r.ok)throw Error('Unavailable');
      await storeResponse(await cache,key,r);
      return r;
    });
    e.waitUntil(fresh.catch(()=>{}));
    e.respondWith((async()=>{
      const saved=await (await cache).match(key);
      if(!saved)return fresh;
      return Promise.race([fresh.catch(()=>saved),new Promise(resolve=>setTimeout(()=>resolve(saved),1200))]);
    })());
  }else if(/^images\/[A-Za-z0-9_]+\.[a-f0-9]{12}\.webp$/.test(path)){
    e.respondWith((async()=>{
      const cache=await caches.open(cacheName),saved=await cache.match(req);
      if(saved)return saved;
      const r=await fetch(req);
      await storeResponse(cache,req,r);
      return r;
    })());
  }
});
