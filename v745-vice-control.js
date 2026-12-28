/* UEBRA+ V73.2 R16 · Seguimiento de entrega de planificaciones por grado.
 * Solo lectura: reutiliza el reporte administrativo de obligaciones esperadas.
 * Nunca infiere el total a partir de la bandeja de Vicerrectorado.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.V745Vice=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ');
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const order=['INICIAL I','INICIAL II','PRIMERO EGB','SEGUNDO EGB','TERCERO EGB','CUARTO EGB','QUINTO EGB','SEXTO EGB','SEPTIMO EGB','OCTAVO EGB','NOVENO EGB','DECIMO EGB','PRIMERO BGU','SEGUNDO BGU','TERCERO BGU'];
const gradeRank=v=>{const n=norm(v),aliased=({'INICIAL 1':'INICIAL I','INICIAL 2':'INICIAL II','PREPARATORIA':'PRIMERO EGB','PRIMERO EGB · PREPARATORIA':'PRIMERO EGB'})[n]||n;const i=order.indexOf(aliased);return i===-1?999:i};
const shiftRank=v=>norm(v)==='MATUTINA'?0:norm(v)==='VESPERTINA'?1:2;
const key=(grade,shift)=>JSON.stringify([norm(grade),norm(shift)]);
const compare=(a,b)=>gradeRank(a.curso)-gradeRank(b.curso)||String(a.curso).localeCompare(String(b.curso),'es')||shiftRank(a.jornada)-shiftRank(b.jornada)||String(a.jornada).localeCompare(String(b.jornada),'es');
const reviewStates=new Set(['ENVIADA','REENVIADA','EN_REVISION_AREA','REVISADA_AREA','EN_VICERRECTORADO']);
function classify(row){
 const state=norm(row.estado),sit=norm(row.situacion_entrega);
 if(state==='APROBADA')return {bucket:'approved',label:'Aprobada',tone:'good'};
 if(state==='DEVUELTA_DOCENTE')return {bucket:'pending',label:'Corregir · Dirección de Área',tone:'warn'};
 if(state==='DEVUELTA_VICERRECTORADO')return {bucket:'pending',label:'Corregir · Vicerrectorado',tone:'warn'};
 if(state==='BORRADOR'||state==='PENDIENTE'||(!state&&['PENDIENTE','ATRASADA'].includes(sit)))return {bucket:'pending',label:sit==='ATRASADA'?'Sin entregar · Atrasada':'Sin entregar',tone:'warn'};
 if(reviewStates.has(state))return {bucket:'review',label:({'ENVIADA':'Entregada · En Área','REENVIADA':'Reenviada · En Área','EN_REVISION_AREA':'En revisión de Área','REVISADA_AREA':'Revisada por Área','EN_VICERRECTORADO':'Pendiente en Vicerrectorado'})[state],tone:'blue'};
 return {bucket:'unknown',label:'Estado por verificar'+(state?' · '+state:''),tone:'neutral'};
}
function summarize(courses,rows,{year,trimester,month=null,jornada=''}={}){
 if(!Array.isArray(courses)||!Array.isArray(rows))throw Error('Respuesta incompleta del reporte.');
 const groups=new Map(),shift=norm(jornada);
 for(const c of courses){
  if(!c?.nombre||!c?.jornada)throw Error('Catálogo de grados incompleto.');
  if(shift&&norm(c.jornada)!==shift)continue;
  if(month ? gradeRank(c.nombre)>1 : gradeRank(c.nombre)<=1)continue;
  const k=key(c.nombre,c.jornada);
  if(!groups.has(k))groups.set(k,{key:k,curso:c.nombre,jornada:c.jornada,items:[],ids:new Map()});
 }
 let outside=0;
 for(const r of rows){
  if(!r?.curso||!r?.jornada||!r?.asignatura||!r?.teacher_id)throw Error('El reporte no incluye todos los campos necesarios.');
  if(String(r.anio_lectivo)!==String(year)||(month?String(r.periodo_planificacion)!=='MES '+month||r.trimestre!==null:Number(r.trimestre)!==Number(trimester)))throw Error('El reporte devolvió obligaciones de otro período.');
  if(shift&&norm(r.jornada)!==shift)continue;
  const g=groups.get(key(r.curso,r.jornada));
  if(!g){outside++;continue}
  // ID real si está disponible; el reporte histórico identifica la obligación por curso,
  // docente, asignatura y período. No fusionar materias de docentes distintos.
  const id=r.planning_id?String(r.planning_id):JSON.stringify([r.course_id??'',r.teacher_id,r.asignatura,r.periodo_planificacion??'',r.anio_lectivo,r.trimestre]);
  const signature=JSON.stringify([norm(r.estado),norm(r.situacion_entrega),String(r.version_actual??'')]);
  if(g.ids.has(id)){
   const previous=g.ids.get(id);
   if(previous.signature!==signature){previous.bucket='unknown';previous.label='Estados duplicados · Verificar';previous.tone='neutral'}
   continue;
  }
  const it={...r,...classify(r),signature};g.ids.set(id,it);g.items.push(it);
 }
 const groupsList=[...groups.values()].sort(compare).map(g=>{
  g.items.sort((a,b)=>String(a.asignatura).localeCompare(String(b.asignatura),'es')||String(a.docente??'').localeCompare(String(b.docente??''),'es'));
  const n=b=>g.items.filter(i=>i.bucket===b).length;
  const total=g.items.length,approved=n('approved'),review=n('review'),pending=n('pending'),unknown=n('unknown'),delivered=approved+review;
  return {key:g.key,curso:g.curso,jornada:g.jornada,items:g.items,total,approved,review,pending,unknown,delivered,complete:total>0&&delivered===total,allApproved:total>0&&approved===total,percent:total?Math.floor(delivered*100/total):0};
 });
 const sum=k=>groupsList.reduce((a,g)=>a+g[k],0);
 const totals={grades:groupsList.length,complete:groupsList.filter(g=>g.complete).length,allApproved:groupsList.filter(g=>g.allApproved).length,incomplete:groupsList.filter(g=>g.total>0&&!g.complete).length,noObligations:groupsList.filter(g=>!g.total).length,total:sum('total'),delivered:sum('delivered'),approved:sum('approved'),review:sum('review'),pending:sum('pending'),unknown:sum('unknown'),outside};
 return {groups:groupsList,totals};
}
function status(g){
 if(!g.total)return {label:'Sin obligaciones',tone:'neutral'};
 if(g.allApproved)return {label:'Todo aprobado',tone:'good'};
 if(g.complete)return {label:'Entrega completa',tone:'good'};
 if(g.unknown)return {label:'Por verificar',tone:'neutral'};
 return {label:'Por completar',tone:'warn'};
}
function visible(g,filter){
 return filter==='all'||(filter==='pending'&&g.total>0&&!g.complete)||(filter==='complete'&&g.complete)||(filter==='review'&&g.review>0)||(filter==='empty'&&g.total===0);
}
function stat(value,label,sub='',tone=''){
 return '<div class="v745-stat '+tone+'"><div class="v745-stat-label">'+h(label)+'</div><strong>'+h(value)+'</strong>'+(sub?'<small>'+h(sub)+'</small>':'')+'</div>';
}
function itemHtml(r){return '<li><div><strong>'+h(r.asignatura)+'</strong><small>'+h(r.docente||'Docente no informado')+'</small></div><span class="v745-pill '+r.tone+'">'+h(r.label)+'</span></li>'}
function detailHtml(g){
 const listings=[['pending','Por entregar o corregir'],['review','Entregadas en revisión'],['unknown','Por verificar'],['approved','Aprobadas']];
 return listings.filter(([b])=>g.items.some(r=>r.bucket===b)).map(([bucket,label])=>{
  const list=g.items.filter(r=>r.bucket===bucket);
  return '<section class="v745-detail-group"><h4>'+h(label)+' <span>'+list.length+'</span></h4><ul>'+list.map(itemHtml).join('')+'</ul></section>';
 }).join('')||'<p class="v745-muted">No hay obligaciones de planificación configuradas para este grado y período.</p>';
}
function cardHtml(g,i){
 const st=status(g),pct=n=>g.total?n/g.total*100:0,unresolved=g.items.filter(r=>r.bucket==='pending'||r.bucket==='unknown');
 const preview=unresolved.length?'<div class="v745-preview"><b>Pendiente'+(unresolved.length===1?'':'s')+'</b>'+unresolved.slice(0,2).map(r=>'<div><span>'+h(r.asignatura)+'<small class="v745-preview-teacher">'+h(r.docente||'Docente no informado')+'</small></span><small>'+h(r.label)+'</small></div>').join('')+(unresolved.length>2?'<small class="v745-more">+'+(unresolved.length-2)+' más</small>':'')+'</div>':'';
 return '<article class="v745-grade '+st.tone+'" data-v745-index="'+i+'"><header><div><h4>'+h(g.curso)+'</h4><span class="v745-shift">'+h(g.jornada)+'</span></div><span class="v745-pill '+st.tone+'">'+h(st.label)+'</span></header>'+
  (g.total?'<div class="v745-progress-label"><span><strong>'+g.delivered+' / '+g.total+'</strong> entregadas</span><b>'+g.percent+'%</b></div><div class="v745-track" role="progressbar" aria-valuenow="'+g.percent+'" aria-valuemin="0" aria-valuemax="100" aria-label="Entrega de '+h(g.curso)+' · '+h(g.jornada)+'"><span class="approved" style="width:'+pct(g.approved)+'%"></span><span class="review" style="width:'+pct(g.review)+'%"></span><span class="pending" style="width:'+pct(g.pending)+'%"></span><span class="unknown" style="width:'+pct(g.unknown)+'%"></span></div><div class="v745-counts"><span><i class="approved"></i>'+g.approved+' aprobadas</span><span><i class="review"></i>'+g.review+' en revisión</span><span><i class="pending"></i>'+g.pending+' pendientes</span>'+(g.unknown?'<span><i class="unknown"></i>'+g.unknown+' por verificar</span>':'')+'</div>'+preview:'<p class="v745-muted v745-empty-grade">Sin obligaciones registradas.</p>')+
  (g.total?'<details class="v745-details"><summary>Ver detalle'+(unresolved.length?' · '+unresolved.length+' pendiente'+(unresolved.length===1?'':'s'):'')+'</summary><div>'+detailHtml(g)+'</div></details><button class="v745-inbox" type="button" data-v745-inbox="'+i+'">Ver bandeja del grado →</button>':'')+'</article>';
}
function contentHtml(report,filter='all'){
 const t=report.totals;
 const opts=[['all','Todos los grados'],['pending','Por completar'],['complete','Entrega completa'],['review','En revisión'],['empty','Sin obligaciones']];
 return '<div class="v745-stats">'+stat(t.complete+' / '+(t.grades-t.noObligations),'Grados con entrega completa',t.allApproved+' con todo aprobado','good')+stat(t.incomplete,'Grados por completar',t.noObligations+' sin obligaciones','warn')+stat(t.delivered+' / '+t.total,'Planificaciones entregadas',t.review+' en revisión','')+stat(t.pending,'Por entregar o corregir',t.approved+' aprobadas','warn')+'</div>'+
  (t.unknown?'<p class="v745-alert">'+t.unknown+' obligación(es) tienen un estado sin confirmar; no se cuentan como entregadas.</p>':'')+
  (t.outside?'<p class="v745-alert">'+t.outside+' obligación(es) fuera del catálogo de grados activos no se incluyen.</p>':'')+
  '<div class="v745-control-line"><label>Mostrar<select data-v745-filter>'+opts.map(([v,l])=>'<option value="'+v+'"'+(v===filter?' selected':'')+'>'+h(l)+'</option>').join('')+'</select></label><div class="v745-legend"><span><i class="approved"></i>Aprobada</span><span><i class="review"></i>En revisión</span><span><i class="pending"></i>Por entregar/corregir</span></div></div>'+
  '<div class="v745-grid">'+report.groups.map((g,i)=>visible(g,filter)?cardHtml(g,i):'').join('')+'</div>'+
  (!report.groups.some(g=>visible(g,filter))?'<p class="v745-muted v745-empty">No hay grados para este filtro.</p>':'');
}
async function loadReport(client,{year,trimester,month=null,jornada='',isAdmin}){
 // La RPC existente es administrativa. No se amplía su permiso ni se leen
 // obligaciones institucionales en una sesión de Vicerrectorado sin ese rol.
 if(!isAdmin)throw Error('El control integral requiere acceso a Reportes institucionales (Administración).');
 const readAll=async factory=>{
  const all=[];let expected=null;
  for(let offset=0;offset<20000;){
   const result=await factory().range(offset,offset+499);
   if(result.error)throw Error(result.error.message||'Error al consultar el servidor.');
   if(!Array.isArray(result.data))throw Error('Respuesta incompleta del servidor.');
   if(Number.isInteger(result.count)&&result.count>=0){
    if(expected!==null&&expected!==result.count)throw Error('El número de obligaciones cambió durante la consulta. Actualice el avance.');
    expected=result.count;
   }
   all.push(...result.data);offset+=result.data.length;
   if(expected!==null){if(all.length===expected)return all;if(all.length>expected||!result.data.length)throw Error('El servidor no devolvió todas las obligaciones.')}
   else if(result.data.length<500)return all;
  }
  throw Error('El reporte supera el límite de consulta; actualice antes de revisar.');
 };
 const factoryCourses=()=>{let q=client.from('courses').select('id,nombre,jornada',{count:'exact'}).eq('activo',true);if(jornada)q=q.eq('jornada',jornada);return q.order('id')};
 // Filtrar en el servidor por periodo y no por estado: incluye obligaciones
 // sin presentar y devueltas, además de las que llegaron a Vicerrectorado.
 const factoryReport=()=>{let q=client.rpc('admin_planning_report',{p_anio_lectivo:year,p_trimestre:month?null:trimester,p_teacher_id:null,p_course_id:null,p_estado:null},{count:'exact'}).select('planning_id,teacher_id,docente,course_id,curso,jornada,asignatura,periodo_planificacion,anio_lectivo,trimestre,estado,version_actual,situacion_entrega');
  if(jornada)q=q.eq('jornada',jornada);
  if(month)q=q.eq('periodo_planificacion','MES '+month);
  return q.order('curso').order('jornada').order('teacher_id').order('asignatura').order('periodo_planificacion').order('planning_id');
 };
 const [courses,rows]=await Promise.all([readAll(factoryCourses),readAll(factoryReport)]);
 return summarize(courses,rows,{year,trimester,month,jornada});
}
async function mount(host,options){
 if(!host)return;
 let request=0,report=null,filter='all';
 const current=()=>host.isConnected&&options.live();
 host.innerHTML='<div class="v745-head"><div><h3>Control de entrega por grado</h3><p>'+(options.month?'Obligaciones mensuales de Inicial · '+h(options.monthlyLabel):'Obligaciones trimestrales de Preparatoria a BGU.')+'</p></div><button type="button" data-v745-reload>Actualizar avance</button></div><div data-v745-body aria-live="polite"></div>';
 const body=host.querySelector('[data-v745-body]'),reload=host.querySelector('[data-v745-reload]');
 function render(){
  if(!current()||!report)return;
  body.innerHTML=contentHtml(report,filter);
  body.querySelector('[data-v745-filter]').onchange=e=>{filter=e.target.value;render()};
  for(const b of body.querySelectorAll('[data-v745-inbox]'))b.onclick=()=>{const g=report.groups[Number(b.dataset.v745Inbox)];if(g&&current())options.onInbox(g)};
 }
 async function refresh(){
  const token=++request;if(!current())return;
  reload.disabled=true;body.innerHTML='<p class="v745-muted v745-loading">Consultando obligaciones y estados de entrega…</p>';
  try{
   const next=await loadReport(options.client,options);
   if(!current()||token!==request)return;
   report=next;render();
  }catch(e){
   if(!current()||token!==request)return;
   report=null;body.innerHTML='<div class="v745-alert"><b>No se puede confirmar el avance.</b><p>'+h(e.message||String(e))+'</p><small>La bandeja de revisión y el archivo siguen disponibles. No se marcan grados como completos sin el total esperado.</small></div>';
  }finally{if(current()&&token===request)reload.disabled=false}
 }
 reload.onclick=refresh;
 await refresh();
}
return {norm,key,gradeRank,compare,classify,summarize,status,visible,contentHtml,loadReport,mount};
});
