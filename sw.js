// 保存した画面をすぐ出し、ネットがあれば裏で新しい版に入れかえる(次に開いたとき反映)
const CACHE='bey-v1';
const FILES=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('bey-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const q=e.request, u=new URL(q.url);
  if(q.method!=='GET')return;
  const mine=u.origin===location.origin, font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!mine&&!font)return;
  const key=q.mode==='navigate'?'./':q.url;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE), hit=await c.match(key,{ignoreVary:true});
    if(font)return hit||fetch(q).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
    const fresh=fetch(q.mode==='navigate'?new Request('./',{cache:'no-cache'}):q).then(async r=>{if(r.ok&&hit)await c.put(key,r.clone());return r});
    if(!hit)return fresh;
    e.waitUntil(fresh.catch(()=>{}));
    return hit;
  })());
});
