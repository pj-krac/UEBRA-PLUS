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
 const ps=m=>m.calendario?[1,2,3].map(n=>({parcial:n,inicio:m.calendario['p'+n+'_inicio'],fin:m.calendario['p'+n+'_fin']})):null;
 function form(a,t){
  const m=mode(a,t);if(!m.activo)return;
  const host=document.querySelector('#gradeDate')?.closest('.grade-form');if(!host)return;
  const lab=dom('label','Parcial y naturaleza',host),sl=dom('select',undefined,lab);sl.id='v732Nature';
  const info=dom('small','',lab);info.id='v732Partial';
  const date=document.querySelector('#gradeDate');
  function sync(){
   const p=E.partial(date.value,ps(m));sl.replaceChildren();
   const options=p===0?[['','Fecha por revisar']]:p<3?[['F','Formativa']]:m.nivel==='ELEMENTAL'?[['','Seleccione naturaleza'],['F','Formativa'],['S','Sumativa']]:[['S','Sumativa']];
   for(const [k,v] of options){const o=dom('option',v,sl);o.value=k}
   info.textContent=p?'Parcial '+p:'Fecha fuera del calendario aprobado';sl.dataset.parcial=String(p);
  }date.addEventListener('change',sync);sync();
  const title=host.closest('.card')?.querySelector('h3');if(title)title.textContent='Aportes de evaluación · '+(m.nivel==='ELEMENTAL'?'Elemental (tres parciales)':'Formativa 70 % / sumativa 30 %');
  const desc=host.closest('.card')?.querySelector('p');if(desc)desc.textContent='Seleccione la fecha real de la actividad. La naturaleza se determina por parcial. Las notas vacías permanecen pendientes.';
 }
 async function create(a,t,payload){
  const m=mode(a,t),sel=document.querySelector('#v732Nature'),p=E.partial(payload.fecha,ps(m));
  if(!sel||!E.kindAllowed(m.nivel,p,sel.value))throw Error('Seleccione una fecha y naturaleza válidas');
  return rpc('v732_create_item',{...scope(a,t),p_tipo:payload.tipo,p_nombre:payload.nombre,p_descripcion:payload.descripcion,p_fecha:payload.fecha,p_parcial:p,p_naturaleza:sel.value});
 }
 async function kind(a,t,item){
  if(!active(a,t))return null;
  const m=mode(a,t),r=await rpc('v731_item_list',scope(a,t)),x=r?.items?.find(x=>x.id===item.id),p=E.partial(item.fecha,ps(m));
  if(!x||!x.revision||x.fecha_confirmada!==item.fecha||Number(x.parcial)!==p||!E.kindAllowed(m.nivel,p,x.naturaleza))throw Error('Confirme clasificación del insumo antes de registrar notas.');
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
  return '<span class="project-metrics"><b>Formativa 70 %:</b> '+fmtGrade(c.formativa)+' · aporta '+fmtGrade(c.ponderado_f)+' /7 · <b>Sumativa 30 %:</b> '+fmtGrade(c.sumativa)+' · aporta '+fmtGrade(c.ponderado_s)+' /3 · <b>Trimestre:</b> '+fmtGrade(c.total)+ajuste+'</span>';
 }
 async function exportMap(a,t){return new Map((await rpc('v732_item_effectives',scope(a,t))).map(x=>[x.id,x.efectiva]))}
 function headers(t,m){if(!m?.activo||m.nivel!=='ELEMENTAL')return ['T'+t+' formativa /10','T'+t+' aporte 70 % /7','T'+t+' sumativa /10','T'+t+' aporte 30 % /3','T'+t+' total /10'];return ['T'+t+' P1 /10','T'+t+' P2 /10','T'+t+' P3 /10','T'+t+' equivalencia','T'+t+' total /10']}
 function parts(c,m){if(!c)return [null,null,null,null,null];if(c.nap)return [null,null,null,null,c.total??null];if(m.nivel==='ELEMENTAL')return [c.p1??null,c.p2??null,c.p3??null,c.equivalencia??null,c.total??null];return [c.formativa??null,c.ponderado_f??null,c.sumativa??null,c.ponderado_s??null,c.total??null]}
 async function openAdmin(){
  await V731.openAdmin();if(!r7Admin())return;
  const parent=document.querySelector('#v73Admin');if(!parent)return;
  const root=dom('section',undefined,null,'v731-admin');parent.insertBefore(root,parent.children[3]||null);
  dom('h3','Activación del motor cuantitativo V73.2 R3',root);
  dom('p','Solo T2/T3. Primero apruebe calendario y confirme insumos. Active por curso tras validación de pruebas y acta institucional. T1 queda fuera de esta configuración. Aportes 0–10; valoración final completa 1–10.',root,'v73-warn');
  const form=dom('div',undefined,root,'v731-fields'),l=dom('label','Trimestre',form),t=dom('select',undefined,l);
  for(const n of [2,3]){const o=dom('option','Trimestre '+n,t);o.value=n}
  const aLabel=dom('label','Referencia del acta de activación',form),act=dom('input',undefined,aLabel);act.type='text';act.maxLength=200;
  const refresh=dom('button','Consultar preparación',form,'primary');refresh.type='button';
  const out=dom('div',undefined,root),who=profile.id;const live=()=>root.isConnected&&r7Admin()&&profile.id===who;
  async function run(){
   if(!live())return;refresh.disabled=true;out.textContent='Consultando cursos…';
   try{
    const term=Number(t.value),rows=await rpc('v732_readiness',{p_trimestre:term});if(!live()||term!==Number(t.value))return;
    out.replaceChildren();const grid=dom('div',undefined,out,'v731-fields');
    for(const row of rows){const box=dom('div',undefined,grid,'v73-period');dom('strong',row.nombre+' · '+row.jornada,box);
     dom('p',row.activo?'Motor nuevo activo':row.cerrado?'Trimestre cerrado':'Motor histórico',box,row.activo?'v73-good':'muted');
     dom('small','Insumos: '+row.insumos+' · por clasificar: '+row.pendientes+' · notas fuera de escala: '+(Number(row.notas_fuera_escala)+Number(row.proyectos_fuera_escala))+' · mejoras previas: '+row.mejoras_existentes,box);
     dom('small','Aportes registrados menores a 1,00: '+(Number(row.notas_bajas||0)+Number(row.proyectos_bajos||0))+' (se conservan y computan)',box,'muted');
     if(!row.calendario_aprobado){dom('small','Calendario pendiente de aprobación',box,'v73-warn');continue}
     if(row.cerrado)continue;
     if(row.pendientes>0){const b=dom('button','Confirmar P1 validado',box);b.type='button';b.onclick=async()=>{if(!live()||term!==Number(t.value)||!confirm('¿Verificó las fechas reales de P1 de este curso? Solo se confirmarán insumos de P1 sin clasificación. No se modifican calificaciones.'))return;b.disabled=true;try{const r=await rpc('v732_confirm_p1',{p_course_id:row.course_id,p_trimestre:term});toast(r.confirmados+' insumos P1 confirmados');await run()}catch(e){toast(e.message,true)}finally{if(b.isConnected)b.disabled=false}}}
     if(!row.activo&&!row.pendientes&&!row.notas_fuera_escala&&!row.proyectos_fuera_escala&&!row.mejoras_existentes){const b=dom('button','Activar motor T'+term,box,'primary');b.type='button';b.onclick=async()=>{if(!live()||term!==Number(t.value))return;if(!act.value.trim()){toast('Indique referencia del acta de activación',true);return}if(!confirm('¿Confirma la activación del nuevo cálculo en '+row.nombre+' '+row.jornada+' T'+term+'? Los resultados del trimestre se recalcularán; T1 no cambia.'))return;b.disabled=true;try{await rpc('v732_enable',{p_course_id:row.course_id,p_trimestre:term,p_acta:act.value.trim()});contexts.clear();toast('Motor activo para curso y trimestre');await run()}catch(e){toast(e.message,true)}finally{if(b.isConnected)b.disabled=false}}}
    }
   }catch(e){if(live())out.textContent='No disponible: '+e.message}finally{if(live())refresh.disabled=false}
  }
  t.onchange=run;refresh.onclick=run;void run();
 }
 return Object.freeze({mode,load,active,form,create,kind,effective,roster,breakdown,exportMap,headers,parts,openAdmin});
})();
