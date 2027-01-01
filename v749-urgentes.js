/* V75.2 · Aviso de solicitudes nuevas y vencimientos ajustados por recesos. Solo consultas. */
(function(global){
 'use strict';
 const INTERVAL=30000, REMINDER=5*60*1000;
 const norm=v=>String(v??'').trim().toLowerCase();
 const key=(course,subject)=>String(course??'')+'|'+norm(subject);
 const deadlines=typeof module==='object'&&module.exports?require('./v750-plazos.js'):global.V750;
 const alertKey=r=>String(r.id)+'|'+r.estado+'|'+(r.v750?.estado||'')+'|'+(r.v750?.limite||'');
 const priority=r=>r.estado==='RECIBIDA'?0:r.v750?.estado==='VENCIDA'?1:r.v750?.estado==='HOY'?2:3;
 // Los resultados ya están sujetos a la autorización de v742_list. La asignación
 // activa impide presentar como urgentes las solicitudes ajenas de un administrador.
 function pendingForTeacher(schedules,requests){
  const assigned=new Set(schedules.map(s=>key(s.course_id,s.asignatura)));
  const unique=new Map();
  for(const r of requests){
   if(!r?.id||(r.estado!=='RECIBIDA'&&!deadlines.deadlineAlert(r))||![2,3].includes(Number(r.trimestre))||
      !assigned.has(key(r.course_id,r.asignatura)))continue;
   unique.set(String(r.id),r);
  }
  return [...unique.values()].sort((a,b)=>priority(a)-priority(b)||String(a.v750?.limite||a.recibido||a.creado_en||'').localeCompare(String(b.v750?.limite||b.recibido||b.creado_en||''))||String(a.id).localeCompare(String(b.id)));
 }
 if(typeof module==='object'&&module.exports){module.exports={pendingForTeacher};return;}
 const $=s=>document.querySelector(s);
 let owner='',epoch=0,inFlight=false,timer=null,rows=[],shown=new Set(),nextReminder=0,known=false,failed=false,dialogOpen=false;
 const showable=()=>typeof profile!=='undefined'&&profile?.activo===true&&typeof teacher!=='undefined'&&teacher?.activo===true&&!!teacher.id&&$('#app')&&!$('#app').classList.contains('hide');
 const identity=()=>showable()?profile.id+'|'+teacher.id:'';
 const make=(name,cls,txt)=>{const node=document.createElement(name);if(cls)node.className=cls;if(txt!=null)node.textContent=txt;return node;};
 function badge(){
  const tab=$('#improvementRequestsTab');
  if(!tab)return;
  let el=$('#v749TabBadge');
  if(!el){el=make('span','v749-urgent-badge');el.id='v749TabBadge';el.hidden=true;tab.append(el);}
  el.hidden=!owner||!known||!rows.length;
  el.textContent=String(rows.length);
  el.title=rows.length+' solicitudes nuevas o con plazo de aplicación próximo/vencido'+(known?'':' · Recuento por actualizar');
 }
 function header(){
  let b=$('#v749HeaderAlert');
  const sync=$('#sync');
  if(!sync?.parentNode)return;
  if(!b){b=make('button','v749-header-alert');b.id='v749HeaderAlert';b.type='button';b.hidden=true;b.setAttribute('aria-live','polite');sync.before(b);
   b.onclick=()=>{if(rows.length&&known)showDialog(true);else refresh();};}
  // Durante el arranque no hay recuento todavía: el botón permanece oculto.
  // Solo una consulta confirmada puede producir una alerta roja.
  const urgent=known&&rows.length>0;
  b.classList.toggle('v752-verify',!urgent);
  b.hidden=!owner||(!urgent&&!failed);
  b.textContent=urgent?'❗ '+rows.length+' urgente'+(rows.length===1?'':'s'):'Actualizar solicitudes';
  b.title=urgent?'Ver solicitudes de mejora nuevas o próximas a vencer':'No se pudo confirmar el recuento; pulse para actualizar.';
 }
 function display(){badge();header();}
 function reset(id){
  owner=id;epoch++;inFlight=false;rows=[];shown.clear();nextReminder=0;known=false;failed=false;closeDialog(false);display();
 }
 function closeDialog(snooze=true){
  const d=$('#v749UrgentDialog');
  if(d){try{if(d.open)d.close();}catch(_){}d.remove();}
  dialogOpen=false;
  if(snooze)nextReminder=Date.now()+REMINDER;
 }
 function modalBusy(){
  // No interrumpir un diálogo ya abierto ni una revisión de otro módulo.
  const other=[...document.querySelectorAll('dialog[open],.review-overlay,.student-modal-overlay,[role="alertdialog"],[aria-modal="true"]')]
   .some(n=>n.id!=='v749UrgentDialog'&&n.getClientRects().length>0&&getComputedStyle(n).visibility!=='hidden');
  return other;
 }
 function renderDialogContent(d){
  const heading=d.querySelector('h2');heading.textContent=rows.length===1?'Solicitud de mejora urgente':rows.length+' solicitudes de mejora urgentes';
  d.querySelector('[data-v749-intro]').textContent='Solicitudes nuevas o evaluaciones con refuerzo cuyo plazo requiere seguimiento. Los recesos registrados suspenden el plazo de aplicación.';
  const list=d.querySelector('[data-v749-list]');list.replaceChildren();
  for(const r of rows){
   const item=make('li','v749-request-row');
   const title=make('strong','',r.estudiante||'Estudiante');item.append(title);
   item.append(make('div','', [r.curso,r.jornada,r.asignatura].filter(Boolean).join(' · ')));
   item.append(make('div','v749-activity',[r.actividad,'Trimestre '+Number(r.trimestre),r.recibido?'Recibida: '+String(r.recibido).slice(0,10).split('-').reverse().join('/'):''].filter(Boolean).join(' · ')));
   const info=deadlines.describe(r);if(info)item.append(make('div','v750-deadline '+info.type,info.text));
   const b=make('button','v749-review-btn',r.estado==='RECIBIDA'?'Revisar solicitud':'Gestionar evaluación');b.type='button';b.onclick=()=>{closeDialog(true);global.V742?.reviewUrgent(r);};item.append(b);
   list.append(item);
  }
  shown=new Set(rows.map(alertKey));
 }
 function showDialog(manual=false){
  if(!owner||!known||!rows.length||document.hidden||identity()!==owner)return;
  if(dialogOpen){if(manual)$('#v749UrgentDialog')?.focus();return;}
  if(modalBusy())return;
  if(!manual&&Date.now()<nextReminder&&rows.every(r=>shown.has(alertKey(r))))return;
  const d=make('dialog','v749-dialog');d.id='v749UrgentDialog';d.setAttribute('aria-labelledby','v749UrgentTitle');
  d.setAttribute('aria-describedby','v749UrgentIntro');d.tabIndex=-1;
  const title=make('h2');title.id='v749UrgentTitle';d.append(title);
  const intro=make('p');intro.id='v749UrgentIntro';intro.dataset.v749Intro='';d.append(intro);
  const list=make('ul','v749-request-list');list.dataset.v749List='';d.append(list);
  const foot=make('div','v749-dialog-actions');
  const snooze=make('button','v749-snooze','Recordarme en 5 minutos');snooze.type='button';snooze.onclick=()=>closeDialog(true);
  foot.append(snooze);d.append(foot);
  d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(true);});
  document.body.append(d);renderDialogContent(d);
  try{d.showModal();}catch(_){d.setAttribute('open','');d.classList.add('v749-dialog-fallback');d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');}
  dialogOpen=true;d.focus();
 }
 async function activeAssignments(teacherId){
  const result=[];
  // Orden estable y paginación para no truncar horarios.
  for(let offset=0;offset<10000;offset+=500){
   const {data,error}=await sb.from('schedules').select('course_id,asignatura').eq('teacher_id',teacherId).eq('activo',true).order('id').range(offset,offset+499);
   if(error||!Array.isArray(data))throw Error('No se pudieron comprobar las asignaciones.');
   result.push(...data);if(data.length<500)return result;
  }
  throw Error('Asignaciones incompletas.');
 }
 async function requestList(term){
  const {data,error}=await sb.rpc('v742_list',{p_student:null,p_term:term,p_family:false});
  if(error||!Array.isArray(data))throw Error('No se pudieron comprobar las solicitudes.');
  await deadlines.attach(sb,data,term);return data;
 }
 async function refresh(){
  const id=identity();if(id!==owner)reset(id);
  if(!id||document.hidden||!navigator.onLine||inFlight)return;
  const token=epoch,tid=teacher.id;inFlight=true;
  try{
   const [s,a,b]=await Promise.all([activeAssignments(tid),requestList(2),requestList(3)]);
   if(token!==epoch||identity()!==id)return;
   const prev=rows.map(alertKey).join(';');
   rows=pendingForTeacher(s,[...a,...b]);known=true;failed=false;
   const liveIds=new Set(rows.map(alertKey));shown=new Set([...shown].filter(x=>liveIds.has(x)));
   display();
   if(dialogOpen){if(!rows.length)closeDialog(false);else if(prev!==rows.map(alertKey).join(';'))renderDialogContent($('#v749UrgentDialog'));}
   else showDialog();
  }catch(_){
   if(token===epoch&&identity()===id){known=false;failed=true;closeDialog(false);display();}
  }finally{if(token===epoch)inFlight=false;}
 }
 function start(){
  if(timer===null){timer=setInterval(refresh,INTERVAL);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});global.addEventListener('focus',refresh);global.addEventListener('online',refresh);}
  refresh();
 }
 // El arranque explícito de boot cubre la sesión nueva; esta llamada cubre una
 // sesión que ya terminó de cargar antes de evaluarse el módulo.
 global.V749Urgent={start,refresh};
 if(identity())start();
})(typeof window==='undefined'?globalThis:window);
