/* V73.2 - adaptación del motor cuantitativo; T1 usa exclusivamente el flujo anterior. */
const V732=(()=>{
 'use strict';
 const E=V731Engine, contexts=new Map();
 const dom=(tag,txt,parent,cls)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;if(parent)parent.append(x);return x};
 const key=(a,t)=>[profile?.id,a?.course_id,a?.asignatura,Number(t)].join('|');
 const scope=(a,t)=>({p_course_id:a.course_id,p_asignatura:a.asignatura,p_trimestre:Number(t)});
 const rpc=async(n,p)=>{const r=await sb.rpc(n,p);if(r.error)throw Error(r.error.message);return r.data};
 function mode(a,t){return Number(t)===1?{activo:false}:contexts.get(key(a,t))||{activo:false}}
 async function load(a,t){if(Number(t)===1)return {activo:false};const v=await rpc('v732_context',scope(a,t));if(!v||typeof v.activo!=='boolean')throw Error('Estado del motor no confirmado');contexts.set(key(a,t),v);return v}
 const active=(a,t)=>mode(a,t).activo===true;
 const projectOnly=(m,t)=>[2,3].includes(Number(t))&&m?.nivel==='NUMERIC'&&m?.modelo_sumativo==='SOLO_PROYECTO';
 const ps=m=>m.calendario?[1,2,3].map(n=>({parcial:n,inicio:m.calendario['p'+n+'_inicio'],fin:m.calendario['p'+n+'_fin']})):null;
 function form(a,t){
  const m=mode(a,t);if(!m.activo)return;
  const host=document.querySelector('#gradeDate')?.closest('.grade-form');if(!host)return;
  const lab=dom('label','Parcial y naturaleza',host),sl=dom('select',undefined,lab);sl.id='v732Nature';
  const info=dom('small','',lab);info.id='v732Partial';
  const date=document.querySelector('#gradeDate');
  function sync(){
   const p=E.partial(date.value,ps(m));sl.replaceChildren();
   const options=p===0?[['','Fecha por revisar']]:(p<3||projectOnly(m,t))?[['F','Formativa']]:[['','Seleccione naturaleza'],['F','Formativa'],['S','Sumativa']];
   for(const [k,v] of options){const o=dom('option',v,sl);o.value=k}
   info.textContent=p?'Parcial '+p:'Fecha fuera del calendario aprobado';sl.dataset.parcial=String(p);
  }date.addEventListener('change',sync);sync();
  const title=host.closest('.card')?.querySelector('h3');if(title)title.textContent='Aportes de evaluación · '+(m.nivel==='ELEMENTAL'?'Elemental (tres parciales)':projectOnly(m,t)?'Formativa 70 % / Proyecto 30 %':'Formativa 70 % / sumativa 30 %');
  const desc=host.closest('.card')?.querySelector('p');if(desc)desc.textContent='Seleccione la fecha real de la actividad. La naturaleza se determina por parcial. Las notas vacías permanecen pendientes.';
 }
 async function create(a,t,payload){
  const m=mode(a,t),sel=document.querySelector('#v732Nature'),p=V737.selected(a,t,m);
  V737.checkDate(a,t,m,payload.fecha);
  if(E.partial(payload.fecha,ps(m))!==p)throw Error('Fecha fuera del parcial seleccionado.');
  if(!sel||!E.kindAllowed(m.nivel,p,sel.value)||(projectOnly(m,t)&&sel.value!=='F'))throw Error('Seleccione una fecha y naturaleza válidas');
  return rpc('v732_create_item',{...scope(a,t),p_tipo:payload.tipo,p_nombre:payload.nombre,p_descripcion:payload.descripcion,p_fecha:payload.fecha,p_parcial:p,p_naturaleza:sel.value});
 }
 async function kind(a,t,item){
  if(!active(a,t))return null;
  const m=mode(a,t),r=await rpc('v731_item_list',scope(a,t)),x=r?.items?.find(x=>x.id===item.id),p=E.partial(item.fecha,ps(m));
  if(!x||!x.revision||x.fecha_confirmada!==item.fecha||Number(x.parcial)!==p||!E.kindAllowed(m.nivel,p,x.naturaleza))throw Error('Confirme clasificación del insumo antes de registrar notas.');
  if(projectOnly(m,t)&&x.naturaleza==='S')throw Error('Sumativa anterior, excluida del cálculo; solo consulta.');
  return x.naturaleza;
 }
 function effective(item,o,imp){
  try{
   const c=E.cents(o);if(c===null)return null;if(!imp)return c/100;
   const extra=E.cents(imp.nota_evaluacion_mejora);if(extra===null||extra<100)return null;
   if(c>=900||(item._v732Kind==='S'&&(c===0||c===700)))return c/100;
   const needed=c<700?'CON_REFUERZO':'DIRECTA';
   if(imp.modalidad&&imp.modalidad!==needed)return null;
   if(c<700){const ref=E.cents(imp.nota_trabajo_refuerzo);if(ref===null||ref<100)return null;}
   if(item._v732Kind==='S')return E.improvementSum(o,imp.nota_evaluacion_mejora).value;
   const val=E.improvementForm(o,imp.nota_evaluacion_mejora);
   return val===null?null:c<700?Math.max(c/100,Math.min(val,7)):c>=900?c/100:val;
  }catch{return null}
 }
 async function roster(a,t){return rpc('v732_roster',scope(a,t))}
 function breakdown(r){
  const c=r._v732Component;if(!c)return null;
  if(c.nap)return '<span class="project-metrics">NAP · '+fmtGrade(c.total)+'</span>';
  const ajuste=c.ajuste_minimo?' · Promedio bruto: '+fmtGrade(c.total_bruto)+' (mínimo final 1,00)':'';
  if(c.nivel==='ELEMENTAL')return '<span class="project-metrics"><b>P1:</b> '+fmtGrade(c.p1)+' · <b>P2:</b> '+fmtGrade(c.p2)+' · <b>P3:</b> '+fmtGrade(c.p3)+' · <b>Trimestre:</b> '+fmtGrade(c.total)+(c.equivalencia?' ('+esc(c.equivalencia)+')':'')+ajuste+'</span>';
  return '<span class="project-metrics"><b>Formativa P1–P3 · 70 %:</b> '+fmtGrade(c.formativa)+' · aporta '+fmtGrade(c.ponderado_f)+' /7 · <b>'+(c.modelo_sumativo==='SOLO_PROYECTO'?'Proyecto':'Sumativa')+' 30 %:</b> '+fmtGrade(c.sumativa)+' · aporta '+fmtGrade(c.ponderado_s)+' /3 · <b>Trimestre:</b> '+fmtGrade(c.total)+ajuste+'</span>';
 }
 async function exportMap(a,t){return new Map((await rpc('v732_item_effectives',scope(a,t))).map(x=>[x.id,x.efectiva]))}
 function headers(t,m){if(!m?.activo||m.nivel!=='ELEMENTAL')return ['T'+t+(m?.activo?' formativa P1–P3 /10':' formativa /10'),'T'+t+' aporte 70 % /7','T'+t+(projectOnly(m,t)?' proyecto /10':' sumativa /10'),'T'+t+' aporte 30 % /3','T'+t+' total /10'];return ['T'+t+' P1 /10','T'+t+' P2 /10','T'+t+' P3 /10','T'+t+' equivalencia','T'+t+' total /10']}
 function parts(c,m){if(!c)return [null,null,null,null,null];if(c.nap)return [null,null,null,null,c.total??null];if(m.nivel==='ELEMENTAL')return [c.p1??null,c.p2??null,c.p3??null,c.equivalencia??null,c.total??null];return [c.formativa??null,c.ponderado_f??null,c.sumativa??null,c.ponderado_s??null,c.total??null]}
 // V73.2 R6 — orden académico y referencia automática, sin cambiar RPC ni permisos.
 const adminNorm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
 const gradeNames=['INICIAL I','INICIAL II','PRIMERO EGB','SEGUNDO EGB','TERCERO EGB','CUARTO EGB','QUINTO EGB','SEXTO EGB','SEPTIMO EGB','OCTAVO EGB','NOVENO EGB','DECIMO EGB','PRIMERO BGU','SEGUNDO BGU','TERCERO BGU'];
 const gradeKey=v=>adminNorm(v).replace(/ BACHILLERATO$/,' BGU').replace(/^PREPARATORIA$/,'PRIMERO EGB');
 function gradeOrder(v){const i=gradeNames.indexOf(gradeKey(v));return i<0?999:i}
 const shiftOrder=v=>adminNorm(v)==='MATUTINA'?0:adminNorm(v)==='VESPERTINA'?1:2;
 const compareRows=(a,b)=>gradeOrder(a.nombre)-gradeOrder(b.nombre)||gradeKey(a.nombre).localeCompare(gradeKey(b.nombre),'es')||shiftOrder(a.jornada)-shiftOrder(b.jornada)||adminNorm(a.jornada).localeCompare(adminNorm(b.jornada),'es')||String(a.course_id).localeCompare(String(b.course_id));
 function activationReference(calendar,term){
  if(![2,3].includes(term)||calendar?.aprobado!==true||Number(calendar.trimestre)!==term||calendar.anio_lectivo!=='2026-2027'||!String(calendar.acta??'').trim())return null;
  const prefix='Activación administrativa directa · calendario T'+term+': ';
  const value=prefix+String(calendar.acta).trim();
  // La referencia completa permanece guardada en v731_calendar; no inventar actas.
  return value.length<=200?value:prefix+'referencia registrada en calendario institucional aprobado';
 }
 const blockedNotes=r=>Number(r.notas_fuera_escala)+Number(r.proyectos_fuera_escala);
 const zero=r=>Number(r.pendientes)===0&&Number(r.notas_fuera_escala)===0&&Number(r.proyectos_fuera_escala)===0&&Number(r.mejoras_existentes)===0;
 const openForChange=(r,ref)=>Boolean(ref)&&r.calendario_aprobado===true&&r.cerrado===false&&r.activo===false;
 async function openAdmin(){
  await V731.openAdmin();if(!r7Admin())return;
  const parent=document.querySelector('#v73Admin');if(!parent)return;
  const root=dom('section',undefined,null,'v731-admin v732-activation');parent.insertBefore(root,parent.children[3]||null);
  dom('h3','Activación del motor cuantitativo · V73.2 R6',root);
  dom('p','Solo T2/T3. Confirme los insumos antes de activar cada curso. T1 conserva el motor histórico. Aportes de 0 a 10; valoración final completa de 1 a 10.',root,'v73-warn');
  const form=dom('div',undefined,root,'v731-fields v732-controls'),l=dom('label','Trimestre',form),t=dom('select',undefined,l);
  for(const n of [2,3]){const o=dom('option','Trimestre '+n,t);o.value=n}
  const jLabel=dom('label','Jornada',form),j=dom('select',undefined,jLabel);
  for(const [value,title] of [['all','Todas las jornadas'],['MATUTINA','Matutina'],['VESPERTINA','Vespertina']]){const o=dom('option',title,j);o.value=value}
  const refresh=dom('button','Consultar preparación',form,'primary');refresh.type='button';
  const refInfo=dom('p','',root,'muted v732-reference');
  const totals=dom('div',undefined,root,'v732-totals');totals.setAttribute('role','status');
  const out=dom('div',undefined,root,'v732-grade-grid'),who=profile.id;
  const live=()=>root.isConnected&&r7Admin()&&profile?.id===who;
  let rows=[],cal=null,ref=null,loadedTerm=0,serial=0,busy=false,loading=false;
  function controls(){const lock=busy||loading;refresh.disabled=t.disabled=j.disabled=lock;for(const b of out.querySelectorAll('button'))b.disabled=lock}
  function current(term){return live()&&term===Number(t.value)&&loadedTerm===term&&!busy&&!loading}
  async function mutate(row,term,kind){
   if(!current(term)||!openForChange(row,ref))return;
   if(kind==='activate'&&!zero(row))return;
   if(kind==='classify'&&!(Number(row.pendientes)>0))return;
   const question=kind==='activate'
    ?'¿Autoriza la activación del nuevo cálculo en '+row.nombre+' · '+row.jornada+' · T'+term+'? Se registrará su usuario y la referencia del calendario aprobado. Los resultados de T'+term+' se recalcularán; T1 no cambia.'
    :'¿Verificó las fechas reales y naturaleza formativa de P1 de '+row.nombre+' · '+row.jornada+'? Solo se confirmarán insumos de P1 sin clasificación. No se modifican calificaciones.';
   if(!confirm(question))return;
   busy=true;controls();
   try{
    if(kind==='activate'){
     const result=await rpc('v732_enable',{p_course_id:row.course_id,p_trimestre:term,p_acta:ref});
     if(result?.activo!==true)throw Error('Activación no confirmada por el servidor');
     contexts.clear();if(live())toast('Motor activo · '+row.nombre+' · '+row.jornada);
    }else{
     const result=await rpc('v732_confirm_p1',{p_course_id:row.course_id,p_trimestre:term});
     if(!Number.isInteger(Number(result?.confirmados)))throw Error('Confirmación no recibida del servidor');
     if(live())toast(Number(result.confirmados)>0?result.confirmados+' insumos P1 confirmados':'Ningún insumo adicional confirmado. Revise fechas y clasificación.');
    }
    if(live())await run();
   }catch(e){if(live())toast(e.message,true)}
   finally{busy=false;if(live())controls()}
  }
  function render(){
   if(!live())return;
   out.replaceChildren();totals.replaceChildren();
   const term=loadedTerm,visible=rows.filter(r=>j.value==='all'||adminNorm(r.jornada)===j.value);
   const activeCount=visible.filter(r=>r.activo===true).length,readyCount=visible.filter(r=>openForChange(r,ref)&&zero(r)).length,classification=visible.reduce((s,r)=>s+Number(r.pendientes||0),0);
   for(const [value,label] of [[visible.length,'Cursos'],[activeCount,'Activos'],[readyCount,'Listos para activar'],[classification,'Insumos por clasificar']]){
    const c=dom('div',undefined,totals,'v73-period');dom('strong',String(value),c);dom('small',label,c);
   }
   if(!visible.length){dom('p','No hay cursos en la jornada seleccionada.',out,'muted');return}
   const groups=new Map();
   for(const r of [...visible].sort(compareRows)){
    const key=gradeKey(r.nombre);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);
   }
   for(const [key,group] of groups){
    const section=dom('section',undefined,out,'v732-grade');
    dom('h4',group[0].nombre,section);
    const pair=dom('div',undefined,section,'v732-shifts');
    for(const row of group){
     const locked=row.cerrado!==false,ready=openForChange(row,ref)&&zero(row);
     const box=dom('article',undefined,pair,'v73-period v732-course');
     const head=dom('div',undefined,box,'v732-course-head');
     dom('strong',row.jornada,head);
     const status=row.activo?'Motor nuevo activo':locked?'Trimestre cerrado':ready?'Listo para activar':'Motor histórico';
     dom('span',status,head,row.activo?'v732-state v732-state-on':ready?'v732-state v732-state-ready':'v732-state');
     const metrics=dom('div',undefined,box,'v732-metrics');
     for(const [label,v,warning] of [['Insumos',row.insumos,false],['Por clasificar',row.pendientes,Number(row.pendientes)>0],['Fuera de escala',blockedNotes(row),blockedNotes(row)>0],['Mejoras previas',row.mejoras_existentes,Number(row.mejoras_existentes)>0]]){
      const m=dom('div',undefined,metrics,warning?'v732-metric v732-metric-warn':'v732-metric');dom('small',label,m);dom('strong',String(v??'—'),m);
     }
     const lows=Number(row.notas_bajas||0)+Number(row.proyectos_bajos||0);
     if(lows>0)dom('small','Aportes menores a 1,00: '+lows+' (se conservan)',box,'muted');
     if(!ref||row.calendario_aprobado!==true){dom('small','Calendario pendiente de aprobación o referencia no disponible.',box,'v73-warn');continue}
     if(row.activo||locked)continue;
     if(Number(row.pendientes)>0){const b=dom('button','Confirmar P1 validado',box);b.type='button';b.onclick=()=>mutate(row,term,'classify')}
     else if(ready){const b=dom('button','Activar motor T'+term,box,'primary');b.type='button';b.onclick=()=>mutate(row,term,'activate')}
     else dom('small','Requiere revisión antes de activar.',box,'v73-warn');
    }
   }
   controls();
  }
  async function run(){
   if(!live())return;
   const token=++serial,term=Number(t.value);loading=true;loadedTerm=0;rows=[];ref=null;cal=null;
   out.replaceChildren();totals.replaceChildren();refInfo.textContent='';dom('p','Consultando cursos…',out,'muted');controls();
   try{
    const [result,cals]=await Promise.all([rpc('v732_readiness',{p_trimestre:term}),rpc('v731_calendars')]);
    if(!live()||token!==serial||term!==Number(t.value))return;
    if(!Array.isArray(result)||!Array.isArray(cals))throw Error('Respuesta incompleta del servidor');
    cal=cals.find(x=>Number(x.trimestre)===term&&x.anio_lectivo==='2026-2027');
    ref=activationReference(cal,term);loadedTerm=term;rows=result;
    refInfo.textContent=ref?'Calendario aprobado · '+String(cal.acta).trim()+' · La activación se registra automáticamente.':'Calendario pendiente de aprobación institucional. No se habilitarán cursos.';
    render();
   }catch(e){if(live()&&token===serial){out.textContent='No disponible: '+e.message;refInfo.textContent='No se pudo verificar el calendario o los cursos.'}}
   finally{if(token===serial){loading=false;if(live())controls()}}
  }
  t.onchange=run;j.onchange=()=>{if(!busy&&!loading&&loadedTerm===Number(t.value))render()};refresh.onclick=run;void run();
 }
 return Object.freeze({mode,load,active,projectOnly,form,create,kind,effective,roster,breakdown,exportMap,headers,parts,openAdmin});
})();
