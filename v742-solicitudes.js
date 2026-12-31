/* UEBRA+ R12. Solicitudes de mejora: no escribe calificaciones. */
(() => {
 const root=()=>document.getElementById('improvementRequestsBody');
 const $=(sel,base=root())=>base?.querySelector(sel);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const status={RECIBIDA:'Recibida',EN_REVISION:'En revisión',PROGRAMADA:'Programada',REALIZADA:'Realizada',NO_PROCEDE:'No procede'};
 const source={FAMILIA:'Representante · Familias',DOCENTE_ESTUDIANTE:'Docente · pedido del estudiante',DOCENTE_REPRESENTANTE:'Docente · pedido del representante'};
 const modes={DIRECTA:'Directa',REFUERZO:'Con refuerzo',REVISAR:'Revisión institucional'};
 const labels={F:'Formativa',S:'Sumativa'};
 const grade=v=>v==null?'—':Number(v).toFixed(2).replace('.',',');
 const date=v=>v?String(v).slice(0,10).split('-').reverse().join('/'):'—';
 const today=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
 const sortGrade=n=>{let a=String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();let list=['PRIMERO EGB','SEGUNDO EGB','TERCERO EGB','CUARTO EGB','QUINTO EGB','SEXTO EGB','SEPTIMO EGB','OCTAVO EGB','NOVENO EGB','DECIMO EGB','PRIMERO BGU','SEGUNDO BGU','TERCERO BGU'];let i=list.indexOf(a);return i<0?99:i;};
 const sorted=(a,b)=>sortGrade(a.curso)-sortGrade(b.curso)||a.jornada.localeCompare(b.jornada,'es')||String(a.nombre||a.estudiante||'').localeCompare(String(b.nombre||b.estudiante||''),'es');
 const rpc=async(name,args={})=>{const {data,error}=await sb.rpc(name,args);if(error)throw Error(error.message||'No se pudo completar la operación');return data;};
 let seq=0, state=null, urgentIntent=null;
 const active=token=>token===seq&&state&&state.owner===profile?.id&&root()?.isConnected&&!document.getElementById('improvementRequests').classList.contains('hide');
 function message(el,txt,err=false){if(!el)return;el.textContent=txt;el.classList.toggle('v742-error',err);}
 function opts(values,selected){return values.map(([value,label])=>'<option value="'+esc(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+esc(label)+'</option>').join('');}
 function noteCSV(v){const s=String(v??'');return '"'+(/^\s*[=+\-@]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"';}
 function csvDownload(rows){
  const columns=['id','curso','jornada','estudiante','asignatura','actividad','trimestre','parcial','naturaleza','modalidad','origen','solicitante_nombre','recibido','creado_en','comunicacion','plazo_referencial','evaluar_hasta_registrado','fecha_limite_ajustada','estado_plazo_refuerzo','dias_suspendidos','escrito_validado','referencia_escrito','fecha_programada','estado','fecha_realizacion','nota_original','nota_adicional','nota_refuerzo','nota_final','resultado_registrado_por','resultado_id','resultado_desactualizado','observacion','actualizado_en'];
  const csv='\uFEFF'+[columns.map(noteCSV).join(';'),...rows.map(r=>columns.map(k=>noteCSV(k==='evaluar_hasta_registrado'?r.evaluar_hasta:k==='fecha_limite_ajustada'?r.v750?.limite:k==='estado_plazo_refuerzo'?(V750.eligible(r)?r.v750?.estado||'VERIFICAR':''):k==='dias_suspendidos'?r.v750?.dias_suspendidos:r[k])).join(';'))].join('\r\n');
  const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='UEBRA_solicitudes_mejora_T'+state.term+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 function shell(){
  root().innerHTML='<div class="card v742"><div class="v742-heading"><div><h2>Solicitudes de mejora</h2><p class="muted">Reciba, programe y verifique las mejoras de calificaciones. Los plazos de aplicación se ajustan por las fechas sin clase y los recesos registrados.</p></div><button class="primary" id="v742New" type="button">+ Nueva solicitud</button></div><div class="v742-filters"><label>Trimestre<select id="v742Term"><option value="2">Segundo trimestre</option><option value="3">Tercer trimestre</option></select></label><label>Grado y jornada<select id="v742Course"></select></label><label>Asignatura<select id="v742Subject"></select></label><label>Estado<select id="v742State"></select></label></div><div id="v742Notice" role="status"></div><div id="v742Counts" class="v742-counts"></div><div class="v742-actions"><button type="button" id="v744Delivery">Entrega y plazos</button><button type="button" id="v742Reload">Actualizar</button><button type="button" id="v742Export">Descargar CSV</button><button type="button" id="v742Gaps">Mejoras sin solicitud</button>'+(profile?.rol==='ADMIN'?'<button type="button" id="v750Breaks">Recesos de evaluación</button>':'')+'</div></div><div id="v742Form"></div><div id="v742List"></div>';
  $('#v742Term').value=String(state.term);
  $('#v742State').innerHTML=opts([['','Todos los estados'],...Object.entries(status)],'');
  $('#v742Course').innerHTML=opts([['','Todos los grados y jornadas']],'');
  $('#v742Subject').innerHTML=opts([['','Todas las asignaturas']],'');
  $('#v742Term').onchange=()=>{state.term=Number($('#v742Term').value);$('#v742Form').replaceChildren();load();};
  $('#v742Course').onchange=()=>{fillSubjects();render();};
  $('#v742Subject').onchange=render;$('#v742State').onchange=render;
  $('#v742Reload').onclick=load;
  $('#v742New').onclick=()=>newRequest();$('#v744Delivery').onclick=()=>delivery();
  $('#v742Export').onclick=()=>csvDownload(filtered());$('#v742Gaps').onclick=gaps;const breaks=$('#v750Breaks');if(breaks)breaks.onclick=()=>breaksPanel();
 }
 async function open(){
  const intent=urgentIntent;urgentIntent=null;
  state={owner:profile?.id,term:intent&&intent.owner===profile?.id?intent.term:2,rows:[],students:[],ready:false};shell();const token=seq+1;await load();
  if(intent&&active(token)&&state.ready&&state.owner===intent.owner){
   if(intent.id){const row=state.rows.find(r=>String(r.id)===intent.id);
    if(row&&['RECIBIDA','EN_REVISION','PROGRAMADA'].includes(row.estado))edit(row);
    else message($('#v742Notice'),'La solicitud ya no está pendiente de revisión. Consulte su estado actualizado.');}
   else {$('#v742State').value='RECIBIDA';render();}
  }
 }
 async function load(){
  const token=++seq;state.ready=false;$('#v742List').replaceChildren();$('#v742Form').replaceChildren();$('#v742New').disabled=true;$('#v742Export').disabled=true;message($('#v742Notice'),'Cargando solicitudes…');
  try{
   const [rows,students]=await Promise.all([rpc('v742_list',{p_student:null,p_term:state.term,p_family:false}),rpc('v742_student_options')]);if(!active(token))return;
   const ok=await V750.attach(sb,rows||[],state.term);if(!active(token))return;state.rows=(rows||[]).sort(sorted);state.students=(students||[]).sort(sorted);state.ready=true;
   const last=$('#v742Course').value,cs=new Map();for(const x of [...state.students,...state.rows])cs.set(x.course_id,x);
   $('#v742Course').innerHTML=opts([['','Todos los grados y jornadas'],...[...cs.values()].sort(sorted).map(x=>[x.course_id,x.curso+' · '+x.jornada])],last);
   fillSubjects();$('#v742New').disabled=false;message($('#v742Notice'),ok?'':'No se pudo confirmar el plazo ajustado de alguna mejora con refuerzo. Consulte el calendario; no se clasificará como vencida sin verificar.');render();
  }catch(e){if(active(token))message($('#v742Notice'),'No fue posible consultar. '+e.message,true);}
 }
 function fillSubjects(){
  const previous=$('#v742Subject').value,c=$('#v742Course').value;
  $('#v742Subject').innerHTML=opts([['','Todas las asignaturas'],...[...new Set(state.rows.filter(r=>!c||r.course_id===c).map(r=>r.asignatura))].sort((a,b)=>a.localeCompare(b,'es')).map(x=>[x,x])],previous);
 }
 function filtered(){
  if(!state?.ready)return [];
  const c=$('#v742Course').value,s=$('#v742Subject').value,e=$('#v742State').value;
  return state.rows.filter(r=>(!c||r.course_id===c)&&(!s||r.asignatura===s)&&(!e||r.estado===e));
 }
 function render(){
  const rows=filtered();$('#v742Export').disabled=!rows.length;
  $('#v742Counts').innerHTML=[['Recibidas',rows.filter(r=>r.estado==='RECIBIDA').length],['En revisión',rows.filter(r=>r.estado==='EN_REVISION'||r.resultado_desactualizado).length],['Programadas',rows.filter(r=>r.estado==='PROGRAMADA').length],['Realizadas',rows.filter(r=>r.estado==='REALIZADA'&&!r.resultado_desactualizado).length]].map(([l,n])=>'<div><strong>'+n+'</strong><span>'+l+'</span></div>').join('');
  const list=$('#v742List');list.innerHTML=rows.length?'':'<div class="card muted">No hay solicitudes con estos filtros.</div>';
  for(const r of rows){
   const article=document.createElement('article'),deadline=V750.describe(r);article.className='card v742 v742-request'+(r.estado==='RECIBIDA'||V750.deadlineAlert(r)?' v749-urgent-request':'');
   article.innerHTML='<div class="v742-heading"><div><b>'+esc(r.estudiante)+'</b><div class="muted">'+esc(r.curso)+' · '+esc(r.jornada)+' · '+esc(r.asignatura)+'</div></div><span class="v742-status '+esc(r.resultado_desactualizado?'EN_REVISION':r.estado)+'">'+esc(r.resultado_desactualizado?'Resultado por revisar':r.estado==='RECIBIDA'?'URGENTE · Recibida':status[r.estado])+'</span></div><div class="v742-target"><strong>'+esc(r.actividad)+'</strong> · P'+esc(r.parcial)+' · '+esc(labels[r.naturaleza])+' · '+esc(modes[r.modalidad])+'</div><div class="v742-meta">Recibida: '+date(r.recibido)+' · '+esc(source[r.origen])+' · Original: '+grade(r.nota_original)+(r.fecha_programada?' · Evaluación: '+date(r.fecha_programada):'')+'</div>'+(deadline?'<div class="v750-deadline '+esc(deadline.type)+'">'+esc(deadline.text)+'</div>':'')+(r.resultado_disponible&&r.estado==='PROGRAMADA'?'<div class="v742-good">Ya existe una mejora registrada; puede verificar y cerrar.</div>':'')+'<div class="v742-actions"><button type="button" class="primary v742-review">'+(r.estado==='RECIBIDA'?'Revisar solicitud':'Ver / gestionar')+'</button><button type="button" class="v742-history">Historial</button></div>';
   article.querySelector('.v742-review').onclick=()=>edit(r);
   article.querySelector('.v742-history').onclick=()=>history(r);
   list.append(article);
  }
 }
 async function breaksPanel(){
  if(!state?.ready||profile?.rol!=='ADMIN')return;
  const token=seq,form=$('#v742Form');
  form.innerHTML='<div class="card v742"><div class="v742-heading"><h3>Recesos y feriados para mejoras</h3><button id="v750Close" type="button">Cerrar</button></div><p class="muted">El plazo de cinco días posteriores a la recepción de una solicitud sumativa con refuerzo se suspende durante las fechas sin clase del Calendario institucional y los rangos que registre aquí, incluidos sus fines de semana. No se reinicia el plazo: conserva los días transcurridos. Estos rangos solo afectan el seguimiento de mejoras, no la asistencia ni las notas. Registre fechas confirmadas por la autoridad institucional.</p><div class="v742-filters"><label>Desde (inclusive)<input id="v750From" type="date"></label><label>Hasta (inclusive)<input id="v750To" type="date"></label><label>Jornada<select id="v750Shift"><option value="TODAS">Toda la institución</option><option value="MATUTINA">Matutina</option><option value="VESPERTINA">Vespertina</option></select></label><label>Motivo<input id="v750Reason" maxlength="200" placeholder="Ej.: Receso institucional"></label></div><div class="v742-actions"><button type="button" class="primary" id="v750Save">Registrar receso</button></div><div id="v750Message" role="status"></div><div id="v750Rows">Consultando…</div></div>';
  const q=x=>$(x,form),live=()=>active(token)&&q('#v750Rows')?.isConnected;
  q('#v750Close').onclick=()=>form.replaceChildren();
  let busy=false;
  async function run(args={},notice=''){
   if(!live()||busy)return;busy=true;q('#v750Save').disabled=true;
   for(const b of form.querySelectorAll('[data-v750-id]'))b.disabled=true;
   try{
    const rows=await rpc('v750_recesos',args);if(!live())return;
    q('#v750Rows').innerHTML=Array.isArray(rows)&&rows.length?rows.map(r=>'<div class="v742-event"><b>'+date(r.desde)+' – '+date(r.hasta)+'</b><p>'+esc(r.motivo)+' · '+esc(r.jornada)+' · '+(r.activo?'Activo':'Desactivado')+'</p><button type="button" data-v750-id="'+esc(r.id)+'" data-v750-action="'+(r.activo?'DESACTIVAR':'ACTIVAR')+'">'+(r.activo?'Desactivar':'Activar')+'</button></div>').join(''):'No hay recesos específicos registrados.';
    for(const b of form.querySelectorAll('[data-v750-id]'))b.onclick=()=>{if(confirm('¿'+(b.dataset.v750Action==='ACTIVAR'?'Activar':'Desactivar')+' este rango? Se recalcularán los plazos visibles sin cambiar notas.'))run({p_accion:b.dataset.v750Action,p_id:Number(b.dataset.v750Id)},'Rango actualizado.');};
    message(q('#v750Message'),notice);
    if(notice){
     await V750.attach(sb,state.rows,state.term);if(!live())return;render();window.V749Urgent?.refresh();
    }
   }catch(e){if(live())message(q('#v750Message'),'No se pudo gestionar el receso. Verifique la instalación de V75.0. '+e.message,true);}
   finally{busy=false;if(live()){q('#v750Save').disabled=false;for(const b of form.querySelectorAll('[data-v750-id]'))b.disabled=false;}}
  }
  q('#v750Save').onclick=()=>{const d=q('#v750From').value,h=q('#v750To').value,m=q('#v750Reason').value.trim();if(!d||!h||d>h||m.length<3)return message(q('#v750Message'),'Complete un rango válido y un motivo.',true);if(confirm('¿Registrar el receso confirmado del '+date(d)+' al '+date(h)+'?'))run({p_accion:'GUARDAR',p_desde:d,p_hasta:h,p_jornada:q('#v750Shift').value,p_motivo:m},'Receso registrado. Fechas ajustadas.');};
  form.scrollIntoView({block:'start',behavior:'smooth'});await run({p_accion:'LISTAR'});
 }

 async function gaps(){
  if(!state?.ready)return;
  const token=seq, form=$('#v742Form');form.innerHTML='<div class="card v742"><div class="v742-heading"><h3>Mejoras sin solicitud R12</h3><button id="v742Close" type="button">Cerrar</button></div><p class="muted">Pueden ser registros anteriores a la instalación o mejoras realizadas fuera de este módulo. No implica por sí solo incumplimiento.</p><div id="v742GapRows">Consultando…</div></div>';
  $('#v742Close',form).onclick=()=>form.replaceChildren();const pane=$('#v742GapRows',form);
  try{const rows=await rpc('v742_unlinked',{p_term:state.term});if(!active(token)||!pane.isConnected)return;
   pane.innerHTML=rows.length?'<p><b>'+rows.length+'</b> mejoras sin solicitud R12.</p>'+rows.map(x=>'<div class="v742-event"><b>'+esc(x.estudiante)+'</b><div>'+esc(x.curso)+' · '+esc(x.jornada)+' · '+esc(x.asignatura)+'</div><div>'+esc(x.actividad)+' · P'+esc(x.parcial)+' · Original '+grade(x.nota_original)+' · Definitiva '+grade(x.nota_final)+'</div></div>').join('')+'<button id="v742GapDownload">Descargar CSV de revisión</button>':'No hay mejoras sin solicitud en este trimestre.';
   const d=$('#v742GapDownload',form);if(d)d.onclick=()=>{const columns=['curso','jornada','estudiante','asignatura','actividad','parcial','naturaleza','nota_original','nota_adicional','nota_final','resultado_id'];const csv='\uFEFF'+[columns.map(noteCSV).join(';'),...rows.map(r=>columns.map(k=>noteCSV(k==='evaluar_hasta_registrado'?r.evaluar_hasta:k==='fecha_limite_ajustada'?r.v750?.limite:k==='estado_plazo_refuerzo'?(V750.eligible(r)?r.v750?.estado||'VERIFICAR':''):k==='dias_suspendidos'?r.v750?.dias_suspendidos:r[k])).join(';'))].join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='UEBRA_mejoras_sin_solicitud_T'+state.term+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
  }catch(e){if(active(token)&&pane.isConnected)message(pane,e.message,true);}
  form.scrollIntoView({block:'start',behavior:'smooth'});
 }
 function newRequest(prefill={}){
  if(!state?.ready)return;
  const token=seq, form=$('#v742Form'),courses=new Map();for(const x of state.students)courses.set(x.course_id,x);
  form.innerHTML='<div class="card v742"><div class="v742-heading"><h3>Registrar pedido recibido</h3><button type="button" id="v742Close">Cerrar</button></div><p class="muted">Utilice esta opción cuando el estudiante o su representante solicite la mejora directamente. No equivale a firmar en nombre de la familia.</p><div class="v742-filters"><label>Grado y jornada<select id="v742NewCourse">'+opts([['','Seleccione…'],...[...courses.values()].sort(sorted).map(x=>[x.course_id,x.curso+' · '+x.jornada])],prefill.course||$('#v742Course').value)+'</select></label><label>Estudiante<select id="v742Student"><option value="">Seleccione grado y jornada</option></select></label><label>Evaluación<select id="v742Target"><option value="">Seleccione estudiante</option></select></label><label>Solicitud recibida de<select id="v742Origin"><option value="DOCENTE_ESTUDIANTE">Estudiante</option><option value="DOCENTE_REPRESENTANTE">Representante</option></select></label><label>Fecha real de recepción<input id="v742Received" type="date" min="2026-12-02" max="'+esc(today())+'" value="'+esc(today())+'"></label></div><label>Pedido recibido<textarea id="v742Message" rows="2" maxlength="600" placeholder="Ej.: El estudiante solicita una oportunidad de mejora."></textarea></label><p class="muted">El respaldo escrito y la fecha de comunicación se verifican al revisar la solicitud.</p><div id="v742NewInfo" role="status"></div><button id="v742Create" type="button" class="primary">Registrar solicitud</button></div>';
  let sub=0;const local=()=>active(token)&&$('#v742Create',form)?.isConnected;
  const c=$('#v742NewCourse',form),st=$('#v742Student',form),ta=$('#v742Target',form),info=$('#v742NewInfo',form),btn=$('#v742Create',form);
  function students(){st.innerHTML=opts([['','Seleccione…'],...state.students.filter(x=>x.course_id===c.value).map(x=>[x.id,x.nombre])],prefill.student||'');prefill.student=null;targets();}
  async function targets(){const run=++sub,selected=st.value;btn.disabled=true;ta.innerHTML=opts([['','Cargando…']],'');message(info,'');if(!selected){ta.innerHTML=opts([['','Seleccione estudiante']],'');return;}
   try{const a=await rpc('v742_options',{p_student:selected,p_term:state.term,p_family:false});if(!local()||sub!==run||st.value!==selected)return;ta.innerHTML=opts([['',a.length?'Seleccione evaluación…':'Sin evaluaciones disponibles'],...a.map(x=>[x.target,x.asignatura+' · P'+x.parcial+' · '+x.actividad+' · '+modes[x.modalidad]+' · '+grade(x.nota)+(x.cupo?'':' (revisión de cupo/rango)')+(x.plazo?.estado==='VENCIDO'?' · Plazo terminado':x.plazo?.estado==='REVISION'?' · Revisar plazo':'')])],prefill.target||'');prefill.target=null;btn.disabled=!a.length;message(info,a.length?'':'No hay evaluaciones elegibles sin solicitud previa.');}
   catch(e){if(local()&&sub===run)message(info,e.message,true);}
  }
  c.onchange=students;st.onchange=targets;$('#v742Close',form).onclick=()=>form.replaceChildren();students();
  btn.onclick=async()=>{if(!st.value||!ta.value||!$('#v742Received',form).value||!$('#v742Message',form).value.trim())return message(info,'Complete todos los campos.',true);
   const data={p_student:st.value,p_term:state.term,p_target:ta.value,p_origin:$('#v742Origin',form).value,p_message:$('#v742Message',form).value.trim(),p_received:$('#v742Received',form).value};btn.disabled=true;
   try{const id=await rpc('v742_submit',data);if(!local())return;await load();if(root()?.isConnected)message($('#v742Notice'),'Solicitud registrada: '+id);}
   catch(e){if(local()){message(info,e.message,true);btn.disabled=false;}}
  };
  form.scrollIntoView({block:'start',behavior:'smooth'});
 }

 async function delivery(){
  if(!state?.ready)return;
  const token=seq,form=$('#v742Form'),cs=new Map();for(const x of state.students)cs.set(x.course_id,x);
  form.innerHTML='<div class="card v742"><div class="v742-heading"><h3>Entrega y plazos de evaluación</h3><button type="button" id="v744Close">Cerrar</button></div><p class="muted">Registre la fecha real de entrega al estudiante, no la fecha de carga. Dos días hábiles desde la entrega; los registros anteriores se revisan sin caducidad retroactiva.</p><div class="v742-filters"><label>Grado y jornada<select id="v744Course">'+opts([['','Seleccione…'],...[...cs.values()].sort(sorted).map(x=>[x.course_id,x.curso+' · '+x.jornada])],$('#v742Course').value)+'</select></label><label>Estudiante<select id="v744Student"></select></label><label>Evaluación<select id="v744Target"></select></label><label>Fecha real de entrega<input id="v744Date" type="date" min="2026-12-02" max="'+esc(today())+'"></label></div><label>Referencia de evidencia<input id="v744Ref" maxlength="300" placeholder="Ej.: Evaluación entregada en clase"></label><div id="v744Info" role="status"></div><div class="v742-actions"><button class="primary" type="button" id="v744Confirm" disabled>Confirmar entrega</button><button type="button" id="v744Audit" disabled>Historial de publicación</button></div></div>';
  const c=$('#v744Course',form),st=$('#v744Student',form),ta=$('#v744Target',form),btn=$('#v744Confirm',form),info=$('#v744Info',form),audit=$('#v744Audit',form);
  let run=0,targets=[];const live=()=>active(token)&&btn.isConnected;
  function update(){const t=targets.find(x=>x.target===ta.value);btn.disabled=!t||t.naturaleza!=='S'||!!t.plazo?.entrega;audit.disabled=!t;message(info,t?.plazo?.entrega?'Entrega confirmada: '+date(t.plazo.entrega)+' · '+(t.plazo.vence?new Date(t.plazo.vence).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}):'En revisión'):t?.naturaleza==='F'?'Formativa: '+(t.plazo?.vence?'vence '+new Date(t.plazo.vence).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}):'plazo por verificar'):'');}
  async function loadTargets(){const id=++run,student=st.value;targets=[];btn.disabled=true;audit.disabled=true;ta.innerHTML=opts([['','Seleccione estudiante']],'');if(!student)return;
   try{const a=await rpc('v742_options',{p_student:student,p_term:state.term,p_family:false});if(!live()||id!==run)return;targets=a;ta.innerHTML=opts([['',targets.length?'Seleccione evaluación…':'Sin evaluaciones disponibles'],...targets.map(x=>[x.target,x.asignatura+' · '+x.actividad+' · '+grade(x.nota)])],'');update();}catch(e){if(live()&&id===run)message(info,e.message,true);}
  }
  function students(){st.innerHTML=opts([['','Seleccione…'],...state.students.filter(x=>x.course_id===c.value).map(x=>[x.id,x.nombre])],'');loadTargets();}
  c.onchange=students;st.onchange=loadTargets;ta.onchange=update;$('#v744Close',form).onclick=()=>form.replaceChildren();students();
  btn.onclick=async()=>{if(!live()||btn.disabled)return;const student=st.value,target=ta.value,d=$('#v744Date',form).value,ref=$('#v744Ref',form).value.trim();if(!d||ref.length<3)return message(info,'Complete la fecha y evidencia de entrega.',true);btn.disabled=true;
   try{const r=await rpc('v744_confirm_delivery',{p_student:student,p_term:state.term,p_target:target,p_date:d,p_ref:ref});if(!live()||st.value!==student||ta.value!==target)return;const t=targets.find(x=>x.target===target);if(t)t.plazo=r;update();message(info,'Entrega registrada. '+(r.vence?'Vencimiento: '+new Date(r.vence).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}):'Plazo en revisión; sin vencimiento automático.'));}catch(e){if(live()) {update();message(info,e.message,true);}}
  };
  audit.onclick=async()=>{if(!live()||!ta.value)return;const student=st.value,target=ta.value;try{const a=await rpc('v744_audit',{p_student:student,p_term:state.term,p_target:target});if(!live()||student!==st.value||target!==ta.value)return;if(!a)return message(info,'No hay eventos de publicación R14.');const u=URL.createObjectURL(new Blob([JSON.stringify(a,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=u;link.download='UEBRA_historial_publicacion.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){if(live())message(info,e.message,true);}};
  form.scrollIntoView({block:'start',behavior:'smooth'});
 }
 function edit(r){
  const form=$('#v742Form'),token=seq,closed=['REALIZADA','NO_PROCEDE'].includes(r.estado),isAdmin=profile?.rol==='ADMIN';
  form.innerHTML='<div class="card v742"><div class="v742-heading"><div><h3>'+esc(r.estudiante)+'</h3><p class="muted">'+esc(r.asignatura)+' · '+esc(r.actividad)+' · '+esc(status[r.estado])+'</p></div><button id="v742Close" type="button">Cerrar</button></div><div class="v742-meta">Solicitud: '+esc(r.id)+'<br>Registrada por '+esc(r.solicitante_nombre)+' · '+esc(source[r.origen])+' · '+date(r.recibido)+'</div><div class="v742-petition">'+esc(r.peticion)+'</div><p>Nota original: <strong>'+grade(r.nota_original)+'</strong> · '+esc(modes[r.modalidad])+'</p>'+
  (r.resultado_desactualizado?'<p class="v742-error">La mejora vinculada cambió o dejó de estar vigente. Administración debe reabrir y revisar la evidencia.</p>':'')+
  (closed?'<p>Decisión: '+esc(r.observacion||'—')+'</p>'+(r.estado==='REALIZADA'?'<p>Evaluación adicional: '+grade(r.nota_adicional)+' · Definitiva: '+grade(r.nota_final)+' · '+date(r.fecha_realizacion)+'</p>':'')+(isAdmin?'<label>Motivo de reapertura<textarea id="v742Obs" maxlength="800" rows="2"></textarea></label><button class="primary" data-action="REABRIR">Reabrir con motivo</button>':''):
  '<div class="v742-filters"><label>Fecha real de comunicación de la nota<input type="date" id="v742Comm" max="'+esc(today())+'" min="2026-12-02" value="'+esc(r.comunicacion||'')+'"></label><label>Fecha acordada de evaluación<input type="date" id="v742Schedule" value="'+esc(r.fecha_programada||'')+'" min="'+esc(r.recibido)+'"></label></div><div id="v742Deadline" class="v742-hint"></div><label class="v742-check"><input id="v742Written" type="checkbox" '+(r.escrito_validado?'checked':'')+'> Respaldo escrito y firmado verificado</label><label>Referencia del respaldo<input type="text" id="v742Ref" maxlength="300" value="'+esc(r.referencia_escrito||'')+'" placeholder="Ej.: Formulario Anexo 4, archivo institucional N.º…"></label><label>Observación / evidencia / revisión de plazos<textarea id="v742Obs" rows="3" maxlength="800" placeholder="Acuerdo de fecha, feriados, evidencia o motivo de decisión">'+esc(r.observacion||'')+'</textarea></label><div class="v742-actions"><button data-action="REVISAR" type="button">Guardar revisión</button><button class="primary" data-action="PROGRAMAR" type="button">Validar y programar</button><button data-action="NO_PROCEDE" type="button">No procede</button></div>'+
  (r.estado==='PROGRAMADA'?'<div class="v742-close"><h4>Verificar resultado</h4><p class="muted">Registre la evaluación adicional en Calificaciones → '+esc(r.objetivo==='PROYECTO'?'Parcial 3 → Proyecto':'Parcial '+r.parcial+' → '+r.actividad)+' → Mejora de calificación. Después, indique la fecha real y evidencia arriba y verifique aquí. No se reescriben notas.</p><label>Fecha real de evaluación<input id="v742Done" type="date" min="'+esc(r.recibido)+'" max="'+esc(today())+'" value="'+esc(today())+'"></label><button class="primary" data-action="REALIZAR" type="button">Verificar mejora y cerrar</button></div>':''))+
  '<div id="v742EditInfo" role="status"></div></div>';
  $('#v742Close',form).onclick=()=>form.replaceChildren();
  const el=$('#v742Deadline',form);
  const snapshot=r.v744_plazo; if(snapshot){const notice=document.createElement('p');notice.className='v742-hint';notice.textContent='Control de recepción: '+({EN_PLAZO:'En plazo',REVISAR:'Revisar evidencia',FUERA_DE_PLAZO:'Fuera de plazo: revisión administrativa',HORA_POR_VERIFICAR:'Hora por verificar: revisión administrativa'}[snapshot.control_recepcion]||'Por verificar');el?.before(notice);}
  if(el){const refresh=()=>{if(r.naturaleza!=='S'){el.textContent='Formativa: 48 horas desde el primer registro de la nota. Las anteriores se revisan con evidencia.';return;}
   const d=$('#v742Comm',form).value;
   const reception=r.plazo_referencial&&d===r.comunicacion?' · Última fecha de recepción verificada: '+date(r.plazo_referencial):' · El servidor verifica las fechas de entrega y recepción.';
   const adjusted=V750.describe(r),warning=V750.scheduling(r,$('#v742Schedule',form)?.value);
   el.textContent='Sumativa: 2 días hábiles desde la comunicación'+reception+(adjusted?' · '+adjusted.text:'')+(warning?' · '+warning:'')+' Documente la revisión real; el sistema no rechaza automáticamente.';el.className='v742-hint'+(adjusted?' v750-deadline '+adjusted.type:'');};$('#v742Comm',form).onchange=refresh;$('#v742Schedule',form).onchange=refresh;refresh();}
  form.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{
   const action=b.dataset.action;const warning=V750.scheduling(r,$('#v742Schedule',form)?.value);if(action==='PROGRAMAR'&&warning&&!confirm(warning+' ¿Continuar dejando constancia en la observación?'))return;if(action==='NO_PROCEDE'&&!confirm('¿Registrar que no procede? Se conservará el historial.'))return;
   const args={p_id:r.id,p_revision:r.revision,p_action:action,p_comunicacion:$('#v742Comm',form)?.value||null,p_escrito:$('#v742Written',form)?.checked||false,p_ref:$('#v742Ref',form)?.value||null,p_programada:$('#v742Schedule',form)?.value||null,p_observacion:$('#v742Obs',form)?.value||null,p_realizada:$('#v742Done',form)?.value||null};
   const buttons=[...form.querySelectorAll('[data-action]')];buttons.forEach(x=>x.disabled=true);
   try{await rpc('v742_update',args);window.V749Urgent?.refresh();if(!active(token)||!b.isConnected)return;await load();message($('#v742Notice'),'Solicitud actualizada.');}
   catch(e){if(active(token)&&b.isConnected){message($('#v742EditInfo',form),e.message,true);buttons.forEach(x=>x.disabled=false);}}
  });
  form.scrollIntoView({block:'start',behavior:'smooth'});
 }
 async function history(r){
  const token=seq, form=$('#v742Form');form.innerHTML='<div class="card v742"><div class="v742-heading"><h3>Historial de solicitud</h3><button id="v742Close" type="button">Cerrar</button></div><div id="v742Events">Cargando…</div></div>';
  $('#v742Close',form).onclick=()=>form.replaceChildren();
  const pane=$('#v742Events',form);
  try{const events=await rpc('v742_history',{p_id:r.id});if(!active(token)||!pane.isConnected)return;
   pane.innerHTML='<p class="muted">'+esc(r.id)+' · '+esc(r.estudiante)+' · '+esc(r.actividad)+'</p>'+events.map(e=>'<div class="v742-event"><b>'+esc(status[e.nuevo?.estado]||e.evento)+'</b><div>'+esc(e.actor_nombre)+' · '+esc(new Date(e.ocurrido_en).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}))+'</div><p>'+esc(e.nuevo?.observacion||e.nuevo?.peticion||'')+'</p></div>').join('')+'<button id="v742AuditDownload" type="button">Descargar expediente JSON</button>';
   $('#v742AuditDownload',form).onclick=async()=>{let publicacion=null;try{publicacion=await rpc('v744_audit',{p_student:r.student_id,p_term:r.trimestre,p_target:r.objetivo==='PROYECTO'?'P:'+r.asignatura_key:'I:'+r.grade_id});}catch(_){ }if(!active(token)||!pane.isConnected)return;const u=URL.createObjectURL(new Blob([JSON.stringify({solicitud:r,eventos:events,publicacion},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='UEBRA_mejora_'+r.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
  }catch(e){if(active(token)&&pane.isConnected)message(pane,e.message,true);}
  form.scrollIntoView({block:'start',behavior:'smooth'});
 }
 function reviewUrgent(row){
  if(!profile?.id)return;
  if(!document.getElementById('improvementRequests').classList.contains('hide')&&$('#v742Form')?.childElementCount){
   if($('#v742Form').querySelector('[data-action]:disabled,#v742Create:disabled')){alert('Espere a que termine la operación actual.');return;}
   if(!confirm('¿Cerrar el formulario actual y abrir la solicitud urgente? Los cambios sin guardar se perderán.'))return;
  }
  urgentIntent={owner:profile.id,term:Number(row?.trimestre)===3?3:2,id:row?.id?String(row.id):null};
  document.getElementById('improvementRequestsTab')?.click();
  urgentIntent=null;
 }
 window.V742={open,reviewUrgent,clear(){++seq;state=null;root()?.replaceChildren();},async fromGrade(item,st,g){document.getElementById('improvementRequestsTab').click();const token=seq;for(let i=0;i<80&&active(token)&&!state.ready;i++)await new Promise(r=>setTimeout(r,120));if(!active(token)||!state.ready)return;if(state.term!==Number(item.trimestre)){state.term=Number(item.trimestre);$('#v742Term').value=String(state.term);await load();}if(state?.ready&&state.owner===profile?.id&&!document.getElementById('improvementRequests').classList.contains('hide'))newRequest({course:item.course_id,student:st.id,target:'I:'+g.id});}};
})();
