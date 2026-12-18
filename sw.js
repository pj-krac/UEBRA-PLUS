const CACHE_PREFIX='uebra-plus-';
const CACHE=CACHE_PREFIX+'v70-cualitativo-707';
const CORE=['./v70.css?v=706','./v70-calculo.js?v=701','./v70.js?v=707','./v69.css?v=692','./v69.js?v=692','./magic-seasons.css?v=2.0','./magic-seasons.js?v=2.0','./v68.js?v=68-2-1','./connect.js?v=66','./connect.css?v=66','./v65.js?v=65.7','./v65.css?v=65.6','./','./index.html','./config.js','./mejoras.js','./gestion-docentes.js','./rubrica-mejorada.js','./v51.js','./v52.js','./v55.js','./v57.js','./v59.js','./v60.js','./v60-r8-report.js','./v60-r9.js?v=68-2-1','./v62-nap.js','./v63-entrega.js','./v631-actas.js','./v60.css','./actividad-docentes.js','./actividad-docentes.css','./aspecto-mejorado.css','./manifest.webmanifest','./logo-uebra.png','./icon-192.png','./icon-512.png'];
const DOCUMENTS=['./document-assets/acta-compromiso.docx','./document-assets/entrega-informes.docx','./document-assets/acta-junta.docx','./document-assets/informe-trimestral.docx','./document-assets/ministry-logo.png','./document-assets/certificate-header.png','./document-assets/certificate-watermark.jpg','./document-assets/planning-header.png'];
const LIBRARIES=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js','https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'];
async function boundedFetch(request){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),10000);try{return await fetch(request,{signal:controller.signal})}finally{clearTimeout(timer)}}
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await Promise.allSettled([...CORE,LIBRARIES[0]].map(async asset=>{const response=await boundedFetch(new Request(new URL(asset,self.location.href),{cache:'reload'}));if(!response.ok)throw Error('Recurso no disponible');await cache.put(asset,response)}));await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const current=await caches.open(CACHE);for(const key of await caches.keys()){if(!key.startsWith(CACHE_PREFIX)||key===CACHE)continue;const previous=await caches.open(key);for(const asset of [...DOCUMENTS.filter(x=>!x.endsWith("acta-junta.docx")),...LIBRARIES])if(!(await current.match(asset))){const response=await previous.match(asset);if(response)await current.put(asset,response)}await caches.delete(key)}await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 const asset=[...CORE,...DOCUMENTS].map(p=>new URL(p,self.location.href).href).find(h=>{const expected=new URL(h);return expected.origin===url.origin&&expected.pathname===url.pathname})||LIBRARIES.find(h=>h===url.href);
 if(!asset)return;
 // Únicamente archivos públicos; nunca API, notas, usuarios ni asistencias pendientes.
 const update=(async()=>{const cache=await caches.open(CACHE);const old=await cache.match(asset);try{const response=await boundedFetch(new Request(event.request,{cache:'reload'}));if(response.ok){await cache.put(asset,response.clone());return response;}return old||response;}catch(e){if(old)return old;throw e;}});
 event.respondWith((async()=>{try{return await update()}catch{const cache=await caches.open(CACHE);return await cache.match(asset)||Response.error()}})());
});
