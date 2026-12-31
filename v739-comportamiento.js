/* UEBRA+ R9 · Comportamiento por parcial. Sin modificar los registros trimestrales. */
const V739=(()=>{
 'use strict';
 const YEAR='2026-2027',codes=['S','F','O','N'];
 const skills=['Pensamiento ético','Empatía','Relaciones interpersonales','Manejo de conflictos'];
 const choices=[['S','Siempre'],['F','Frecuentemente'],['O','Ocasionalmente'],['N','Nunca']];
 const valid=v=>Array.isArray(v)&&v.length===4&&v.every(x=>codes.includes(x));
 const suggestion=v=>valid(v)?behaviorLocal(v):'';
 const escape=x=>esc(String(x??''));
 const rpc=async(n,p={})=>{let r=await sb.rpc(n,p);if(r.error)throw Error(r.error.message);return r.data};
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):'';
 function verify(data,c,t,p){
  if(!data||data.anio_lectivo!==YEAR||data.course_id!==c||Number(data.trimestre)!==t||Number(data.parcial)!==p||typeof data.puede_editar!=='boolean'||!Array.isArray(data.alumnos)||new Set(data.alumnos.map(s=>s.id)).size!==data.alumnos.length
  ||data.alumnos.some(s=>!s.id||!Number.isInteger(s.revision)||s.revision<0||(s.revision>0&&(!valid(s.valores)||typeof s.descripcion!=='string'||!s.descripcion.trim()||!s.validado_en))))throw Error('Respuesta de comportamiento no válida. Vuelva a consultar.');
  return data;
 }
 let pending=()=>false,saving=()=>false;
 function canLeave(){if(saving()){window.alert('Espere a que termine el guardado.');return false}return !pending()||window.confirm('Hay cambios sin guardar. ¿Salir y descartarlos?')}
 const css=`
 .v739 .r9-help{color:#526b80;line-height:1.55;margin:0 0 16px;font-size:.9rem}
 .v739 .r9-grid{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px}
 .v739 label{display:block;font-weight:600;margin:0;min-width:0}
 .v739 input,.v739 select,.v739 textarea{width:100%;margin-top:5px;min-height:44px;box-sizing:border-box}
 .v739 textarea{min-height:76px;resize:vertical;font:inherit}
 .v739 .r9-student{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end}
 .v739 .r9-skills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:14px 0}
 .v739 .r9-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:14px}
 .v739 .r9-actions button{min-height:46px}
 .v739 .r9-status{padding:10px 12px;border-radius:9px;background:#eef4f8;color:#183c5a;margin:12px 0}
 .v739 .r9-editor{border:1px solid #d4dfe6;border-radius:12px;padding:16px;margin-top:14px}
 .v739 .r9-editor label{margin-top:9px}
 .v739 [hidden]{display:none!important}
 @media(max-width:680px){.v739 .r9-grid,.v739 .r9-student,.v739 .r9-skills{grid-template-columns:1fr}.v739 .r9-editor{padding:12px}.v739 .r9-actions button{width:100%}}
 `;
 async function open(){
  const host=document.querySelector('#behaviorPartialBody');if(!host)return;
  const owner=profile?.id,root=document.createElement('div');root.className='card v739';host.replaceChildren(root);
  pending=()=>false;saving=()=>false;
  const live=()=>root.isConnected&&profile?.id===owner&&profile?.activo===true;
  if(!live()){root.textContent='Sesión no disponible.';return}
  root.textContent='Cargando cursos autorizados…';
  try{
   const response=await rpc('v739_courses');if(!live())return;
   if(!Array.isArray(response))throw Error('No se pudieron verificar los cursos.');
   const courses=[...response].sort(V738.compare);
   if(!courses.length){root.textContent='Comportamiento por parcial: disponible para tutores de cursos de Segundo EGB a Tercero BGU y administración.';return}
   root.innerHTML='<style>'+css+'</style><h2>Comportamiento por parcial</h2><p class="r9-help">Registro cualitativo del tutor. Seleccione la frecuencia de las cuatro habilidades; el sistema propone una descripción que puede revisar antes de validar. Este registro no modifica las calificaciones de las asignaturas.</p><div class="r9-grid"><label>Grado y jornada<select id="r9course">'+courses.map(c=>'<option value="'+escape(c.id)+'">'+escape(c.nombre)+' · '+escape(c.jornada)+'</option>').join('')+'</select></label><label>Trimestre<select id="r9term"><option value="2">Segundo</option><option value="3">Tercero</option></select></label><label>Parcial<select id="r9part"><option value="1">Parcial 1</option><option value="2">Parcial 2</option><option value="3">Parcial 3</option></select></label></div><div id="r9status" class="r9-status" role="status"></div><div id="r9content"></div>';
   const q=id=>root.querySelector('#'+id),course=q('r9course'),term=q('r9term'),part=q('r9part'),status=q('r9status'),content=q('r9content');
   term.value=Number(V73Transition.currentTerm(ecuadorDate()))===3?'3':'2';
   let context=null,token=0,dirty=false,busy=false,chosen='',last=[course.value,term.value,part.value],initialized=false;
   pending=()=>live()&&dirty;saving=()=>live()&&busy;
   const filtersDisabled=v=>{for(const el of [course,term,part])el.disabled=v};
   const guard=()=>!dirty||window.confirm('Hay cambios sin guardar. ¿Descartarlos?');
   function draw(selected=''){
    if(!context)return;
    const rows=context.alumnos,n=rows.filter(s=>s.revision>0).length;
    const reason=context.inicio?(context.bloqueado?'Trimestre cerrado · solo consulta':!context.puede_editar?'Parcial aún no iniciado · solo consulta':'Seleccione al estudiante y valide su descripción.'):'Calendario pendiente de aprobación.';
    status.textContent=(context.inicio?date(context.inicio)+' – '+date(context.fin)+' · ':'')+n+' de '+rows.length+' estudiantes validados. '+reason;
    if(!rows.length){content.textContent='No hay estudiantes con matrícula vigente.';return}
    chosen=rows.some(s=>s.id===selected)?selected:(rows.find(s=>s.revision===0)||rows[0]).id;
    content.innerHTML='<div class="r9-student"><label>Estudiante<select id="r9student">'+rows.map(s=>'<option value="'+escape(s.id)+'">'+escape(s.nombre)+(s.revision?' · Validado':' · Pendiente')+'</option>').join('')+'</select></label><button type="button" id="r9next">Siguiente pendiente</button></div><div id="r9editor"></div>';
    const student=q('r9student');student.value=chosen;
    q('r9next').disabled=!rows.some(s=>s.id!==chosen&&!s.revision);
    student.onchange=()=>{if(!guard()){student.value=chosen;return}chosen=student.value;dirty=false;draw(chosen)};
    q('r9next').onclick=()=>{if(!guard())return;const next=rows.find(s=>s.id!==chosen&&!s.revision);if(next){dirty=false;draw(next.id)}};
    editor(rows.find(s=>s.id===chosen));
   }
   function editor(s){
    const readOnly=!context.puede_editar;
    let values=valid(s.valores)?[...s.valores]:['','','',''];
    let desc=s.descripcion||'',rec=s.recomendacion||'',lastSuggestion=suggestion(values);
    const editor=q('r9editor');
    editor.innerHTML='<div class="r9-editor"><strong>'+escape(s.revision?'Valoración validada':'Valoración pendiente')+'</strong><div class="r9-skills">'+skills.map((skill,i)=>'<label>'+escape(skill)+'<select data-skill="'+i+'"><option value="">Seleccione…</option>'+choices.map(([v,n])=>'<option value="'+v+'">'+escape(n)+'</option>').join('')+'</select></label>').join('')+'</div><label>Descripción comportamental<textarea id="r9desc" maxlength="500" placeholder="Complete las cuatro habilidades para sugerir una descripción"></textarea></label><label>Recomendación anterior (R9) · solo consulta<textarea id="r9rec" maxlength="500" readonly></textarea></label><div class="r9-actions"><button id="r9save" class="primary" type="button">Validar y guardar</button><span id="r9msg" role="status"></span></div></div>';
    const inputs=[...editor.querySelectorAll('[data-skill]')],description=q('r9desc'),recommendation=q('r9rec'),save=q('r9save'),msg=q('r9msg');
    description.value=desc;recommendation.value=rec;recommendation.closest("label").hidden=!rec;inputs.forEach((el,i)=>el.value=values[i]);
    const recButton=V740.mountTutor(editor,context.course_id,Number(context.trimestre),Number(context.parcial),s);
    const refresh=()=>{save.disabled=readOnly||busy||!dirty||!valid(values)||!description.value.trim();save.hidden=readOnly;for(const el of [...inputs,description])el.disabled=readOnly||busy;recommendation.disabled=true;recButton.disabled=busy};
    inputs.forEach((el,i)=>el.onchange=()=>{values[i]=el.value;const newSuggestion=suggestion(values);if(!description.value.trim()||description.value===lastSuggestion)description.value=newSuggestion||'';lastSuggestion=newSuggestion;dirty=true;refresh()});
    description.oninput=()=>{dirty=true;refresh()};
    save.onclick=async()=>{
     if(save.disabled||!live())return;
     busy=true;filtersDisabled(true);q('r9student').disabled=q('r9next').disabled=true;refresh();msg.textContent='Guardando…';
     const selected=s.id,version=token;
     try{
      const result=await rpc('v739_save',{p_course_id:context.course_id,p_trimestre:Number(context.trimestre),p_parcial:Number(context.parcial),p_student_id:selected,p_valores:values,p_descripcion:description.value.trim(),p_recomendacion:rec,p_revision:s.revision});
      if(!live()||version!==token)return;
      if(result?.id!==selected||!valid(result.valores)||result.revision!==s.revision+1||!result.validado_en)throw Error('No se pudo confirmar el guardado; recargue antes de reintentar.');
      Object.assign(s,result);dirty=false;busy=false;draw(selected);q('r9msg').textContent='Guardado y validado.';
     }catch(e){if(live()&&version===token)msg.textContent=e.message}
     finally{if(live()&&version===token){busy=false;filtersDisabled(false);q('r9student').disabled=false;q('r9next').disabled=!context.alumnos.some(x=>x.id!==selected&&!x.revision);refresh()}}
    };
    refresh();
   }
   async function load(){
    if(busy)return;
    if(!guard()){[course.value,term.value,part.value]=last;return}
    dirty=false;const version=++token,c=course.value,t=Number(term.value),p=Number(part.value);last=[c,String(t),String(p)];
    content.replaceChildren();status.textContent='Consultando estudiantes…';filtersDisabled(true);
    try{
     const result=verify(await rpc('v739_list',{p_course_id:c,p_trimestre:t,p_parcial:p}),c,t,p);
     if(!live()||token!==version)return;
     if(!initialized){
      initialized=true;const today=ecuadorDate();
      if(result.fin&&today>result.fin){ // current calendar can be resolved without guessing dates
       const checks=[2,3];for(const candidate of checks){
        const other=verify(await rpc('v739_list',{p_course_id:c,p_trimestre:t,p_parcial:candidate}),c,t,candidate);
        if(!live()||token!==version)return;
        if(other.inicio&&other.inicio<=today&&today<=other.fin){part.value=String(candidate);last=[c,String(t),String(candidate)];context=other;draw();return}
       }
      }
     }
     context=result;draw();
    }catch(e){if(live()&&token===version){status.textContent=e.message;content.textContent='No se cargaron registros.'}}
    finally{if(live()&&token===version)filtersDisabled(false)}
   }
   course.onchange=term.onchange=part.onchange=load;await load();
  }catch(e){if(live())root.textContent='No se pudo abrir Comportamiento: '+e.message}
 }
 return Object.freeze({open,canLeave,verify,valid,suggestion});
})();
