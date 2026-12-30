/* V73.1 — Clasificación auditada y simulador. No modifica el motor oficial ni envía notas. */
const V731=(()=>{
 'use strict';
 const E=V731Engine,YEAR=E.YEAR;
 const dom=(tag,txt,parent,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;if(parent)parent.append(n);return n};
 const option=(sel,key,label)=>{const o=dom('option',label,sel);o.value=String(key);return o};
 const label=(root,title,tag='input')=>{const l=dom('label',title,root);return dom(tag,undefined,l)};
 const checked=r=>{if(r.error)throw Error(r.error.message);return r.data};
 const btn=(root,txt,cls)=>{const b=dom('button',txt,root,cls);b.type='button';return b};
 const dateShort=d=>typeof d==='string'?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'—';
 const parseCalendar=row=>row?([1,2,3].map(n=>({parcial:n,inicio:row['p'+n+'_inicio'],fin:row['p'+n+'_fin']}))):null;
 function calendarCards(root,ps){if(!ps)return;const g=dom('div',undefined,root,'v73-period-grid');for(const p of ps){const c=dom('div',undefined,g,'v73-period');dom('strong','Parcial '+p.parcial,c);dom('small',dateShort(p.inicio)+' – '+dateShort(p.fin),c)}}
 function simulator(root,initialLevel='NUMERIC'){
  const panel=dom('details',undefined,root,'v731-simulator');dom('summary','Simular cálculo según MIEE (sin guardar notas)',panel);
  dom('p','Ingrese evidencias ficticias o valores de prueba. El resultado no se registra ni se exporta a SIEE.',panel,'muted');
  const form=dom('div',undefined,panel,'v731-fields'),level=label(form,'Subnivel','select');option(level,'ELEMENTAL','EGB Elemental (2.º–4.º)');option(level,'NUMERIC','Media, Superior y BGU');level.value=initialLevel==='ELEMENTAL'?'ELEMENTAL':'NUMERIC';
  const policy=label(form,'Modelo sumativo (solo simulación)','select');option(policy,'SOLO_PROYECTO','T2 y T3 · solo proyecto 30 % (5.º EGB a 3.º BGU; simulación)');option(policy,'PROMEDIO_SIMPLE','Modelo anterior · promedio simple');option(policy,'INSTITUCIONAL','Modelo anterior · proyecto 10 % + examen 20 %');
  const parts=dom('div',undefined,panel,'v731-fields'),inputs=[];
  for(const [name,example] of [['P1 · formativas','7; 8'],['P2 · formativas','10; 8'],['P3 · formativas','10; 8'],['P3 · otras sumativas','9'],['P3 · proyecto','7']]){const i=label(parts,name);i.type='text';i.placeholder=example;inputs.push(i)}
  dom('small','Separe los aportes con punto y coma (7,50; 8,00). Para decimales se admite coma o punto.',panel,'muted');
  const status=dom('div',undefined,panel,'v731-result');status.setAttribute('role','status');const run=btn(panel,'Calcular simulación','primary');
  const example=btn(panel,'Cargar ejemplo del instructivo');
  const sync=()=>{const elemental=level.value==='ELEMENTAL';policy.querySelector('option[value="INSTITUCIONAL"]').disabled=elemental;policy.querySelector('option[value="SOLO_PROYECTO"]').disabled=elemental;policy.disabled=elemental;if(elemental)policy.value='PROMEDIO_SIMPLE';inputs[3].disabled=!elemental&&policy.value==='SOLO_PROYECTO';inputs[3].parentElement.hidden=inputs[3].disabled;status.replaceChildren()};level.onchange=sync;policy.onchange=sync;sync();
  const list=s=>s.trim()?s.split(';').map(x=>x.trim()):[];
  function results(){status.replaceChildren();try{
   const e=[];let n=0;
   for(const [i,p,k] of [[0,1,'F'],[1,2,'F'],[2,3,'F'],[3,3,'S']])if(!inputs[i].disabled)for(const score of list(inputs[i].value))e.push({id:''+(++n),partial:p,kind:k,score});
   const r=E.evaluate(level.value,e,inputs[4].value,policy.value);
   const g=dom('div',undefined,status,'v73-period-grid');
   for(const [n,v] of [['P1',r.p1],['P2',r.p2],[policy.value==='SOLO_PROYECTO'?'P3 · proyecto':level.value==='ELEMENTAL'?'P3':'P3 · sumativa',r.p3],...(level.value==='NUMERIC'||policy.value==='SOLO_PROYECTO'?[['P3 · formativas',r.p3Formativa],['Formativa · 70 %',r.ponderadoF],...(policy.value==='INSTITUCIONAL'?[['Proyecto · 10 %',r.ponderadoProyecto],['Examen / otras · 20 %',r.ponderadoExamen]]:[]),[policy.value==='SOLO_PROYECTO'?'Proyecto · 30 %':'Sumativa · 30 %',r.ponderadoS]]:[]),['Promedio calculado',r.totalBruto],['Trimestre simulado',r.total]]){const c=dom('div',undefined,g,'v73-period');dom('small',n,c);dom('strong',E.fmt(v),c)}
   if(r.equivalencia)dom('p','Equivalencia Elemental: '+r.equivalencia,status,'v73-good');
   dom('p',r.issues.length?'Pendiente: '+r.issues.join(' · '):'Simulación completa. No equivale a una calificación oficial.',status,r.issues.length?'v73-warn':'v73-good');
  }catch(e){dom('p',e.message,status,'v73-warn')}}
  run.onclick=results;example.onclick=()=>{if(level.value==='ELEMENTAL'){['7; 8','10; 8','10; 8','9','7'].forEach((x,i)=>inputs[i].value=x)}else{['7; 8; 8','7; 8; 8','','7,50','7,50'].forEach((x,i)=>inputs[i].value=x)}results()};
 }
 function addCalendarEditor(root,rows,refresh){
  const editor=dom('div',undefined,root,'v731-manager');dom('h3','Calendario institucional de parciales',editor);
  const choose=label(editor,'Trimestre','select');option(choose,2,'Segundo trimestre');option(choose,3,'Tercer trimestre');
  const body=dom('div',undefined,editor);
  const open=()=>{body.replaceChildren();const term=Number(choose.value),row=rows.find(x=>Number(x.trimestre)===term),ps=parseCalendar(row)||(term===2?E.proposed:null);
   if(row?.aprobado){calendarCards(body,ps);dom('p','Aprobado · Referencia: '+row.acta,body,'v73-good');return}
   dom('p','Pendiente de aprobación institucional. Guarde solo las fechas que figuran en el acta aprobada. Después de aprobarlas no podrán cambiarse desde esta pantalla.',body,'v73-warn');
   const fields=dom('div',undefined,body,'v731-fields'),dates=[];
   for(let i=0;i<3;i++){for(const [j,k] of [['Inicio','inicio'],['Fin','fin']]){let inp=label(fields,'P'+(i+1)+' · '+j);inp.type='date';inp.min=E.bounds[term][0];inp.max=E.bounds[term][1];inp.value=ps?.[i]?.[k]||'';dates.push(inp)}}
   if(term===3&&!ps){dates[0].value=E.bounds[term][0];dates[5].value=E.bounds[term][1]}
   const a=label(body,'Referencia del acta de aprobación');a.type='text';a.maxLength=200;a.placeholder='N.º o referencia institucional';
   const save=btn(body,'Confirmar calendario aprobado','primary'),msg=dom('p','',body,'muted');msg.setAttribute('role','status');
   save.onclick=async()=>{const p=[0,1,2].map((x)=>({parcial:x+1,inicio:dates[x*2].value,fin:dates[x*2+1].value}));
    if(!E.calendarValid(term,p)||!a.value.trim()){msg.textContent='Revise fechas, orden de parciales y referencia del acta.';return}
    if(!confirm('¿Confirma que el calendario de T'+term+' fue aprobado institucionalmente? No se cambiarán calificaciones.'))return;
    save.disabled=true;try{checked(await sb.rpc('v731_approve_calendar',{p_trimestre:term,p_p1_inicio:p[0].inicio,p_p1_fin:p[0].fin,p_p2_inicio:p[1].inicio,p_p2_fin:p[1].fin,p_p3_inicio:p[2].inicio,p_p3_fin:p[2].fin,p_acta:a.value.trim()}));await refresh()}catch(e){if(body.isConnected)msg.textContent='No guardado: '+e.message}finally{if(body.isConnected)save.disabled=false}};
  };choose.onchange=open;open();
 }
 async function openAdmin(){
  if(!r7Admin())return;
  await V73Transition.adminPanel();
  const host=document.querySelector('#v73Admin');if(!host)return;
  const root=dom('div',undefined,null,'v731-admin');host.insertBefore(root,host.children[3]||null);
  dom('h3','V73.2 R3 · Clasificación y calendario',root);
  dom('p','Las clasificaciones se guardan por separado. El motor nuevo solo se utiliza en los cursos y trimestres habilitados expresamente.',root,'v73-warn');
  const status=dom('div',undefined,root),reload=btn(root,'Recargar configuración');
  const owner=profile.id,live=()=>root.isConnected&&profile?.id===owner&&r7Admin();
  async function refresh(){if(!live())return;status.replaceChildren();dom('p','Consultando configuración…',status,'muted');reload.disabled=true;
   try{const rows=checked(await sb.rpc('v731_calendars')),ready=checked(await sb.rpc('v731_readiness'));if(!live())return;if(!Array.isArray(rows)||!Array.isArray(ready))throw Error('Respuesta inesperada');
    status.replaceChildren();const g=dom('div',undefined,status,'v73-period-grid');
    for(const t of [2,3]){const r=ready.find(x=>Number(x.trimestre)===t)||{},c=dom('div',undefined,g,'v73-period');dom('strong','T'+t+' · '+(r.confirmados??0)+' / '+(r.activos??0),c);dom('small','Insumos confirmados / activos · '+(r.pendientes??0)+' pendientes',c)}
    addCalendarEditor(status,rows,refresh);
   }catch(e){if(live()){status.replaceChildren();dom('p','Configuración no disponible: '+e.message+'. Se mantienen las propuestas y el motor actual. Verifique instalación SQL en entorno de pruebas.',status,'v73-warn')}}
   finally{if(live())reload.disabled=false}
  }
  reload.onclick=refresh;simulator(root);void refresh();
 }
 function itemMap(list){return new Map(list.map(x=>[String(x.id),x]))}
 async function mountTeacher(box,items,term,assignment,grades,students){
  const t=Number(term),level=E.level(assignment?.grado);
  if(![2,3].includes(t)||!box?.isConnected||!['ELEMENTAL','NUMERIC'].includes(level))return;
  const owner=profile?.id,valid=()=>box.isConnected&&profile?.id===owner&&gradeAssignment===assignment&&Number(gradeTrimester)===t;
  const active=items.filter(i=>i.activo===true&&Number(i.trimestre)===t),cards=[...box.querySelectorAll(':scope > .grade-item')],byId=itemMap(active);
  if(cards.length!==active.length||cards.some(c=>!byId.has(c.querySelector('[data-grade-edit]')?.dataset.gradeEdit)))return;
  const root=dom('section',undefined,null,'card v73-transition v731-teacher');box.prepend(root);
  dom('span','V73.2 R3 · MIEE 082-A',root,'v73-eyebrow');
  dom('h3','T'+t+' · Organización por parciales',root);
  const ruleDescription=dom('p',level==='ELEMENTAL'?'Elemental · P1 y P2 formativos; P3 formativo y sumativo.':'Media, Superior y BGU · Formativas P1, P2 y P3; sumativas y proyecto en P3.',root);
  const state=dom('p','Consultando calendario y clasificación…',root,'v73-warn');state.setAttribute('role','status');
  const calendarHost=dom('div',undefined,root),fields=dom('div',undefined,root,'v73-tools'),selector=label(fields,'Filtrar insumos','select'),count=dom('p','',fields,'muted');
  for(const [k,n] of [['all','Todos'],['1','Parcial 1'],['2','Parcial 2'],['3','Parcial 3'],['0','Por revisar']])option(selector,k,n);
  const confirmed=new Map(),tags=new Map();
  let ps=t===2?E.proposed:null,approved=false,serverReady=false,soloProyecto=false;
  const show=()=>{let seen=0;for(const c of cards){const yes=selector.value==='all'||c.dataset.v731Partial===selector.value;c.classList.toggle('v73-filtered',!yes);if(yes)seen++}count.textContent=seen+' de '+active.length+' insumos activos. '+[...confirmed.values()].filter(x=>x.revision>0&&x.fecha_confirmada===x.fecha).length+' confirmados.'};
  selector.onchange=show;
  for(const c of cards){const id=c.querySelector('[data-grade-edit]').dataset.gradeEdit,item=byId.get(id);c.dataset.v731Partial=String(E.partial(item.fecha,ps));const tag=dom('div',undefined,c,'v731-item-controls');tags.set(id,tag)}
  function paint(){
   calendarHost.replaceChildren();calendarCards(calendarHost,ps);
   for(const [id,tag] of tags){tag.replaceChildren();const item=byId.get(id),r=confirmed.get(id),p=E.partial(item.fecha,ps),c=tag.closest('.grade-item');c.dataset.v731Partial=String(p);
    if(soloProyecto&&r?.naturaleza==='S'){
     item._v747Excluded=true;
     const edit=c.querySelector('[data-grade-edit]');if(edit)edit.textContent='Consultar notas';
     c.querySelector('[data-grade-delete]')?.remove();
     dom('span','Sumativa anterior · excluida del cálculo trimestral',tag,'v73-tag');continue;
    }
    const confirmedValid=r?.revision>0&&r.fecha_confirmada===item.fecha&&Number(r.parcial)===p&&E.kindAllowed(level,p,r.naturaleza);
    dom('span',!p?'Fecha por revisar':confirmedValid?'P'+p+' · '+(r.naturaleza==='F'?'Formativa':'Sumativa')+' · Confirmado':'P'+p+' · Sugerido',tag,'v73-tag'+(!p?' v73-review':''));
    if(!approved||!serverReady||!p)continue;
    if(!r) {dom('small','No confirmado en el servidor.',tag,'muted');continue}
    const kind=label(tag,'Naturaleza','select');if(p<=2||soloProyecto)option(kind,'F','Formativa');else{option(kind,'','Seleccione naturaleza');option(kind,'F','Formativa');option(kind,'S','Sumativa')}
    if(confirmedValid)kind.value=r.naturaleza;
    const save=btn(tag,confirmedValid?'Actualizar clasificación':'Confirmar clasificación');save.onclick=async()=>{if(!valid()||!E.kindAllowed(level,p,kind.value)||(soloProyecto&&kind.value!=='F'))return;save.disabled=true;
     try{const res=checked(await sb.rpc('v731_confirm_item',{p_item_id:id,p_trimestre:t,p_parcial:p,p_naturaleza:kind.value,p_revision:Number(r.revision)}));if(!valid())return;if(!res||res.grade_item_id!==id||Number(res.parcial)!==p||res.naturaleza!==kind.value)throw Error('No se confirmó el registro');
      confirmed.set(id,{id,fecha:item.fecha,parcial:res.parcial,naturaleza:res.naturaleza,revision:res.revision,fecha_confirmada:res.fecha_actividad});previewOut.replaceChildren();paint();toast('Clasificación guardada · registros originales intactos');
     }catch(e){if(valid())toast('Clasificación no guardada: '+e.message,true)}finally{if(save.isConnected)save.disabled=false}};
   }show();
  }
  paint();
  const preview=dom('details',undefined,root,'v731-simulator');
  dom('summary','Consultar avance por estudiante (preliminar)',preview);
  dom('p','Usa notas originales cargadas al abrir la asignatura, de los insumos confirmados. Si existe mejora previa, no la recalcula: queda por revisar. No incluye el proyecto ni calcula una nota trimestral oficial.',preview,'muted');
  const previewBtn=btn(preview,'Consultar avance P1 y P2','primary'),previewOut=dom('div',undefined,preview);previewOut.setAttribute('role','status');
  previewBtn.onclick=async()=>{
   if(!valid())return;previewOut.replaceChildren();
   if(!approved||!serverReady){dom('p','Primero confirme calendario e insumos.',previewOut,'v73-warn');return}
   previewBtn.disabled=true;dom('p','Consultando mejoras registradas…',previewOut,'muted');
   try{
    const allGrades=grades.filter(g=>byId.has(String(g.grade_item_id)));
    const gradeIds=allGrades.map(g=>g.id),improved=new Set();
    for(let i=0;i<gradeIds.length;i+=50){
     const ids=gradeIds.slice(i,i+50);
     const data=await uebraExportReadAll(()=>sb.from('grade_improvements').select('id,student_grade_id').in('student_grade_id',ids).order('id'));
     for(const m of data)improved.add(String(m.student_grade_id));
     if(!valid())return;
    }
    if(!valid())return;
    const mapped=new Map();
    for(const g of allGrades){const key=String(g.grade_item_id)+'|'+String(g.student_id);if(mapped.has(key))throw Error('Notas duplicadas; revisar registros');mapped.set(key,g)}
    previewOut.replaceChildren();const wrap=dom('div',undefined,previewOut,'tablewrap'),table=dom('table',undefined,wrap,'report-table'),head=dom('tr',undefined,dom('thead',undefined,table));
    for(const h of ['Estudiante','P1 formativa','P2 formativa','Estado'])dom('th',h,head);
    const body=dom('tbody',undefined,table);
    for(const student of students){
     const ins=active.map(it=>{const c=confirmed.get(String(it.id)),g=mapped.get(String(it.id)+'|'+String(student.id)),p=E.partial(it.fecha,ps);const ok=c?.revision>0&&c.fecha_confirmada===it.fecha&&Number(c.parcial)===p&&E.kindAllowed(level,p,c.naturaleza);return {id:it.id,partial:ok?p:0,kind:ok?c.naturaleza:null,score:g?.nota??null,review:g?improved.has(String(g.id)):false}});
     const r=E.evaluate(level,ins,null),tr=dom('tr',undefined,body);
     const part=p=>{const expected=active.filter(it=>E.partial(it.fecha,ps)===p),xs=ins.filter(x=>x.partial===p);
      return expected.length&&xs.length===expected.length&&xs.every(x=>{try{return !x.review&&E.cents(x.score)!==null}catch{return false}})?E.fmt(p===1?r.p1:r.p2):'Pendiente'};
     const p1=part(1),p2=part(2),issue=ins.some(x=>x.review)?'Mejora por revisar':ins.some(x=>!x.partial)?'Clasificación pendiente':p1==='Pendiente'||p2==='Pendiente'?'Aportes pendientes':'Avance preliminar';
     for(const v of [student.nombre,p1,p2,issue])dom('td',v??'—',tr);
    }
   }catch(e){if(valid()){previewOut.replaceChildren();dom('p','Consulta incompleta: '+e.message,previewOut,'v73-warn')}}finally{if(valid())previewBtn.disabled=false}
  };
  simulator(root,level);
  try{const [cal,cl]=await Promise.all([sb.rpc('v731_calendars'),sb.rpc('v731_item_list',{p_course_id:assignment.course_id,p_asignatura:assignment.asignatura,p_trimestre:t})]);if(!valid())return;
   const rows=checked(cal),r=checked(cl);if(!Array.isArray(rows)||!Array.isArray(r?.items)||r.nivel!==level)throw Error('Respuesta no conciliada con el subnivel');
   const row=rows.find(x=>Number(x.trimestre)===t);ps=parseCalendar(row)||(t===2?E.proposed:null);if(ps&&!E.calendarValid(t,ps))throw Error('Calendario inválido');
   soloProyecto=r.solo_proyecto===true;if(soloProyecto)ruleDescription.textContent='Media, Superior y BGU · Formativas P1, P2 y P3 (70 %); proyecto como única sumativa (30 %). Las sumativas anteriores no cuentan.';
   approved=row?.aprobado===true;for(const x of r.items)if(byId.has(String(x.id))&&x.fecha===byId.get(String(x.id)).fecha)confirmed.set(String(x.id),x);
   if(confirmed.size!==active.length)throw Error('El listado de insumos cambió o no está completo: vuelva a cargar');
   serverReady=true;state.textContent=approved?'Calendario aprobado. Confirme la naturaleza del insumo según su evidencia real; las notas no se modifican.':'Calendario aún no aprobado. Las fechas de los insumos solo sugieren el parcial.';
   state.className=approved?'v73-good':'v73-warn';paint();
  }catch(e){if(valid()){serverReady=false;approved=false;state.textContent='Modo de consulta: '+e.message+'. No se guardan clasificaciones; no se guardó ningún cambio.';paint()}}
 }
 return Object.freeze({openAdmin,mountTeacher,simulator});
})();
