var CACHE='drug-directory';
var FILES=['./','index.html','style.css','app.js','drugs.js','details.js','version.json','manifest.webmanifest','icon-192.png','icon-512.png'];
/* Download every file first, and save only if all of them arrived. */
function download(){
  return Promise.all(FILES.map(function(f){
    return fetch(f,{cache:'reload'}).then(function(r){if(!r.ok)throw new Error(f);return r;});
  })).then(function(responses){
    return caches.open(CACHE).then(function(c){return Promise.all(responses.map(function(r,i){return c.put(FILES[i],r);}));});
  });
}
self.addEventListener('install',function(e){e.waitUntil(download().then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
self.addEventListener('message',function(e){
  if(e.data!=='update')return;
  e.waitUntil(download().then(function(){e.ports[0].postMessage('ok');},function(){e.ports[0].postMessage('fail');}));
});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET'||new URL(e.request.url).searchParams.has('check'))return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(hit){
    if(!hit)return fetch(e.request);
    /* no-store stops the browser reusing an old in-memory copy after an update */
    var headers=new Headers(hit.headers);headers.set('Cache-Control','no-store');
    return new Response(hit.body,{status:hit.status,statusText:hit.statusText,headers:headers});
  }));
});
