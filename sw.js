const CACHE_NAME="bansuri-pro-221";
const CORE=["./","./index.html","./style.css?v=2.2.1","./script.js","./manifest.webmanifest",
"./logo.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{const c=await caches.open(CACHE_NAME);
 await Promise.all(CORE.map(async p=>{try{await c.add(p)}catch(e){}}));
 await self.skipWaiting()})())
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)));
 await self.clients.claim()})())
});
self.addEventListener("fetch",event=>{
 const r=event.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 event.respondWith((async()=>{try{const fresh=await fetch(r,{cache:"no-store"});
 if(fresh.ok){const c=await caches.open(CACHE_NAME);c.put(r,fresh.clone()).catch(()=>{})}return fresh}
 catch(e){return (await caches.match(r))||(r.mode==="navigate"?caches.match("./index.html"):Response.error())}})())
});
