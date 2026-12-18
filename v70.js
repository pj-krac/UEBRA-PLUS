/* UEBRA+ V70.7 — exportaciones institucional y SIEE independientes; escudo proporcional. */
(()=>{
'use strict';
const app=document.querySelector('#app'),gradeSection=document.querySelector('#calificaciones');
const grades=V70Calc.letters;
const title='Inicial y Preparatoria';
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=(id,t,g)=>[id,t,g].join('|');
const levels={1:'Grupo de 3 años',2:'Grupo de 4 años',3:'Primero EGB · Preparatoria'};
const next={1:'Grupo de 4 años',2:'Primero EGB · Preparatoria',3:'Segundo EGB'};
const school='UNIDAD EDUCATIVA BENJAMÍN RAMÍREZ ARTEAGA';
const day=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const rpc=async(n,p={})=>{if(!navigator.onLine||!profile?.activo)throw Error('Se requiere una sesión activa y conexión a internet.');const owner=profile.id;const r=await sb.rpc(n,p);if(profile?.id!==owner)throw Error('La sesión cambió');if(r.error)throw Error(r.error.message);return r.data};
const d=document.createElement('section');d.id='v70Dialog';d.setAttribute('aria-label','Inicial y Preparatoria');
d.innerHTML='<div class="v70head"><div><small>UEBRA+ · V70.7</small><h2>Inicial y Preparatoria</h2></div><button type="button" data-v="close" aria-label="Volver a Calificaciones">← Calificaciones</button></div><div class="v70body"><div class="v70fixed"><p data-v="status" role="status" aria-live="polite"></p><div data-v="filters"></div><div data-v="toolbar"></div></div><div data-v="content"></div></div>';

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
const valid=()=>d.isConnected&&!gradeSection.classList.contains('hide')&&!app.classList.contains('hide')&&owner===profile?.id&&profile?.activo===true;
const record=(id,t,g)=>data.registros.find(r=>r.student_id===id&&Number(r.trimestre)===t&&Number(r.grupo)===g);
const groupRows=g=>data.catalogo.filter(x=>Number(x.grupo)===g);
const groups=()=>[...new Map(data.catalogo.map(x=>[Number(x.grupo),x])).values()];
const locked=()=>data?.cierres?.find(x=>Number(x.trimestre)===term)?.bloqueado!==false;
const writable=()=>!!data&&!locked()&&(group===-1?data.socioWritable===true&&!socioError:group>=0&&data.curso.escritura.includes(group));
const options=(value,disabled=false)=>'<option value="">—</option>'+grades.map(g=>'<option '+(g===value?'selected ':'')+'value="'+g+'">'+g+'</option>').join('');
const isAdmin=()=>data?.curso?.admin===true;
const full=()=>data?.curso?.lectura?.includes(0);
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
function setData(res){data=res;skills=res.skills||[];socioError=res.socioError||''}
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
function rowDraft(row){const n={};row.querySelectorAll('[data-item]').forEach(s=>{if(s.value)n[s.dataset.item]=s.value});return n}
function updateReferences(row,notes){for(const f of ['summary','annual']){const label=row.querySelector('[data-ref="'+f+'"]');if(label)label.innerHTML=referenceHtml(suggestion(row.dataset.student,term,group,notes,f==='annual'))}}
// Se conserva el código curricular y la descripción íntegra del catálogo.
function skillText(value){return String(value??'')}
async function goSocio(){if(busy||!valid()||!full())return;if(dirty.size&&!confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?'))return;const cid=course,session=owner;resetWorkspace();await showGrades();if(profile?.id!==session||gradeSection.classList.contains('hide')||gradeAssignment!==null)return;const target=[...document.querySelectorAll('#gradesBody .grade-card[data-course-id]')].find(card=>card.dataset.courseId===cid&&card.dataset.subjectKey==='TUTORIA')?.querySelector('[data-grade-open]');if(target)target.click();else toast('No se encontró la asignación de Acompañamiento Integral para este curso. Consulta con Administración.')}

function resetWorkspace(){epoch++;dirty.clear();data=null;skills=[];socioError='';courses=[];owner=null;busy=false;e('content').replaceChildren();e('filters').replaceChildren();e('toolbar').replaceChildren();d.remove()}
function safeClose(){if(busy)return;if(dirty.size&&!confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?'))return;resetWorkspace();showGrades()}
e('close').onclick=safeClose;
function sync(){if(d.isConnected&&(!profile?.activo||app.classList.contains('hide')||owner!==profile?.id||gradeSection.classList.contains('hide')))resetWorkspace()}
new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});
new MutationObserver(sync).observe(gradeSection,{attributes:true,attributeFilter:['class']});
document.addEventListener('click',evt=>{
 const target=evt.target.closest('#app .tabs .tab,#app .r7Quick button');
 if(!target||!d.isConnected)return;
 if(busy||(dirty.size&&!confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?'))){evt.preventDefault();evt.stopImmediatePropagation();return}
 resetWorkspace();
},true);
app.querySelector('.v60-release').textContent='V70.7 · ACADÉMICA';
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
function addQualCards(host,authorized){
 const cardSection=document.createElement('section');cardSection.id='v70Cards';cardSection.className='v70cards';
 const heading=document.createElement('h3');heading.textContent='Calificaciones cualitativas';cardSection.append(heading);
 const grid=document.createElement('div');grid.className='grade-grid';cardSection.append(grid);
 for(const c of authorized){
  const card=document.createElement('div');card.className='grade-card v70coursecard';
  const area=areas(c),writable=area.length>0;
  card.innerHTML='<h3>'+h(cardTitle(c))+'</h3><div class="muted">'+h(c.jornada)+'</div><p>'+h(area.join(' · ')||'Consulta de valoraciones')+'</p><button class="primary" type="button" data-v70-course="'+h(c.id)+'">'+(writable?'Ingresar calificaciones':'Consultar calificaciones')+'</button>'+
   (c.lectura?.includes(0)?'<button type="button" data-v70-socio="'+h(c.id)+'">Acompañamiento integral</button><button type="button" data-v70-reports="'+h(c.id)+'">Consolidado e informes</button>':'');
  card.querySelector('[data-v70-course]').onclick=()=>open(c.id);
  const soc=card.querySelector('[data-v70-socio]');if(soc)soc.onclick=()=>open(c.id,-1);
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
  if(list.length){addQualCards(host,list);return}
  if(await hasEarlySchedule()&&request===gradeRequest&&profile?.id===session&&host.firstElementChild===marker&&!gradeSection.classList.contains('hide')){
    const hint=document.createElement('div');hint.className='card notice';hint.textContent='Tu horario incluye Inicial o Preparatoria, pero la asignación aún no está reconocida para el módulo cualitativo. Solicita a Administración revisar la asignatura o tutoría. No se habilitarán otros cursos.';
    host.prepend(hint)
  }
 }catch(err){
  if(request!==gradeRequest||profile?.id!==session||host.firstElementChild!==marker||gradeSection.classList.contains('hide'))return;
  if(profile?.rol==='ADMIN'||await hasEarlySchedule()){if(request!==gradeRequest||profile?.id!==session||host.firstElementChild!==marker||gradeSection.classList.contains('hide'))return;const hint=document.createElement('div');hint.className='card notice';hint.textContent='No se pudo consultar Inicial o Preparatoria: '+err.message;host.prepend(hint)}
 }
};
async function open(preferredCourse,preferredGroup,focusDocs=false){
 if(!profile?.activo||!navigator.onLine||gradeSection.classList.contains('hide'))return;
 const host=document.querySelector('#gradesBody');if(!host)return;
 owner=profile.id;data=null;skills=[];socioError='';busy=false;dirty.clear();host.replaceChildren(d);const token=++epoch;
 status('Consultando cursos autorizados…');e('content').replaceChildren();e('filters').replaceChildren();e('toolbar').replaceChildren();
 try{
  courses=await rpc('v70_courses');if(!valid()||token!==epoch)return;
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
 status((socioView?(locked()?'🔒 Trimestre cerrado · Acompañamiento en consulta.':write?'Trimestre abierto · Puedes registrar Acompañamiento Integral.':data.socioAccessError||socioError||'Acompañamiento Integral · Solo consulta. Registro reservado al docente autorizado.'):!data.curso.escritura.includes(group)?'Solo consulta · Registro reservado al docente asignado.':locked()?'🔒 Trimestre cerrado: solo consulta de tu ámbito asignado.':write?'Trimestre abierto · Puedes registrar calificaciones de tu ámbito.':'Solo consulta.')+' · '+data.estudiantes.length+' estudiantes');
 const drows=data.estudiantes.map((s,i)=>{
  const r=record(s.id,term,group)||{notas:{}};const cells=socioView?(socioError?'<td>Configuración no disponible</td>':getSocio(s.id,term).values.map((v,i)=>'<td class="v70socio-cell">'+socioSelect(s,skills[i],v,write)+'</td>').join('')+'<td data-socio-qual>'+h(getSocio(s.id,term).qual||'Pendiente')+'</td><td class="v70behavior" data-socio-behavior>'+h(getSocio(s.id,term).behavior||'Pendiente')+'</td>'):group===0?'<td><textarea data-note maxlength="1500" '+(readOnly?'disabled':'')+' placeholder="Recomendación del trimestre">'+h(r.recomendacion)+'</textarea></td>':
  cat.map(c=>'<td class="v70skill-cell"><select aria-label="'+h(s.nombre+' — '+c.descripcion)+'" data-item="'+c.indicador+'" '+(readOnly?'disabled':'')+'>'+options(r.notas?.[String(c.indicador)])+'</select></td>').join('')+
  summaryField(s,false)+(term===3?summaryField(s,true):'');
  return '<tr data-student="'+h(s.id)+'"><th scope="row">'+(i+1)+'. '+h(s.nombre)+'</th>'+cells+'</tr>'
 }).join('');
 const hdr=socioView?(socioError?'<th>Configuración no disponible</th>':skills.map(k=>'<th title="'+h(k.habilidad)+'">'+h(k.habilidad)+'</th>').join('')+'<th>Valoración</th><th>Comportamiento</th>'):group===0?'<th>Recomendaciones</th>':cat.map(c=>'<th scope="col" class="v70skill" title="'+h(c.descripcion)+'">'+h(skillText(c.descripcion))+'</th>').join('')+'<th>Promedio automático</th>'+(term===3?'<th>Promedio anual</th>':'');
 e('toolbar').innerHTML='<div class="v70actions">'+(write?'<button class="primary" data-v="save" disabled>Guardar cambios</button>':'')+(group!==0?'<button data-v="excel">Descargar Excel institucional</button><button data-v="siee">Descargar SIEE</button>':'')+(socioView&&!write&&!locked()&&data.curso.tutor&&teacher?'<button data-v="go-socio">Registrar Acompañamiento</button>':'')+'<button data-v="reload">Actualizar</button>'+(full()?'<button type="button" data-v="jump-docs">Informes de aprendizaje ↓</button>':'')+'<span data-v="progress"></span></div>'+
  (group>0?'<p class="muted">Registra las valoraciones de cada destreza y guarda. El sistema calcula el promedio automáticamente; las destrezas sin nota no cuentan.</p>':socioView?'<p class="muted">S = Siempre · F = Frecuentemente · O = Ocasionalmente · N = Nunca. '+h(socioError||'La valoración y el comportamiento se calculan automáticamente; no participan en el promedio curricular.')+'</p>':'')+
  '<div class="v70tools"><label>Buscar estudiante<input type="search" data-v="search" placeholder="Escribe nombres o apellidos" autocomplete="off"></label><span data-v="shown" aria-live="polite"></span><div class="v70scroll"><button type="button" data-v="left" aria-label="Ver columnas anteriores">← Anterior</button><button type="button" data-v="right" aria-label="Ver columnas siguientes">Siguiente →</button>'+(group>0?'<button type="button" data-v="end">Promedio →</button>':'')+'</div></div>';
 w.innerHTML='<div class="v70table" tabindex="0" aria-label="Registro de calificaciones, desplazable"><table><thead><tr><th>Estudiante</th>'+hdr+'</tr></thead><tbody>'+drows+'</tbody></table></div>'+
  (full()?'<section class="v70docs"><h3>Informes de aprendizaje</h3><label>Estudiante<select data-v="student"><option value="">Todo el grado</option>'+data.estudiantes.map(s=>'<option value="'+h(s.id)+'">'+h(s.nombre)+'</option>').join('')+'</select></label><div class="v70actions"><button data-v="reports">Imprimir / Guardar PDF</button></div>'+
  (isAdmin()?'<h3>Certificados de promoción</h3><p class="muted">Emisión administrativa al finalizar el año, con promoción confirmada, valoraciones completas y tres trimestres cerrados. Folio institucional; no es un certificado del SIEE.</p><label>Fecha de emisión<input type="date" data-v="date" min="2027-06-25" max="'+h(day())+'" value="'+h(day())+'"></label><div class="v70actions"><button data-v="cert">Aprobar emisión / Imprimir PDF</button><button data-v="history">Reimprimir certificados emitidos</button></div>':'')+'</section>':'');
 setupTableTools(w);
 if(e('jump-docs'))e('jump-docs').onclick=()=>w.querySelector('.v70docs')?.scrollIntoView({block:'start',behavior:'smooth'});
 w.querySelector('tbody').addEventListener('input',change);w.querySelector('tbody').addEventListener('change',change);
 if(e('go-socio'))e('go-socio').onclick=goSocio;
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
 e('left').onclick=()=>table.scrollBy({left:-step(),behavior:'smooth'});
 e('right').onclick=()=>table.scrollBy({left:step(),behavior:'smooth'});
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
 n.notas=rowDraft(row);if(group>0){updateReferences(row,n.notas);n.resumen=suggestion(sid,term,group,n.notas).letter||'';if(term===3)n.anual=suggestion(sid,term,group,n.notas,true).letter||'';}
 n.recomendacion=row.querySelector('[data-note]')?.value||'';
 const oldNotes=previous?.notas||{};const identical=Object.keys(n.notas).length===Object.keys(oldNotes).length&&Object.keys(n.notas).every(k=>n.notas[k]===oldNotes[k])&&n.recomendacion===(previous?.recomendacion||'');
 if(identical)dirty.delete(sid);else dirty.set(sid,n);progress();
}
function progress(){if(e('progress'))e('progress').textContent=dirty.size?dirty.size+' estudiante(s) con cambios sin guardar':'Sin cambios pendientes';if(e('save'))e('save').disabled=busy||!dirty.size}
function disable(v){busy=v;for(const b of d.querySelectorAll('button,select,input,textarea')){if(v){b.dataset.v70WasDisabled=b.disabled?'1':'0';b.disabled=true}else if(b.dataset.v70WasDisabled!==undefined){b.disabled=b.dataset.v70WasDisabled==='1';delete b.dataset.v70WasDisabled}}progress()}
async function save(){if(!valid()||busy||!dirty.size||!writable())return;
 const cid=course,tr=term,g=group;const payload=g===-1?[...dirty.values()].flat():[...dirty.values()];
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
 const ws=wb.addWorksheet(name);ws.addRow(headers);const width=36;const lines=Math.max(1,...headers.map(v=>Math.ceil(String(v??'').length/30)));ws.getRow(1).height=Math.max(28,Math.min(250,lines*15+12));ws.getRow(1).alignment={wrapText:true,vertical:'middle',horizontal:'center'};
 headers.forEach((_,i)=>{ws.getColumn(i+1).width=width;const cell=ws.getCell(1,i+1);cell.font={name:'Century Gothic',size:10,bold:true,color:{argb:'FF000000'}};cell.alignment={wrapText:true,vertical:'middle',horizontal:'center'}});
 rows.forEach(vals=>{const r=ws.addRow(vals);r.height=17;for(let c=1;c<=headers.length;c++){r.getCell(c).font={name:'Century Gothic',size:10};r.getCell(c).numFmt='@'}});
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
  institutionalSheet(wb,sheetLabel(x),groupLabel(x),[...idHeaders,...cat.map(c=>c.descripcion),...suf],rows,logoId,[],128);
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
// SIEE: un archivo independiente; primera fila = nombres completos de destrezas
// o habilidades. No incluye estudiante, cédula, promedios, datos informativos ni escudo.
function sieeWorkbookData(wb,tr,g){
 let headers,rows;
 if(g===-1){
  if(!full()||socioError||skills.length!==9)throw Error('Acompañamiento Integral no disponible para este curso');
  headers=skills.map(k=>k.habilidad);
  rows=data.estudiantes.map(s=>getSocio(s.id,tr).values);
 }else{
  const cat=groupRows(g);if(!cat.length)throw Error('No hay destrezas del bloque seleccionado');
  headers=cat.map(c=>c.descripcion);
  rows=data.estudiantes.map(s=>cat.map(c=>record(s.id,tr,g)?.notas?.[String(c.indicador)]||null));
 }
 // No se filtran las filas en blanco: se conserva toda la nómina y su orden.
 cleanSiee(wb,'SIEE',headers,rows);
 return rows.reduce((n,r)=>n+r.filter(x=>x==null).length,0)
}
async function excel(sieeOnly=false){if(!requireSaved()||group===0)return;const cid=course,tr=term,g=group;let message='';disable(true);
 try{const fresh=await readCourse(cid);if(!valid())return;setData(fresh);
 if((!sieeOnly&&full()||g===-1)&&socioError)throw Error('Acompañamiento Integral: '+socioError);
 if(!fresh.curso.lectura.includes(g===-1?0:g))throw Error('Ya no tienes acceso al ámbito seleccionado');
 if(!await uebraEnsureExportLibrary('ExcelJS')||!valid())throw Error('Biblioteca Excel no disponible');
 const wb=new ExcelJS.Workbook();wb.creator=school;wb.subject=sieeOnly?'Valoraciones para SIEE':'Registro cualitativo UEBRA+';
 let missing=0;
 if(sieeOnly)missing=sieeWorkbookData(wb,tr,g);
 else workbookData(wb,tr,g,await institutionalLogo(wb));
 const bytes=await wb.xlsx.writeBuffer();if(!valid())return;
 const filename=(sieeOnly?'SIEE_':'UEBRA_')+levels[data.curso.nivel]+'_'+data.curso.jornada+'_T'+tr+'_'+(g===-1?'ACOMPANAMIENTO':(g>0?'bloque_'+g:''));
 download(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),safe(filename)+'.xlsx');
 message=sieeOnly?'SIEE generado · '+missing+' valoraciones pendientes. Verifica el ámbito y el orden de la nómina antes de subir.':'Excel institucional generado correctamente.';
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
})();
