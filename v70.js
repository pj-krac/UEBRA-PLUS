/* UEBRA+ V70.12 — Corrección explícita de destrezas con revisión e historial; conserva cierres y permisos. */
(()=>{
'use strict';
const app=document.querySelector('#app'),gradeSection=document.querySelector('#calificaciones');
const grades=V70Calc.letters;
const title='Inicial y Preparatoria';
let adminWorkspace=false;
const currentSection=()=>adminWorkspace?document.querySelector('#admin'):gradeSection;
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=(id,t,g)=>[id,t,g].join('|');
const levels={1:'Grupo de 3 años',2:'Grupo de 4 años',3:'Primero EGB · Preparatoria'};
const next={1:'Grupo de 4 años',2:'Primero EGB · Preparatoria',3:'Segundo EGB'};
const school='UNIDAD EDUCATIVA BENJAMÍN RAMÍREZ ARTEAGA';
const day=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const rpc=async(n,p={})=>{if(!navigator.onLine||!profile?.activo)throw Error('Se requiere una sesión activa y conexión a internet.');const owner=profile.id;const r=await sb.rpc(n,p);if(profile?.id!==owner)throw Error('La sesión cambió');if(r.error)throw Error(r.error.message);return r.data};
const d=document.createElement('section');d.id='v70Dialog';d.setAttribute('aria-label','Inicial y Preparatoria');
d.innerHTML='<div class="v70head"><div><small>UEBRA+ · V70.12</small><h2>Inicial y Preparatoria</h2></div><button type="button" data-v="close" aria-label="Volver a Calificaciones">← Calificaciones</button></div><div class="v70body"><div class="v70fixed"><p data-v="status" role="status" aria-live="polite"></p><div data-v="filters"></div><div data-v="toolbar"></div></div><div data-v="content"></div></div>';

const e=k=>d.querySelector('[data-v="'+k+'"]'), status=t=>{e('status').textContent=t};
const fixed=d.querySelector('.v70fixed');
function measurePanel(){
 if(!d.isConnected)return;
 const header=app.querySelector('header'),tabs=app.querySelector('.tabs');
 let top=0;
 for(const node of [header,tabs])if(node&&node.getClientRects().length){
  const css=getComputedStyle(node),rect=node.getBoundingClientRect();
  if((css.position==='sticky'||css.position==='fixed')&&rect.width>d.getBoundingClientRect().width*0.5){
   const y=parseFloat(css.top);if(Number.isFinite(y)&&y>=0)top=Math.max(top,y+rect.height)
  }
 }
 d.style.setProperty('--v706-top',Math.round(top)+'px');
 d.style.setProperty('--v706-panel',Math.round(fixed.getBoundingClientRect().height)+'px');
}
if(typeof ResizeObserver!=='undefined'){const obs=new ResizeObserver(measurePanel);obs.observe(fixed);const head=app.querySelector('header');if(head)obs.observe(head);const tabs=app.querySelector('.tabs');if(tabs)obs.observe(tabs)}
window.addEventListener('resize',measurePanel,{passive:true});
let owner=null,data=null,courses=[],dirty=new Map(),busy=false,group=1,term=1,course='',epoch=0,skills=[],socioError='';
const valid=()=>d.isConnected&&!currentSection().classList.contains('hide')&&!app.classList.contains('hide')&&owner===profile?.id&&profile?.activo===true&&(!adminWorkspace||profile.rol==='ADMIN');
const record=(id,t,g)=>data.registros.find(r=>r.student_id===id&&Number(r.trimestre)===t&&Number(r.grupo)===g);
const groupRows=g=>data.catalogo.filter(x=>Number(x.grupo)===g);
const groups=()=>[...new Map(data.catalogo.filter(x=>data.curso.lectura.includes(Number(x.grupo))).map(x=>[Number(x.grupo),x])).values()];
const locked=()=>data?.cierres?.find(x=>Number(x.trimestre)===term)?.bloqueado!==false;
const writable=()=>!!data&&!locked()&&(group===-1?data.socioWritable===true&&!socioError:group>=0&&data.curso.escritura.includes(group));
const options=(value,disabled=false)=>'<option value="" '+(value?'':'selected')+'>— Sin valorar</option>'+grades.map(g=>'<option '+(g===value?'selected ':'')+'value="'+g+'">'+g+'</option>').join('');
const isAdmin=()=>data?.curso?.admin===true;
const full=()=>data?.curso?.lectura?.includes(0)&&(adminWorkspace||data?.curso?.tutor===true);
const sorted=res=>({...res,estudiantes:[...res.estudiantes].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')||a.id.localeCompare(b.id))});
async function readCourse(cid){const res=await rpc('v70_get',{p_course_id:cid});if(res?.curso?.id!==cid||!Array.isArray(res.estudiantes)||!Array.isArray(res.registros)||!Array.isArray(res.catalogo)||!Array.isArray(res.cierres))throw Error('Respuesta incompleta');
 // La lista institucional se reutiliza por la misma RPC que el módulo de tutoría. Sin registro duplicado.
 if(res.curso.lectura.includes(0)){
  try{const x=await rpc('socioemotional_skills_list');if(!Array.isArray(x)||x.length!==9||new Set(x.map(v=>v.codigo)).size!==9||x.filter(v=>v.usa_comportamiento===true).length!==4||!Array.isArray(res.socio))throw Error('No se pudo confirmar la configuración de Acompañamiento Integral');res.skills=x.slice().sort((a,b)=>Number(a.orden)-Number(b.orden));res.socioError=''}
  catch(err){res.skills=[];res.socioError=err.message}
 }else{res.skills=[];res.socioError=''}
 res.socioWritable=false;res.socioAccessError='';
 if(res.curso.lectura.includes(0)&&!res.socioError){try{res.socioWritable=await rpc('v706_socio_access',{p_course_id:cid})===true}catch(err){res.socioAccessError='No se pudo confirmar el permiso de registro de Acompañamiento. Verifica el SQL V70.6.'}}
 return sorted(res)
}
function setData(res){
 if(!adminWorkspace){
  const own=courses.find(c=>c.id===res.curso.id);if(!own)throw Error('Curso no asignado');
  // Revalidar el alcance real devuelto por el servidor; el rol administrativo nunca se hereda.
  const scope=personalScope(res.curso,own.subjects);
  if(!scope)throw Error('La asignación del curso cambió. Vuelve a Calificaciones y actualiza.');
  res={...res,curso:scope,catalogo:res.catalogo.filter(x=>scope.lectura.includes(Number(x.grupo))),registros:res.registros.filter(x=>scope.lectura.includes(Number(x.grupo))),socio:scope.tutor&&scope.lectura.includes(0)?res.socio:[],socioWritable:res.socioWritable===true&&scope.tutor===true&&scope.lectura.includes(0)};
 }
 data=res;skills=res.skills||[];socioError=res.socioError||''}
function getSocio(id,t){const found=(data.socio||[]).filter(r=>r.student_id===id&&Number(r.trimestre)===t);
 const values=skills.map(k=>{const matches=found.filter(r=>r.habilidad_codigo===k.codigo);return matches.length===1&&['S','F','O','N'].includes(matches[0].valor)?matches[0].valor:null});
 // Los cálculos son los mismos de la versión de producción: socioLocal y behaviorLocal.
 return summarizeSocio(values)
}
function summarizeSocio(values){return {values,qual:socioLocal(values).qual,behavior:behaviorLocal(values.filter((v,i)=>skills[i].usa_comportamiento===true))}}
const socioChoices=['S','F','O','N'];
function socioSelect(s,k,value,write){
 return '<select data-socio-item="'+h(k.codigo)+'" aria-label="'+h(s.nombre+' — '+k.habilidad)+'" '+(write?'':'disabled')+'><option value="" '+(value?'disabled':'selected')+'>—</option>'+socioChoices.map(v=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+v+'</option>').join('')+'</select>'
}
function socioDraft(id,previous,values){
 return skills.flatMap((k,i)=>socioChoices.includes(values[i])&&values[i]!==previous[i]?[{student_id:id,codigo:k.codigo,anterior:previous[i]??null,valor:values[i]}]:[])
}
const noteMap=(id,t,g)=>record(id,t,g)?.notas||{};
function suggestion(id,t,g,draft,annual=false){
 const list=groupRows(g).map(c=>c.indicador);
 const periods=annual?[1,2,3]:[t];
 return V70Calc.fromRecords(list,periods.map(n=>n===t&&draft!==undefined?draft:noteMap(id,n,g)))
}
// Valoración calculada, nunca una entrada editable. Los blancos no son cero.
function referenceHtml(r){return r.letter?'<strong>'+h(r.letter)+'</strong><small>'+r.count+'/'+r.expected+' valoradas</small>':'<small>Sin notas</small>'}
function summaryField(s,annual){const f=annual?'annual':'summary';return '<td class="v70summary"><div data-ref="'+f+'">'+referenceHtml(suggestion(s.id,term,group,undefined,annual))+'</div></td>'}
function rowDraft(row,previous){return V70Calc.draftNotes(previous||{},[...row.querySelectorAll('[data-item]')].map(s=>[s.dataset.item,s.value]))}
function updateReferences(row,notes){for(const f of ['summary','annual']){const label=row.querySelector('[data-ref="'+f+'"]');if(label)label.innerHTML=referenceHtml(suggestion(row.dataset.student,term,group,notes,f==='annual'))}}
// Se conserva el código curricular y la descripción íntegra del catálogo.
function skillText(value){return sieeReferenceHeader(value)}


function resetWorkspace(){epoch++;adminWorkspace=false;dirty.clear();data=null;skills=[];socioError='';courses=[];owner=null;busy=false;e('content').replaceChildren();e('filters').replaceChildren();e('toolbar').replaceChildren();d.remove()}
function safeClose(){if(busy)return;if(dirty.size&&!confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?'))return;const back=adminWorkspace;resetWorkspace();if(back)showGradeConsolidated();else showGrades()}
e('close').onclick=safeClose;
function sync(){if(d.isConnected&&(!profile?.activo||app.classList.contains('hide')||owner!==profile?.id||currentSection().classList.contains('hide')))resetWorkspace()}
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});
new MutationObserver(sync).observe(gradeSection,{attributes:true,attributeFilter:['class']});
new MutationObserver(sync).observe(document.querySelector('#admin'),{attributes:true,attributeFilter:['class']});
document.addEventListener('click',evt=>{
 const target=evt.target.closest('#app .tabs .tab,#app .r7Quick button,#app [data-admin]');
 if(!target||!d.isConnected)return;
 if(busy||(dirty.size&&!confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?'))){evt.preventDefault();evt.stopImmediatePropagation();return}
 resetWorkspace();
},true);
app.querySelector('.v60-release').textContent='V72.0 · ACADÉMICA';
const legacyGrades=showGrades;
let gradeRequest=0;
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
const earlyName=s=>['INICIAL I','INICIAL II','PRIMERO EGB','PREPARATORIA'].includes(norm(s));
const cardTitle=c=>c.nivel===1?'Inicial I · Grupo de 3 años':c.nivel===2?'Inicial II · Grupo de 4 años':'Primero EGB · Preparatoria';
const areas=c=>[...(c.escritura?.some(g=>g>=1&&g<=3)?['Currículo Integrador']:[]),...(c.escritura?.some(g=>g>=4&&g<=6)?['Educación Cultural y Artística']:[]),...(c.escritura?.some(g=>g>=7&&g<=9)?['Educación Física']:[])];
async function hasEarlySchedule(){
 if(!teacher?.id)return false;
 const r=await sb.from('schedules').select('courses(nombre)').eq('teacher_id',teacher.id).eq('activo',true);
 if(r.error)return false;
 return (r.data||[]).some(s=>earlyName(s.courses?.nombre))
}
// Sólo cursos realmente asignados a la cuenta docente. El alcance administrativo
// se conserva en la RPC y en la gestión explícita de Administración.
function personalScope(c,subjects){
 if(!Array.isArray(subjects)||!subjects.length||!Array.isArray(c.escritura)||!Array.isArray(c.lectura))return null;
 const ci=subjects.some(x=>x.startsWith('CURRICULO INTEGRADOR')||x.startsWith('AMBITOS DE APRENDIZAJE')||x==='DOCENTE DE AULA');
 // La tutoría reconocida por el servidor prevalece sobre los alias del horario.
 // Para cuentas administrativas en la vista docente no usar el permiso global como tutoría.
 const tutor=c.tutor===true||(c.docente_aula===true&&subjects.includes('DOCENTE DE AULA'));
 const eca=subjects.some(x=>['ECA','EDUCACION CULTURAL Y ARTISTICA','EDUCACION CULTURAL ARTISTICA'].includes(x));
 const ef=subjects.includes('EDUCACION FISICA');
 const own=[...(tutor?[0,1,2,3]:ci?[1,2,3]:[]),...(c.nivel===3&&eca?[4,5,6]:[]),...(c.nivel===3&&ef?[7,8,9]:[])];
 const escritura=c.escritura.filter(g=>own.includes(Number(g)));
 // Un especialista conserva solo sus ámbitos; la consulta integral exige tutoría validada.
 const lectura=tutor?c.lectura:c.lectura.filter(g=>own.includes(Number(g)));
 return escritura.length||(tutor&&lectura.includes(0))?{...c,escritura,lectura,tutor,admin:false,subjects}:null;
}
async function personalCourses(list){
 if(!teacher?.id||teacher.activo!==true)return [];
 const schedules=await uebraExportReadAll(()=>sb.from('schedules').select('course_id,asignatura').eq('teacher_id',teacher.id).eq('activo',true).order('id'));
 return list.flatMap(c=>{
  const subjects=schedules.filter(x=>x.course_id===c.id).map(x=>norm(x.asignatura).replace(/_/g,' ').replace(/\s+/g,' ').trim());
  const scope=personalScope(c,subjects);
  return scope?[scope]:[];
 });
}
function addQualCards(host,authorized){
 const cardSection=document.createElement('section');cardSection.id='v70Cards';cardSection.className='v70cards';
 const heading=document.createElement('h3');heading.textContent='Calificaciones cualitativas';cardSection.append(heading);
 const grid=document.createElement('div');grid.className='grade-grid';cardSection.append(grid);
 for(const c of authorized){
  const card=document.createElement('div');card.className='grade-card v70coursecard';
  const area=areas(c),writable=area.length>0;
  card.innerHTML='<h3>'+h(cardTitle(c))+'</h3><div class="muted">'+h(c.jornada)+'</div><p>'+h(area.join(' · ')||'Consulta de valoraciones')+'</p><button class="primary" type="button" data-v70-course="'+h(c.id)+'">'+(writable?'Ingresar calificaciones':'Consultar calificaciones')+'</button>'+
   (c.tutor&&c.lectura?.includes(0)?'<button type="button" data-v70-socio="'+h(c.id)+'">Acompañamiento Integral</button><button type="button" data-v70-note="'+h(c.id)+'">Recomendaciones del docente</button><button type="button" data-v70-reports="'+h(c.id)+'">Consolidado e informes</button>':'');
  card.querySelector('[data-v70-course]').onclick=()=>open(c.id);
  const soc=card.querySelector('[data-v70-socio]');if(soc)soc.onclick=()=>open(c.id,-1);const notes=card.querySelector('[data-v70-note]');if(notes)notes.onclick=()=>open(c.id,0);
  const docs=card.querySelector('[data-v70-reports]');if(docs)docs.onclick=()=>open(c.id,undefined,true);
  grid.append(card)
 }
 // Remove only the legacy empty-state card when actual authorized qualitative cards exist.
 for(const empty of host.querySelectorAll(':scope > .card'))if(empty.textContent.trim()==='No tienes asignaturas evaluables asignadas en el horario.'||empty.textContent.includes('Tu usuario no está vinculado a un docente. El módulo muestra las asignaturas asignadas al docente en el horario.'))empty.remove()
 // Hide duplicate numerical entries only for the same authorized course and curricular area. Keep existing complementary subjects.
 for(const card of host.querySelectorAll('.grade-card[data-course-id]')){const c=authorized.find(x=>x.id===card.dataset.courseId);if(!c)continue;const k=card.dataset.subjectKey||'';const a=areas(c);if((a.includes('Currículo Integrador')&&(/^(CURRICULO INTEGRADOR|AMBITOS DE APRENDIZAJE)/.test(k)||k==='DOCENTE DE AULA'))||(a.includes('Educación Cultural y Artística')&&['ECA','EDUCACION CULTURAL Y ARTISTICA','EDUCACION CULTURAL ARTISTICA'].includes(k))||(a.includes('Educación Física')&&k==='EDUCACION FISICA'))card.remove()}
 const legacyGrid=host.querySelector(':scope > .grade-grid');if(legacyGrid)host.insertBefore(cardSection,legacyGrid);else host.append(cardSection);
}
showGrades=async function(){
 const request=++gradeRequest,session=profile?.id,host=document.querySelector('#gradesBody');
 if(d.isConnected)resetWorkspace();
 await legacyGrades();
 if(!host||!session||session!==profile?.id||gradeSection.classList.contains('hide')||gradeAssignment!==null||request!==gradeRequest)return;
 const marker=host.firstElementChild;
 try{
  const list=await rpc('v70_courses');
  if(request!==gradeRequest||profile?.id!==session||gradeSection.classList.contains('hide')||gradeAssignment!==null||host.firstElementChild!==marker)return;
  if(!Array.isArray(list))throw Error('Respuesta de cursos cualitativos inválida');
  const mine=await personalCourses(list);
  if(request!==gradeRequest||profile?.id!==session||host.firstElementChild!==marker||gradeSection.classList.contains('hide'))return;
  if(mine.length){addQualCards(host,mine);return}
  if(await hasEarlySchedule()&&request===gradeRequest&&profile?.id===session&&host.firstElementChild===marker&&!gradeSection.classList.contains('hide')){
    const hint=document.createElement('div');hint.className='card notice';hint.textContent='Tu horario incluye Inicial o Preparatoria, pero la asignación aún no está reconocida para el módulo cualitativo. Solicita a Administración revisar la asignatura o tutoría. No se habilitarán otros cursos.';
    host.prepend(hint)
  }
 }catch(err){
  if(request!==gradeRequest||profile?.id!==session||host.firstElementChild!==marker||gradeSection.classList.contains('hide'))return;
  if(profile?.rol==='ADMIN'||await hasEarlySchedule()){if(request!==gradeRequest||profile?.id!==session||host.firstElementChild!==marker||gradeSection.classList.contains('hide'))return;const hint=document.createElement('div');hint.className='card notice';hint.textContent='No se pudo consultar Inicial o Preparatoria: '+err.message;host.prepend(hint)}
 }
};
async function open(preferredCourse,preferredGroup,focusDocs=false,adminMode=false){
 if(!profile?.activo||!navigator.onLine||(adminMode&&profile.rol!=='ADMIN'))return;
 if(d.isConnected)resetWorkspace();adminWorkspace=adminMode;
 if(currentSection().classList.contains('hide'))return;
 const host=document.querySelector(adminMode?'#adminBody':'#gradesBody');if(!host)return;
 owner=profile.id;data=null;skills=[];socioError='';busy=false;dirty.clear();host.replaceChildren(d);const token=++epoch;
 status('Consultando cursos autorizados…');e('content').replaceChildren();e('filters').replaceChildren();e('toolbar').replaceChildren();
 try{
  courses=await rpc('v70_courses');if(!valid()||token!==epoch)return;
  if(!adminMode)courses=await personalCourses(courses);
  if(!valid()||token!==epoch)return;
  e('close').textContent=adminMode?'← Consolidados':'← Calificaciones';
  if(!Array.isArray(courses)||!courses.length){status('No hay cursos de Inicial o Preparatoria autorizados para esta cuenta.');return}
  e('filters').innerHTML='<div class="v70filters"><label>Grado y jornada<select data-v="course"><option value="">Seleccionar curso</option>'+courses.map(c=>'<option value="'+h(c.id)+'">'+h(cardTitle(c))+' · '+h(c.jornada)+'</option>').join('')+'</select></label><label>Trimestre<select data-v="term"><option value="1">Primero</option><option value="2">Segundo</option><option value="3">Tercero</option></select></label><label>Bloque o ámbito<select data-v="group" disabled><option>Seleccione curso</option></select></label></div>';e('content').innerHTML='<div data-v="workspace"></div>';
  term=1;group=1;course='';status('Selecciona el curso.');
  e('course').onchange=()=>{const v=e('course').value;if(!discard()){e('course').value=course;return}course=v;load()};
  e('term').onchange=()=>{const v=Number(e('term').value);if(!discard()){e('term').value=term;return}term=v;if(data)render()};
  e('group').onchange=()=>{const v=Number(e('group').value);if(!discard()){e('group').value=group;return}group=v;render()};
  if(courses.some(c=>c.id===preferredCourse))course=preferredCourse;else if(courses.length===1)course=courses[0].id;
  if(course){e('course').value=course;await load(preferredGroup);if(valid()&&focusDocs)d.querySelector('.v70docs')?.scrollIntoView({block:'start'})}
 }catch(err){if(valid())status('No se pudo abrir el módulo: '+err.message+' · Verifica la instalación del SQL V70.')}
}
// Los permisos reales siempre vienen de la RPC; la separación visual no otorga acceso.
function groupOptions(gs,c){
 const assigned=gs.filter(x=>c.escritura.includes(Number(x.grupo))),consult=gs.filter(x=>!c.escritura.includes(Number(x.grupo)));
 const opts=xs=>xs.map(x=>'<option value="'+Number(x.grupo)+'">'+h(x.area)+' · '+h(x.ambito)+'</option>').join('');
 const section=(label,html)=>html?'<optgroup label="'+h(label)+'">'+html+'</optgroup>':'';
 return section('MIS ÁMBITOS · Registro asignado',opts(assigned))+section('OTROS ÁMBITOS · Solo consulta',opts(consult))+
  (c.lectura.includes(0)?section('TUTORÍA E INFORMES','<option value="-1">Cívica y Acompañamiento Integral</option><option value="0">Recomendaciones del docente</option>'):'');
}
function discard(){if(busy)return false;if(dirty.size&&!confirm('Hay cambios sin guardar. ¿Descartarlos?'))return false;dirty.clear();return true}
async function load(preferredGroup){const token=++epoch;data=null;dirty.clear();e('workspace').replaceChildren();e('toolbar').replaceChildren();e('group').disabled=true;if(!course){status('Selecciona el curso.');return}
 const cid=course;status('Cargando nómina y calificaciones…');try{const res=await readCourse(cid);if(!valid()||token!==epoch||cid!==course)return;
 setData(res);const gs=groups();e('group').innerHTML=groupOptions(gs,data.curso);const permitted=Array.from(e('group').options).map(o=>Number(o.value));group=permitted.includes(preferredGroup)?preferredGroup:Number(gs.find(x=>data.curso.escritura.includes(Number(x.grupo)))?.grupo??gs[0]?.grupo??0);e('group').value=group;e('group').disabled=false;render();
 }catch(err){if(valid()&&token===epoch)status('No se pudieron cargar los datos: '+err.message)}
}
function render(){if(!valid()||!data)return;dirty.clear();const w=e('workspace'),cat=groupRows(group),write=writable(),readOnly=!write;const socioView=group===-1;
 const blockName=socioView?'Acompañamiento Integral':group===0?'Recomendaciones del docente':'Calificaciones';
 const lockInfo=data.cierres.find(x=>Number(x.trimestre)===term);
 const message=locked()?(lockInfo?.bloqueado===true?'Trimestre cerrado · Solo consulta. Solicita la apertura autorizada del curso si corresponde.':'No se pudo confirmar el cierre del trimestre · Solo consulta.') :write?'Registro habilitado · '+blockName: socioView?(data.socioAccessError||socioError||'El servidor no confirmó permiso para Acompañamiento Integral. Revisa la asignación docente.'):'Registro reservado al docente autorizado para '+blockName+'.';
 status(message+' · '+data.estudiantes.length+' estudiantes');
 e('status').className=write?'v70-status-write':'v70-status-read';
 const drows=data.estudiantes.map((s,i)=>{
  const r=record(s.id,term,group)||{notas:{}};const cells=socioView?(socioError?'<td>Configuración no disponible</td>':getSocio(s.id,term).values.map((v,i)=>'<td class="v70socio-cell">'+socioSelect(s,skills[i],v,write)+'</td>').join('')+'<td data-socio-qual>'+h(getSocio(s.id,term).qual||'Pendiente')+'</td><td class="v70behavior" data-socio-behavior>'+h(getSocio(s.id,term).behavior||'Pendiente')+'</td>'):group===0?'<td><textarea data-note aria-label="'+h('Recomendaciones de '+s.nombre)+'" maxlength="1500" '+(readOnly?'disabled':'')+' placeholder="Recomendación del trimestre">'+h(r.recomendacion)+'</textarea></td>':
  cat.map(c=>'<td class="v70skill-cell"><select aria-label="'+h(s.nombre+' — '+skillText(c.descripcion))+'" data-item="'+c.indicador+'" '+(readOnly?'disabled':'')+'>'+options(r.notas?.[String(c.indicador)])+'</select></td>').join('')+
  summaryField(s,false)+(term===3?summaryField(s,true):'');
  return '<tr data-student="'+h(s.id)+'"><th scope="row">'+(i+1)+'. '+h(s.nombre)+'</th>'+cells+'</tr>'
 }).join('');
 const hdr=socioView?(socioError?'<th>Configuración no disponible</th>':skills.map(k=>'<th title="'+h(k.habilidad)+'">'+h(k.habilidad)+'</th>').join('')+'<th>Valoración</th><th>Comportamiento</th>'):group===0?'<th>Recomendaciones</th>':cat.map(c=>'<th scope="col" class="v70skill" title="'+h(skillText(c.descripcion))+'">'+h(skillText(c.descripcion))+'</th>').join('')+'<th>Promedio automático</th>'+(term===3?'<th>Promedio anual</th>':'');
 e('toolbar').innerHTML=(full()?'<div class="v70quick" aria-label="Accesos de tutoría"><button type="button" data-v-group="-1" aria-pressed="'+(group===-1)+'">Acompañamiento Integral</button><button type="button" data-v-group="0" aria-pressed="'+(group===0)+'">Recomendaciones del docente</button></div>':'')+'<div class="v70actions">'+(write?'<button class="primary" data-v="save" disabled>Guardar cambios</button>':'')+(group!==0?'<button data-v="excel">Descargar Excel institucional</button><button data-v="siee">Descargar SIEE</button>':'')+'<button data-v="reload">Actualizar</button>'+(full()?'<button type="button" data-v="jump-docs">Informes de aprendizaje ↓</button>':'')+'<span data-v="progress"></span></div>'+
  (group>0?'<p class="muted">Registra las valoraciones de cada destreza y guarda. El sistema calcula el promedio automáticamente; las destrezas sin nota no cuentan. Para corregir una valoración registrada por error, elige «Sin valorar» y confirma al guardar.</p>':socioView?'<p class="muted">S = Siempre · F = Frecuentemente · O = Ocasionalmente · N = Nunca. '+h(socioError||'La valoración y el comportamiento se calculan automáticamente; no participan en el promedio curricular.')+'</p>':'')+
  '<div class="v70tools"><label>Buscar estudiante<input type="search" data-v="search" placeholder="Escribe nombres o apellidos" autocomplete="off"></label><span data-v="shown" aria-live="polite"></span>'+(group===0?'':'<div class="v70scroll"><button type="button" data-v="left" aria-label="Ver columnas anteriores">← Anterior</button><button type="button" data-v="right" aria-label="Ver columnas siguientes">Siguiente →</button>'+(group>0?'<button type="button" data-v="end">Promedio →</button>':'')+'</div>')+'</div>';
 w.innerHTML='<div class="v70table'+(group===0?' v70notes':'')+'" tabindex="0" aria-label="Registro de calificaciones, desplazable"><table><thead><tr><th>Estudiante</th>'+hdr+'</tr></thead><tbody>'+drows+'</tbody></table></div>'+
  (full()?'<section class="v70docs"><h3>Informes de aprendizaje</h3><label>Estudiante<select data-v="student"><option value="">Todo el grado</option>'+data.estudiantes.map(s=>'<option value="'+h(s.id)+'">'+h(s.nombre)+'</option>').join('')+'</select></label><div class="v70actions"><button data-v="reports">Imprimir / Guardar PDF</button></div>'+
  (isAdmin()?'<h3>Certificados de promoción</h3><p class="muted">Emisión administrativa al finalizar el año, con promoción confirmada, valoraciones completas y tres trimestres cerrados. Folio institucional; no es un certificado del SIEE.</p><label>Fecha de emisión<input type="date" data-v="date" min="2027-06-25" max="'+h(day())+'" value="'+h(day())+'"></label><div class="v70actions"><button data-v="cert">Aprobar emisión / Imprimir PDF</button><button data-v="history">Reimprimir certificados emitidos</button></div>':'')+'</section>':'');
 for(const b of e('toolbar').querySelectorAll('[data-v-group]'))b.onclick=()=>{if(!discard())return;const requested=Number(b.dataset.vGroup);if(!Array.from(e('group').options).some(o=>Number(o.value)===requested))return;group=requested;e('group').value=String(group);render()};
 setupTableTools(w);
 if(e('jump-docs'))e('jump-docs').onclick=()=>w.querySelector('.v70docs')?.scrollIntoView({block:'start',behavior:'smooth'});
 w.querySelector('tbody').addEventListener('input',change);w.querySelector('tbody').addEventListener('change',change);
 if(e('save'))e('save').onclick=save;if(e('excel'))e('excel').onclick=()=>excel(false);if(e('siee'))e('siee').onclick=()=>excel(true);
 e('reload').onclick=()=>{if(discard())load(group)};
 if(e('reports'))e('reports').onclick=report;
 if(e('cert'))e('cert').onclick=()=>certificate(true);
 if(e('history'))e('history').onclick=()=>certificate(false);
 progress();
}
function setupTableTools(w){
 const table=w.querySelector('.v70table'),rows=[...table.querySelectorAll('tbody tr[data-student]')];
 const search=e('search'),shown=e('shown');
 const filter=()=>{const words=norm(search.value).split(/\s+/).filter(Boolean);let visible=0;for(const row of rows){const name=norm(row.querySelector('th').textContent);row.hidden=!words.every(word=>name.includes(word));if(!row.hidden)visible++}shown.textContent=visible+' / '+rows.length+' estudiantes';};
 search.addEventListener('input',filter);filter();
 const step=()=>Math.max(150,table.clientWidth-(table.querySelector('th')?.offsetWidth||0)-40);
 if(e('left'))e('left').onclick=()=>table.scrollBy({left:-step(),behavior:'smooth'});
 if(e('right'))e('right').onclick=()=>table.scrollBy({left:step(),behavior:'smooth'});
 if(e('end'))e('end').onclick=()=>table.scrollTo({left:table.scrollWidth,behavior:'smooth'});
}
function change(ev){if(!valid()||!writable()||busy)return;const row=ev.target.closest('tr[data-student]');if(!row)return;
 const sid=row.dataset.student;
 if(group===-1){
  const old=getSocio(sid,term).values;
  const values=[...row.querySelectorAll('[data-socio-item]')].map((el,i)=>el.value||old[i]||null);
  const changes=socioDraft(sid,old,values),summary=summarizeSocio(values);
  row.querySelector('[data-socio-qual]').textContent=summary.qual||'Pendiente';
  row.querySelector('[data-socio-behavior]').textContent=summary.behavior||'Pendiente';
  if(changes.length)dirty.set(sid,changes);else dirty.delete(sid);progress();return
 }
 const previous=record(sid,term,group),n={student_id:sid,revision:previous?.revision??0,notas:{},resumen:'',anual:'',recomendacion:''};
 n.notas=rowDraft(row,previous?.notas);if(group>0){n.borrar_notas=V70Calc.removedKeys(previous?.notas,n.notas);updateReferences(row,n.notas);n.resumen=suggestion(sid,term,group,n.notas).letter||'';if(term===3)n.anual=suggestion(sid,term,group,n.notas,true).letter||'';}
 n.recomendacion=row.querySelector('[data-note]')?.value||'';
 const oldNotes=previous?.notas||{};const identical=Object.keys(n.notas).length===Object.keys(oldNotes).length&&Object.keys(n.notas).every(k=>n.notas[k]===oldNotes[k])&&n.recomendacion===(previous?.recomendacion||'');
 if(identical)dirty.delete(sid);else dirty.set(sid,n);progress();
}
function progress(){if(e('progress'))e('progress').textContent=dirty.size?dirty.size+' estudiante(s) con cambios sin guardar':'Sin cambios pendientes';if(e('save'))e('save').disabled=busy||!dirty.size}
function disable(v){busy=v;for(const b of d.querySelectorAll('button,select,input,textarea')){if(v){b.dataset.v70WasDisabled=b.disabled?'1':'0';b.disabled=true}else if(b.dataset.v70WasDisabled!==undefined){b.disabled=b.dataset.v70WasDisabled==='1';delete b.dataset.v70WasDisabled}}progress()}
async function save(){if(!valid()||busy||!dirty.size||!writable())return;
 const cid=course,tr=term,g=group;const payload=g===-1?[...dirty.values()].flat():[...dirty.values()];
 if(g>0){
  const cleared=payload.filter(x=>x.borrar_notas?.length),total=cleared.reduce((n,x)=>n+x.borrar_notas.length,0);
  if(total&&!confirm('¿Quitar '+total+' valoración(es) de '+cleared.length+' estudiante(s)? Solo se dejarán sin valorar las destrezas seleccionadas. El promedio se actualizará y el historial conservará las valoraciones anteriores.'))return;
 }
 let confirmed=false;disable(true);status('Guardando en el servidor…');
 try{const r=await (g===-1?rpc('v706_save_socio',{p_course_id:cid,p_trimestre:tr,p_changes:payload}):rpc('v70_save',{p_course_id:cid,p_trimestre:tr,p_grupo:g,p_changes:payload}));if(!valid())return;if(r?.ok!==true||r.guardados!==payload.length)throw Error('El servidor no confirmó el lote');confirmed=true;dirty.clear();
 const refreshed=await readCourse(cid);if(!valid())return;setData(refreshed);disable(false);render();status('✓ Cambios guardados correctamente.');}
 catch(err){if(valid()){if(confirmed){disable(false);e('toolbar').replaceChildren();e('workspace').innerHTML='<button data-v="reload">Recargar notas guardadas</button>';e('reload').onclick=()=>load(g);status('Guardado confirmado; no se pudo recargar. '+err.message)}else status('No se confirmó el guardado: '+err.message+'. Actualiza antes de reintentar si el estado cambió.')}}
 finally{if(valid()&&busy)disable(false)}
}
function requireSaved(){if(!valid()||busy||!data)return false;if(dirty.size){status('Guarda los cambios antes de exportar o imprimir.');return false}return true}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const safe=v=>String(v).replace(/[^\p{L}\p{N}_-]+/gu,'_');
// Ajusta la imagen a un área máxima, conservando SIEMPRE su relación de aspecto.
function fitLogo(width,height,maxWidth=150,maxHeight=110){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const ratio=Math.min(maxWidth/width,maxHeight/height);
 return {width:width*ratio,height:height*ratio}
}
function pngDimensions(buffer){
 const b=new DataView(buffer);
 if(b.byteLength<24||b.getUint32(0)!==0x89504e47||b.getUint32(4)!==0x0d0a1a0a||b.getUint32(12)!==0x49484452)return null;
 return {width:b.getUint32(16),height:b.getUint32(20)}
}
async function institutionalLogo(wb){
 const logo=await getUebraLogoExcel();if(!logo)return null;
 let dimensions;try{dimensions=pngDimensions(logo.buffer)}catch(err){}
 if(!dimensions){
  const url=URL.createObjectURL(new Blob([logo.buffer],{type:logo.extension==='jpeg'?'image/jpeg':'image/png'}));
  try{dimensions=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve({width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>reject(Error('Escudo no válido'));img.src=url})}
  catch(err){return null}finally{URL.revokeObjectURL(url)}
 }
 const ext=fitLogo(dimensions.width,dimensions.height);
 return ext?{id:wb.addImage(logo),ext}:null
}
function institutionalSheet(wb,name,subtitle,headers,rows,logoImage,wideColumns=[],headHeight=48){
 const ws=wb.addWorksheet(name),N=headers.length,end=Math.min(N,8);
 const labels=[school,'REGISTRO DE CALIFICACIONES CUALITATIVAS',levels[data.curso.nivel]+' · '+data.curso.jornada+' · '+data.anio+' · T'+term,subtitle];
 labels.forEach((v,i)=>{const row=i+1;ws.mergeCells(row,3,row,end);const c=ws.getCell(row,3);c.value=v;c.font={name:'Century Gothic',bold:true,size:i===0?13:11,color:{argb:'FF000000'}};c.alignment={horizontal:'center',vertical:'middle',wrapText:true};ws.getRow(row).height=i===3?34:27});
 if(logoImage)ws.addImage(logoImage.id,{tl:{col:.13,row:.15},ext:logoImage.ext,editAs:'oneCell'});
 ws.getRow(6).values=headers;ws.getRow(6).height=headHeight;
 const edge={style:'thin',color:{argb:'FF000000'}},border={top:edge,bottom:edge,left:edge,right:edge};
 rows.forEach(r=>ws.addRow(r));
 ws.views=[{state:'frozen',xSplit:3,ySplit:6}];[7,17,48].forEach((v,i)=>ws.getColumn(i+1).width=v);ws.getColumn(2).numFmt='@';
 for(let c=4;c<=N;c++)ws.getColumn(c).width=wideColumns.includes(c)?48:19;
 for(let r=6;r<=6+rows.length;r++){for(let c=1;c<=N;c++){const cell=ws.getCell(r,c);cell.font={name:'Century Gothic',size:10,color:{argb:'FF000000'},bold:r===6};cell.border=border;cell.alignment={vertical:'middle',horizontal:c===3||wideColumns.includes(c)?'left':'center',wrapText:true};if(r===6)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE0EAF3'}};else if(typeof cell.value==='number'&&c>3)cell.numFmt='0.00'}if(r>6)ws.getRow(r).height=wideColumns.length?48:28}
 ws.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:'1:6'};
 return ws
}
function cleanSiee(wb,name,headers,rows){
 const ws=wb.addWorksheet(name);headers=['APELLIDOS Y NOMBRES','CÉDULA',...headers];ws.addRow(headers);const width=36;const lines=Math.max(1,...headers.map(v=>Math.ceil(String(v??'').length/30)));ws.getRow(1).height=Math.max(28,Math.min(250,lines*15+12));ws.getRow(1).alignment={wrapText:true,vertical:'middle',horizontal:'center'};
 headers.forEach((_,i)=>{ws.getColumn(i+1).width=width;const cell=ws.getCell(1,i+1);cell.font={name:'Century Gothic',size:10,bold:true,color:{argb:'FF000000'}};cell.alignment={wrapText:true,vertical:'middle',horizontal:'center'}});
 ws.getColumn(1).width=48;ws.getColumn(2).width=18;ws.getColumn(2).numFmt='@';
 rows.forEach((vals,i)=>{const student=data.estudiantes[i];const r=ws.addRow([student.nombre,String(student.cedula??''),...vals]);r.height=17;for(let c=1;c<=headers.length;c++){r.getCell(c).font={name:'Century Gothic',size:10};r.getCell(c).numFmt='@'}});
 return ws
}
const idHeaders=['N.º','Cédula','Estudiante'];
const identity=(s,i)=>[i+1,String(s.cedula||''),s.nombre];
const groupLabel=x=>x.grupo<=3?x.ambito:x.area+' · '+x.ambito;
const sheetLabel=x=>('B'+x.grupo+' '+x.ambito).replace(/[\\/:*?\[\]]/g,' ').slice(0,31);
function workbookData(wb,tr,g,logoId){
 const gs=groups(),periods=Array.from({length:tr},(_,i)=>i+1);
 // One institutional sheet for every block visible to the authorized teacher.
 for(const x of gs){
  const gg=x.grupo,cat=groupRows(gg),suf=['Promedio numérico','Valoración cualitativa automática',...(tr===3?['Promedio anual numérico','Valoración anual automática']:[])];
  const rows=data.estudiantes.map((s,i)=>{const r=record(s.id,tr,gg),sr=suggestion(s.id,tr,gg),ar=tr===3?suggestion(s.id,tr,gg,undefined,true):null;
   const vals=cat.map(c=>r?.notas?.[String(c.indicador)]||null);return [...identity(s,i),...vals,sr.average,sr.letter,...(ar?[ar.average,ar.letter]:[])]});
  institutionalSheet(wb,sheetLabel(x),groupLabel(x),[...idHeaders,...cat.map(c=>skillText(c.descripcion)),...suf],rows,logoId,[],128);
 }
 const consolidH=[...idHeaders,...gs.flatMap(x=>periods.map(t=>groupLabel(x)+' T'+t)),...(tr===3?gs.map(x=>groupLabel(x)+' Anual'):[]),...(full()?periods.map(t=>'Acompañamiento Integral T'+t):[])];
 const consolidR=data.estudiantes.map((s,i)=>[...identity(s,i),...gs.flatMap(x=>periods.map(t=>suggestion(s.id,t,x.grupo).letter)),...(tr===3?gs.map(x=>suggestion(s.id,3,x.grupo,undefined,true).letter):[]),...(full()?periods.map(t=>getSocio(s.id,t).qual):[])]);
 institutionalSheet(wb,'Consolidado','Valoraciones automáticas por ámbito a partir de las destrezas registradas',consolidH,consolidR,logoId,[],78);
 if(full()){
  const h=[...idHeaders,...skills.map(k=>k.habilidad),'Valoración cualitativa'];
  const r=data.estudiantes.map((s,i)=>{const so=getSocio(s.id,tr);return [...identity(s,i),...so.values,so.qual]});
  institutionalSheet(wb,'Acompañamiento Integral','CÍVICA Y ACOMPAÑAMIENTO INTEGRAL EN EL AULA · S / F / O / N',h,r,logoId,[],86);
  institutionalSheet(wb,'Comportamiento','EVALUACIÓN COMPORTAMENTAL',[...idHeaders,...periods.map(t=>'Comportamiento T'+t)],data.estudiantes.map((s,i)=>[...identity(s,i),...periods.map(t=>getSocio(s.id,t).behavior)]),logoId,periods.map((_,i)=>i+4));
 }
}
// Catálogo de las 238 columnas de los tres archivos originales de la institución (2026-2027).
// La clave sigue siendo nivel/grupo/indicador: nunca se reasigna una nota a otro código.
const SIEE_ORIGINAL={"3":[{"name":"PERSONAL, SOCIAL Y CULTURAL","headers":["Ref. I.CI.0.25.41. Coordina movimientos gruesos del cuerpo y con objetos.","I.CI.0.25.42. Expresa sentimientos y emociones a través del cuerpo y gestos.","I.CI.0.25.43. Practica desplazamientos seguros en diferentes entornos.","I.CI.0.26.46. Ejecuta acciones corporales y manipulativas coordinando ambos lados del cuerpo de forma simultánea.","I.CI.0.27.48. Ubica su cuerpo utilizando nociones espaciales básicas (arriba/abajo, sobre/debajo, al lado, junto a, cerca/lejos).","I.CI.0.27.49. Se desplaza siguiendo consignas que implican nociones espaciales (entre, adelante/atrás, junto a, cerca/lejos).","I.CI.0.27.50. Realiza desplazamientos siguiendo diferentes distancias, direcciones, velocidades y secuencias temporales sencillas.","I.CI.0.27.51. Utiliza nociones temporales básicas (antes, después, hoy, mañana, primero, último) en actividades cotidianas y juegos.","I.CI.1.3.2. Reconoce sus derechos y responsabilidades, diferenciando comportamientos positivos y negativos en su entorno.","I.CI.1.3.3. Resuelve conflictos mediante el diálogo, acuerdos simples, el uso de un lenguaje respetuoso, la empatía y la cooperación para favorecer la convivencia armónica.","I.CI.1.4.1. Reconoce la organización y dependencias de la vivienda y de la institución educativa, identificando la utilidad de los espacios.","I.CI.1.4.2. Reconoce la función de las entidades que brindan servicios básicos y de emergencia en su comunidad, valorando el trabajo de las personas que las integran.","I.CI.1.4.3. Cuida los espacios y recursos del hogar, la escuela y la comunidad mediante prácticas sencillas de ahorro y gestión de desechos.","I.CI.1.5.1. Reconoce la función de los medios de transporte en situaciones cotidianas.","I.CI.1.5.2. Reconoce los medios de transporte que contaminan y aquellos que contribuyen al cuidado del ambiente.","I.CI.1.5.3. Identifica las principales profesiones y oficios de su comunidad, reconociendo la importancia del trabajo para el bienestar colectivo.","I.CI.1.5.4. Aplica normas básicas de seguridad en situaciones de riesgo.","I.CI.1.5.5. Reconoce diferentes medios de comunicación y su utilidad en situaciones cotidianas.","I.CI.1.6.1. Identifica manifestaciones culturales de su comunidad y del Ecuador, como la música, la comida, las festividades y las tradiciones.","I.CI.1.6.2. Participa en actividades culturales y cívicas de su entorno, demostrando respeto por la diversidad cultural, los símbolos patrios y el sentido de pertenencia de su comunidad y país.","I.CI.1.7.1. Diferencia entre necesidades y deseos al participar en actividades lúdicas de simulación.","I.CI.1.7.2. Participa en experiencias de ahorro simbólico con responsabilidad en el cuidado de sus recursos.","I.CI.1.7.3. Relaciona el dinero con el trabajo mediante actividades de intercambio o trueque, demostrando actitudes de solidaridad y colaboración en situaciones cotidianas.","Ref. I.CI.0.25.38. Mantiene el equilibrio dinámico.","Ref. I.CI.0.26.47. Muestra autonomía progresiva y seguridad en movimientos con ambos lados del cuerpo.","Ref. I.CI.0.25.37. Realiza movimientos de locomoción y desplazamiento."]},{"name":"DESCUBRIMIENTO DEL MEDIO NATURA","headers":["I.CI.1.10.1. Clasifica objetos de su entorno según propiedades físicas y el tipo de material del que están elaborados.","I.CI.1.10.2. Experimenta cambios en objetos y materiales producidos por la fuerza, el agua, la luz y el calor, relacionándolos con situaciones cotidianas.","I.CI.1.10.3. Comunica oral y gráficamente sus observaciones y resultados de la experimentación, demostrando curiosidad e interés por la exploración y el aprendizaje.","I.CI.1.11.1. Identifica diferentes fuentes de luz mediante la observación de su entorno inmediato.","I.CI.1.11.2. Distingue sonidos y ruidos presentes en su entorno inmediato.","I.CI.1.11.3. Identifica situaciones en las que la luz intensa o el ruido excesivo pueden afectar su salud y practica medidas de autocuidado, como alejarse de ruidos fuertes o proteger los ojos de luces brillantes.","I.CI.1.12.1. Describe las características de los elementos naturales y construidos que forman parte del paisaje local.","I.CI.1.12.2. Reconoce las características y cambios del tiempo atmosférico y sus efectos en los seres vivos.","I.CI.1.12.3. Identifica situaciones de contaminación y espacios no sostenibles en su localidad, participando en acciones simples de cuidado del paisaje y del ambiente.","I.CI.1.13.1. Clasifica objetos de su entorno según su color, tamaño, longitud, textura y forma en situaciones cotidianas.","I.CI.1.13.2. Describe la ubicación de objetos del entorno utilizando nociones espaciales básicas.","I.CI.1.13.3. Construye series y patrones utilizando objetos, sonidos, movimientos y agrupaciones de elementos del entorno.","I.CI.1.13.4. Explica los criterios utilizados para agrupar, ordenar y establecer relaciones entre objetos de su entorno.","I.CI.1.14.1. Ordena secuencias numéricas ascendentes y descendentes con números naturales del 1 al 10 y con números ordinales hasta el quinto, para explicar situaciones cotidianas.","I.CI.1.14.2. Resuelve situaciones cotidianas de comparación, adición y sustracción, utilizando colecciones de objetos con números naturales hasta el 10 y el conteo de colecciones de objetos hasta el 20.","I.CI.1.14.3. Explica el proceso de resolución de problemas matemáticos cotidianos, demostrando comprensión del concepto de cantidad y proponiendo diferentes estrategias de solución.","I.CI.1.15.1. Reconoce objetos del entorno, figuras y cuerpos geométricos presentes en elementos de uso cotidiano.","I.CI.1.15.2. Clasifica objetos del entorno según su tamaño, longitud, capacidad, peso o temperatura, y expresa verbalmente los criterios de la agrupación.","I.CI.1.15.3. Describe la ubicación de objetos (arriba/abajo, cerca/lejos, dentro/fuera) utilizando nociones espaciales en espacios conocidos, representando mediante dibujos o construcciones simples las relaciones espaciales observadas.","I.CI.1.16.1. Utiliza unidades de medida no convencionales y el conteo hasta el 20 para resolver situaciones cotidianas relacionadas con la longitud, el peso y el precio de objetos del entorno.","I.CI.1.16.2. Ordena secuencias temporales de actividades cotidianas utilizando nociones y unidades básicas de tiempo.","I.CI.1.16.3. Clasifica monedas y billetes del sistema monetario ecuatoriano en actividades lúdicas para desarrollar nociones de ahorro y gasto responsable.","I.CI.1.17.1. Representa datos de situaciones cotidianas mediante pictogramas y tablas simples de frecuencia, identificando eventos probables y no probables del entorno.","I.CI.1.17.2. Registra información sobre eventos de su entorno identificando patrones simples mediante dibujos, símbolos o explicaciones orales.","I.CI.1.17.3. Utiliza la información recolectada para tomar decisiones sencillas en su vida diaria (qué ropa usar según el clima, cuándo regar una planta, qué juego elegir según el número de participantes), explicando el porqué de sus decisiones.","I.CI.1.8.1. Identifica las características, necesidades (alimento, aire y agua) y hábitats de los seres vivos, reconociendo tipos de plantas y animales de su entorno.","I.CI.1.8.2. Diferencia objetos inertes y seres vivos de su entorno en función de sus características, necesidades y hábitats.","I.CI.1.8.3. Demuestra actitudes de curiosidad, respeto y cuidado hacia las plantas, los animales y sus hábitats.","I.CI.1.9.1. Explora las partes de su cuerpo y los órganos de los sentidos, relacionando sus funciones y percepciones mediante experiencias sensoriales.","I.CI.1.9.2. Expresa su imagen corporal a través de diferentes formas de representación, aceptando sus características y reconociendo semejanzas y diferencias con los demás.","I.CI.1.9.3. Practica hábitos de vida saludable valorando su importancia para el cuidado integral del cuerpo."]},{"name":"EXPRESIÓN Y COMUNICACIÓN","headers":["I.CI.1.18.1. Interpreta la silueta y los paratextos (soporte, formato, tipografía, imagen, color, estructura externa) de diversos textos escritos cotidianos para deducir su contenido y uso.","I.CI.1.18.2. Diferencia la imagen del texto escrito en diversos materiales impresos (cuentos, carteles, etiquetas, señalética), explicando cómo cada elemento aporta información diferente y demostrando curiosidad por explorar nuevos tipos de textos de su entorno.","I.CI.1.19.1. Reconoce palabras y expresiones coloquiales de su localidad (términos, dichos populares, entre otros), así como la entonación y pronunciación de diferentes dialectos del habla castellana del país, interactuando respetuosamente con sus hablantes.","I.CI.1.19.2. Utiliza expresiones coloquiales de su región en situaciones cotidianas, demostrando aprecio por la diversidad lingüística mediante juegos, canciones y narraciones que incluyen expresiones de diferentes dialectos o lenguas originarias.","I.CI.1.20.1. Adapta el tono de voz, los gestos, la entonación y el vocabulario según la situación comunicativa.","I.CI.1.20.2. Participa activamente en conversaciones, narraciones y recitaciones con diferentes interlocutores (pares, adultos y grupos), comunicando sus ideas de manera clara y respetuosa, y demostrando interés por escuchar y responder apropiadamente a los demás.","I.CI.1.20.3. Emplea recursos visuales y audiovisuales para acompañar sus expresiones orales en situaciones comunicativas creativas.","I.CI.1.21.1. Explora textos impresos de su entorno, diferenciando entre imagen y palabras, identificando los elementos del texto (personajes, escenarios y eventos) y relacionando el contenido con sus experiencias y conocimientos previos.","I.CI.1.21.2. Anticipa situaciones y expresa ideas sobre el contenido de textos impresos a partir de imágenes, palabras y experiencias personales, mostrando interés y disfrute por compartir lo leído.","I.CI.1.22.1. Utiliza recursos impresos y digitales de la biblioteca del aula para explorar la lectura como fuente de placer y aprendizaje, registrando la información obtenida mediante dibujos y otras representaciones gráficas.","I.CI.1.22.2. Demuestra disfrute por la lectura, eligiendo voluntariamente libros de su interés, compartiendo con entusiasmo lo leído y creando representaciones gráficas creativas que reflejan su comprensión personal de los textos.","I.CI.1.23.1. Utiliza códigos propios de la escritura y diferentes recursos para representar ideas, sentimientos y expresiones mediante producciones gráficas y escritas, demostrando iniciativa e interés por la escritura mediante el uso de sus propios códigos.","I.CI.1.23.2. Participa en la creación colectiva de cuentos y poemas sencillos, aportando ideas creativas y expresando experiencias personales.","I.CI.1.24.1. Disfruta la escucha de textos literarios, mostrando atención e interés por las palabras e ideas y estableciendo relaciones entre lo escuchado y sus experiencias personales.","I.CI.1.24.2. Representa de forma creativa pasajes de textos literarios escuchados mediante dibujos, escenificaciones corporales o códigos propios, demostrando comprensión del contenido.","I.CI.1.24.3. Identifica personajes, acciones y emociones presentes en textos literarios escuchados y expresa oralmente sus apreciaciones sobre las ideas del texto.","I.CI.1.25.1. Reconoce la función de íconos básicos en dispositivos digitales, utilizando herramientas digitales sencillas.","I.CI.1.25.4. Resuelve problemas digitales sencillos con perseverancia, probando estrategias básicas o solicitando ayuda cuando es necesario, sin abandonar la actividad fácilmente.","I.CI.1.25.5. Aplica normas básicas de seguridad digital, como no compartir claves, pedir ayuda a un adulto antes de usar dispositivos y no responder mensajes de personas desconocidas."]},{"name":"IDENTIDAD Y EXPRESIÓN PERSONAL","headers":["I.ECA.1.1.1. Explora las cualidades sensoriales de la voz, el cuerpo y elementos del entorno natural y artificial.","I.ECA.1.1.2. Diferencia las cualidades sensoriales de imágenes, sonidos, olores, sabores, texturas y movimientos corporales en experiencias de exploración.","I.ECA.1.1.3. Expresa emociones, gustos e ideas mediante el lenguaje verbal, corporal, gráfico y sonoro en situaciones lúdicas.","I.ECA.1.1.4. Muestra curiosidad y disfrute por la exploración sensorial.","I.ECA.1.3.1. Crea producciones artísticas individuales sencillas (dibujos, sonidos, movimientos) para expresar lo que siente, piensa o imagina.","I.ECA.1.3.2. Explora las posibilidades expresivas de su cuerpo en actividades de movimiento y dramatización."]},{"name":"RELACIÓN Y CREACIÓN COLECTIVA","headers":["I.ECA.1.4.1. Participa en producciones artísticas colectivas mostrando cooperación, empatía y respeto hacia los demás.","I.ECA.1.4.2. Sigue la planificación del trabajo en producciones colectivas, aportando ideas y asumiendo responsabilidades compartidas."]},{"name":"ARTE, CULTURA Y ENTORNO","headers":["I.ECA.1.2.1. Diferencia manifestaciones culturales y artísticas del entorno próximo, identificando a sus actores o creadores y expresando las emociones que le generan.","I.ECA.1.2.2. Reconoce, mediante lenguaje corporal, gráfico o verbal, emociones básicas (alegría, tristeza, calma, sorpresa) al observar imágenes o escuchar piezas musicales."]},{"name":"PRÁCTICAS LÚDICAS LOS JUEGOS Y ","headers":["I.EF.1.1.1. Participa en diferentes tipos de juegos (tradicionales, con elementos, de persecución, colectivos, individuales) respetando su derecho y el de sus pares a jugar, demostrando dominio progresivo de sus acciones motrices y emociones.","I.EF.1.1.2. Identifica sus estados corporales, sensaciones y emociones durante su participación en juegos, a partir de sus decisiones y acciones, para fortalecer su autorregulación.","I.EF.1.2.1. Participa en diferentes juegos ejecutando acciones pertinentes al rol ocupado en el juego.","I.EF.1.2.2. Respeta reglas simples construidas colaborativamente para participar o jugar, asegurando el cuidado, seguridad e higiene personal y grupal.","I.EF.1.2.3. Colabora con sus pares para resolver objetivos comunes durante diferentes juegos, cuidando los espacios y materiales utilizados."]},{"name":"PRÁCTICAS GIMNÁSTICAS","headers":["I.EF.1.3.1. Realiza movimientos y posiciones corporales de acuerdo con sus posibilidades motrices, atendiendo a sus emociones y sensaciones y a las de los demás.","I.EF.1.3.2. Practica habilidades motrices básicas y movimientos gimnásticos, reconociendo sus dificultades y logros en el desarrollo de cada práctica.","I.EF.1.3.3. Respeta las diferentes posibilidades de movimiento y capacidades corporales propias y de sus pares durante las prácticas gimnásticas.","I.EF.1.4.1. Aplica acuerdos básicos de seguridad para el cuidado de sí mismo, de sus pares y del ambiente durante la ejecución de destrezas gimnásticas y acrobacias básicas.","I.EF.1.4.2. Realiza destrezas gimnásticas y acrobacias básicas, demostrando progresiva confianza en sus posibilidades de movimiento."]},{"name":"PRÁCTICAS CORPORALES EXP","headers":["I.EF.1.5.1. Describe características de prácticas expresivo-comunicativas de la cultura cercana y local.","I.EF.1.5.2. Participa en prácticas expresivo-comunicativas de su entorno como manifestaciones culturales.","I.EF.1.6.1. Comunica mensajes corporales utilizando gestos, posturas, tipos de movimiento según el tiempo y el espacio, emociones y estados de ánimo durante prácticas expresivo-comunicativas.","I.EF.1.6.2. Participa en prácticas corporales expresivo-comunicativas respetando acuerdos simples de interacción grupal.","I.EF.1.6.3. Reconoce diferentes formas de expresión corporal propias y de sus pares durante actividades expresivo-comunicativas."]}],"1":[{"name":"PERSONAL, SOCIAL Y CULTURAL","headers":["Ref. I.CI.0.2.7. Elige entre dos opciones sencillas relacionadas con la alimentación, los juegos o la vestimenta cuando se le brinda apoyo.","Ref. I.CI.0.4.16. Expresa acciones de cortesía y colaboración durante la interacción con otras personas.","Ref. I.CI.0.5.19. Expresa respeto por las actividades que realizan las personas de su familia, escuela y comunidad durante el juego y las actividades cotidianas.","Ref. I.CI.0.1.2. Expresa sus datos personales: nombre, edad y reconoce a familiares cercanos en situaciones cotidianas.","I.CI.0.1.3. Representa a su familia en sus diálogos, juegos, dibujos o dramatizaciones, reconociendo que forma parte de ella.","I.CI.0.1.4. Expresa emociones y gustos mediante gestos, palabras o diferentes formas de expresión en situaciones cotidianas.","I.CI.0.2.8. Realiza acciones de cuidado personal como vestirse, desvestirse e ir al baño con apoyo progresivo de un adulto.","I.CI.0.4.13. Reconoce normas básicas de convivencia en distintos espacios.","I.CI.0.4.14. Participa en juegos y actividades grupales respetando reglas y acuerdos.","I.CI.0.5.17. Reconoce profesiones y oficios de las personas de su entorno familiar.","I.CI.0.5.18. Identifica algunas instituciones de la comunidad y los servicios que brindan.","Ref. I.CI.0.1.1. Identifica algunas características físicas propias mediante la observación, el juego y la interacción con otras personas.","Ref. I.CI.0.1.5. Participa con seguridad en actividades cotidianas, mostrando aceptación de sí mismo e iniciando relaciones respetuosas con otras personas.","Ref. I.CI.0.3.11. Participa en acciones básicas de autocuidado al responder a las orientaciones del adulto en situaciones cotidianas.","Ref. I.CI.0.6.20. Participa en actividades cotidianas siguiendo normas sencillas de convivencia con acompañamiento del adulto.","Ref. I.CI.0.2.6. Participa en rutinas de higiene, alimentación y orden con acompañamiento del adulto.","Ref. I.CI.0.3.12. Reconoce a las personas adultas a quienes puede acudir cuando necesita ayuda en el hogar o la escuela.","Ref. I.CI.0.6.21. Reconoce algunas señales de tránsito básicas como el pare, el semáforo y el paso peatonal en actividades lúdicas o situaciones cotidianas.","Ref. I.CI.0.3.9. Reconoce algunas situaciones que pueden representar peligro en el hogar y la escuela con apoyo del adulto.","Ref. I.CI.0.4.15. Reconoce que las personas son diferentes y participa respetuosamente en actividades con sus compañeros.","Ref. I.CI.0.3.10. Sigue instrucciones sencillas relacionadas con su seguridad durante las actividades cotidianas y el juego."]},{"name":"DESCUBRIMIENTO DEL MEDIO NATURA","headers":["Ref. I.CI.0.14.15. Agrupa objetos del entorno considerando un atributo visible, como el color, la forma o el tamaño en situaciones cotidianas.","Ref. I.CI.0.11.07. Colabora en la separación de algunos materiales para reutilizarlos durante actividades de juego.","Ref. I.CI.0.14.16. Establece relaciones de cantidad mediante correspondencia y conteo secuencial del 1 al 10, y relación numeral-cantidad hasta el 5.","Ref. I.CI.0.13.1. Explora objetos utilizando nociones espaciales sencillas en relación con su cuerpo y otros objetos.","I.CI.0.12.11. Reproduce patrones sencillos utilizando objetos, sonidos o movimientos con apoyo del adulto.","I.CI.0.7.23. Participa en actividades tradicionales de su entorno.","I.CI.0.9.26. Relaciona las emociones básicas de alegría, tristeza, ira y miedo con eventos cotidianos.","I.CI.0.9.27. Expresa emociones (alegría, tristeza, ira y miedo) en diferentes contextos.","I.CI.0.10.04. Explora elementos del entorno mediante los sentidos.","Ref. I.CI.0.10.2. Identifica algunas características observables de animales, plantas y elementos del entorno.","Ref. I.CI.0.14.19. Intenta nuevamente una actividad con el apoyo y la motivación del adulto cuando encuentra dificultades.","Ref. I.CI.0.10.3. Observa cambios sencillos en el crecimiento de plantas y animales mediante experiencias cotidianas con acompañamiento del adulto.","Ref. I.CI.0.8.2. Participa en acciones sencillas para cuidar los espacios, materiales y elementos de su entorno con acompañamiento del adulto.","Ref. I.CI.0.9.29. Participa en acciones sencillas para tranquilizarse o buscar ayuda cuando experimenta emociones intensas con acompañamiento del adulto.","Ref. I.CI.0.9.28. Participa en actividades cotidianas siguiendo normas sencillas de convivencia con apoyo del adulto.","Ref. I.CI.0.11.06. Participa en actividades sencillas para cuidar el agua.","Ref. I.CI.0.8.1. Reconoce algunos elementos representativos de su escuela, comunidad o país en actividades cotidianas.","Ref. I.CI.0.12.10. Reconoce diferencias entre el día y la noche a partir de experiencias de la vida cotidiana.","Ref. I.CI.0.13.2. Reconoce diferencias sencillas de tamaño y cantidad entre objetos y personas.","Ref. I.CI.0.12.09. Reconoce el orden de algunas actividades de su rutina diaria utilizando expresiones como primero y después, con acompañamiento del adulto.","Ref. I.CI.0.14.17. Reconoce la moneda de 1 dólar.","Ref. I.CI.0.11.05. Reconoce medios de transporte de su entorno.","Ref. I.CI.0.12.08. Reconoce patrones sencillos con objetos, sonidos o movimientos de situaciones cotidianas.","Ref. I.CI.0.10.1. Reconoce seres vivos y elementos no vivos de su entorno.","Ref. I.CI.0.14.18. Reconoce situaciones sencillas relacionadas con lo que necesita y lo que le gusta durante actividades cotidianas.","Ref. I.CI.0.7.22. Reconoce tradiciones y prácticas socioculturales presentes en su familia y en la escuela."]},{"name":"EXPRESIÓN Y COMUNICACIÓN","headers":["Ref. I.CI.0.25.38. Mantiene el equilibrio dinámico.","Ref. I.CI.0.26.47. Muestra autonomía progresiva y seguridad en movimientos con ambos lados del cuerpo.","Ref. I.CI.0.24.31. Nombra las partes principales del cuerpo en sí mismo y en otros.","Ref. I.CI.0.17.10. Ordena dos o tres imágenes para representar la secuencia de un cuento con apoyo del adulto.","Ref. I.CI.0.16.05. Participa con interés en la escucha de cuentos, canciones, poemas y textos cortos.","Ref. I.CI.0.18.11. Participa en actividades gráficas utilizando dibujos, trazos y marcas con intención comunicativa.","Ref. I.CI.0.15.2. Participa en canciones, rimas, rondas y poemas cortos, repitiendo palabras o frases con interés.","Ref. I.CI.0.19.14. Participa en juegos orales con canciones, sonidos, rimas y repeticiones de palabras.","Ref. I.CI.0.21.19. Participa en juegos sencillos.","Ref. I.CI.0.25.37. Realiza movimientos de locomoción y desplazamiento.","Ref. I.CI.0.19.15. Realiza movimientos sencillos de labios, lengua y mejillas durante juegos y canciones.","Ref. I.CI.0.20.18. Realiza trazos intencionados explicando verbalmente la idea que elaboró.","Ref. I.CI.0.24.32. Representa la figura humana en producciones gráficas (trazos globales) o corporales.","Ref. I.CI.0.15.01. Responde a preguntas sencillas sobre imágenes u objetos.","Ref. I.CI.0.23.27. Sigue un ritmo simple con palmas o pies."]}],"2":[{"name":"PERSONAL, SOCIAL Y CULTURAL","headers":["I.CI.0.1.1. Reconoce sus características físicas y las de las personas de su entorno.","I.CI.0.1.2. Expresa sus datos personales: nombres completos, edad, nombres de sus padres y lugar donde vive en situaciones cotidianas.","I.CI.0.1.3. Representa a su familia en sus diálogos, juegos, dibujos o dramatizaciones y que forma parte de ella.","I.CI.0.1.4. Expresa sus emociones, gustos y sentimientos de manera verbal y no verbal en situaciones cotidianas.","I.CI.0.1.5. Muestra aceptación de sí mismo y actitudes de respeto hacia los demás.","I.CI.0.2.6. Practica hábitos de higiene, alimentación y orden con progresiva autonomía.","I.CI.0.2.7. Selecciona entre opciones en actividades cotidianas (alimentación, juegos, vestimenta) según sus preferencias.","I.CI.0.2.8. Realiza acciones de cuidado personal como vestirse, desvestirse e ir al baño con apoyo progresivo de un adulto.","I.CI.0.3.10. Aplica normas básicas de seguridad en actividades cotidianas del hogar, la escuela y el transporte.","I.CI.0.3.11. Demuestra actitudes de autocuidado de manera progresiva al seguir instrucciones en situaciones de peligro.","I.CI.0.3.12. Identifica situaciones que requieren pedir ayuda y los números de emergencia en contextos cotidianos.","I.CI.0.3.9. Reconoce situaciones de peligro en el entorno cercano: hogar, escuela y calle.","I.CI.0.4.13. Reconoce normas básicas de convivencia en distintos espacios.","I.CI.0.4.14. Participa en juegos y actividades grupales respetando reglas y acuerdos.","I.CI.0.4.15. Respeta diferencias individuales entre sus compañeros en actividades cotidianas.","I.CI.0.4.16. Demuestra cortesía, solidaridad y comunicación asertiva al interactuar con sus pares y adultos de su entorno.","I.CI.0.5.17. Reconoce profesiones y oficios de las personas de su entorno familiar.","I.CI.0.5.18. Identifica algunas instituciones de la comunidad y los servicios que brindan.","I.CI.0.5.19. Reconoce la importancia del trabajo de las personas en su familia y comunidad.","I.CI.0.6.20. Aplica normas básicas de convivencia en la familia, el aula y comunidad en actividades lúdicas o cotidianas.","I.CI.0.6.21. Reconoce señales de tránsito básicas en actividades lúdicas o situaciones cotidianas."]},{"name":"DESCUBRIMIENTO DEL MEDIO NATURA","headers":["I.CI.0.10.01. Diferencia seres vivos y elementos no vivos de su entorno.","I.CI.0.10.02. Describe características observables de animales, plantas y elementos del entorno.","I.CI.0.10.03. Ordena secuencias sencillas del crecimiento de plantas y animales.","I.CI.0.11.05. Identifica medios de transporte que favorecen el cuidado del ambiente en situaciones cotidianas.","I.CI.0.11.06. Practica acciones sencillas del cuidado del agua, suelo y espacios naturales en actividades cotidianas.","I.CI.0.11.07. Participa en acciones sencillas de reducción, reutilización y clasificación de materiales.","I.CI.0.12.08. Identifica patrones y secuencias sencillas con objetos, sonidos y movimientos de situaciones cotidianas.","I.CI.0.12.09. Ordena secuencias de actividades cotidianas utilizando nociones temporales básicas.","I.CI.0.12.10. Reconoce las características del día, tarde y noche en situaciones de la vida cotidiana.","I.CI.0.12.11. Construye patrones utilizando objetos del entorno, sonidos y movimientos.","I.CI.0.12.12. Relaciona actividades cotidianas con referencias temporales como días de la semana.","I.CI.0.13.13. Ubica objetos utilizando nociones espaciales en relación con su cuerpo y otros objetos.","I.CI.0.13.14. Compara relaciones de tamaño, cantidad y medida en objetos y atributos físicos de las personas.","I.CI.0.14.15. Clasifica objetos del entorno según atributos (como textura, forma, tamaño y color) en situaciones cotidianas.","I.CI.0.14.16. Establece relaciones de cantidad mediante correspondencia y conteo secuencial del 1 al 15, y relación numeral-cantidad hasta el 10.","I.CI.0.14.17. Identifica la moneda y billete de 1 dólar.","I.CI.0.14.18. Diferencia entre deseos y necesidades.","I.CI.0.14.19. Intenta nuevamente resolver una actividad después de cometer un error.","I.CI.0.7.22. Reconoce tradiciones y prácticas socioculturales de su localidad.","I.CI.0.7.23. Participa en actividades tradicionales de su entorno.","I.CI.0.8.24. Reconoce símbolos nacionales y elementos representativos de su comunidad y país en actividades cotidianas.","I.CI.0.8.25. Participa en actividades del cuidado del entorno mostrando respeto hacia los demás.","I.CI.0.9.26. Relaciona las emociones básicas de alegría, tristeza, ira y miedo con eventos cotidianos.","I.CI.0.9.27. Expresa emociones (alegría, tristeza, ira y miedo) en diferentes contextos.","I.CI.0.9.28. Respeta normas básicas de convivencia en actividades cotidianas.","I.CI.0.9.29. Aplica acciones sencillas para regular progresivamente sus emociones con acompañamiento del adulto.","I.CI.0.10.04. Explora elementos del entorno mediante los sentidos."]},{"name":"EXPRESIÓN Y COMUNICACIÓN","headers":["I.CI.0.22.25. Explora materiales y técnicas grafoplásticas.","I.CI.0.22.26. Muestra creatividad en actividades grafoplásticas.","I.CI.0.23.27. Ejecuta patrones rítmicos con el cuerpo, la voz y objetos.","I.CI.0.23.28. Reproduce sonidos onomatopéyicos en juegos y actividades lúdicas.","I.CI.0.23.29. Identifica sonidos naturales y artificiales del entorno.","I.CI.0.23.30. Sigue secuencias sonoras sencillas mediante movimientos corporales, voz u objetos.","I.CI.0.24.31. Nombra las partes principales del cuerpo y algunas articulaciones en sí mismo y en otros.","I.CI.0.24.32. Representa la figura humana en producciones gráficas o corporales.","I.CI.0.24.33. Utiliza el lado dominante con mano, ojo y pie.","I.CI.0.24.34. Valora positivamente su cuerpo y sus características personales.","I.CI.0.24.35. Muestra seguridad en actividades corporales.","I.CI.0.24.36. Explora su cuerpo mediante experiencias sensoriales.","I.CI.0.25.37. Ejecuta movimientos de locomoción y desplazamiento en diferentes ritmos, velocidades y superficies.","I.CI.0.25.38. Mantiene el equilibrio estático y dinámico en diferentes superficies.","I.CI.0.25.39. Controla la postura en desplazamientos y posiciones corporales.","I.CI.0.25.40. Controla la fuerza y el tono muscular en movimientos corporales.","I.CI.0.25.41. Coordina movimientos gruesos y finos del cuerpo y objetos.","I.CI.0.25.42. Expresa sentimientos y emociones a través del cuerpo y gestos.","I.CI.0.25.43. Practica desplazamientos seguros en diferentes entornos.","I.CI.0.26.44. Identifica las partes del cuerpo en relación con los lados derecho e izquierdo en sí mismo.","I.CI.0.26.45. Diferencia los lados derecho e izquierdo en movimientos del cuerpo.","I.CI.0.26.46. Coordina movimientos simétricos utilizando ambos lados del cuerpo.","I.CI.0.26.47. Muestra autonomía y seguridad en movimientos con ambos lados del cuerpo.","I.CI.0.27.48. Ubica su cuerpo utilizando nociones espaciales básicas (arriba/abajo, sobre/debajo, al lado, junto a, cerca/lejos).","I.CI.0.27.49. Se desplaza siguiendo consignas que implican nociones espaciales (entre, adelante/atrás, junto a, cerca/lejos).","I.CI.0.27.50. Realiza desplazamientos siguiendo diferentes distancias, direcciones, velocidades y secuencias temporales sencillas.","I.CI.0.27.51. Utiliza nociones temporales básicas (antes, después, hoy, mañana, primero, último) en actividades cotidianas y juegos."]}]};
function curriculumCode(value){
 return String(value??'').match(/\bI\.[A-Z]+(?:\.[A-Z0-9]+)+\./i)?.[0].toUpperCase()||null
}
function sieeReferenceHeader(value){
 const original=String(value??'');
 const found=original.match(/^Ref\.\s*(I\.[A-Z]+(?:\.[A-Z0-9]+)+\.)\s+([\s\S]+)$/i);
 // Todas las destrezas se muestran en mayúsculas; los códigos y el texto del catálogo no cambian.
 // Para Ref., se conserva el formato de referencia al final utilizado por SIEE.
 if(!found)return original.toLocaleUpperCase('es-EC');
 // La captura de Preparatoria muestra este encabezado con punto y un espacio tras REF.
 if(found[1]==='I.CI.0.26.47.'&&found[2]==='Muestra autonomía progresiva y seguridad en movimientos con ambos lados del cuerpo.')
  return found[2].toLocaleUpperCase('es-EC')+' (REF. '+found[1]+')';
 return found[2].replace(/\.$/,'').toLocaleUpperCase('es-EC')+' (REF.'+found[1]+')';
}
function verifiedSieeBlocks(){
 const original=SIEE_ORIGINAL[data.curso.nivel];if(!original)throw Error('Nivel sin catálogo original');
 const allowed=[...new Set(data.curso.lectura.map(Number))].filter(n=>n>0).sort((a,b)=>a-b);
 const visible=groups().map(x=>Number(x.grupo)).sort((a,b)=>a-b);
 if(visible.length!==allowed.length||visible.some((g,i)=>g!==allowed[i]))throw Error('No se pudieron confirmar todos los ámbitos autorizados. Actualiza los datos.');
 return allowed.map(g=>{
  const source=original[g-1];const cat=[...groupRows(g)].sort((a,b)=>Number(a.indicador)-Number(b.indicador));
  if(!source||cat.length!==source.headers.length)throw Error('El número de destrezas no coincide con el archivo original del ámbito '+g+'.');
  for(let i=0;i<cat.length;i++){
   const expected=curriculumCode(source.headers[i]),actual=curriculumCode(cat[i].descripcion);
   if(Number(cat[i].indicador)!==i+1||!expected||actual!==expected)throw Error('El código de la columna '+(i+1)+' del ámbito '+g+' no coincide con el catálogo original. No se exportarán valoraciones desalineadas.');
  }
  return {g,name:source.name,headers:source.headers.map(skillText),catalog:cat};
 })
}
// Un único libro para todos los ámbitos autorizados, una pestaña por ámbito.
// A: apellidos y nombres; B: cédula; C en adelante: destrezas/habilidades.
function sieeWorkbookData(wb,tr){
 const blocks=verifiedSieeBlocks();
 if(full()&&(socioError||skills.length!==9))throw Error('Acompañamiento Integral no disponible para este curso');
 let missing=0;
 for(const block of blocks){
  const rows=data.estudiantes.map(s=>block.catalog.map(c=>record(s.id,tr,block.g)?.notas?.[String(c.indicador)]||null));
  cleanSiee(wb,block.name,block.headers,rows);
  missing+=rows.reduce((n,r)=>n+r.filter(x=>x==null).length,0)
 }
 if(full()){
  const rows=data.estudiantes.map(s=>getSocio(s.id,tr).values);
  cleanSiee(wb,'ACOMPAÑAMIENTO INTEGRAL',skills.map(k=>k.habilidad),rows);
  missing+=rows.reduce((n,r)=>n+r.filter(x=>x==null).length,0)
 }
 if(!blocks.length&&!full())throw Error('No hay ámbitos autorizados para exportar');
 return missing
}
async function excel(sieeOnly=false){if(!requireSaved()||group===0)return;const cid=course,tr=term,g=group;let message='';disable(true);
 try{const fresh=await readCourse(cid);if(!valid())return;setData(fresh);
 if(full()&&socioError)throw Error('Acompañamiento Integral: '+socioError);
 if(!fresh.curso.lectura.includes(g===-1?0:g))throw Error('Ya no tienes acceso al ámbito seleccionado');
 if(!await uebraEnsureExportLibrary('ExcelJS')||!valid())throw Error('Biblioteca Excel no disponible');
 const wb=new ExcelJS.Workbook();wb.creator=school;wb.subject=sieeOnly?'Valoraciones para SIEE':'Registro cualitativo UEBRA+';
 let missing=0;
 if(sieeOnly)missing=sieeWorkbookData(wb,tr);
 else workbookData(wb,tr,g,await institutionalLogo(wb));
 const bytes=await wb.xlsx.writeBuffer();if(!valid())return;
 const filename=(sieeOnly?'SIEE_':'UEBRA_')+levels[data.curso.nivel]+'_'+data.curso.jornada+'_T'+tr+(sieeOnly?'':'_'+(g===-1?'ACOMPANAMIENTO':(g>0?'bloque_'+g:'')));
 download(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),safe(filename)+'.xlsx');
 message=sieeOnly?'SIEE completo generado · '+wb.worksheets.length+' hojas · '+missing+' valoraciones pendientes. Verifica el ámbito y el orden de la nómina antes de subir.':'Excel institucional generado correctamente.';
 }catch(err){message='No se pudo exportar: '+err.message}finally{if(valid()){disable(false);render();status(message)}}
}
const css='@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{font:10pt "Century Gothic",Arial,sans-serif;color:#000;background:white;margin:0}article{break-after:page;page-break-after:always;padding:0 2mm}article:last-child{break-after:auto;page-break-after:auto}header{display:flex;align-items:center;gap:8mm;border-bottom:2px solid #000;padding-bottom:4mm;margin-bottom:5mm}header img{width:23mm;height:23mm;object-fit:contain}header div{text-align:center;flex:1;font-weight:bold}h1{text-align:center;font-size:15pt;margin:5mm 0}h2{font-size:11pt;margin:5mm 0 2mm}table{width:100%;border-collapse:collapse}th,td{border:1pt solid #000;padding:2mm 1.5mm;vertical-align:middle;color:#000}th{font-weight:bold;text-align:center}td:first-child{width:58%;text-align:left}td:not(:first-child){text-align:center}.meta{line-height:1.7}.sign{display:flex;justify-content:space-around;text-align:center;gap:8mm;margin-top:10mm;break-inside:avoid}.sign>div{width:46%;border-top:1pt solid #000;padding-top:2mm}.behavior-print{text-align:left!important;width:80%;overflow-wrap:anywhere}.recommend{min-height:12mm;border:1pt solid #000;padding:3mm;white-space:pre-wrap;overflow-wrap:anywhere}.cert{font-size:12pt;line-height:1.6}.cert h1{font-size:20pt;margin:15mm 0}.cert .student{text-align:center;font-size:16pt;font-weight:bold;margin:9mm 0}.cert .sign{margin-top:24mm}.folio{font-size:8pt;overflow-wrap:anywhere;margin-top:10mm}';
const logoUrl=new URL('./logo-uebra.png',location.href).href;
const header=()=>'<header><img src="'+h(logoUrl)+'" alt="Escudo institucional"><div>'+school+'<br>UEBRA+ · GESTIÓN ACADÉMICA</div></header>';
function printWindow(){const w=window.open('','_blank');if(!w)throw Error('Permite las ventanas emergentes para imprimir.');w.document.write('<p>Preparando documentos…</p>');w.document.close();return w}
async function writePrint(w,html,t){w.document.open();w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>'+h(t)+'</title><style>'+css+'</style></head><body>'+html+'</body></html>');w.document.close();await Promise.all([...w.document.images].map(i=>i.decode?.().catch(()=>{})||Promise.resolve()));w.focus();w.print()}
function reportHtml(s){let rows='';for(const x of groups()){rows+='<tr><td>'+(x.grupo<=3?h(x.ambito):h(x.area)+' · '+h(x.ambito))+'</td>'+[1,2,3].map(t=>'<td>'+h(t<=term?suggestion(s.id,t,x.grupo).letter:'')+'</td>').join('')+'<td>'+h(term===3?suggestion(s.id,3,x.grupo,undefined,true).letter:'')+'</td></tr>'}
 const rec=record(s.id,term,0)?.recomendacion;
 const accomp='<h2>Cívica y Acompañamiento Integral en el Aula</h2><table><thead><tr><th>Valoración</th><th>I</th><th>II</th><th>III</th></tr></thead><tbody><tr><td>Acompañamiento Integral</td>'+[1,2,3].map(t=>'<td>'+h(t<=term?getSocio(s.id,t).qual:'')+'</td>').join('')+'</tr></tbody></table><h2>Evaluación comportamental</h2><table><tbody>'+[1,2,3].filter(t=>t<=term).map(t=>'<tr><th>T'+t+'</th><td class="behavior-print">'+h(getSocio(s.id,t).behavior)+'</td></tr>').join('')+'</tbody></table>';
 
 return '<article>'+header()+'<h1>INFORME DE APRENDIZAJE</h1><div class="meta"><b>Año lectivo:</b> '+h(data.anio)+' · <b>Trimestre:</b> '+term+'<br><b>Nivel:</b> '+h(levels[data.curso.nivel])+' · <b>Jornada:</b> '+h(data.curso.jornada)+'<br><b>Estudiante:</b> '+h(s.nombre)+'</div><h2>Valoraciones cualitativas</h2><table><thead><tr><th>Ámbitos / bloques</th><th>I</th><th>II</th><th>III</th><th>Anual</th></tr></thead><tbody>'+rows+'</tbody></table>'+accomp+'<h2>RECOMENDACIONES DEL DOCENTE</h2><div class="recommend">'+h(rec)+'</div><div class="sign"><div>'+h(data.tutor||'')+'<br><b>DOCENTE TUTOR/A</b></div><div><b>MÁXIMA AUTORIDAD</b></div></div></article>'
}
function selectedStudents(){const id=e('student')?.value;return id?data.estudiantes.filter(s=>s.id===id):data.estudiantes}
async function report(){if(!requireSaved()||!full())return;let w;const selected=e('student').value;disable(true);
 try{w=printWindow();const res=await readCourse(course);if(!valid())throw Error('Sesión finalizada');setData(res);if(socioError)throw Error('Acompañamiento Integral: '+socioError);const ss=selected?data.estudiantes.filter(s=>s.id===selected):data.estudiantes;if(!ss.length)throw Error('No hay estudiantes activos');await writePrint(w,ss.map(reportHtml).join(''),'Informes de aprendizaje '+data.anio);status('Informes preparados.')}
 catch(err){w?.close();if(valid())status(err.message)}finally{if(valid())disable(false)}
}
function certHtml(f){return '<article class="cert">'+header()+'<div class="meta"><b>Código AMIE:</b> 01H00010 · <b>Año lectivo:</b> '+h(f.anio_lectivo)+'<br><b>Régimen:</b> Sierra - Amazonía · <b>Modalidad:</b> Presencial<br><b>Jornada:</b> '+h(f.jornada)+'</div><h1>CERTIFICADO DE PROMOCIÓN</h1><p>La máxima autoridad de la institución educativa certifica, de acuerdo con la promoción confirmada institucionalmente, que:</p><div class="student">'+h(f.nombre)+'</div><p><b>Documento de identidad:</b> '+h(f.documento)+'</p><p><b>De:</b> '+h(levels[data.curso.nivel])+'</p><p><b>Es promovido/a a:</b> '+h(next[data.curso.nivel])+'</p><p>Para constancia de lo actuado, suscribe la máxima autoridad de la institución educativa.</p><p><b>Cuenca,</b> '+h(new Intl.DateTimeFormat('es-EC',{dateStyle:'long',timeZone:'UTC'}).format(new Date(f.fecha+'T00:00:00Z')))+'</p><div class="sign"><div><b>MÁXIMA AUTORIDAD</b></div></div><p class="folio">Documento institucional generado por UEBRA+ · Folio: '+h(f.folio)+'<br>No corresponde a una emisión oficial del SIEE. Requiere firma de la autoridad competente.</p></article>'}
async function certificate(emit){if(!requireSaved()||!isAdmin())return;const ids=selectedStudents().map(s=>s.id),date=e('date').value;if(!ids.length){status('No hay estudiantes en la selección.');return}if(emit&&(!date||date<'2027-06-25'||date>day())){status('La emisión estará habilitada al finalizar el año lectivo (25/06/2027).');return}
 if(emit&&!confirm('Confirma que la promoción de '+ids.length+' estudiante(s) ha sido aprobada por la autoridad competente. ¿Registrar la emisión institucional?'))return;
 let w;disable(true);try{w=printWindow();let rows;
 if(emit)rows=await rpc('v70_emit',{p_course_id:course,p_student_ids:ids,p_fecha:date});
 else{const res=await readCourse(course);if(!valid())throw Error('Sesión finalizada');setData(res);rows=res.certificados.filter(f=>ids.includes(f.student_id))}
 if(!valid()||!rows?.length)throw Error('No hay certificados emitidos en la selección.');await writePrint(w,rows.map(certHtml).join(''),'Certificados UEBRA+');status(rows.length+' certificado(s) preparados.');
 }catch(err){w?.close();if(valid())status('Certificados: '+err.message)}finally{if(valid())disable(false)}
}
// Interfaz de lectura para consolidados y seguimiento; no muta el editor.
window.v72ReadQualitative=async cid=>{
 if(profile?.rol!=='ADMIN'||profile?.activo!==true)throw Error('Acceso administrativo requerido');
 const res=await readCourse(cid);
 if(res.curso.admin!==true||!res.curso.lectura.includes(0)||res.socioError)throw Error(res.socioError||'Lectura cualitativa incompleta');
 return res;
};
window.v72QualManagement=cid=>open(cid,undefined,true,true);
})();
