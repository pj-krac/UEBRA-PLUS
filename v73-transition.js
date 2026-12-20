/* V73.0 — Transición normativa 082-A. Consulta/organización preliminar; no sustituye el motor oficial ni escribe datos. */
const V73Transition=(()=>{
 'use strict';
 const YEAR='2026-2027';
 const periods=Object.freeze([
  Object.freeze({id:1,label:'Parcial 1',start:'2026-12-02',end:'2027-01-08'}),
  Object.freeze({id:2,label:'Parcial 2',start:'2027-01-11',end:'2027-02-05'}),
  Object.freeze({id:3,label:'Parcial 3',start:'2027-02-08',end:'2027-03-12'})
 ]);
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 function classify(date){return validDate(date)?(periods.find(p=>date>=p.start&&date<=p.end)?.id??0):0}
 function currentTerm(date){if(!validDate(date))return 1;if(date>='2026-12-02'&&date<='2027-03-12')return 2;if(date>='2027-03-15'&&date<='2027-06-25')return 3;return 1}
 function classifyItems(items){
  const counts={1:0,2:0,3:0,0:0};
  for(const item of items)if(item.activo===true&&Number(item.trimestre)===2)counts[classify(item.fecha)]++;
  return counts;
 }
 function summary(items,grades){
  const byItem=new Map(items.map(i=>[i.id,i]));
  const active=items.filter(i=>i.activo===true&&Number(i.trimestre)===2);
  const activeIds=new Set(active.map(i=>i.id));
  const valid=grades.filter(g=>activeIds.has(g.grade_item_id));
  const teachers=new Set(valid.map(g=>byItem.get(g.grade_item_id)?.teacher_id).filter(Boolean));
  const perItem=new Map();for(const g of valid)perItem.set(g.grade_item_id,(perItem.get(g.grade_item_id)||0)+1);
  return {active:active.length,archived:items.filter(i=>i.activo===false&&Number(i.trimestre)===2).length,grades:valid.length,teachers:teachers.size,counts:classifyItems(active),perItem};
 }
 const dom=(tag,txt,parent,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;if(parent)parent.append(n);return n};
 const short=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
 const label=id=>id===0?'Por revisar':periods.find(p=>p.id===id)?.label||'—';
 function statusList(root){
  const grid=dom('div',undefined,root,'v73-period-grid');
  for(const p of periods){const card=dom('div',undefined,grid,'v73-period');dom('strong',p.label,card);dom('small',short(p.start)+' – '+short(p.end),card)}
 }
 function mountTeacher(box,items,term){
  if(Number(term)!==2||!box?.isConnected)return;
  // El año figura en la propuesta; nunca se registra un parcial ni se cambia un promedio.
  const list=items.filter(i=>i.activo===true&&Number(i.trimestre)===2);
  const cards=[...box.querySelectorAll(':scope > .grade-item')];
  if(cards.length!==list.length)return; // no asociar tarjetas si la estructura cambió
  const section=dom('section',undefined,null,'card v73-transition');
  dom('span','V73.1 · Consulta preliminar',section,'v73-eyebrow');
  dom('h3','Organización por parciales · T2',section);
  dom('p','Cronograma propuesto 2026–2027, pendiente de aprobación. La fecha de cada insumo permite sugerir su parcial: no cambia notas, cálculos, cierres ni informes.',section,'muted');
  statusList(section);
  const counts=classifyItems(list),fields=dom('div',undefined,section,'v73-tools');
  const lab=dom('label','Mostrar insumos activos',fields),select=dom('select',undefined,lab);
  for(const [v,name] of [['all','Todos · '+list.length],...periods.map(p=>[String(p.id),p.label+' · '+counts[p.id]]),['0','Por revisar · '+counts[0]]]){const o=dom('option',name,select);o.value=v}
  const msg=dom('p','',fields,'muted');msg.setAttribute('aria-live','polite');
  // La posición corresponde a active.map en loadGradeItems. No se tocan los botones existentes.
  cards.forEach((c,i)=>{const p=classify(list[i].fecha);c.dataset.v73Partial=String(p);const tag=dom('span',label(p)+' · sugerido',null,'v73-tag'+(p===0?' v73-review':''));c.querySelector('.grow')?.append(tag)});
  const refresh=()=>{let shown=0;for(const c of cards){const show=select.value==='all'||c.dataset.v73Partial===select.value;c.classList.toggle('v73-filtered',!show);if(show)shown++}msg.textContent=shown+' de '+list.length+' insumos activos visibles.'+(counts[0]?' Revise fechas faltantes o fuera de los rangos propuestos.':'')};
  select.onchange=refresh;box.prepend(section);refresh();
 }
 async function adminPanel(){
  if(!r7Admin())return;
  const host=$('#adminBody'),owner=profile.id;
  const root=dom('section',undefined,null,'card v73-transition');root.id='v73Admin';host.replaceChildren(root);
  const live=()=>root.isConnected&&profile?.id===owner&&r7Admin()&&!$('#admin').classList.contains('hide');
  dom('span','V73.1 · Transición normativa',root,'v73-eyebrow');
  dom('h2','Evaluación 2026–2027',root);
  dom('p','Consulta institucional. No aplica cambios al motor de notas ni modifica los registros del primer trimestre.',root,'muted');
  const head=dom('div',undefined,root,'v73-period-grid');
  for(const [name,desc] of [['T1 · Histórico','Reglas actuales; verificar cierres'],['T2 · Transición','Insumos existentes; clasificación sugerida'],['T3 · Preparación','Motor normativo aún no activado']]){const card=dom('div',undefined,head,'v73-period');dom('strong',name,card);dom('small',desc,card)}
  dom('h3','Cronograma propuesto del T2',root);statusList(root);
  dom('p','Fechas sujetas a validación institucional. Los fines de semana entre parciales y las fechas fuera de rango requieren revisión.',root,'muted');
  const btn=dom('button','Consultar situación actual',root,'primary');btn.type='button';
  const status=dom('p','Pulse para consultar los bloqueos y los insumos del T2.',root,'muted');status.setAttribute('role','status');
  const out=dom('div',undefined,root);
  const checked=r=>{if(r.error)throw Error(r.error.message);return r.data};
  function showLocks(global,local,courses){
   const byCourse=new Map();for(const row of local){if(Number(row.trimestre)===1){if(byCourse.has(row.course_id))throw Error('Estados de cierre duplicados.');byCourse.set(row.course_id,row)}}
   const g=global.filter(x=>Number(x.trimestre)===1);
   if(global.length!==3||g.length!==1||g[0].anio_lectivo!==YEAR||typeof g[0].bloqueado!=='boolean'||!courses.length)throw Error('Estado institucional incompleto o año distinto.');
   const unknown=courses.filter(x=>!byCourse.has(x.id)||byCourse.get(x.id).anio_lectivo!==YEAR||typeof byCourse.get(x.id).bloqueado!=='boolean');
   const open=courses.filter(x=>byCourse.get(x.id)?.bloqueado===false&&byCourse.get(x.id)?.anio_lectivo===YEAR);
   dom('h3','Comprobación de cierres T1',out);
   dom('p','Estado global: '+(g[0].bloqueado?'cerrado':'abierto')+' · Cursos activos: '+courses.length+' · Abiertos: '+open.length+' · Sin confirmación: '+unknown.length,out,(g[0].bloqueado&&!open.length&&!unknown.length)?'v73-good':'v73-warn');
   if(open.length||unknown.length)dom('p','Revisar en Cierre trimestral: '+[...open,...unknown].map(x=>x.nombre+' · '+x.jornada).join('; '),out,'v73-warn');
   if(g[0].bloqueado&&!open.length&&!unknown.length)dom('p','Cierre global y por curso confirmados en esta consulta. Esto no certifica las notas históricas ni las autorizaciones individuales.',out,'muted');
  }
  btn.onclick=async()=>{
   if(!live())return;btn.disabled=true;out.replaceChildren();status.textContent='Consultando estados y registros visibles…';
   try{
    const [global,local,courses]=await Promise.all([sb.rpc('v60_period_status'),sb.rpc('v68_status',{}),uebraExportReadAll(()=>sb.from('courses').select('id,nombre,jornada').eq('activo',true).order('id'))]);
    if(!live())return;
    try{showLocks(checked(global),checked(local),courses)}catch(e){dom('p','Cierres pendientes de verificar: '+e.message,out,'v73-warn')}
    const items=await uebraExportReadAll(()=>sb.from('grade_items').select('id,course_id,teacher_id,asignatura,trimestre,fecha,activo').eq('trimestre',2).order('id'));
    if(!live())return;
    const act=items.filter(x=>x.activo===true),grades=[];
    for(let i=0;i<act.length;i+=50){
     const ids=act.slice(i,i+50).map(x=>x.id);
     grades.push(...await uebraExportReadAll(()=>sb.from('student_grades').select('id,grade_item_id').in('grade_item_id',ids).not('nota','is',null).order('id')));
     if(!live())return;
    }
    if(new Set(items.map(i=>i.id)).size!==items.length||new Set(grades.map(g=>g.id)).size!==grades.length)throw Error('Registros duplicados durante la consulta; vuelva a consultar.');
    const s=summary(items,grades);
    dom('h3','Insumos del segundo trimestre',out);
    const grid=dom('div',undefined,out,'v73-period-grid');
    for(const [name,value] of [['Docentes con notas en insumos activos',s.teachers],['Insumos activos',s.active],['Notas registradas en insumos activos',s.grades],['Insumos anulados (conservados)',s.archived],...periods.map(p=>[p.label+' · sugerido',s.counts[p.id]]),['Por revisar',s.counts[0]]]){const card=dom('div',undefined,grid,'v73-period');dom('strong',String(value),card);dom('small',name,card)}
    const coursesById=new Map(courses.map(c=>[c.id,c]));
    const grouped=new Map();
    for(const i of act){const key=JSON.stringify([i.course_id,i.asignatura,i.teacher_id]);if(!grouped.has(key))grouped.set(key,{course:i.course_id,subject:i.asignatura,items:0,grades:0,p:[0,0,0,0]});const g=grouped.get(key);g.items++;g.grades+=s.perItem.get(i.id)||0;g.p[classify(i.fecha)]++}
    const details=dom('details',undefined,out,'v73-details');dom('summary','Detalle por asignación ('+grouped.size+')',details);
    const wrap=dom('div',undefined,details,'tablewrap');const table=dom('table',undefined,wrap,'report-table');
    const tr=dom('tr',undefined,dom('thead',undefined,table));for(const h of ['Curso / jornada','Asignatura','Activos','Notas','P1','P2','P3','Revisar'])dom('th',h,tr);
    const tbody=dom('tbody',undefined,table);for(const g of grouped.values()){const course=coursesById.get(g.course),tr=dom('tr',undefined,tbody);for(const v of [course?course.nombre+' · '+course.jornada:'Curso no activo o no visible',g.subject,g.items,g.grades,g.p[1],g.p[2],g.p[3],g.p[0]])dom('td',String(v??'—'),tr)}
    status.textContent='Consulta completada. Conteos del T2 visible con los permisos actuales, sin filtro de año en grade_items porque el esquema aún debe verificarse. No constituyen un respaldo transaccional. No se guardó ningún cambio.';
   }catch(e){if(live())status.textContent='Consulta incompleta: '+e.message+'. Verifique conexión, permisos y estructura instalada.'}
   finally{if(live())btn.disabled=false}
  };
 }
 return Object.freeze({YEAR,periods,classify,currentTerm,classifyItems,summary,mountTeacher,adminPanel});
})();
if(typeof module==='object'&&module.exports)module.exports=V73Transition;
