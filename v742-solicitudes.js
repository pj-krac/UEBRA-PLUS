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
 let seq=0, state=null;
 const active=token=>token===seq&&state&&state.owner===profile?.id&&root()?.isConnected&&!document.getElementById('improvementRequests').classList.contains('hide');
 function message(el,txt,err=false){if(!el)return;el.textContent=txt;el.classList.toggle('v742-error',err);}
 function opts(values,selected){return values.map(([value,label])=>'<option value="'+esc(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+esc(label)+'</option>').join('');}
 function noteCSV(v){const s=String(v??'');return '"'+(/^\s*[=+\-@]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"';}
 function csvDownload(rows){
  const columns=['id','curso','jornada','estudiante','asignatura','actividad','trimestre','parcial','naturaleza','modalidad','origen','solicitante_nombre','recibido','creado_en','comunicacion','plazo_referencial','evaluar_hasta','escrito_validado','referencia_escrito','fecha_programada','estado','fecha_realizacion','nota_original','nota_adicional','nota_refuerzo','nota_final','resultado_registrado_por','resultado_id','resultado_desactualizado','observacion','actualizado_en'];
  const csv='\uFEFF'+[columns.map(noteCSV).join(';'),...rows.map(r=>columns.map(k=>noteCSV(r[k])).join(';'))].join('\r\n');
  const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='UEBRA_solicitudes_mejora_T'+state.term+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 }
 function shell(){
  root().innerHTML='<div class="card v742"><div class="v742-heading"><div><h2>Solicitudes de mejora</h2><p class="muted">Reciba, programe y verifique las mejoras de calificaciones.</p></div><button class="primary" id="v742New" type="button">+ Nueva solicitud</button></div><div class="v742-filters"><label>Trimestre<select id="v742Term"><option value="2">Segundo trimestre</option><option value="3">Tercer trimestre</option></select></label><label>Grado y jornada<select id="v742Course"></select></label><label>Asignatura<select id="v742Subject"></select></label><label>Estado<select id="v742State"></select></label></div><div id="v742Notice" role="status"></div><div id="v742Counts" class="v742-counts"></div><div class="v742-actions"><button type="button" id="v742Reload">Actualizar</button><button type="button" id="v742Export">Descargar CSV</button><button type="button" id="v742Gaps">Mejoras sin solicitud</button></div></div><div id="v742Form"></div><div id="v742List"></div>';
  $('#v742Term').value=String(state.term);
  $('#v742State').innerHTML=opts([['','Todos los estados'],...Object.entries(status)],'');
  $('#v742Course').innerHTML=opts([['','Todos los grados y jornadas']],'');
  $('#v742Subject').innerHTML=opts([['','Todas las asignaturas']],'');
  $('#v742Term').onchange=()=>{state.term=Number($('#v742Term').value);$('#v742Form').replaceChildren();load();};
  $('#v742Course').onchange=()=>{fillSubjects();render();};
  $('#v742Subject').onchange=render;$('#v742State').onchange=render;
  $('#v742Reload').onclick=load;
  $('#v742New').onclick=()=>newRequest();
  $('#v742Export').onclick=()=>csvDownload(filtered());$('#v742Gaps').onclick=gaps;
 }
 async function open(){
  state={owner:profile?.id,term:2,rows:[],students:[],ready:false};shell();await load();
 }
 async function load(){
  const token=++seq;state.ready=false;$('#v742List').replaceChildren();$('#v742Form').replaceChildren();$('#v742New').disabled=true;$('#v742Export').disabled=true;message($('#v742Notice'),'Cargando solicitudes…');
  try{
   const [rows,students]=await Promise.all([rpc('v742_list',{p_student:null,p_term:state.term,p_family:false}),rpc('v742_student_options')]);if(!active(token))return;
   state.rows=(rows||[]).sort(sorted);state.students=(students||[]).sort(sorted);state.ready=true;
   const last=$('#v742Course').value,cs=new Map();for(const x of [...state.students,...state.rows])cs.set(x.course_id,x);
   $('#v742Course').innerHTML=opts([['','Todos los grados y jornadas'],...[...cs.values()].sort(sorted).map(x=>[x.course_id,x.curso+' · '+x.jornada])],last);
   fillSubjects();$('#v742New').disabled=false;message($('#v742Notice'),'');render();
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
   const article=document.createElement('article');article.className='card v742 v742-request';
   article.innerHTML='<div class="v742-heading"><div><b>'+esc(r.estudiante)+'</b><div class="muted">'+esc(r.curso)+' · '+esc(r.jornada)+' · '+esc(r.asignatura)+'</div></div><span class="v742-status '+esc(r.resultado_desactualizado?'EN_REVISION':r.estado)+'">'+esc(r.resultado_desactualizado?'Resultado por revisar':status[r.estado])+'</span></div><div class="v742-target"><strong>'+esc(r.actividad)+'</strong> · P'+esc(r.parcial)+' · '+esc(labels[r.naturaleza])+' · '+esc(modes[r.modalidad])+'</div><div class="v742-meta">Recibida: '+date(r.recibido)+' · '+esc(source[r.origen])+' · Original: '+grade(r.nota_original)+(r.fecha_programada?' · Evaluación: '+date(r.fecha_programada):'')+'</div>'+(r.resultado_disponible&&r.estado==='PROGRAMADA'?'<div class="v742-good">Ya existe una mejora registrada; puede verificar y cerrar.</div>':'')+'<div class="v742-actions"><button type="button" class="primary v742-review">'+(r.estado==='RECIBIDA'?'Revisar solicitud':'Ver / gestionar')+'</button><button type="button" class="v742-history">Historial</button></div>';
   article.querySelector('.v742-review').onclick=()=>edit(r);
   article.querySelector('.v742-history').onclick=()=>history(r);
   list.append(article);
  }
 }
 async function gaps(){
  if(!state?.ready)return;
  const token=seq, form=$('#v742Form');form.innerHTML='<div class="card v742"><div class="v742-heading"><h3>Mejoras sin solicitud R12</h3><button id="v742Close" type="button">Cerrar</button></div><p class="muted">Pueden ser registros anteriores a la instalación o mejoras realizadas fuera de este módulo. No implica por sí solo incumplimiento.</p><div id="v742GapRows">Consultando…</div></div>';
  $('#v742Close',form).onclick=()=>form.replaceChildren();const pane=$('#v742GapRows',form);
  try{const rows=await rpc('v742_unlinked',{p_term:state.term});if(!active(token)||!pane.isConnected)return;
   pane.innerHTML=rows.length?'<p><b>'+rows.length+'</b> mejoras sin solicitud R12.</p>'+rows.map(x=>'<div class="v742-event"><b>'+esc(x.estudiante)+'</b><div>'+esc(x.curso)+' · '+esc(x.jornada)+' · '+esc(x.asignatura)+'</div><div>'+esc(x.actividad)+' · P'+esc(x.parcial)+' · Original '+grade(x.nota_original)+' · Definitiva '+grade(x.nota_final)+'</div></div>').join('')+'<button id="v742GapDownload">Descargar CSV de revisión</button>':'No hay mejoras sin solicitud en este trimestre.';
   const d=$('#v742GapDownload',form);if(d)d.onclick=()=>{const columns=['curso','jornada','estudiante','asignatura','actividad','parcial','naturaleza','nota_original','nota_adicional','nota_final','resultado_id'];const csv='\uFEFF'+[columns.map(noteCSV).join(';'),...rows.map(r=>columns.map(k=>noteCSV(r[k])).join(';'))].join('\r\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='UEBRA_mejoras_sin_solicitud_T'+state.term+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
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
   try{const a=await rpc('v742_options',{p_student:selected,p_term:state.term,p_family:false});if(!local()||sub!==run||st.value!==selected)return;ta.innerHTML=opts([['',a.length?'Seleccione evaluación…':'Sin evaluaciones disponibles'],...a.map(x=>[x.target,x.asignatura+' · P'+x.parcial+' · '+x.actividad+' · '+modes[x.modalidad]+' · '+grade(x.nota)+(x.cupo?'':' (revisión de cupo/rango)')])],prefill.target||'');prefill.target=null;btn.disabled=!a.length;message(info,a.length?'':'No hay evaluaciones elegibles sin solicitud previa.');}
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
  if(el){const refresh=()=>{if(r.naturaleza!=='S'){el.textContent='Formativa: aplicar fechas y mecanismo del MIEE institucional.';return;}
   const d=$('#v742Comm',form).value;let limit='—';if(d){let n=0,dt=new Date(d+'T12:00:00Z');while(n<2){dt.setUTCDate(dt.getUTCDate()+1);if(![0,6].includes(dt.getUTCDay()))n++;}limit=dt.toISOString().slice(0,10);}
   const dd=new Date(r.recibido+'T12:00:00Z');dd.setUTCDate(dd.getUTCDate()+5);const five=dd.toISOString().slice(0,10);
   el.textContent='Sumativa: 2 días hábiles desde la comunicación. Referencia (sin feriados): '+date(limit)+(d&&r.recibido>limit?' · Revisar posible recepción fuera de plazo.':'')+(r.modalidad==='REFUERZO'?' · Evaluación dentro de 5 días de recepción ('+date(five)+').':'')+' Documente la revisión real; el sistema no rechaza automáticamente.';};$('#v742Comm',form).onchange=refresh;refresh();}
  form.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{
   const action=b.dataset.action;if(action==='NO_PROCEDE'&&!confirm('¿Registrar que no procede? Se conservará el historial.'))return;
   const args={p_id:r.id,p_revision:r.revision,p_action:action,p_comunicacion:$('#v742Comm',form)?.value||null,p_escrito:$('#v742Written',form)?.checked||false,p_ref:$('#v742Ref',form)?.value||null,p_programada:$('#v742Schedule',form)?.value||null,p_observacion:$('#v742Obs',form)?.value||null,p_realizada:$('#v742Done',form)?.value||null};
   const buttons=[...form.querySelectorAll('[data-action]')];buttons.forEach(x=>x.disabled=true);
   try{await rpc('v742_update',args);if(!active(token)||!b.isConnected)return;await load();message($('#v742Notice'),'Solicitud actualizada.');}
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
   $('#v742AuditDownload',form).onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({solicitud:r,eventos:events},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='UEBRA_mejora_'+r.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
  }catch(e){if(active(token)&&pane.isConnected)message(pane,e.message,true);}
  form.scrollIntoView({block:'start',behavior:'smooth'});
 }
 window.V742={open,clear(){++seq;state=null;root()?.replaceChildren();},async fromGrade(item,st,g){document.getElementById('improvementRequestsTab').click();const token=seq;for(let i=0;i<80&&active(token)&&!state.ready;i++)await new Promise(r=>setTimeout(r,120));if(!active(token)||!state.ready)return;if(state.term!==Number(item.trimestre)){state.term=Number(item.trimestre);$('#v742Term').value=String(state.term);await load();}if(state?.ready&&state.owner===profile?.id&&!document.getElementById('improvementRequests').classList.contains('hide'))newRequest({course:item.course_id,student:st.id,target:'I:'+g.id});}};
})();
