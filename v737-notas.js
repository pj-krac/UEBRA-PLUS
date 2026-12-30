/* R7 — registro por parcial y análisis bajo demanda. No cambia fórmulas ni permisos. */
const V737=(()=>{
 'use strict';
 const E=V731Engine, selections=new WeakMap();
 const el=(tag,parent,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;if(parent)parent.append(n);return n};
 const btn=(parent,text,fn,cls)=>{const b=el('button',parent,text,cls);b.type='button';b.onclick=fn;return b};
 const rpc=async(n,p)=>{const r=await sb.rpc(n,p);if(r.error)throw Error(r.error.message);return r.data};
 const termBounds={1:['2026-09-01','2026-12-01'],2:E.bounds[2],3:E.bounds[3]};
 const iso=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 const short=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
 const rangeText=r=>short(r.inicio)+' – '+short(r.fin);
 const inRange=(d,r)=>!!r&&iso(d)&&d>=r.inicio&&d<=r.fin;
 const calendar=(m,t)=>{
  const c=m?.calendario;if(c?.aprobado!==true||c.anio_lectivo!==E.YEAR||Number(c.trimestre)!==Number(t))return null;
  const p=[1,2,3].map(n=>({parcial:n,inicio:c['p'+n+'_inicio'],fin:c['p'+n+'_fin']}));
  return E.calendarValid(Number(t),p)?p:null;
 };
 function choose(a,t,p){let x=selections.get(a);if(!x){x=new Map();selections.set(a,x)}x.set(Number(t),p)}
 function selected(a,t,m,today=ecuadorDate()){
  const ps=calendar(m,t);if(!ps)return 0;
  return selections.get(a)?.get(Number(t))??E.partial(today,ps);
 }
 function range(a,t,m){return m?.activo?calendar(m,t)?.find(x=>x.parcial===selected(a,t,m)):termBounds[t]&&{inicio:termBounds[t][0],fin:termBounds[t][1]}}
 function checkDate(a,t,m,d){
  const r=range(a,t,m);
  if(!r)throw Error('Seleccione un parcial con calendario aprobado.');
  if(!inRange(d,r))throw Error('La fecha debe estar entre '+rangeText(r)+'.');
  return r;
 }
 function limitDate(input,r,today=ecuadorDate()){
  if(!r){input.value='';input.disabled=true;return}
  input.min=r.inicio;input.max=r.fin;input.required=true;
  input.value=inRange(today,r)?today:'';
  const validate=()=>input.setCustomValidity(input.value&&!inRange(input.value,r)?'Fecha fuera del período seleccionado.':'');
  input.addEventListener('input',validate);input.addEventListener('change',validate);validate();
 }
 function form(a,t,m,head,card,items,project){
  const soloProyecto=V732.projectOnly(m,t),p=selected(a,t,m),ps=calendar(m,t),date=card.querySelector('#gradeDate'),add=card.querySelector('#gradeAdd');
  limitDate(date,range(a,t,m));
  if(!m.activo)return;
  head.classList.add('v737-head');card.classList.add('v737-entry');
  const bar=el('div',head,undefined,'v737-partials');
  if(!ps){el('p',bar,'No se pudo confirmar el calendario aprobado.','notice');card.hidden=true;items.hidden=true;project.hidden=true;return}
  for(const r of ps){
   const b=btn(bar,'',()=>{if(add.disabled&&add.textContent==='Creando…')return;if(gradeAssignment!==a||gradeTrimester!==t||r.parcial===p)return;if(card.querySelector('#gradeName').value.trim()&&!confirm('Hay un insumo sin crear. ¿Cambiar de parcial?'))return;choose(a,t,r.parcial);void renderGradeWorkspace()},r.parcial===p?'v737-part active':'v737-part');
   b.setAttribute('aria-pressed',String(r.parcial===p));
   el('strong',b,'Parcial '+r.parcial);el('small',b,rangeText(r));
   el('small',b,r.parcial<=2?'Formativa':soloProyecto?'Formativa y proyecto':'Formativa y sumativa');
  }
  if(!p){el('p',head,'Selecciona un parcial para registrar notas.','muted');card.hidden=true;items.hidden=true;project.hidden=true;return}
  card.querySelector('h3').textContent=p<3||soloProyecto?'Nuevo aporte formativo · Parcial '+p:'Nuevo aporte · Parcial 3';
  card.querySelector('p').textContent='Fecha de la actividad: '+rangeText(range(a,t,m))+'.'+(p===3?(m.nivel==='ELEMENTAL'?' Formativas, sumativas y proyecto: cada aporte cuenta en el promedio de P3.':soloProyecto?' Las formativas de P3 cuentan en el 70 %. El proyecto es la única sumativa y vale el 30 %.':' Las formativas de P3 cuentan en el 70 %. El examen y el proyecto integran el 30 % sumativo.'):'');
  V740.mountTeacher(head,a,t,p,m);
  const host=card.querySelector('.grade-form'),lab=el('label',host,'Naturaleza'),sel=el('select',lab);sel.id='v732Nature';
  const opts=p<3||soloProyecto?[['F','Formativa']]:[['','Selecciona el tipo de evaluación'],['F','Formativa'],['S','Sumativa']];
  for(const [k,v] of opts)el('option',sel,v).value=k;
  lab.hidden=opts.length===1;
  if(p===3&&!soloProyecto){
   const type=card.querySelector('#gradeType');
   const exam=el('option',type,'Examen');exam.value='EXAMEN';
   const other=type.querySelector('option[value="OTRO"]');if(other)other.textContent='Otro';
   const change=type.onchange;
   type.onchange=()=>{change?.();if(type.value==='EXAMEN')sel.value='S';};
   sel.onchange=()=>{if(sel.value==='F'&&type.value==='EXAMEN'){type.value='LECCION_ORAL';type.onchange()}};
   // Nature must be chosen, not inferred from the date alone.
   host.prepend(lab);
  }
  add.textContent='Crear y registrar notas';
  project.hidden=p!==3;
 }
 const itemState=(it,c,m,t)=>{
  const p=E.partial(it.fecha,calendar(m,t));
  const confirmed=!!p&&Number(c?.revision)>0&&c.fecha_confirmada===it.fecha&&Number(c.parcial)===p&&E.kindAllowed(m.nivel,p,c.naturaleza);
  return {p,confirmed};
 };
 async function mountItems(box,active,archived,a,t,m){
  const soloProyecto=V732.projectOnly(m,t),p=selected(a,t,m);if(!p||!calendar(m,t)){box.replaceChildren();return}
  const owner=profile?.id,live=()=>box.isConnected&&profile?.id===owner&&gradeAssignment===a&&gradeTrimester===t&&selected(a,t,m)===p;
  const cards=[...box.querySelectorAll(':scope > .grade-item')],byId=new Map(active.map(x=>[String(x.id),x]));
  // Never show another partial's activities while classification is loading.
  for(const c of cards)c.hidden=true;
  const header=el('div',null,undefined,'v737-listhead');el('h3',header,'Insumos del parcial '+p);const msg=el('span',header,'Cargando…','muted');box.prepend(header);
  try{
   const r=await rpc('v731_item_list',{p_course_id:a.course_id,p_asignatura:a.asignatura,p_trimestre:t});if(!live())return;
   if(!Array.isArray(r?.items)||r.nivel!==m.nivel)throw Error('No se confirmó la clasificación.');
   const map=new Map(r.items.map(x=>[String(x.id),x]));
   const review=el('details',null,undefined,'card v737-review');const title=el('summary',review,'Por revisar');
   const groups=new Map();
   if(p===3){
    const archive=box.querySelector(':scope > details');
    for(const [kind,name] of [['F','Evaluaciones formativas'],['S',soloProyecto?'Sumativas anteriores · no cuentan en el trimestre':'Evaluaciones sumativas (examen u otra)']]){
     const section=el('section',null,undefined,'v740-insumo-group');el('h4',section,name);groups.set(kind,section);box.insertBefore(section,archive||null);
    }
   }
   let count=0,issues=0;
   for(const card of cards){
    const edit=card.querySelector('[data-grade-edit]'),it=byId.get(edit.dataset.gradeEdit),c=map.get(String(it?.id));
    if(!it)throw Error('Listado no conciliado');
    const s=itemState(it,c,m,t);
    if(soloProyecto&&c?.naturaleza==='S'){
     if(p!==3)continue;
     it._v747Excluded=true;card.hidden=false;edit.textContent='Consultar notas';card.querySelector('[data-grade-delete]')?.remove();
     el('p',card,'Registro histórico conservado; no interviene en el 70/30.','muted');groups.get('S')?.append(card);continue;
    }
    if(s.confirmed&&s.p!==p)continue;
    if(s.confirmed){count++;card.hidden=false;card.querySelector('.pill')?.remove();edit.classList.add('primary');if(p===3)groups.get(c.naturaleza)?.append(card);continue}
    // Keep legacy or inconsistent dates visible for review, never auto-classify.
    issues++;review.append(card);card.hidden=false;edit.disabled=true;
    const status=el('p',card,s.p?'Parcial '+s.p+' · Falta confirmar la clasificación.':'Fecha fuera del calendario. Solicita revisión a Administración.','muted');
    if(!s.p||!c||c.fecha!==it.fecha)continue;
    const wrap=el('div',card,undefined,'v737-confirm');
    const kind=el('select',wrap);kind.setAttribute('aria-label','Naturaleza del insumo');
    for(const [val,name] of (s.p<3||soloProyecto?[['F','Formativa']]:[['','Selecciona'],['F','Formativa'],['S','Sumativa']]))el('option',kind,name).value=val;
    const save=btn(wrap,'Confirmar clasificación',async()=>{
     if(!live()||!E.kindAllowed(m.nivel,s.p,kind.value)||(soloProyecto&&kind.value!=='F'))return;
     if(!confirm('¿Confirmas la fecha real y la clasificación de este insumo?'))return;
     save.disabled=true;try{
      const result=await rpc('v731_confirm_item',{p_item_id:it.id,p_trimestre:t,p_parcial:s.p,p_naturaleza:kind.value,p_revision:Number(c.revision)});
      if(!live())return;if(!result||result.grade_item_id!==it.id)throw Error('Clasificación no confirmada.');
      toast('Clasificación guardada');await renderGradeWorkspace();
     }catch(e){if(live())status.textContent=e.message}finally{save.disabled=false}
    });
   }
   msg.textContent=count+' insumo'+(count===1?'':'s');
   for(const [kind,section] of groups)if(!section.querySelector('.grade-item')){if(soloProyecto&&kind==='S')section.remove();else el('p',section,'Sin aportes registrados.','muted')}
   if(!count&&!groups.size){const empty=el('p',null,'Todavía no hay insumos en este parcial.','muted v737-empty');header.after(empty)}
   if(issues){title.textContent='Insumos por revisar ('+issues+')';box.append(review)}
   // Archived records remain accessible within their own partial; out-of-range archived records remain visible.
   const archivedMap=new Map(archived.map(x=>[String(x.id),x]));
   for(const b of box.querySelectorAll('[data-grade-restore]')){
    const it=archivedMap.get(b.dataset.gradeRestore),ap=E.partial(it?.fecha,calendar(m,t));
    b.closest('.grade-item').hidden=!!ap&&ap!==p;
   }
   const archive=box.querySelector(':scope > details:not(.v737-review)');
   if(archive){const visible=[...archive.querySelectorAll('.grade-item')].filter(c=>!c.hidden).length;archive.hidden=!visible;archive.querySelector('summary').textContent='Insumos anulados ('+visible+')'}
  }catch(e){if(live()){for(const c of cards)c.hidden=true;for(const g of box.querySelectorAll('.v740-insumo-group'))g.remove();msg.textContent='No se pudo cargar los insumos. '+e.message;btn(header,'Reintentar',()=>renderGradeWorkspace())}}
 }
 const gradeOrder=['SEGUNDO EGB','TERCERO EGB','CUARTO EGB','QUINTO EGB','SEXTO EGB','SEPTIMO EGB','OCTAVO EGB','NOVENO EGB','DECIMO EGB','PRIMERO BGU','SEGUNDO BGU','TERCERO BGU'];
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
 const ord=x=>{const i=gradeOrder.indexOf(norm(x));return i===-1?999:i};
 function assignments(rows){
  const seen=new Set();return rows.filter(a=>a?.course_id&&a.grado&&a.jornada&&a.asignatura&&['ELEMENTAL','NUMERIC'].includes(E.level(a.grado))&&!['TUTORIA','OVP','ANIMACION_LECTURA'].includes(gradeSubjectKey(a.asignatura))).filter(a=>{const k=a.course_id+'|'+gradeSubjectKey(a.asignatura);if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>ord(a.grado)-ord(b.grado)||a.grado.localeCompare(b.grado,'es')||a.jornada.localeCompare(b.jornada,'es')||a.asignatura.localeCompare(b.asignatura,'es'));
 }
 function summarize(students,values){
  const groups=[[],[],[],[],[]];for(let i=0;i<students.length;i++){const k=r7Classify(values[i]);groups[k<0?4:k].push({nombre:students[i].nombre,nota:k<0?null:Number(values[i])})}
  const valid=groups.slice(0,4).flat();return {groups,count:valid.length,total:students.length,mean:valid.length?valid.reduce((s,x)=>s+x.nota,0)/valid.length:null};
 }
 function stats(out,summary,label){
  const {groups,count,total,mean}=summary;out.replaceChildren();el('h3',out,label);
  const metrics=el('div',out,undefined,'v737-stat-grid');
  for(const [n,v] of [['Promedio',mean===null?'Pendiente':fmtGrade(mean)],['Evaluados',count+'/'+total],['Inferior a 7',String(groups[2].length+groups[3].length)],['Pendientes',String(groups[4].length)]]){
   const card=el('div',metrics,undefined,'v737-stat');el('small',card,n);el('strong',card,v);
  }
  if(!count)el('p',out,'Aún no hay resultados calculados para este período.','muted');
  const labels=['Domina los aprendizajes','Alcanza los aprendizajes','Próximo a alcanzar','No alcanza los aprendizajes','Pendientes'];
  groups.forEach((list,i)=>{
   const d=el('details',out,undefined,'v737-band v737-band-'+i),s=el('summary',d);
   el('span',s,labels[i]);el('strong',s,String(list.length));
   if(i<4){const bar=el('div',s,undefined,'v737-bar');el('span',bar).style.width=(count?list.length/count*100:0)+'%'}
   if(!list.length)el('p',d,'Sin estudiantes','muted');else{
    const l=el('div',d,undefined,'v737-students');
    for(const x of list){const row=el('div',l);el('span',row,x.nombre);el('strong',row,x.nota===null?'Pendiente':fmtGrade(x.nota))}
   }
  });
 }
 async function showAnalysis(){
  const host=document.querySelector('#analysisNotesBody');host.replaceChildren();
  const root=el('section',host,undefined,'card v737-analysis'),owner=profile?.id,tid=teacher?.id;
  const live=()=>root.isConnected&&profile?.id===owner&&teacher?.id===tid&&!document.querySelector('#analysisNotes').classList.contains('hide');
  el('h2',root,'Análisis de notas');
  if(!owner||!tid){el('p',root,'Disponible para docentes con asignaturas asignadas.','muted');return}
  const notice=el('p',root,'Cargando asignaturas…','muted');
  try{
   const rows=assignments(await rpc('mis_asignaciones_calificaciones')||[]);if(!live())return;
   if(!rows.length){notice.textContent='No tienes asignaturas numéricas asignadas.';return}
   notice.remove();
   const form=el('div',root,undefined,'v737-analysis-fields');
   const field=name=>el('select',el('label',form,name));
   const grade=field('Grado'),shift=field('Jornada'),subject=field('Asignatura'),term=field('Trimestre'),period=field('Resultados');
   const fill=(select,options,previous)=>{select.replaceChildren();for(const [v,n] of options)el('option',select,n).value=String(v);if(options.some(([v])=>String(v)===previous))select.value=previous};
   const unique=arr=>[...new Set(arr)].map(x=>[x,x]);
   fill(grade,unique(rows.map(a=>a.grado)));
   fill(term,[['1','Primero'],['2','Segundo'],['3','Tercero']],String(V73Transition.currentTerm(ecuadorDate())));
   fill(period,[['total','Trimestre completo'],['p1','Parcial 1'],['p2','Parcial 2'],['p3','Parcial 3'],['p3_formativa','P3 · solo formativas']]);
   const out=el('div',root,undefined,'v737-analysis-results');
   const run=btn(root,'Consultar notas',consult,'primary');root.insertBefore(run,out);
   let sequence=0;const reset=()=>{sequence++;run.disabled=false;out.replaceChildren();};
   const subjects=()=>{const prev=subject.value;fill(subject,rows.map((a,i)=>[a,i]).filter(([a])=>a.grado===grade.value&&a.jornada===shift.value).map(([a,i])=>[String(i),gradeSubjectLabel(a.asignatura)]),prev);reset()};
   const shifts=()=>{fill(shift,unique(rows.filter(a=>a.grado===grade.value).map(a=>a.jornada)),shift.value);subjects()};
   grade.onchange=shifts;shift.onchange=subjects;subject.onchange=term.onchange=period.onchange=reset;shifts();
   async function consult(){
    const seq=++sequence,a=rows[Number(subject.value)],t=Number(term.value),part=period.value,ok=()=>live()&&seq===sequence;
    if(!a||a.grado!==grade.value||a.jornada!==shift.value)return;
    run.disabled=true;out.textContent='Consultando…';
    try{
     const students=await r7Read('students','id,nombre',q=>q.eq('course_id',a.course_id).eq('estado','ACTIVO'));if(!ok())return;
     students.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
     let mode={activo:false};
     if(t!==1){mode=await V732.load(a,t);if(!ok())return}
     if(part!=='total'&&!mode.activo){out.textContent='Los parciales están disponibles cuando el nuevo motor está activo. Consulta el trimestre completo.';return}
     let values;
     if(mode.activo){
      const official=await V732.roster(a,t);if(!ok())return;
      const map=new Map(official.map(r=>[r.student_id,r]));
      if(map.size!==students.length||students.some(s=>!map.has(s.id)))throw Error('La nómina cambió. Vuelve a consultar.');
      values=students.map(s=>map.get(s.id)[part]??null);
     }else{
      const rr=await mapWithConcurrency(students,3,s=>sb.rpc('subject_trimester_grade',{p_student_id:s.id,p_course_id:a.course_id,p_asignatura:a.asignatura,p_trimestre:t}));
      if(!ok())return;if(rr.some(r=>r.error))throw Error(rr.find(r=>r.error).error.message);
      values=rr.map(r=>r.data);
     }
     if(ok())stats(out,summarize(students,values),part==='total'?'Trimestre '+t:part==='p3_formativa'?'Avance · Trimestre '+t+' · P3 formativas':'Avance · Trimestre '+t+' · Parcial '+part.slice(1));
    }catch(e){if(ok())out.textContent='No se pudo consultar: '+e.message}finally{if(ok())run.disabled=false}
   }
  }catch(e){if(live()){notice.textContent='No se pudo cargar: '+e.message;btn(root,'Reintentar',showAnalysis)}}
 }
 return Object.freeze({calendar,choose,selected,range,checkDate,limitDate,form,mountItems,itemState,assignments,summarize,showAnalysis,inRange});
})();
