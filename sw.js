var V="controle-vendas-v14";
var EST="controle-estado";
var FILES=["./","./index.html","./manifest.webmanifest","./icon-192-v2.png","./icon-512-v2.png"];
var DIA=86400000;

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(V).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==V&&k!==EST;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(hit){
    var net=fetch(e.request).then(function(res){
      if(res&&(res.ok||res.type==="opaque")){var cp=res.clone();caches.open(V).then(function(c){c.put(e.request,cp);});}
      return res;
    }).catch(function(){return hit;});
    return hit||net;
  }));
});

function lerEstado(){
  return caches.open(EST).then(function(c){return c.match("estado.json");}).then(function(r){return r?r.json():{};}).catch(function(){return {};});
}
self.addEventListener("periodicsync",function(e){
  if(e.tag!=="backup-check")return;
  e.waitUntil(lerEstado().then(function(s){
    if(!s.ativo)return;
    var ref=Math.max(s.backup||0,s.inicio||0),base=Math.max(ref,s.lembrete||0);
    if(!base||Date.now()-base<7*DIA)return;
    var dias=Math.floor((Date.now()-ref)/DIA);
    s.lembrete=Date.now();
    return caches.open(EST).then(function(c){return c.put("estado.json",new Response(JSON.stringify(s)));}).then(function(){
      return self.registration.showNotification("Faça o backup do Controle de Vendas",{
        body:"Faz "+dias+" dias sem backup. Abra o app, vá em Backup e toque em Copiar backup.",
        icon:"icon-192-v2.png",badge:"icon-192-v2.png",tag:"backup-lembrete"
      });
    });
  }));
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(l){
    for(var i=0;i<l.length;i++){if("focus" in l[i])return l[i].focus();}
    return clients.openWindow("./");
  }));
});
