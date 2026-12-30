/* UEBRA+ V72.0 — consultas y descargas de consolidado, sin escrituras académicas. */
(()=>{
'use strict';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const ranks=['INICIAL I','INICIAL II','PRIMERO EGB','SEGUNDO EGB','TERCERO EGB','CUARTO EGB','QUINTO EGB','SEXTO EGB','SEPTIMO EGB','OCTAVO EGB','NOVENO EGB','DECIMO EGB','PRIMERO BGU','SEGUNDO BGU','TERCERO BGU'];
const rank=x=>{let n=norm(x);if(n==='PREPARATORIA'||n.startsWith('PRIMERO EGB'))return 2;if(/^INICIAL (?:II|2)(?:\b|$)/.test(n))return 1;if(/^INICIAL (?:I|1)(?:\b|$)/.test(n))return 0;let i=ranks.findIndex(r=>n===r||n.startsWith(r+' '));return i<0?99:i};
const shiftRank=x=>norm(x)==='MATUTINA'?0:norm(x)==='VESPERTINA'?1:2;
const compare=(a,b)=>shiftRank(a.jornada)-shiftRank(b.jornada)||norm(a.jornada).localeCompare(norm(b.jornada),'es')||rank(a.nombre)-rank(b.nombre)||a.nombre.localeCompare(b.nombre,'es')||String(a.id).localeCompare(String(b.id));
const early=c=>!isQuantitativeCourseName(c.nombre);
const safe=s=>String(s).trim().replace(/[^\p{L}\p{N}_.-]+/gu,'_')||'Curso';
const label=c=>c.nombre+' · '+c.jornada;
const admin=()=>profile?.rol==='ADMIN'&&profile?.activo===true;
const termNow=()=>{const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),v=Object.fromEntries(d.map(p=>[p.type,p.value])),iso=v.year+'-'+v.month+'-'+v.day;return iso<'2026-12-02'?1:iso<'2027-03-15'?2:3};
const assertLive=live=>{if(!live()||!navigator.onLine)throw Error('Consulta cancelada: cambió la vista, sesión o conexión.')};
const check=(r,msg)=>{if(r.error)throw Error(r.error.message||msg);return r.data};
async function activeCourses(){return (await uebraExportReadAll(()=>sb.from('courses').select('id,nombre,jornada,activo').eq('activo',true).order('id'))).sort(compare)}
const shifts=cs=>[...new Set(cs.map(c=>c.jornada))];
function shiftOptions(cs,all=false){return (all?'<option value="">Todas las jornadas</option>':'')+shifts(cs).map(j=>'<option value="'+esc(j)+'">'+esc(j)+'</option>').join('')}
function courseOptions(cs,j){const list=cs.filter(c=>!j||c.jornada===j);return '<option value="">Seleccionar grado</option>'+list.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.nombre)+(j?'':' · '+esc(c.jornada))+'</option>').join('')}
const filename=(c)=>'Consolidado_'+safe(c.nombre)+'_'+safe(c.jornada)+'_2026-2027.xlsx';
function deliver(bytes,name,type,live){assertLive(live);const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function sameRoster(a,b){return a.map(x=>x.id).sort().join('|')===b.map(x=>x.id).sort().join('|')}
async function readQuant(c,live,complete=true){
 const roster=await v64Roster(c.id);assertLive(live);
 const rows=(await uebraExportReadAll(()=>sb.rpc('admin_grade_consolidated',{p_course_id:c.id}).order('student_id').order('asignatura_normalizada'))).filter(r=>norm(r.estado_estudiante)==='ACTIVO');
 assertLive(live);const ids=new Set(roster.map(x=>x.id)),pos=new Map(roster.map((x,i)=>[x.id,i])),filtered=rows.filter(r=>ids.has(r.student_id)).sort((a,b)=>pos.get(a.student_id)-pos.get(b.student_id)||String(a.asignatura_normalizada).localeCompare(String(b.asignatura_normalizada),'es'));
 const subjects=new Set(filtered.map(r=>r.asignatura_normalizada)),seen=new Set(filtered.map(r=>r.student_id+'|'+r.asignatura_normalizada));
 if(roster.length&&(!subjects.size||seen.size!==filtered.length||seen.size!==roster.length*subjects.size))throw Error('Consolidado incompleto para la nómina vigente.');
 if(complete)await enrichConsolidatedWithFinalGrades(filtered,true);
 assertLive(live);const special=await readConsolidatedSpecial(c.id);assertLive(live);
 return {roster,rows:filtered,special,p:pivotConsolidated(filtered,c,special)};
}
function qualModel(res){
 const groups=[...new Map(res.catalogo.map(x=>[Number(x.grupo),x])).values()].sort((a,b)=>a.grupo-b.grupo);
 const cats=new Map(groups.map(g=>[Number(g.grupo),res.catalogo.filter(x=>Number(x.grupo)===Number(g.grupo)).sort((a,b)=>a.indicador-b.indicador)]));
 const recs=new Map(res.registros.map(r=>[r.student_id+'|'+r.trimestre+'|'+r.grupo,r]));
 const socio=new Map(res.socio.map(r=>[r.student_id+'|'+r.trimestre+'|'+r.habilidad_codigo,r.valor]));
 const rec=(id,t,g)=>recs.get(id+'|'+t+'|'+g)?.notas||{};
 const cat=g=>cats.get(Number(g))||[];
 const vals=(id,t,g)=>cat(g).map(x=>rec(id,t,g)[String(x.indicador)]??null);
 const summary=(id,ts,g)=>V70Calc.fromRecords(cat(g).map(x=>x.indicador),ts.map(t=>rec(id,t,g)));
 const so=(id,t)=>res.skills.map(k=>socio.get(id+'|'+t+'|'+k.codigo)??null);
 const soc=(id,t)=>socioLocal(so(id,t)).qual;
 const behavior=(id,t)=>behaviorLocal(so(id,t).filter((_,i)=>res.skills[i].usa_comportamiento===true));
 const name=g=>(Number(g.grupo)<=3?'':g.area+' · ')+g.ambito;
 return {groups,cat,vals,summary,so,soc,behavior,name};
}
async function readQual(c,live){
 const res=await window.v72ReadQualitative(c.id);assertLive(live);
 const q=qualModel(res);if(!q.groups.length||!res.skills?.length)throw Error('Catálogo cualitativo incompleto.');
 return {res,q,roster:res.estudiantes};
}
async function qualWorkbook(c,context){
 const {res,q}=context,wb=new ExcelJS.Workbook(),terms=[1,2,3];wb.creator='UEBRA+';wb.subject='Consolidado cualitativo';
 const ids=['N.º','Cédula','Estudiante'],ident=(s,i)=>[i+1,String(s.cedula??''),s.nombre];
 const add=(name,periods,annual=false)=>{
  const fields=[...q.groups.flatMap(g=>periods.map(t=>q.name(g)+' T'+t)),...(annual?q.groups.map(g=>q.name(g)+' Anual'):[]),...periods.map(t=>'Acompañamiento Integral T'+t),...periods.map(t=>'Comportamiento T'+t)];
  const rows=res.estudiantes.map((s,i)=>[...ident(s,i),...q.groups.flatMap(g=>periods.map(t=>q.summary(s.id,[t],g.grupo).letter??'')),...(annual?q.groups.map(g=>q.summary(s.id,terms,g.grupo).letter??''):[]),...periods.map(t=>q.soc(s.id,t)||''),...periods.map(t=>q.behavior(s.id,t)||'')]);
  const w=r7Sheet(wb,name,label(c),[...ids,...fields],rows,{title:'CONSOLIDADO DE CALIFICACIONES CUALITATIVAS'});
  w.getRow(7).height=80;
  fields.forEach((h,i)=>{const col=i+4;w.getColumn(col).width=h.startsWith('Comportamiento')?48:24;rows.forEach((_,j)=>{w.getCell(j+8,col).alignment={horizontal:h.startsWith('Comportamiento')?'left':'center',vertical:'middle',wrapText:true};w.getRow(j+8).height=58})});
 };
 add('Consolidado',terms,true);add('Primer trimestre',[1]);add('T1 y T2',[1,2]);add('T1 T2 T3',terms);
 await r7InstitutionalFinish(wb);return wb;
}
async function prepare(c,owner,live){
 assertLive(live);let x,wb;
 if(early(c)){x=await readQual(c,live);wb=await qualWorkbook(c,x)}
 else{x=await readQuant(c,live);if(!x.roster.length) {
   wb=new ExcelJS.Workbook();r7Sheet(wb,'Consolidado',label(c),['N.º','Cédula','Estudiante','Estado'],[],{title:'CONSOLIDADO · SIN MATRÍCULA ACTIVA'});
  }else wb=await buildQuantitativeConsolidatedWorkbook(c,x.p)}
 assertLive(live);await v54CheckRoster(c.id,x.roster,owner);assertLive(live);
 const bytes=await wb.xlsx.writeBuffer();assertLive(live);return {bytes,roster:x.roster};
}
function qualPreview(c,x,host){
 const {q,res}=x,terms=[1,2,3];
 const fields=[...q.groups.flatMap(g=>[...terms.map(t=>q.name(g)+' T'+t),q.name(g)+' Anual']),...terms.map(t=>'Acompañamiento Integral T'+t),...terms.map(t=>'Comportamiento T'+t)];
 const rows=res.estudiantes.map(st=>[st.nombre,...q.groups.flatMap(g=>[...terms.map(t=>q.summary(st.id,[t],g.grupo).letter),q.summary(st.id,terms,g.grupo).letter]),...terms.map(t=>q.soc(st.id,t)),...terms.map(t=>q.behavior(st.id,t))]);
 host.innerHTML='<div class="card"><h3>'+esc(label(c))+'</h3><p class="muted">'+res.estudiantes.length+' estudiantes activos · Valoraciones por ámbito · Solo consulta</p>'+table(['Estudiante',...fields],rows)+'<button type="button" class="v72-manage">Informes y gestión cualitativa</button></div>';
 host.querySelector('.v72-manage').onclick=()=>{if(admin())window.v72QualManagement(c.id)};
}
window.v72ConsolidatedPanel=async function(){
 if(!admin())return;const owner=profile.id,host=$('#adminBody');host.innerHTML='<div class="card" id="v72Consolidated">Cargando cursos vigentes…</div>';const root=$('#v72Consolidated');
 const live=()=>root.isConnected&&!$('#admin').classList.contains('hide')&&profile?.id===owner&&admin();
 try{
  const courses=await activeCourses();assertLive(live);
  root.innerHTML='<h2>Consolidado de calificaciones</h2><p class="muted">Cursos activos por jornada, en orden académico. Genera un Excel por grado o descarga todos en un ZIP.</p><div class="v72-filters"><label>Jornada<select data-f="shift">'+shiftOptions(courses)+'</select></label><label>Grado<select id="consolidatedCourse" data-f="course"></select></label><button class="primary" data-f="view">Ver consolidado</button><button data-f="single">Descargar Excel</button></div><div class="v72-actions"><button class="primary" data-f="zipShift">Descargar ZIP de la jornada</button><button data-f="zipAll">Descargar ZIP institucional</button></div><p class="muted" data-f="count"></p><div class="v72-status" data-f="status" role="status" aria-live="polite"></div>';
  root.insertAdjacentHTML('afterend','<div id="consolidatedResult"></div><div class="card" id="v47e"></div>');const out=root.nextElementSibling;
  const el=k=>root.querySelector('[data-f="'+k+'"]');let seq=0,busy=false;
  const refresh=()=>{seq++;out.replaceChildren();el('course').innerHTML=courseOptions(courses,el('shift').value);el('count').textContent=courses.filter(c=>c.jornada===el('shift').value).length+' cursos activos en esta jornada';el('status').textContent='';el('view').disabled=el('single').disabled=true};
  const selection=()=>courses.find(c=>c.id===el('course').value&&c.jornada===el('shift').value);
  refresh();el('shift').onchange=refresh;el('course').onchange=()=>{seq++;out.replaceChildren();el('status').textContent='';el('view').disabled=el('single').disabled=!selection()};
  const disable=b=>{busy=b;root.querySelectorAll('button,select').forEach(x=>x.disabled=b);out.querySelectorAll('button').forEach(x=>x.disabled=b);if(!b){el('view').disabled=el('single').disabled=!selection();el('zipAll').disabled=!courses.length;el('zipShift').disabled=!courses.some(c=>c.jornada===el('shift').value)}};
  el('view').onclick=async()=>{const c=selection();if(!c||busy)return;const token=++seq,valid=()=>live()&&seq===token&&selection()?.id===c.id;disable(true);out.innerHTML='<div class="card">Consultando '+esc(label(c))+'…</div>';
   try{if(early(c)){const x=await readQual(c,valid);assertLive(valid);qualPreview(c,x,out)}
    else{const x=await readQuant(c,valid);assertLive(valid);consolidatedCourse=c;consolidatedRows=x.rows;consolidatedSpecial=x.special;renderGradeConsolidated(out);
      const button=out.querySelector('#downloadGradeExcel');if(button)button.onclick=()=>run([c],false);
    }}catch(e){if(valid())out.innerHTML='<div class="card notice">'+esc(e.message)+'</div>'}finally{if(live())disable(false)}};
  async function run(list,zipMode){
   if(busy||!live()||!list.length)return;if(out.querySelector('.v60-detail button:disabled')){el('status').textContent='Espera a que termine el consolidado detallado.';return}const token=++seq,valid=()=>live()&&token===seq;
   disable(true);const status=el('status'),start=new Date().toISOString();
   try{
    status.textContent='Preparando componentes de descarga…';if(!await uebraEnsureExportLibrary('ExcelJS'))throw Error('Excel no disponible');
    if(zipMode&&!await uebraEnsureExportLibrary('JSZip'))throw Error('ZIP no disponible');
    assertLive(valid);const zip=zipMode?new JSZip():null,items=[];
    for(const [i,c] of list.entries()){
     assertLive(valid);status.textContent='Generando '+(i+1)+' de '+list.length+' · '+label(c)+'…';
     let a;try{a=await prepare(c,owner,valid)}catch(e){throw Error(label(c)+': '+e.message)}
     if(!zipMode){deliver(a.bytes,filename(c),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',valid);status.textContent='Excel descargado · '+label(c);return}
     const path=safe(c.jornada)+'/'+String(rank(c.nombre)+1).padStart(2,'0')+'_'+filename(c);if(zip.file(path))throw Error('Nombre de archivo duplicado: '+path);
     zip.file(path,a.bytes);items.push({c,roster:a.roster,path});
    }
    status.textContent='Verificando nóminas y preparando el ZIP…';
    for(const x of items){assertLive(valid);await v54CheckRoster(x.c.id,x.roster,owner);}
    // El archivo refleja lecturas sucesivas, no una instantánea transaccional.
    zip.file('INDICE.txt',['UEBRA+ · Consolidado institucional','Inicio: '+start,'Final: '+new Date().toISOString(),'Consultas sucesivas de solo lectura. Las calificaciones pueden variar durante la descarga.',...items.map(x=>x.path+' · '+x.roster.length+' estudiantes activos')].join('\n'));
    const bytes=await zip.generateAsync({type:'uint8array',compression:'STORE'},m=>{if(valid())status.textContent='Empaquetando '+Math.round(m.percent)+' %…'});
    const j=new Set(list.map(c=>c.jornada));deliver(bytes,'UEBRA_Consolidados_'+(j.size===1?safe(list[0].jornada):'TODAS_LAS_JORNADAS')+'_2026-2027.zip','application/zip',valid);
    status.textContent='ZIP descargado · '+items.length+' archivos Excel.';
   }catch(e){if(valid())status.textContent='No se generó la descarga: '+e.message+'. Ningún archivo parcial fue descargado.'}finally{if(live())disable(false)}
  }
  el('single').onclick=()=>run(selection()?[selection()]:[],false);el('zipShift').onclick=()=>run(courses.filter(c=>c.jornada===el('shift').value),true);el('zipAll').onclick=()=>run(courses,true);
  const quantitative=courses.filter(c=>!early(c));mountV47E(quantitative);if(typeof mountR8Report==='function')mountR8Report(quantitative);disable(false);
 }catch(e){if(live())root.textContent='No se pudieron cargar los cursos: '+e.message}
};
const score=v=>v==null||v===''?'—':typeof v==='number'?fmtGrade(v):String(v);
const has=v=>v!==null&&v!==undefined&&v!=='';
const cell=v=>'<td>'+esc(score(v))+'</td>';
const table=(headers,rows)=>'<div class="tablewrap v72-scroll"><table class="report-table"><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(cell).join('')+'</tr>').join('')+'</tbody></table></div>';
function progress(done,total,label){
 const pct=total?Math.round(done*100/total):0;
 return '<div class="v72-progress"><div><strong>'+done+' / '+total+'</strong> '+esc(label)+'</div><progress max="100" value="'+pct+'"></progress><small>'+(total?pct+' %':'Sin registros esperados')+'</small></div>';
}
const teacherNames=(s,pred)=>[...new Set(s.filter(x=>x.teachers?.activo===true&&pred(gradeSubjectKey(x.asignatura))).map(x=>x.teachers.nombre))].sort((a,b)=>a.localeCompare(b,'es')).join(' / ')||'Sin asignación visible';
// V73.2 R5: consultar exclusivamente el motor oficial por asignación y período.
// No recalcular ni sustituir calificaciones pendientes con cero.
async function readWatchMiee(c,item,t,roster,d,gm,ok){
 if(t===1)return null;
 if(typeof V732==='undefined')throw Error('No se pudo verificar el motor MIEE. Actualiza UEBRA+.');
 const a={course_id:c.id,asignatura:item.name},mode=await V732.load(a,t);assertLive(ok);
 if(!mode.activo)return null;
 if(!['ELEMENTAL','NUMERIC'].includes(mode.nivel))throw Error('Subnivel MIEE no reconocido.');
 const [rr,cl]=await Promise.all([V732.roster(a,t),sb.rpc('v731_item_list',{p_course_id:c.id,p_asignatura:item.name,p_trimestre:t})]);assertLive(ok);
 const clas=check(cl,'No se pudo consultar la clasificación');
 if(!Array.isArray(rr)||!Array.isArray(clas?.items))throw Error('Respuesta MIEE incompleta');
 const cm=new Map(rr.map(x=>[x.student_id,x])),classes=new Map(clas.items.map(x=>[x.id,x]));
 if(cm.size!==rr.length||cm.size!==roster.length||roster.some(st=>!cm.has(st.id)))throw Error('La nómina MIEE cambió. Actualiza el seguimiento.');
 const headers=['Estudiante',...d.items.map(i=>{
  const c=classes.get(i.id),valid=c?.revision>0&&c.fecha_confirmada===i.fecha&&Number(c.parcial)>=1&&Number(c.parcial)<=3&&['F','S'].includes(c.naturaleza);
  return (i.excluido_calculo?'Histórico · no cuenta · ':valid?'P'+c.parcial+' · '+(c.naturaleza==='F'?'Formativa':'Sumativa')+' · ':'Por clasificar · ')+i.nombre+' · '+(i.fecha||'')+(i.excluido_calculo?' (histórico, no cuenta)':'')+' (definitiva)';
 })];
 const elemental=mode.nivel==='ELEMENTAL';
 headers.push('Parcial 1','Parcial 2',elemental?'Parcial 3':V732.projectOnly(mode,t)?'P3 · Proyecto':'Parcial 3 · Sumativa',...(elemental?['Equivalencia']:['P3 · Formativas','Formativa P1–P3','Aporte 70 %','Aporte 30 %']),'Trimestral');
 const vals=roster.map(st=>{const x=cm.get(st.id);return [st.nombre,...d.items.map(i=>gm.get(st.id+'|'+i.id)?.efectiva??null),x.p1??null,x.p2??null,x.p3??null,...(elemental?[x.equivalencia??null]:[x.p3_formativa??null,x.formativa??null,x.ponderado_f??null,x.ponderado_s??null]),x.total??null]});
 const counters=['p1','p2','p3','total'].map((k,i)=>progress(roster.filter(st=>has(cm.get(st.id)[k])).length,roster.length,['P1 calculado','P2 calculado','P3 calculado','Trimestre calculado'][i])).join('');
 return {headers,vals,counters,elemental,soloProyecto:V732.projectOnly(mode,t)};
}
function qualitativeTeacherNames(s,g){
 const n=Number(g.grupo);return teacherNames(s,k=>n<=3?(k==='TUTORIA'||k==='DOCENTE DE AULA'||k.startsWith('CURRICULO INTEGRADOR')||k.startsWith('AMBITOS DE APRENDIZAJE')):n<=6?(k==='ECA'||k==='EDUCACION CULTURAL Y ARTISTICA'):k==='EDUCACION FISICA');
}
async function scheduleRows(cid){return uebraExportReadAll(()=>sb.from('schedules').select('id,asignatura,teachers(nombre,activo)').eq('course_id',cid).eq('activo',true).order('id'))}
window.v72TeacherWatch=async function(){
 if(!admin())return;const owner=profile.id,host=$('#teacherWatchBody');host.innerHTML='<div id="v72Watch" class="card">Cargando seguimiento docente…</div>';const root=$('#v72Watch');
 const live=()=>root.isConnected&&!$('#teacherWatch').classList.contains('hide')&&profile?.id===owner&&admin();
 try{
  const courses=await activeCourses();assertLive(live);
  root.innerHTML='<h2>Seguimiento docente</h2><p class="muted">Consulta de notas guardadas y pendientes por curso, trimestre y asignación. No permite modificar calificaciones.</p><div class="v72-filters"><label>Jornada<select data-w="shift">'+shiftOptions(courses)+'</select></label><label>Grado<select data-w="course"></select></label><label>Trimestre<select data-w="term"><option value="1">Primero</option><option value="2">Segundo</option><option value="3">Tercero</option></select></label><button class="primary" data-w="refresh">Consultar / actualizar</button></div><div data-w="status" role="status" aria-live="polite"></div><div data-w="summary"></div><div data-w="detail"></div>';
  const el=k=>root.querySelector('[data-w="'+k+'"]');let seq=0;
  el('term').value=termNow();
  const refreshOptions=()=>{seq++;el('course').innerHTML=courseOptions(courses,el('shift').value);el('summary').replaceChildren();el('detail').replaceChildren();el('status').textContent='Selecciona un grado.';el('refresh').disabled=true};
  refreshOptions();el('shift').onchange=refreshOptions;
  const reset=()=>{seq++;el('summary').replaceChildren();el('detail').replaceChildren();el('status').textContent='Pulsa Consultar / actualizar.';el('refresh').disabled=!el('course').value};
  el('course').onchange=el('term').onchange=reset;
  if(typeof window.v721MountInputBackup==='function')window.v721MountInputBackup(root,{live,rank,early});
  el('refresh').onclick=async()=>{
   const c=courses.find(x=>x.id===el('course').value),t=Number(el('term').value),token=++seq;if(!c)return;
   const valid=()=>live()&&seq===token&&el('course').value===c.id&&Number(el('term').value)===t;
   const summary=el('summary'),detail=el('detail');summary.replaceChildren();detail.replaceChildren();el('refresh').disabled=true;el('status').textContent='Consultando '+label(c)+'…';
   try{
    const s=await scheduleRows(c.id);assertLive(valid);
    if(early(c)){
     const {q,res,roster}=await readQual(c,valid);assertLive(valid);
     const blocks=q.groups.map(g=>{
      const total=roster.length*q.cat(g.grupo).length,done=roster.reduce((n,st)=>n+q.summary(st.id,[t],g.grupo).count,0);
      return {g,name:q.name(g),teachers:qualitativeTeacherNames(s,g),done,total};
     });
     const socDone=roster.reduce((n,st)=>n+q.so(st.id,t).filter(v=>['S','F','O','N'].includes(v)).length,0);
     blocks.push({g:null,name:'Acompañamiento Integral',teachers:teacherNames(s,k=>k==='TUTORIA'),done:socDone,total:roster.length*res.skills.length});
     summary.innerHTML='<h3>'+esc(label(c))+' · '+roster.length+' estudiantes</h3><div class="v72-watch-grid">'+blocks.map((b,i)=>'<div class="v72-watch-card"><strong>'+esc(b.name)+'</strong><small>'+esc(b.teachers)+'</small>'+progress(b.done,b.total,'valoraciones registradas')+'<button type="button" data-block="'+i+'">Ver calificaciones</button></div>').join('')+'</div>';
     summary.querySelectorAll('[data-block]').forEach(b=>b.onclick=()=>{if(!valid())return;const item=blocks[Number(b.dataset.block)],g=item.g;
      const headers=['Estudiante',...(g?q.cat(g.grupo).map(x=>String(x.descripcion).toLocaleUpperCase('es-EC')):res.skills.map(k=>k.habilidad)),'Valoración'];
      const rows=roster.map(st=>[st.nombre,...(g?q.vals(st.id,t,g.grupo):q.so(st.id,t)),g?q.summary(st.id,[t],g.grupo).letter:q.soc(st.id,t)]);
      detail.innerHTML='<h3>'+esc(item.name)+' · T'+t+'</h3>'+table(headers,rows);detail.scrollIntoView({block:'start',behavior:'smooth'});
     });
    }else{
     // Los promedios oficiales se consultan sin recalcular las fórmulas del motor.
     const roster=await v64Roster(c.id);assertLive(valid);
     const ids=new Set(roster.map(x=>x.id));
     const raw=await uebraExportReadAll(()=>sb.rpc('admin_grade_consolidated',{p_course_id:c.id}).order('student_id').order('asignatura_normalizada'));
     assertLive(valid);const rows=raw.filter(r=>ids.has(r.student_id)&&norm(r.estado_estudiante)==='ACTIVO');
     const subs=[...new Map(rows.map(r=>[r.asignatura_normalizada,r.asignatura])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'es'));
     const special=await readConsolidatedSpecial(c.id);assertLive(valid);
     const cards=subs.map(([key,name])=>({key,name,teachers:teacherNames(s,k=>k===gradeSubjectKey(name)),done:rows.filter(r=>r.asignatura_normalizada===key&&has(r['trimestre_'+t])).length,total:roster.length}));
     for(const [flag,key,name,arr] of [['animation','ANIMACION_LECTURA','Animación a la Lectura',special.animation],['ovp','OVP','OVP',special.ovp],['behavior','TUTORIA','Comportamiento',special.socio]]){
      if(special.applies[flag])cards.push({key,name,teachers:teacherNames(s,k=>k===key),done:new Set(arr.filter(x=>Number(x.trimestre)===t&&ids.has(x.student_id)).map(x=>x.student_id)).size,total:roster.length,special:flag,arr});
     }
     summary.innerHTML='<h3>'+esc(label(c))+' · '+roster.length+' estudiantes</h3><p class="muted">El avance inicial indica resultados trimestrales registrados. Abre una asignatura para consultar cada insumo y aporte guardado, aunque el promedio siga pendiente.</p><div class="v72-watch-grid">'+cards.map((b,i)=>'<div class="v72-watch-card"><strong>'+esc(b.name)+'</strong><small>'+esc(b.teachers)+'</small>'+progress(b.done,b.total,'resultados trimestrales')+'<button type="button" data-block="'+i+'">Ver calificaciones</button></div>').join('')+'</div>';
     if(!cards.length)summary.innerHTML='<p class="notice">No se encontraron asignaturas en el consolidado de este curso.</p>';
     let detailSeq=0;
     summary.querySelectorAll('[data-block]').forEach(b=>b.onclick=async()=>{
      if(!valid())return;const item=cards[Number(b.dataset.block)],ds=++detailSeq,ok=()=>valid()&&ds===detailSeq;detail.innerHTML='<p>Consultando '+esc(item.name)+'…</p>';
      try{
       if(item.special){
        const byId=new Map(item.arr.filter(x=>Number(x.trimestre)===t).map(x=>[x.student_id,x.nota??x.resultado??x.descripcion]));
        detail.innerHTML='<h3>'+esc(item.name)+' · T'+t+'</h3>'+table(['Estudiante','Resultado registrado'],roster.map(st=>[st.nombre,byId.get(st.id)]));
       }else{
        const d=check(await sb.rpc('uebra_v59_detail',{p_course_id:c.id,p_asignatura:item.name,p_trimestre:t}),'No se pudo consultar el detalle');
        assertLive(ok);if(!Array.isArray(d?.items)||!Array.isArray(d?.grades)||!Array.isArray(d?.components))throw Error('Respuesta de calificaciones incompleta');
        const cm=new Map(d.components.map(x=>[x.id,x])),gm=new Map(d.grades.map(x=>[x.student_id+'|'+x.grade_item_id,x]));
        if(roster.some(st=>!cm.has(st.id)))throw Error('La nómina cambió. Actualiza el seguimiento.');
        const applicable=d.items.filter(i=>i.excluido_calculo!==true),inputCount=roster.reduce((sum,st)=>sum+applicable.filter(i=>has(gm.get(st.id+'|'+i.id)?.nota)).length,0),total=roster.length*applicable.length;
        const miee=await readWatchMiee(c,item,t,roster,d,gm,ok);assertLive(ok);
        if(miee){
         detail.innerHTML='<h3>'+esc(item.name)+' · T'+t+'</h3><p class="muted">MIEE · '+(miee.elemental?'Elemental: promedio de tres parciales':miee.soloProyecto?'Media, Superior y BGU: formativa 70 % / proyecto 30 %':'Media, Superior y BGU: formativa 70 % / sumativa 30 %')+' · Las valoraciones pendientes no se convierten en cero.</p><div class="v72-actions">'+progress(inputCount,total,'insumos calificados')+miee.counters+'</div>'+table(miee.headers,miee.vals);
        }else{
         const headers=['Estudiante',...d.items.map(i=>i.nombre+' · '+(i.fecha||'')+(i.excluido_calculo?' (histórico, no cuenta)':'')+' (definitiva)'),'Formativa',...(d.optional?[]:['Aporte propio','Sumativa']),'Trimestral'];
         const vals=roster.map(st=>{const x=cm.get(st.id);return [st.nombre,...d.items.map(i=>{const g=gm.get(st.id+'|'+i.id);return g?.efectiva??g?.nota}),x.formativa,...(d.optional?[]:[x.aporte_propio,x.sumativa]),x.total]});
         detail.innerHTML='<h3>'+esc(item.name)+' · T'+t+'</h3><div class="v72-actions">'+progress(inputCount,total,'insumos calificados')+(d.optional?'':progress(roster.filter(st=>has(cm.get(st.id)?.aporte_propio)).length,roster.length,'aportes propios registrados'))+'</div>'+table(headers,vals);
        }
       }
       if(ok())detail.scrollIntoView({block:'start',behavior:'smooth'});
      }catch(e){if(ok())detail.innerHTML='<p class="notice">'+esc(e.message)+'</p>'}
     });
    }
    if(valid())el('status').textContent='Consulta actualizada · '+new Date().toLocaleTimeString('es-EC',{timeZone:'America/Guayaquil'});
   }catch(e){if(valid())el('status').textContent='No se pudo cargar el seguimiento: '+e.message}finally{if(valid())el('refresh').disabled=false}
  };
 }catch(e){if(live())root.textContent='No se pudieron consultar los cursos: '+e.message}
};
document.querySelector('.v60-release').textContent='V73.2 R17 · MIEE';
})();
