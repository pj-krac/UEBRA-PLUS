/* UEBRA+ V74.8 · Seguimiento de planificaciones por docente y grado.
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
const stages=[
 ['missing','Sin entregar','warn','Sin entregar'],
 ['correction','Devueltas para corrección','warn','Devueltas'],
 ['area','En Dirección de Área','blue','En área'],
 ['vice','En Vicerrectorado','blue','En Vicerrectorado'],
 ['approved','Aprobadas','good','Aprobadas'],
 ['unknown','Por verificar','neutral','Por verificar']
];
function classify(row){
 const state=norm(row.estado),sit=norm(row.situacion_entrega),version=Number(row.version_actual??0);
 const info=(stage,bucket,label,tone)=>({stage,bucket,label,tone});
 if(state==='APROBADA')return info('approved','approved','Aprobada','good');
 if(state==='DEVUELTA_DOCENTE')return info('correction','pending','Devuelta · Dirección de Área','warn');
 if(state==='DEVUELTA_VICERRECTORADO')return info('correction','pending','Devuelta · Vicerrectorado','warn');
 if(state==='BORRADOR'||['PENDIENTE','ATRASADA'].includes(state)||(!state&&['PENDIENTE','ATRASADA'].includes(sit))){
  if(version>0)return info('correction','pending','Entrega pendiente · Existe versión','warn');
  return info('missing','pending',sit==='ATRASADA'||state==='ATRASADA'?'Sin entregar · Atrasada':'Sin entregar','warn');
 }
 if(state==='EN_VICERRECTORADO')return info('vice','review','En revisión de Vicerrectorado','blue');
 if(reviewStates.has(state))return info('area','review',({'ENVIADA':'Entregada · En Área','REENVIADA':'Reenviada · En Área','EN_REVISION_AREA':'En revisión de Área','REVISADA_AREA':'Revisada por Área'})[state], 'blue');
 return info('unknown','unknown','Estado por verificar'+(state?' · '+state:''),'neutral');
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
   if(previous.signature!==signature){previous.bucket='unknown';previous.stage='unknown';previous.label='Estados duplicados · Verificar';previous.tone='neutral'}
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
 // La RPC existente conserva sus permisos. Vicerrectorado utiliza una consulta
 // acotada a su jornada, con autorización comprobada también en el servidor.
 if(!isAdmin&&!jornada)throw Error('No se pudo confirmar la jornada asignada a Vicerrectorado.');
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
   else if(!result.data.length)return all;
  }
  throw Error('El reporte supera el límite de consulta; actualice antes de revisar.');
 };
 const factoryCourses=()=>{let q=client.from('courses').select('id,nombre,jornada',{count:'exact'}).eq('activo',true);if(jornada)q=q.eq('jornada',jornada);return q.order('id')};
 // Filtrar en el servidor por periodo y no por estado: incluye obligaciones
 // sin presentar y devueltas, además de las que llegaron a Vicerrectorado.
 const factoryReport=(useExisting=isAdmin)=>{const params=useExisting?{p_anio_lectivo:year,p_trimestre:month?null:trimester,p_teacher_id:null,p_course_id:null,p_estado:null}:{p_anio_lectivo:year,p_trimestre:month?null:trimester,p_mes:month};
  let q=client.rpc(useExisting?'admin_planning_report':'v748_vice_planning_report',params,{count:'exact'}).select('planning_id,teacher_id,docente,course_id,curso,jornada,asignatura,periodo_planificacion,anio_lectivo,trimestre,estado,version_actual,situacion_entrega,area');
  if(jornada)q=q.eq('jornada',jornada);
  if(month)q=q.eq('periodo_planificacion','MES '+month);
  return q.order('curso').order('jornada').order('teacher_id').order('asignatura').order('periodo_planificacion').order('planning_id');
 };
 const courses=await readAll(factoryCourses);
 let rows;
 try{rows=await readAll(()=>factoryReport());}
 catch(e){
  if(isAdmin||!/v748_vice_planning_report|schema cache|PGRST202/i.test(e.message))throw e;
  // Algunas instalaciones ya autorizan a Vicerrectorado en el reporte existente.
  // Se utiliza la misma sesión y un filtro de jornada en el servidor; nunca
  // se suplanta un administrador ni se debilitan las políticas existentes.
  try{rows=await readAll(()=>factoryReport(true));if(!rows.length)throw Error('Sin datos verificables');}
  catch{throw Error('Falta confirmar el acceso al reporte integral de Vicerrectorado (V74.8). Solicite a Administración completar la habilitación de solo lectura.');}
 }
 // La consulta administrativa puede incluir registros fuera de la jornada seleccionada solo
 // si el backend no respetó el filtro. No se deben mostrar ni exportar esos datos.
 if(jornada&&rows.some(r=>norm(r.jornada)!==norm(jornada)))throw Error('El servidor devolvió obligaciones de otra jornada.');
 return summarize(courses,rows,{year,trimester,month,jornada});
}
function reportRows(report){
 return report.groups.flatMap(g=>g.items).sort((a,b)=>String(a.docente??'').localeCompare(String(b.docente??''),'es')||compare(a,b)||String(a.asignatura).localeCompare(String(b.asignatura),'es'));
}
function teacherSummary(rows){
 const map=new Map();
 for(const r of rows){
  const id=JSON.stringify([r.teacher_id,norm(r.jornada)]);
  if(!map.has(id))map.set(id,{docente:r.docente||'Docente no informado',jornada:r.jornada,total:0,...Object.fromEntries(stages.map(([k])=>[k,0]))});
  const t=map.get(id);t.total++;t[r.stage in t?r.stage:'unknown']++;
 }
 return [...map.values()].sort((a,b)=>String(a.docente).localeCompare(String(b.docente),'es')||shiftRank(a.jornada)-shiftRank(b.jornada));
}
function counts(rows){return Object.fromEntries(stages.map(([k])=>[k,rows.filter(r=>r.stage===k).length]));}
function rowsFiltered(rows,query,stage){
 const q=norm(query);
 return rows.filter(r=>(stage==='all'||r.stage===stage)&&(!q||norm([r.docente,r.curso,r.jornada,r.asignatura,r.area].join(' ')).includes(q)));
}
const teacherHeaders=['Docente','Jornada','Esperadas','Sin entregar','Por corregir','En Área','En Vicerrectorado','Aprobadas','Por verificar'];
const detailHeaders=['Docente','Jornada','Grado','Asignatura','Área','Estado actual','Versión','Situación de entrega'];
function teacherValues(rows){return teacherSummary(rows).map(t=>[t.docente,t.jornada,t.total,t.missing,t.correction,t.area,t.vice,t.approved,t.unknown]);}
function detailValues(rows){return rows.map(r=>[r.docente||'Docente no informado',r.jornada,r.curso,r.asignatura,r.area||'—',r.label,r.version_actual??'—',r.situacion_entrega||'—']);}
function reportTable(headers,rows){
 return '<div class="v748-table-wrap"><table class="v748-table"><thead><tr>'+headers.map(v=>'<th scope="col">'+h(v)+'</th>').join('')+'</tr></thead><tbody>'+ (rows.length?rows.map(r=>'<tr>'+r.map(v=>'<td>'+h(v)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'">Sin registros para estos filtros.</td></tr>')+'</tbody></table></div>';
}
function scopeLabel(options){return 'Año lectivo '+options.year+' · '+(options.month?options.monthlyLabel:'Trimestre '+options.trimester)+' · '+(options.jornada||'Todas las jornadas');}
function noteText(report){return 'Fuente: obligaciones registradas de planificación para grados activos. Cada fila representa una obligación, no necesariamente un docente distinto. Las devoluciones no se confunden con entregas iniciales pendientes.'+(report.totals.outside?' Se excluyeron '+report.totals.outside+' filas fuera del catálogo del período.':'')+(report.totals.unknown?' Existen '+report.totals.unknown+' obligaciones por verificar.':'')+(report.totals.noObligations?' '+report.totals.noObligations+' grados sin obligaciones configuradas.':'');}
function monitoringHtml(report,options){
 const rows=reportRows(report),c=counts(rows);
 return '<section class="v748-report"><div class="v748-report-head"><div><h3>Reporte de seguimiento de planificaciones</h3><p class="v745-muted">'+h(scopeLabel(options))+' · '+rows.length+' obligaciones registradas</p></div><div class="v748-actions"><button type="button" data-v749-back>Volver a grados</button><button type="button" data-v748-excel>Descargar Excel</button><button type="button" data-v748-print>Imprimir / PDF</button></div></div>'+
 '<div class="v748-stages">'+stages.map(([k,l,t])=>'<button type="button" class="v748-stage '+t+'" data-v748-stage="'+k+'" aria-pressed="false"><strong>'+c[k]+'</strong><span>'+h(l)+'</span></button>').join('')+'</div>'+
 '<p class="v745-muted">'+h(noteText(report))+'</p>'+
 '<div class="v748-controls"><label>Buscar docente, grado o asignatura<input type="search" data-v748-search placeholder="Escribir para buscar"></label><label>Estado<select data-v748-select><option value="all">Todos los estados</option>'+stages.map(([k,l])=>'<option value="'+k+'">'+h(l)+'</option>').join('')+'</select></label></div>'+
 '<h4>Resumen por docente y jornada</h4><div data-v748-summary></div><h4>Detalle de obligaciones</h4><p class="v745-muted" data-v748-count></p><div data-v748-detail></div><p class="v745-muted" data-v748-exportmsg role="status"></p></section>';
}
async function exportReport(report,options,valid){
 const rows=reportRows(report);if(!rows.length)throw Error('No hay obligaciones registradas para exportar.');
 if(typeof uebraEnsureExportLibrary!=='function'||!(await uebraEnsureExportLibrary('ExcelJS')))throw Error('No se pudo cargar ExcelJS.');
 if(!valid())return;
 const wb=new ExcelJS.Workbook();wb.creator='Unidad Educativa Benjamín Ramírez Arteaga';
 const make=(name,headers,values,widths)=>{
  const ws=wb.addWorksheet(name,{views:[{state:'frozen',ySplit:4}],pageSetup:{orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'1:4'}});
  for(const [i,v] of ['UNIDAD EDUCATIVA BENJAMÍN RAMÍREZ ARTEAGA','VICERRECTORADO · '+name.toUpperCase(),scopeLabel(options)].entries()){
   ws.mergeCells(i+1,1,i+1,headers.length);const cell=ws.getCell(i+1,1);cell.value=v;cell.font={bold:true,color:{argb:'FFFFFFFF'},size:i===0?13:11};cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF173D5B'}};cell.alignment={horizontal:'center',vertical:'middle',wrapText:true};ws.getRow(i+1).height=24;
  }
  ws.getRow(4).values=headers;ws.getRow(4).height=36;ws.getRow(4).eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFDCEAF7'}};c.font={bold:true,color:{argb:'FF173D5B'}};c.alignment={vertical:'middle',horizontal:'center',wrapText:true}});
  for(const r of values){const row=ws.addRow(r);row.eachCell(c=>{c.alignment={vertical:'middle',wrapText:true};if(row.number%2===0)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF4F7FA'}}});row.height=30;}
  widths.forEach((w,i)=>ws.getColumn(i+1).width=w);ws.autoFilter={from:{row:4,column:1},to:{row:4,column:headers.length}};
 };
 make('Resumen por docente',teacherHeaders,teacherValues(rows),[38,18,13,14,15,14,18,13,15]);
 const widths=[38,18,28,30,28,37,13,22];make('Detalle completo',detailHeaders,detailValues(rows),widths);
 for(const [k,l,,name] of stages)make(name,detailHeaders,detailValues(rows.filter(r=>r.stage===k)),widths);
 const meta=wb.addWorksheet('Alcance');meta.getColumn(1).width=110;for(const line of [scopeLabel(options),'Fecha de corte: '+new Date().toLocaleString('es-EC',{timeZone:'America/Guayaquil'}),noteText(report),'El archivo incluye todos los registros del período y jornada elegidos, con independencia del filtro de búsqueda en pantalla.']){const r=meta.addRow([line]);r.getCell(1).alignment={wrapText:true,vertical:'middle'};r.height=45;}
 const data=await wb.xlsx.writeBuffer();if(!valid())return;
 const url=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download='UEBRA_Planificaciones_'+(options.month||'T'+options.trimester)+'_'+(options.jornada||'Todas')+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
}
function printReport(report,options){
 const rows=reportRows(report);
 const w=window.open('','_blank');if(!w)throw Error('Permita ventanas emergentes para imprimir el reporte.');
 const totals=counts(rows);
 const header='<h1>UNIDAD EDUCATIVA BENJAMÍN RAMÍREZ ARTEAGA</h1><h2>VICERRECTORADO · REPORTE DE PLANIFICACIONES</h2><p>'+h(scopeLabel(options))+'</p><p>Fecha de corte: '+h(new Date().toLocaleString('es-EC',{timeZone:'America/Guayaquil'}))+'</p><p>'+h(noteText(report))+'</p>';
 w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte de planificaciones UEBRA+</title><style>@page{size:A4 landscape;margin:12mm}body{font:10pt Arial;color:#162e44}h1{font-size:15pt;margin:0}h2{font-size:13pt}h3{font-size:12pt;margin-top:20px}table{border-collapse:collapse;width:100%;font-size:9pt}th,td{border:1px solid #bcc9d3;padding:5px;text-align:left;overflow-wrap:anywhere}th{background:#e3ecf4}tr{break-inside:avoid}thead{display:table-header-group}section{break-before:page}</style></head><body>'+header+'<h3>Resumen institucional ('+rows.length+' obligaciones)</h3>'+reportTable(stages.map(x=>x[1]),[stages.map(([k])=>totals[k])])+'<h3>Resumen por docente</h3>'+reportTable(teacherHeaders,teacherValues(rows))+stages.filter(([k])=>totals[k]).map(([k,l])=>'<section><h3>'+h(l)+' ('+totals[k]+')</h3>'+reportTable(detailHeaders,detailValues(rows.filter(r=>r.stage===k)))+'</section>').join('')+'<p style="margin-top:35px">___________________________<br>Vicerrectorado</p></body></html>');w.document.close();w.focus();w.print();
}
async function mount(host,options){
 if(!host)return;
 let request=0,report=null,filter='all',query='',stage='all';
 const current=()=>host.isConnected&&options.live();
 host.innerHTML='<div class="v745-head"><div><h3>Seguimiento de planificaciones</h3><p>'+(options.month?'Obligaciones mensuales de Inicial · '+h(options.monthlyLabel):'Obligaciones trimestrales de Preparatoria a BGU.')+'</p></div><div class="v748-actions"><button type="button" data-v749-goto>Ir al reporte por docente</button><button type="button" data-v745-reload>Actualizar avance</button></div></div><div data-v745-body aria-live="polite"></div>';
 const body=host.querySelector('[data-v745-body]'),reload=host.querySelector('[data-v745-reload]');
 function render(){
  if(!current()||!report)return;
  body.innerHTML='<section class="v748-grades" aria-label="Control de entrega por grado"><h3>Control de entrega por grado</h3><div data-v748-grades></div></section>'+monitoringHtml(report,options);
  const rows=reportRows(report),search=body.querySelector('[data-v748-search]'),select=body.querySelector('[data-v748-select]');
  search.value=query;select.value=stage;
  body.querySelector('[data-v748-summary]').innerHTML=reportTable(teacherHeaders,teacherValues(rows));
  function detail(){
   const subset=rowsFiltered(rows,query,stage);
   body.querySelector('[data-v748-count]').textContent=subset.length+' de '+rows.length+' obligaciones · filtros aplicados únicamente al detalle';
   body.querySelector('[data-v748-detail]').innerHTML=reportTable(detailHeaders,detailValues(subset));
   for(const b of body.querySelectorAll('[data-v748-stage]'))b.setAttribute('aria-pressed',String(b.dataset.v748Stage===stage));
  }
  search.oninput=()=>{query=search.value;detail()};select.onchange=()=>{stage=select.value;detail()};
  for(const b of body.querySelectorAll('[data-v748-stage]'))b.onclick=()=>{stage=stage===b.dataset.v748Stage?'all':b.dataset.v748Stage;select.value=stage;detail()};
  detail();
  const msg=body.querySelector('[data-v748-exportmsg]'),btn=body.querySelector('[data-v748-excel]'),print=body.querySelector('[data-v748-print]');
  btn.disabled=print.disabled=!rows.length;
  btn.onclick=async()=>{const snapshot=report,token=request,valid=()=>current()&&request===token&&report===snapshot&&btn.isConnected;btn.disabled=true;msg.textContent='Generando reporte completo…';try{await exportReport(snapshot,options,valid);if(valid())msg.textContent='Reporte generado.';}catch(e){if(valid())msg.textContent='No se pudo generar el reporte: '+e.message;}finally{if(valid())btn.disabled=false;}};
  print.onclick=()=>{if(!current())return;try{printReport(report,options);}catch(e){msg.textContent=e.message;}};
  const gradeBody=body.querySelector('[data-v748-grades]');
  function grades(){gradeBody.innerHTML=contentHtml(report,filter);gradeBody.querySelector('[data-v745-filter]').onchange=e=>{filter=e.target.value;grades()};for(const b of gradeBody.querySelectorAll('[data-v745-inbox]'))b.onclick=()=>{const g=report.groups[Number(b.dataset.v745Inbox)];if(g&&current())options.onInbox(g)};}
  grades();
  body.querySelector('[data-v749-back]').onclick=()=>gradeBody.parentElement.scrollIntoView({block:'start',behavior:'smooth'});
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
 host.querySelector('[data-v749-goto]').onclick=()=>body.querySelector('.v748-report')?.scrollIntoView({block:'start',behavior:'smooth'});
 reload.onclick=refresh;
 await refresh();
}
return {norm,key,gradeRank,compare,classify,summarize,status,visible,contentHtml,loadReport,mount,stages,reportRows,teacherSummary,counts,rowsFiltered,teacherValues,detailValues,monitoringHtml};
});
