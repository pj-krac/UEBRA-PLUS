/* R10 · Recomendaciones opcionales por asignatura, revisión del tutor y texto validado para informes. */
const V740=(()=>{
 'use strict';
 const YEAR='2026-2027';
 const el=(tag,parent,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;if(parent)parent.append(x);return x};
 const button=(parent,text,fn,cls)=>{const b=el('button',parent,text,cls);b.type='button';b.onclick=fn;return b};
 const option=(sel,value,label)=>{const o=el('option',sel,label);o.value=value;return o};
 const rpc=async(n,p)=>{const r=await sb.rpc(n,p);if(r.error)throw Error(r.error.message);return r.data};
 const scope=(c,t,p)=>({p_course_id:c,p_trimestre:Number(t),p_parcial:Number(p)});
 const validText=x=>typeof x==='string'&&x.length<=500;
 const validRevision=x=>Number.isInteger(x)&&x>=0;
 function verify(data,c,t,p){
  if(!data||data.anio_lectivo!==YEAR||data.course_id!==c||Number(data.trimestre)!==Number(t)||Number(data.parcial)!==Number(p))throw Error('La respuesta no coincide con el período seleccionado.');
  return data;
 }
 function reportMap(data,c,t,p){
  verify(data,c,t,p);
  if(!Array.isArray(data.alumnos)||new Set(data.alumnos.map(x=>x.id)).size!==data.alumnos.length||data.alumnos.some(x=>!x.id||!validRevision(x.revision)||typeof x.revisar!=='boolean'||typeof x.hay_aportes!=='boolean'||(x.revision>0&&!x.revisar&&!validText(x.texto))))throw Error('Recomendaciones no verificadas.');
  return new Map(data.alumnos.map(r=>[r.id,r]));
 }
 function resolve(row,legacy=''){
  if(row?.revision>0){
   if(row.revisar)return 'Pendiente de revisión por el tutor.';
   return row.texto||'Sin recomendaciones adicionales.';
  }
  if(row?.hay_aportes)return 'Pendiente de validación por el tutor.';
  return legacy||null;
 }
 const templates=[
  'Reforzar los aprendizajes mediante actividades breves y frecuentes.',
  'Organizar un horario de estudio y revisar las actividades pendientes.',
  'Practicar los contenidos trabajados en clase con ejemplos cotidianos.',
  'Fortalecer la comprensión de instrucciones y la revisión del trabajo.',
  'Participar activamente y solicitar orientación cuando sea necesario.',
  'Continuar fortaleciendo los logros y hábitos de aprendizaje.'
 ];
 const subjectTemplates=s=>{
  s=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  if(s.includes('MATEMAT'))return ['Practicar la resolución de problemas y explicar el procedimiento utilizado.','Reforzar las operaciones y la verificación de resultados.'];
  if(s.includes('LENGUA')||s.includes('LITERATURA'))return ['Fortalecer la comprensión lectora con lecturas breves y preguntas de reflexión.','Practicar la escritura y revisar la coherencia de los textos.'];
  if(s.includes('INGLES'))return ['Practicar el vocabulario y la comprensión oral con actividades breves.'];
  if(s.includes('CIENCIAS')||s.includes('BIOLOG')||s.includes('FISICA')||s.includes('QUIMICA'))return ['Relacionar los conceptos con experiencias y ejemplos del entorno.'];
  return [];
 };
 function editor(parent,text,subject){
  const preset=el('label',parent,'Frases de apoyo (opcional)');const sel=el('select',preset);option(sel,'','Seleccionar una sugerencia…');
  [...subjectTemplates(subject),...templates].forEach(x=>option(sel,x,x));
  const label=el('label',parent,'Recomendación');const area=el('textarea',label);area.maxLength=500;area.rows=4;area.value=text||'';area.placeholder='Acción concreta para fortalecer el aprendizaje, si corresponde.';
  const counter=el('small',label,'','muted');
  const update=()=>counter.textContent=area.value.length+'/500 caracteres';
  area.addEventListener('input',update);update();
  sel.onchange=()=>{if(sel.value&&(!area.value.trim()||confirm('¿Reemplazar el texto por la sugerencia seleccionada?'))){area.value=sel.value;area.dispatchEvent(new Event('input'))}sel.value=''};
  return {area,sel};
 }
 function modal(title,subtitle,stillLive){
  if(document.querySelector('dialog.v740-dialog'))return null;
  const owner=profile?.id,dialog=el('dialog',document.body,undefined,'v740-dialog'),head=el('div',dialog,undefined,'v740-dialog-head');
  const h=el('div',head);el('h2',h,title);el('p',h,subtitle,'muted');
  const close=button(head,'Cerrar',()=>tryClose(),'v740-close');
  const body=el('div',dialog,undefined,'v740-dialog-body');
  let busy=false,dirty=false,closed=false;
  const live=()=>!closed&&dialog.isConnected&&profile?.id===owner&&stillLive();
  function tryClose(){if(busy)return;if(dirty&&live()&&!confirm('¿Descartar cambios sin guardar?'))return;dialog.close()}
  dialog.addEventListener('cancel',e=>{e.preventDefault();tryClose()});
  dialog.addEventListener('close',()=>{closed=true;dialog.remove()});
  const setBusy=v=>{busy=v;close.disabled=v};
  dialog.showModal();
  return {body,live,setBusy,setDirty:v=>dirty=v,guard:()=>!dirty||confirm('¿Descartar cambios sin guardar?'),close:tryClose};
 }
 async function openTeacher(a,t,p,anchor){
  const owner=profile?.id,dlg=modal('Recomendaciones de la asignatura',gradeSubjectLabel(a.asignatura)+' · '+a.grado+' · '+a.jornada+' · T'+t+' / P'+p,()=>anchor.isConnected&&profile?.id===owner&&gradeAssignment===a&&gradeTrimester===t&&V737.selected(a,t,V732.mode(a,t))===p);
  if(!dlg)return;
  const req={...scope(a.course_id,t,p),p_asignatura:a.asignatura};
  const body=dlg.body;body.textContent='Consultando matrícula vigente…';
  try{
   const data=verify(await rpc('v740_teacher_list',req),a.course_id,t,p);if(!dlg.live())return;
   if(typeof data.puede_editar!=='boolean'||!Array.isArray(data.alumnos)||new Set(data.alumnos.map(x=>x.id)).size!==data.alumnos.length||data.alumnos.some(x=>!x.id||!validRevision(x.revision)||!validText(x.texto)))throw Error('Nómina de recomendaciones incompleta.');
   body.replaceChildren();el('p',body,'Es opcional. El tutor revisará estos aportes antes de emitir el informe. Evita incluir información confidencial o diagnósticos.','muted');
   const status=el('p',body,'','v740-status'),label=el('label',body,'Estudiante'),sel=el('select',label),panel=el('div',body);
   if(!data.alumnos.length){status.textContent='No hay matrícula vigente.';return}
   let chosen=data.alumnos[0].id;
   function draw(){
    sel.replaceChildren();for(const s of data.alumnos)option(sel,s.id,s.nombre+(s.texto?' · Registrada':''));sel.value=chosen;
    status.textContent=data.alumnos.filter(s=>s.texto).length+' recomendaciones registradas'+(data.puede_editar?'':' · Solo consulta');
    panel.replaceChildren();
    const s=data.alumnos.find(x=>x.id===chosen),{area,sel:preset}=editor(panel,s.texto,a.asignatura);
    let dirty=false,busy=false;
    const actions=el('div',panel,undefined,'v740-actions'),save=button(actions,'Guardar recomendación',()=>submit(false),'primary'),withdraw=button(actions,'Retirar aporte',()=>submit(true)),msg=el('p',panel,'','muted');msg.setAttribute('role','status');
    const refresh=()=>{area.disabled=preset.disabled=!data.puede_editar||busy;save.disabled=!data.puede_editar||busy||!dirty||!area.value.trim();withdraw.hidden=!s.texto;withdraw.disabled=!data.puede_editar||busy;sel.disabled=busy};
    area.oninput=()=>{dirty=area.value.trim()!==s.texto;dlg.setDirty(dirty);refresh()};
    async function submit(remove){
     if(!dlg.live()||busy||!data.puede_editar||(remove&&!s.texto)||(!remove&&!area.value.trim()))return;
     if(remove&&!confirm('¿Retirar este aporte? Se conservará su historial.'))return;
     const txt=remove?'':area.value.trim();busy=true;dlg.setBusy(true);refresh();msg.textContent='Guardando…';
     try{
      const r=await rpc('v740_teacher_save',{...req,p_student_id:s.id,p_texto:txt,p_revision:s.revision});
      if(!dlg.live())return;if(r?.id!==s.id||r.revision!==s.revision+1||r.texto!==txt)throw Error('Guardado no confirmado. Cierre y consulte nuevamente.');
      Object.assign(s,r);dlg.setDirty(false);draw();const notification=el('p',panel,'Guardado.','v740-status');notification.setAttribute('role','status');
     }catch(e){if(dlg.live())msg.textContent=e.message}
     finally{busy=false;dlg.setBusy(false);if(dlg.live())refresh()}
    }
    refresh();
   }
   sel.onchange=()=>{if(!dlg.guard()){sel.value=chosen;return}chosen=sel.value;dlg.setDirty(false);draw()};draw();
  }catch(e){if(dlg.live())body.textContent='No se pudo abrir: '+e.message}
 }
 async function openTutor(c,t,p,s,anchor){
  const owner=profile?.id,dlg=modal('Recomendaciones · tutoría',s.nombre+' · Trimestre '+t,()=>anchor.isConnected&&profile?.id===owner);
  if(!dlg)return;
  const body=dlg.body,label=el('label',body,'Informe a validar'),period=el('select',label);option(period,p,'Parcial '+p+(p===3?' (seguimiento)':''));option(period,0,'Trimestre completo (informe)');period.value=String(p===3?0:p);
  const panel=el('div',body);let current=Number(period.value),token=0;
  async function load(){
   const pn=Number(period.value),seq=++token;current=pn;period.disabled=true;panel.textContent='Consultando aportes docentes…';
   const req={...scope(c,t,pn),p_student_id:s.id};
   try{
    const data=verify(await rpc('v740_tutor_get',req),c,t,pn);if(!dlg.live()||seq!==token)return;
    if(data.student_id!==s.id||!Array.isArray(data.aportes)||typeof data.puede_editar!=='boolean'||!/^[a-f0-9]{32}$/.test(data.firma)||data.aportes.some(x=>!x.asignatura||!validText(x.texto)||![1,2,3].includes(Number(x.parcial)))||(data.final&&(!validText(data.final.texto)||!validRevision(data.final.revision)||typeof data.final.revisar!=='boolean')))throw Error('Aportes no verificados.');
    panel.replaceChildren();el('h3',panel,'Aportes docentes');
    if(!data.aportes.length)el('p',panel,'Todavía no hay aportes para esta selección.','muted');
    const aporteButtons=[];for(const a of data.aportes){const row=el('div',panel,undefined,'v740-aporte');el('strong',row,(pn===0?'P'+a.parcial+' · ':'')+gradeSubjectLabel(a.asignatura)+(a.docente?' · '+a.docente:''));el('p',row,a.texto);if(data.puede_editar)aporteButtons.push([button(row,'Incorporar al texto',()=>{},'v740-incorporar'),a.texto])}
    const f=data.final,status=el('p',panel,f?.revisar?'Hay aportes nuevos o modificados. Revise y vuelva a validar.':f?.revision?'Recomendación validada.':'Sin validación R10.','v740-status');
    if(!data.puede_editar)el('p',panel,'Período no habilitado para cambios.','muted');
    if(!f&&data.anterior_r9){const old=el('div',panel,undefined,'v740-aporte');el('strong',old,'Recomendación anterior (R9)');el('p',old,data.anterior_r9)}
    el('h3',panel,'Recomendación general para el informe');
    const {area,sel:preset}=editor(panel,f?.texto||(!f?data.anterior_r9:'')||'','');
    let busy=false;
    const actions=el('div',panel,undefined,'v740-actions'),save=button(actions,'Validar y guardar',()=>submit(false),'primary'),remove=button(actions,'Retirar recomendación',()=>submit(true));
    const msg=el('p',panel,'','muted');msg.setAttribute('role','status');
    const refresh=()=>{area.disabled=preset.disabled=!data.puede_editar||busy;save.disabled=!data.puede_editar||busy||!area.value.trim()||(!!f&&!f.revisar&&area.value.trim()===f.texto);remove.hidden=!f?.texto;remove.disabled=!data.puede_editar||busy;period.disabled=busy};
    for(const [b,txt] of aporteButtons)b.onclick=()=>{if(busy)return;const next=[area.value.trim(),txt].filter(Boolean).join(' ');if(next.length>500){msg.textContent='El texto excedería 500 caracteres. Sintetice las recomendaciones.';return}area.value=next;area.dispatchEvent(new Event('input'));area.focus()};
    area.oninput=()=>{dlg.setDirty(area.value.trim()!==(f?.texto||(!f?data.anterior_r9:'')||''));refresh()};
    async function submit(removeIt){
     if(!dlg.live()||busy||!data.puede_editar||(!removeIt&&!area.value.trim()))return;
     if(removeIt&&!confirm('¿Retirar el texto del informe? El historial se conserva.'))return;
     const txt=removeIt?'':area.value.trim();busy=true;dlg.setBusy(true);refresh();msg.textContent='Validando…';
     try{
      const r=await rpc('v740_tutor_save',{...req,p_texto:txt,p_revision:f?.revision||0,p_firma:data.firma});if(!dlg.live()||seq!==token)return;
      if(r?.student_id!==s.id||r.revision!==(f?.revision||0)+1||r.texto!==txt)throw Error('Validación no confirmada; consulte nuevamente.');
      dlg.setDirty(false);busy=false;dlg.setBusy(false);await load();
     }catch(e){if(dlg.live())msg.textContent=e.message}
     finally{busy=false;dlg.setBusy(false);if(dlg.live()&&seq===token)refresh()}
    }
    refresh();
   }catch(e){if(dlg.live()&&seq===token)panel.textContent='No se pudo consultar: '+e.message}
   finally{if(dlg.live()&&seq===token)period.disabled=false}
  }
  period.onchange=()=>{if(!dlg.guard()){period.value=String(current);return}dlg.setDirty(false);void load()};await load();
 }
 function mountTeacher(head,a,t,p,m){
  if(!m?.activo||![1,2,3].includes(p))return;
  const bar=el('div',head,undefined,'v740-tools');const b=button(bar,'Recomendaciones de la asignatura',()=>openTeacher(a,t,p,b));b.classList.add('v740-open');
 }
 function mountTutor(parent,c,t,p,s){
  const bar=el('div',parent,undefined,'v740-tools');const b=button(bar,'Revisar aportes y validar recomendación',()=>openTutor(c,t,p,s,b),'primary');return b;
 }
 return Object.freeze({mountTeacher,mountTutor,reportMap,resolve,verify});
})();
