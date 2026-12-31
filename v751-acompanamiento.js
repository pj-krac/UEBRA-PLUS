/* UEBRA+ V75.1 · Nueve habilidades, aportes por grado/jornada, validación y trazabilidad. */
const V751=(()=>{
 'use strict';
 const YEAR='2026-2027', codes=['S','F','O','N'], labels={S:'Siempre',F:'Frecuentemente',O:'Ocasionalmente',N:'Nunca'};
 const e=x=>esc(String(x??''));
 const rpc=async(n,p={})=>{const r=await sb.rpc(n,p);if(r.error)throw Error(r.error.message);return r.data};
 const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)?x.split('-').reverse().join('/'):'';
 const time=x=>x&&!Number.isNaN(Date.parse(x))?new Date(x).toLocaleString('es-EC',{timeZone:'America/Guayaquil',dateStyle:'short',timeStyle:'short'}):'';
 const validRev=v=>Number.isInteger(v)&&v>=0;
 const validValue=v=>v===null||codes.includes(v);
 const complete=(s,skills)=>skills.every(k=>codes.includes(s.cells[k.codigo].valor));
 function verifyRow(s,skills){
  if(!s||typeof s.id!=='string'||!validRev(s.revision)||typeof s.validada!=='boolean'||
  !s.legacy||!validRev(s.legacy.revision)||!s.cells||!s.trimestral||
  skills.some(k=>!s.cells[k.codigo]||!validRev(s.cells[k.codigo].revision)||!validValue(s.cells[k.codigo].valor))||
  (s.validada&&(!s.legacy.revision||typeof s.legacy.descripcion!=='string'||!s.legacy.descripcion.trim()||!s.legacy.validado_en)))
   throw Error('No se pudo verificar la valoración. Actualice antes de continuar.');
  return s;
 }
 function verify(data,c,t,p){
  if(!data||data.anio_lectivo!==YEAR||data.course_id!==c||Number(data.trimestre)!==Number(t)||Number(data.parcial)!==Number(p)||
  typeof data.es_tutor!=='boolean'||typeof data.puede_editar!=='boolean'||!Array.isArray(data.skills)||data.skills.length!==9||
  new Set(data.skills.map(k=>k.codigo)).size!==9||data.skills.some(k=>typeof k.codigo!=='string'||typeof k.habilidad!=='string')||
  data.skills.filter(k=>k.usa_comportamiento).length!==4||
  data.skills.filter(k=>k.usa_comportamiento).map(k=>k.legacy_index).sort().join()!=='1,2,3,4'||
  !Array.isArray(data.alumnos)||new Set(data.alumnos.map(s=>s.id)).size!==data.alumnos.length)
   throw Error('No se pudo verificar el curso, período o catálogo de habilidades.');
  data.alumnos.forEach(s=>verifyRow(s,data.skills));return data;
 }
 const suggestion=(values,skills)=>behaviorLocal(skills.filter(k=>k.usa_comportamiento).sort((a,b)=>a.legacy_index-b.legacy_index).map(k=>values[k.codigo]))||'';
 const patch=(s,skills,values)=>skills.filter(k=>codes.includes(values[k.codigo])&&values[k.codigo]!==s.cells[k.codigo].valor)
  .map(k=>({codigo:k.codigo,valor:values[k.codigo],anterior:s.cells[k.codigo].valor,revision:s.cells[k.codigo].revision}));
 let preferred=null,pending=()=>false,saving=()=>false;
 function canLeave(){if(saving()){alert('Espere a que termine la operación.');return false}return !pending()||confirm('Hay cambios sin guardar. ¿Descartarlos?')}
 function openFromGrade(c,t){
  if(!document.querySelector('#behaviorPartial')?.classList.contains('hide')){if(!canLeave())return;preferred={c,t};void open();return}
  preferred={c,t};document.querySelector('#behaviorPartialTab')?.click();
 }
 const css=`
 .v751 .v751-filter{display:grid;grid-template-columns:2fr 1fr 1.4fr;gap:12px;margin:18px 0}
 .v751 label{display:block;font-weight:600;margin:0;min-width:0}
 .v751 select,.v751 textarea{box-sizing:border-box;width:100%;margin-top:5px;min-height:44px;font:inherit}
 .v751 textarea{min-height:90px;resize:vertical}
 .v751 .v751-status{padding:11px 14px;background:#edf4f7;border-radius:9px;margin:12px 0;color:#1c4059;line-height:1.5}
 .v751 .v751-student{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:12px}
 .v751 .v751-panel{border:1px solid #d7e0e6;border-radius:12px;padding:16px;margin-top:14px}
 .v751 .v751-skills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}
 .v751 .v751-skill{display:flex;flex-direction:column;justify-content:space-between;padding:13px;border:1px solid #dce5eb;border-radius:9px;background:#fff}
 .v751 .v751-skill small{display:block;color:#546e80;font-weight:400;line-height:1.4;margin-top:6px;overflow-wrap:anywhere}
 .v751 .v751-behavior{display:inline-block;margin-left:5px;color:#315e7c;font-size:.7rem;font-weight:600}
 .v751 .v751-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:12px 0}
 .v751 .v751-actions button,.v751 .v751-student button{min-height:44px}
 .v751 .v751-sub{color:#536b7d;font-size:.92rem;line-height:1.55}
 .v751 .v751-warn{padding:10px 12px;border-radius:8px;background:#fff4dc;color:#81580f;margin:10px 0}
 .v751 .v751-ok{padding:10px 12px;border-radius:8px;background:#eaf5ef;color:#216549;margin:10px 0}
 .v751 .v751-history{max-height:370px;overflow:auto;border:1px solid #d7e0e6;border-radius:8px;padding:12px;margin-top:8px}
 .v751 .v751-event{padding:10px 0;border-bottom:1px solid #dce5eb;overflow-wrap:anywhere}
 .v751 .v751-event:last-child{border-bottom:0}
 .v751 [hidden]{display:none!important}
 @media(max-width:700px){.v751 .v751-filter,.v751 .v751-skills,.v751 .v751-student{grid-template-columns:1fr}.v751 .v751-panel{padding:12px}.v751 .v751-actions button{width:100%}}
 `;
 async function open(){
  const host=document.querySelector('#behaviorPartialBody');if(!host)return;
  const owner=profile?.id,root=document.createElement('div');root.className='card v751';host.replaceChildren(root);
  pending=()=>false;saving=()=>false;
  const live=()=>root.isConnected&&profile?.id===owner&&profile?.activo===true;
  if(!live()){root.textContent='Sesión no disponible.';return}
  const pre=preferred;preferred=null;
  root.textContent='Consultando grados y jornadas autorizados…';
  try{
   const list=await rpc('v751_courses');if(!live())return;
   if(!Array.isArray(list)||list.some(c=>!c.id||!c.nombre||!c.jornada))throw Error('No se pudieron verificar los grados.');
   const courses=[...list].sort(V738.compare);
   if(!courses.length){root.textContent='Acompañamiento integral: disponible para docentes asignados de Segundo EGB a Tercero BGU y administración.';return}
   root.innerHTML='<style>'+css+'</style><h2>Acompañamiento Integral en el Aula</h2><p class="v751-sub">Registro compartido de las nueve habilidades. Los docentes del grado pueden valorar o corregir únicamente las habilidades observadas. El tutor revisa y valida la descripción del comportamiento por parcial.</p><div class="v751-filter"><label>Grado y jornada<select id="v751course">'+courses.map(c=>'<option value="'+e(c.id)+'">'+e(c.nombre)+' · '+e(c.jornada)+'</option>').join('')+'</select></label><label>Trimestre<select id="v751term"><option value="2">Segundo</option><option value="3">Tercero</option></select></label><label>Registro<select id="v751part"><option value="1">Parcial 1</option><option value="2">Parcial 2</option><option value="3">Parcial 3</option><option value="0">Trimestral</option></select></label></div><div class="v751-actions"><button type="button" id="v751refresh">Actualizar valoraciones</button></div><div class="v751-status" id="v751status" role="status"></div><div id="v751content"></div>';
   const q=id=>root.querySelector('#'+id),course=q('v751course'),term=q('v751term'),part=q('v751part'),status=q('v751status'),content=q('v751content');
   if(pre&&courses.some(c=>c.id===pre.c))course.value=pre.c;
   term.value=Number(pre?.t??V73Transition.currentTerm(ecuadorDate()))===3?'3':'2';
   let ctx=null,chosen='',dirty=false,busy=false,token=0,last=[course.value,term.value,part.value];
   pending=()=>live()&&dirty;saving=()=>live()&&busy;
   const guard=()=>!dirty||confirm('Hay cambios sin guardar. ¿Descartarlos?');
   const filterBusy=v=>{for(const x of [course,term,part,q('v751refresh')])x.disabled=v};
   const params=()=>({p_course_id:ctx.course_id,p_trimestre:Number(ctx.trimestre),p_parcial:Number(ctx.parcial)});
   const isQuarter=()=>Number(ctx.parcial)===0;
   const registered=s=>complete(s,ctx.skills);
   const needs=s=>isQuarter()?!registered(s):!registered(s)||!s.validada;
   function draw(selected='',message=''){
    if(!ctx||!live())return;
    const rows=ctx.alumnos,ready=rows.filter(registered).length,validated=rows.filter(s=>s.validada&&registered(s)).length;
    const reason=!ctx.inicio?'Calendario pendiente de aprobación.':ctx.bloqueado?'Trimestre cerrado · solo consulta.':!ctx.puede_editar?'Registro no habilitado para edición.':ctx.es_tutor?'Tutoría / administración: puede validar el parcial.':'Docente del grado: puede aportar y corregir valoraciones.';
    status.textContent=(ctx.inicio?date(ctx.inicio)+' – '+date(ctx.fin)+' · ':'')+ready+' de '+rows.length+' estudiantes con las 9 habilidades'+(isQuarter()?'': ' · '+validated+' validados')+'. '+reason;
    if(!rows.length){content.textContent='No hay estudiantes con matrícula vigente.';return}
    chosen=rows.some(s=>s.id===selected)?selected:(rows.find(needs)||rows[0]).id;
    const rowLabel=s=>isQuarter()?(registered(s)?' · Completo':' · Pendiente'):(s.validada?(registered(s)?' · Validado':' · Registro previo'):' · Pendiente de validación');
    content.innerHTML='<div class="v751-student"><label>Estudiante<select id="v751student">'+rows.map(s=>'<option value="'+e(s.id)+'">'+e(s.nombre)+rowLabel(s)+'</option>').join('')+'</select></label><button type="button" id="v751next">Siguiente pendiente</button></div><div id="v751editor"></div>';
    const student=q('v751student');student.value=chosen;q('v751next').disabled=!rows.some(s=>s.id!==chosen&&needs(s));
    student.onchange=()=>{if(!guard()){student.value=chosen;return}dirty=false;draw(student.value)};
    q('v751next').onclick=()=>{if(!guard())return;const next=rows.find(s=>s.id!==chosen&&needs(s));if(next){dirty=false;draw(next.id)}};
    editor(rows.find(s=>s.id===chosen),message);
   }
   function editor(s,message){
    const skills=ctx.skills,quarter=isQuarter(),readOnly=!ctx.puede_editar,canValidate=!quarter&&ctx.es_tutor,old=s.legacy;
    const values=Object.fromEntries(skills.map(k=>[k.codigo,s.cells[k.codigo].valor]));
    const calculated=suggestion(values,skills);
    let startDescription=old.descripcion||calculated,descDirty=false;
    const panel=q('v751editor');
    const badge=quarter?'Registro trimestral vigente':s.validada?(registered(s)?'Descripción validada':'Descripción anterior conservada · faltan habilidades'):'Pendiente de validación del tutor';
    panel.innerHTML='<div class="v751-panel"><div class="'+(s.validada?'v751-ok':'v751-status')+'">'+e(badge)+(s.validada&&old.validado_en?' · '+e(time(old.validado_en)):'')+'</div>'+
    (quarter?'<p class="v751-sub">Este es el registro trimestral existente que utilizan los informes. Los cambios guardados aquí son explícitos y no modifican las notas de las asignaturas.</p>':'<p class="v751-sub">Este parcial tiene sus propias valoraciones. No se copian automáticamente al trimestre. Los registros previos se conservan.</p>')+
    '<div class="v751-skills">'+skills.map((k,i)=>{
      const cell=s.cells[k.codigo],record=cell.valor?(cell.actor?e(cell.actor):'Registro existente')+(cell.fecha?' · '+e(time(cell.fecha)):''):'Sin valoración';
      return '<label class="v751-skill"><span>'+e(k.orden)+'. '+e(k.habilidad)+(k.usa_comportamiento?'<span class="v751-behavior">Comportamiento</span>':'')+'</span><select data-v751-skill="'+i+'"><option value=""'+(cell.valor?' disabled':'')+'>Sin valorar</option>'+codes.map(v=>'<option value="'+v+'">'+e(labels[v])+'</option>').join('')+'</select><small>'+record+(cell.origen==='ANTERIOR'?' · Anterior':'')+'</small></label>';
    }).join('')+'</div><div class="v751-status" id="v751qual"></div><div class="v751-actions"><button type="button" class="primary" id="v751save">Guardar cambios de habilidades</button><button type="button" id="v751history">Ver historial de cambios</button></div>'+
    (quarter?'<div class="v751-sub" id="v751description"></div>':'<label>Descripción del comportamiento<textarea id="v751desc" maxlength="500" placeholder="Complete las habilidades de comportamiento para generar una sugerencia"></textarea></label><div class="v751-actions">'+(canValidate?'<button type="button" id="v751suggest">Usar descripción sugerida</button><button type="button" class="primary" id="v751validate">Validar descripción del parcial</button>':'')+'</div>'+(old.recomendacion?'<p class="v751-sub"><b>Recomendación anterior:</b> '+e(old.recomendacion)+'</p>':'')+
    (Number(ctx.parcial)===3&&ctx.es_tutor?'<div class="v751-actions"><button type="button" id="v751publish">Confirmar las 9 habilidades en el trimestre</button></div><p class="v751-sub">Opcional: copie las valoraciones del parcial 3 ya validado al registro trimestral, solo después de revisar y confirmar los cambios.</p>':''))+
    '<div id="v751histpanel" class="v751-history" hidden></div><div id="v751message" role="status" class="v751-sub"></div></div>';
    const inputs=[...panel.querySelectorAll('[data-v751-skill]')],desc=q('v751desc'),save=q('v751save'),validate=q('v751validate'),suggest=q('v751suggest'),publish=q('v751publish'),msg=q('v751message'),history=q('v751history');
    msg.textContent=message;
    if(desc){desc.value=startDescription;desc.readOnly=!canValidate}
    inputs.forEach((el,i)=>el.value=values[skills[i].codigo]||'');
    const recButton=canValidate&&typeof V740!=='undefined'?V740.mountTutor(panel.firstElementChild,ctx.course_id,Number(ctx.trimestre),Number(ctx.parcial),s):null;
    const changes=()=>patch(s,skills,values);
    const refresh=()=>{
     const diff=changes(),valList=skills.map(k=>values[k.codigo]),qual=socioLocal(valList),proposed=suggestion(values,skills);
     dirty=diff.length>0||descDirty;
     q('v751qual').textContent=valList.filter(v=>codes.includes(v)).length+'/9 habilidades · Valoración cualitativa: '+(qual.qual||'Pendiente')+(qual.score==null?'':' · '+qual.score+'/36');
     if(quarter)q('v751description').textContent='Comportamiento trimestral sugerido: '+(proposed||'Pendiente');
     save.disabled=readOnly||busy||!diff.length;save.hidden=readOnly;
     inputs.forEach(el=>el.disabled=readOnly||busy);
     if(desc){desc.disabled=busy||diff.length>0;desc.readOnly=!canValidate||readOnly||diff.length>0}
     if(suggest)suggest.disabled=readOnly||busy||diff.length>0||!proposed;
     if(validate)validate.disabled=readOnly||busy||diff.length>0||!registered(s)||!desc.value.trim()||(s.validada&&!descDirty);
     if(publish)publish.disabled=readOnly||busy||dirty||!s.validada||!registered(s);
     if(recButton)recButton.disabled=busy;
     history.disabled=busy;
    };
    inputs.forEach((el,i)=>el.onchange=()=>{const k=skills[i].codigo;if(descDirty&&!confirm('Hay cambios en la descripción aún sin validar. ¿Descartarlos para editar las habilidades?')){el.value=values[k]||'';return}values[k]=el.value||null;if(desc&&descDirty){descDirty=false;desc.value=startDescription}refresh()});
    if(desc&&canValidate){desc.oninput=()=>{descDirty=desc.value.trim()!==startDescription.trim();refresh()};suggest.onclick=()=>{desc.value=suggestion(values,skills);desc.oninput()}}
    const setBusy=v=>{busy=v;filterBusy(v);q('v751student').disabled=v;q('v751next').disabled=v||!ctx.alumnos.some(x=>x.id!==s.id&&needs(x));refresh()};
    const updateRow=(r,notification)=>{
     verifyRow(r,skills);if(r.id!==s.id)throw Error('La respuesta corresponde a otro estudiante.');
     Object.assign(s,r);dirty=false;descDirty=false;busy=false;filterBusy(false);draw(s.id,notification);
    };
    async function run(fn,notification){
     if(busy||!live())return;const seq=token;setBusy(true);msg.textContent='Guardando…';
     try{const result=await fn();if(live()&&seq===token)updateRow(result,notification)}
     catch(error){if(live()&&seq===token){msg.textContent='No se confirmó la operación: '+error.message;setBusy(false)}}
    }
    save.onclick=()=>{const diff=changes();if(save.disabled||!diff.length)return;
     void run(async()=>{const r=await rpc('v751_patch',{...params(),p_student_id:s.id,p_changes:diff});verifyRow(r,skills);
      if(diff.some(x=>r.cells[x.codigo].valor!==x.valor||r.cells[x.codigo].revision!==x.revision+1))throw Error('No se confirmó cada cambio. Actualice.');
      return r;
     },quarter?'Registro trimestral guardado.':'Aportes guardados. La descripción queda pendiente de validación del tutor.');
    };
    if(validate)validate.onclick=()=>{if(validate.disabled)return;void run(async()=>{
     const r=await rpc('v751_validate',{...params(),p_student_id:s.id,p_revision:s.revision,p_legacy_revision:old.revision,p_descripcion:desc.value.trim()});
     if(r?.validada!==true||r?.legacy?.revision!==old.revision+1)throw Error('No se pudo confirmar la validación. Actualice.');return r;
    },'Descripción validada y guardada.')};
    if(publish)publish.onclick=async()=>{
     if(publish.disabled||!live())return;const seq=token;setBusy(true);msg.textContent='Comparando con el registro trimestral…';
     try{
      const current=verify(await rpc('v751_list',{...params(),p_parcial:0}),ctx.course_id,ctx.trimestre,0);if(!live()||seq!==token)return;
      const dest=current.alumnos.find(x=>x.id===s.id);if(!dest||!current.puede_editar)throw Error('Registro trimestral no disponible para edición.');
      const diff=patch(dest,skills,Object.fromEntries(skills.map(k=>[k.codigo,s.cells[k.codigo].valor])));
      if(!diff.length){msg.textContent='El registro trimestral ya coincide con este parcial.';setBusy(false);return}
      const summary=diff.map(x=>skills.find(k=>k.codigo===x.codigo).habilidad+': '+(labels[x.anterior]||'Sin valorar')+' → '+labels[x.valor]).join('\n');
      if(!confirm('¿Confirma estos cambios en el registro trimestral?\n\n'+summary+'\n\nNo se cambian las notas de otras asignaturas.')){msg.textContent='Confirmación cancelada.';setBusy(false);return}
      const result=await rpc('v751_publish',{p_course_id:ctx.course_id,p_trimestre:ctx.trimestre,p_student_id:s.id,p_revision:s.revision,p_legacy_revision:old.revision,p_changes:diff});
      if(!live()||seq!==token)return;verifyRow(result,skills);
      if(result.id!==s.id||diff.some(x=>result.cells[x.codigo].valor!==x.valor))throw Error('No se confirmó el registro trimestral. Actualice.');
      s.trimestral=result.trimestral;msg.textContent='Registro trimestral confirmado.';setBusy(false);
     }catch(error){if(live()&&seq===token){msg.textContent='No se confirmó el trimestre: '+error.message;setBusy(false)}}
    };
    history.onclick=async()=>{
     const target=q('v751histpanel');if(!target.hidden){target.hidden=true;return}
     target.hidden=false;target.textContent='Consultando historial…';
     try{
      const rows=await rpc('v751_history',{...params(),p_student_id:s.id});if(!live()||!target.isConnected)return;
      if(!Array.isArray(rows))throw Error('No se pudo consultar el historial.');
      target.innerHTML=rows.length?rows.map(h=>'<div class="v751-event"><strong>'+e(h.evento==='VALIDACION'?'Validación de descripción':skills.find(k=>k.codigo===h.codigo)?.habilidad||h.codigo)+'</strong><div>'+e(h.docente)+' · '+e(time(h.fecha))+'</div><div>'+e(h.evento==='VALORACION'?labels[h.anterior]||'Sin valorar':h.anterior||'Sin descripción')+' → '+e(h.evento==='VALORACION'?labels[h.nuevo]||h.nuevo:h.nuevo)+'</div></div>').join(''):'No hay cambios colaborativos registrados en este período. Las valoraciones anteriores permanecen conservadas.';
     }catch(error){if(target.isConnected)target.textContent=error.message}
    };
    refresh();
   }
   async function load(keep=false){
    if(busy)return;if(!guard()){[course.value,term.value,part.value]=last;return}
    dirty=false;const seq=++token,c=course.value,t=Number(term.value),p=Number(part.value),previous=keep?chosen:'';
    last=[course.value,term.value,part.value];ctx=null;content.replaceChildren();status.textContent='Consultando matrícula y valoraciones…';filterBusy(true);
    try{const data=verify(await rpc('v751_list',{p_course_id:c,p_trimestre:t,p_parcial:p}),c,t,p);if(!live()||seq!==token)return;ctx=data;draw(previous)}
    catch(error){if(live()&&seq===token)status.textContent='No se pudo abrir el registro: '+error.message}
    finally{if(live()&&seq===token)filterBusy(false)}
   }
   [course,term,part].forEach(el=>el.onchange=()=>void load(false));q('v751refresh').onclick=()=>void load(true);await load();
  }catch(error){if(live())root.textContent='No se pudo abrir Acompañamiento Integral: '+error.message}
 }
 return Object.freeze({open,canLeave,openFromGrade,verify,patch});
})();

{const release=document.querySelector('#app .v60-release');if(release)release.textContent='V75.1 · MIEE';}
