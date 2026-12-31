/* UEBRA+ R9 · Informes de seguimiento; consultas exclusivamente. */
const V738=(()=>{
 'use strict';
 const YEAR='2026-2027';
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ');
 const grades=['INICIAL I','INICIAL II','PRIMERO EGB','SEGUNDO EGB','TERCERO EGB','CUARTO EGB','QUINTO EGB','SEXTO EGB','SEPTIMO EGB','OCTAVO EGB','NOVENO EGB','DECIMO EGB','PRIMERO BGU','SEGUNDO BGU','TERCERO BGU'];
 const rank=s=>{let n=norm(s).replace(/^PREPARATORIA$/,'PRIMERO EGB').replace(/^INICIAL 1$/,'INICIAL I').replace(/^INICIAL 2$/,'INICIAL II').replace(/ BACHILLERATO$/,' BGU');const i=grades.indexOf(n);return i<0?99:i};
 const shiftRank=s=>norm(s)==='MATUTINA'?0:norm(s)==='VESPERTINA'?1:2;
 const compare=(a,b)=>rank(a.nombre)-rank(b.nombre)||norm(a.nombre).localeCompare(norm(b.nombre),'es')||shiftRank(a.jornada)-shiftRank(b.jornada)||norm(a.jornada).localeCompare(norm(b.jornada),'es');
 const early=c=>rank(c.nombre)<3;
 const elemental=c=>rank(c.nombre)>=3&&rank(c.nombre)<=5;
 const periodOptions=(c,t)=>t===1?[['term','Informe trimestral histórico']]:[['p1','Parcial 1'],['p2','Parcial 2'],['term',early(c)||elemental(c)?'Parcial 3 e informe trimestral':'Informe trimestral']];
 const names=['','primer','segundo','tercer'];
 const periodName=(c,t,p)=>p==='annual'?'Informe final anual':p==='p1'?'Parcial 1':p==='p2'?'Parcial 2':t===1?'Primer trimestre · histórico':early(c)||elemental(c)?'Parcial 3 e informe trimestral':'Informe trimestral';
 const admin=()=>profile?.rol==='ADMIN'&&profile?.activo===true;
 const escape=x=>esc(String(x??''));
 const rpc=async(n,p={})=>{const r=await sb.rpc(n,p);if(r.error)throw Error(r.error.message);return r.data};
 const present=x=>x!==null&&x!==undefined&&x!=='';
 const val=x=>{
  if(!present(x)||!Number.isFinite(Number(x))||Number(x)<0||Number(x)>10)return null;
  const m=String(x).trim().match(/^(\d+)(?:\.(\d+))?$/);
  // Aportes/valores del servidor son decimales: truncar sin errores de coma flotante.
  return m?Number(m[1])+Number((m[2]||'').slice(0,2).padEnd(2,'0'))/100:Math.floor(Number(x)*100)/100;
 };
 // Server components are already truncated. Avoid rounding or converting pending to zero.
 function score(x){const n=val(x);return n===null?'Pendiente':n.toFixed(2).replace('.',',')}
 const code=x=>{const n=val(x);return n===null?'Pendiente':(n<1?'Sin equivalencia parcial':(['E-','E+','D-','D+','C-','C+','B-','B+','A-','A+'][Math.floor(n)-1]??'Pendiente'))};
 const fmtDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x.split('-').reverse().join('/'):'—';
 const same=(a,b)=>a.map(x=>x.id).sort().join('|')===b.map(x=>x.id).sort().join('|');
 const idKey=g=>norm(g.asignatura_normalizada||g.asignatura);
 const label=g=>gradeSubjectLabel(g.asignatura||g.asignatura_normalizada);
 const verifyPayload=(payload,c,st)=>{if(payload?.informe?.curso?.id!==c.id||payload?.informe?.estudiante?.id!==st.id||payload?.institucion?.anio_lectivo!==YEAR||!Array.isArray(payload.informe.asignaturas))throw Error('El informe no corresponde a la matrícula o año lectivo seleccionado.');return payload};
 const css=`
 .v738-panel .v738-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
 .v738-panel .v738-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
 .v738-panel .v738-actions button{min-height:46px}
 .v738-panel [hidden]{display:none!important}.v738-panel .v738-filters label{min-width:0}.v738-panel select{width:100%}
 .v738-panel .v738-result{margin-top:14px}
 .v738-preview{max-width:850px;margin:14px auto;overflow:auto;border:1px solid #ccd7e1;border-radius:12px;background:white;padding:18px;color:#122844}
 @media(max-width:850px){.v738-panel .v738-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @media(max-width:520px){.v738-panel .v738-filters{grid-template-columns:1fr}.v738-panel .v738-actions button{width:100%}.v738-preview{padding:8px}}
 `;
 const sheetCss=`
 .v738sheet{font:10pt Arial,sans-serif;background:#fff!important;color:#142b44!important;max-width:100%;padding:2mm 1mm;break-after:page;page-break-after:always}
 .v738sheet:last-child{break-after:auto;page-break-after:auto}
 .v738sheet *{box-sizing:border-box;color:inherit}
 .v738sheet .r8head{display:grid;grid-template-columns:24mm 1fr;gap:4mm;align-items:center;border-bottom:2px solid #183b5d;padding-bottom:3mm}
 .v738sheet .r8head img{width:22mm;height:22mm;object-fit:contain}
 .v738sheet .r8school{font-size:11pt;font-weight:700;text-align:center;line-height:1.35}
 .v738sheet h1{font-size:16pt;text-align:center;margin:5mm 0 2mm;color:#15395e}
 .v738sheet .r8meta{font-size:9pt;text-align:center;margin-bottom:4mm;line-height:1.5}
 .v738sheet .r8identity{padding:3mm;border:1px solid #a7b6c5;background:#f2f6fa;margin-bottom:4mm;font-size:10pt;line-height:1.65;overflow-wrap:anywhere}
 .v738sheet .r8table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:9.5pt;margin:0 0 3mm}
 .v738sheet .r8table th,.v738sheet .r8table td{border:1px solid #a7b6c5;padding:2.2mm 1.6mm;text-align:center;vertical-align:middle;overflow-wrap:anywhere}
 .v738sheet .r8table th{background:#173b60!important;color:white!important;font-weight:700;font-size:8.5pt}
 .v738sheet .r8table td:first-child{text-align:left;font-weight:600;width:46%}
 .v738sheet .r8table th:first-child{width:44%}
 .v738sheet h2{font-size:10pt;color:#15395e;margin:4mm 0 1.5mm}
 .v738sheet .r8note{padding:2.5mm;border:1px solid #d0d8e0;line-height:1.45;min-height:11mm;white-space:pre-wrap;overflow-wrap:anywhere}
 .v738sheet .r8sign{display:flex;justify-content:space-around;gap:8mm;margin:11mm 0 3mm;text-align:center;break-inside:avoid;font-size:9pt}
 .v738sheet .r8sign span{width:44%;border-top:1px solid #333;padding-top:2mm}
 .v738sheet .r8foot{font-size:8pt;color:#526374!important;border-top:1px solid #ccd7e1;padding-top:2mm;line-height:1.4}
 .v738sheet tr{break-inside:avoid} .v738sheet thead{display:table-header-group}
 `;
 function renderSheet(c,st,model,rows,meta){
  const combined=model.p==='term'&&elemental(c)&&model.motor;
  const numericTerm=model.p==='term'&&!elemental(c)&&model.motor;
  const table=(head,body)=>'<table class="r8table"><thead><tr>'+head.map(x=>'<th>'+escape(x)+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(x=>'<td>'+escape(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const h=model.p!=='term'?['Asignatura','Valoración']:combined?['Asignatura','P1','P2','P3','Trimestre']:numericTerm?['Asignatura','Formativa P1–P3 /10',model.soloProyecto?'Proyecto /10':'Sumativa /10','Trimestre /10']:['Asignatura','Trimestre'];
  const body=rows.map(r=>model.p!=='term'?[r.name,score(r.value)+(elemental(c)&&val(r.value)!==null&&val(r.value)>=1?' · '+code(r.value):'')]:combined?[r.name,score(r.p1),score(r.p2),score(r.p3),score(r.value)+(val(r.value)!==null?' · '+(r.equivalence||code(r.value)):'')]:numericTerm?[r.name,score(r.formativa),score(r.sumativa),score(r.value)]:[r.name,elemental(c)&&val(r.value)!==null?score(r.value)+' · '+(model.motor?(r.equivalence||code(r.value)):uebraQualitativeGrade(r.value)):score(r.value)]);
  const specials=meta.specials||[];
  const date=model.calendar?fmtDate(model.calendar['p'+(model.p==='p1'?1:model.p==='p2'?2:1)+'_inicio'])+' – '+fmtDate(model.calendar['p'+(model.p==='p1'?1:model.p==='p2'?2:3)+'_fin']):'';
  const title=model.p==='term'&&!model.motor?'Informe trimestral (motor histórico)':periodName(c,model.t,model.p);
  const termTitle='T'+model.t+' · '+title;
  const school=model.inst?.institucion||'UNIDAD EDUCATIVA BENJAMÍN RAMÍREZ ARTEAGA';
  return '<article class="v738sheet"><div class="r8head"><img alt="Escudo institucional" src="'+escape(new URL('./logo-uebra.png',location.href).href)+'"><div class="r8school">'+escape(school)+'<br><span style="font-weight:400">Año lectivo '+YEAR+' · AMIE '+escape(model.inst?.amie||'')+'</span></div></div>'+
   '<h1>INFORME DE APRENDIZAJE</h1><div class="r8meta"><b>'+escape(title.toUpperCase())+'</b> · '+escape(names[model.t].toUpperCase())+' TRIMESTRE'+(date?'<br>'+escape(date):'')+'</div>'+
   '<div class="r8identity"><b>Estudiante:</b> '+escape(st.nombre)+'<br><b>Grado:</b> '+escape(c.nombre)+' &nbsp; <b>Jornada:</b> '+escape(c.jornada)+'</div>'+
   table(h,body)+(specials.length?'<h2>Valoraciones complementarias</h2>'+table(['Asignatura / componente','Valoración'],specials):'')+
   '<h2>Evaluación comportamental'+(combined?' · trimestre':'')+'</h2><div class="r8note">'+escape(meta.behavior|| (model.p==='term'?'Pendiente de registro trimestral':'Pendiente de validación en este parcial.'))+'</div>'+(combined?'<h2>Comportamiento · Parcial 3</h2><div class="r8note">'+escape(meta.behaviorP3||'Pendiente de validación en este parcial.')+'</div>':'')+
   '<h2>Recomendaciones para el aprendizaje y bienestar</h2><div class="r8note">'+escape(meta.recommendation||'Por completar por el tutor con la información validada.')+'</div>'+
   '<div class="r8sign"><span>DOCENTE TUTOR/A</span><span>MÁXIMA AUTORIDAD</span></div>'+
   '<div class="r8foot">UEBRA+ · '+escape(termTitle)+' · Informe institucional de seguimiento; no reemplaza el documento oficial del SIEE. '+(model.preview?'Consulta preliminar: '+escape(model.preview)+'. ':'')+'Las valoraciones pendientes no son cero. '+(model.p!=='term'?'Los componentes sin registro por parcial no se extrapolan desde el trimestre. ':'')+'Verificar antes de entregar.</div></article>';
 }
 async function prepare(c,t,p,students,roster,live,progress){
  const check=()=>{if(!live())throw Error('La consulta cambió. Vuelva a generar el informe.')};
  const payload=async st=>verifyPayload(await rpc('learning_report_data',{p_student_id:st.id}),c,st);
  const first=await payload(students[0]);check();
  let model={inst:first.institucion,c,t,p,motor:false,calendar:null,preview:''};
  const closure=await rpc('v68_status',{p_course_id:c.id});check();
  if(!Array.isArray(closure))throw Error('No se pudo verificar el cierre de los períodos.');
  const locked=n=>closure.some(x=>x.course_id===c.id&&x.anio_lectivo===YEAR&&Number(x.trimestre)===n&&x.bloqueado===true);
  if(p==='annual'&&![1,2,3].every(locked))throw Error('El informe final anual se habilita cuando los tres trimestres del curso están cerrados.');
  if(p==='term'&&!locked(t))model.preview='trimestre abierto';
  const all=()=>({p_course_id:c.id,p_trimestre:t});
  const getSubjects=first.informe.asignaturas;
  const components=new Map();
  if(t!==1&&p!=='annual'){
   const calls=[];
   const seen=new Set();
   for(const g of getSubjects){
    const key=idKey(g);if(!key||seen.has(key))throw Error('Asignaturas incompletas o duplicadas.');seen.add(key);
    const a={course_id:c.id,asignatura:g.asignatura||g.asignatura_normalizada};
    calls.push({a,key});
   }
   const states=[];
   for(const {a,key} of calls){
    const state=await rpc('v732_context',{...all(),p_asignatura:a.asignatura});check();
    if(!state||typeof state.activo!=='boolean'||typeof state.elegible!=='boolean')throw Error('No se pudo verificar el motor de '+a.asignatura);
    if(state.activo&&(!state.elegible||state.calendario?.aprobado!==true||state.calendario.anio_lectivo!==YEAR||Number(state.calendario.trimestre)!==t))throw Error('Calendario del motor no confirmado.');
    states.push({a,key,state});
   }
   const eligible=states.filter(x=>x.state.elegible),active=eligible.filter(x=>x.state.activo);
   model.motor=active.length>0&&active.length===eligible.length;
   model.soloProyecto=active.length>0&&active.every(x=>x.state.modelo_sumativo==='SOLO_PROYECTO');
   if(p!=='term'&&!model.motor)throw Error('Los informes por parcial requieren el motor MIEE activo en este curso y trimestre.');
   if(active.length&&active.length!==eligible.length)throw Error('Activación inconsistente. Revise la configuración del curso.');
   if(model.motor){model.calendar=active[0].state.calendario;
    const dateKey='p'+(p==='p1'?1:p==='p2'?2:3)+'_fin';
    if(p!=='term'&&ecuadorDate()<model.calendar[dateKey.replace('_fin','_inicio')])model.preview='el parcial aún no ha iniciado';
    else if(p!=='term'&&ecuadorDate()<=model.calendar[dateKey])model.preview='el parcial aún está en curso';
    for(const {a,key} of active){
     progress('Consultando '+a.asignatura+'…');
     const rr=await rpc('v732_roster',{...all(),p_asignatura:a.asignatura});check();
     if(!Array.isArray(rr)||new Set(rr.map(x=>x.student_id)).size!==rr.length)throw Error('Respuesta de notas incompleta.');
     const map=new Map(rr.map(x=>[x.student_id,x]));
     if(roster.some(s=>!map.has(s.id)))throw Error('La nómina del motor no coincide con la matrícula vigente.');
     components.set(key,map);
    }
   }
  }
  const behaviorMap=new Map(),socioMap=new Map();
  if(t!==1&&p!=='annual'&&model.motor&&(p!=='term'||elemental(c))){
   const pn=p==='p1'?1:p==='p2'?2:3;
   progress('Consultando comportamiento del parcial '+pn+'…');
   const b=V751.verify(await rpc('v751_list',{...all(),p_parcial:pn}),c.id,t,pn);check();
   if(!same(b.alumnos,roster))throw Error('La nómina de comportamiento no coincide con la matrícula vigente.');
   for(const row of b.alumnos)if(row.validada&&row.legacy.revision>0){behaviorMap.set(row.id,row.legacy);const qual=socioLocal(b.skills.map(k=>row.cells[k.codigo]?.valor)).qual;if(qual)socioMap.set(row.id,qual);}
  }
  let recommendations=new Map();
  if(t!==1&&p!=='annual'&&model.motor){
   const pn=p==='p1'?1:p==='p2'?2:0;
   progress('Consultando recomendaciones validadas…');
   const data=await rpc('v740_report',{...all(),p_parcial:pn});check();
   recommendations=V740.reportMap(data,c.id,t,pn);
   if(!same(data.alumnos,roster))throw Error('La nómina de recomendaciones no coincide con la matrícula vigente.');
  }
  const documents=[],exportRows=[];
  for(let i=0;i<students.length;i++){
   const st=students[i];check();progress('Preparando informe '+(i+1)+' de '+students.length+'…');
   if(t===1||p==='annual'){
    const r=await uebraPrepareLearningReport(i===0?first:await payload(st),p==='annual'?3:1);check();
    documents.push(academicReportHtml(r,p==='annual'?3:1));
    continue;
   }
   // For a partial only use the server's p1/p2; do not substitute a trimester or NAP total.
   const partial=p!=='term';
   const d=partial?first.informe:(await uebraPrepareLearningReport(i===0?first:await payload(st),t)).informe;check();
   const sorted=[...d.asignaturas].sort((a,b)=>docSubjectOrderForCourse(a.asignatura_normalizada||a.asignatura,c.nombre)-docSubjectOrderForCourse(b.asignatura_normalizada||b.asignatura,c.nombre));
   const rows=sorted.filter(g=>!partial||components.has(idKey(g))).map(g=>{
    const comp=components.get(idKey(g))?.get(st.id);
    const raw=partial?comp?.[p]:comp?comp.total:g['trimestre_'+t];
    return {name:label(g),value:val(raw),p1:comp?.p1,p2:comp?.p2,p3:comp?.p3,equivalence:comp?.equivalencia,formativa:comp?.formativa,sumativa:comp?.sumativa};
   });
   if(!rows.length)throw Error('No hay asignaturas disponibles para el informe.');
   const sp=d.especiales||{},specials=[];
   if(!partial){
    if(sp.animacion_lectura?.aplica)specials.push(['Animación a la Lectura',uebraQualitativeGrade(sp.animacion_lectura['trimestre_'+t])]);
    if(sp.ovp?.aplica)specials.push(['Orientación Vocacional y Profesional',sp.ovp['trimestre_'+t]??'Pendiente']);
    for(const o of d.optativas_tercero_bgu||[])specials.push([label(o),uebraQualitativeGrade(o['trimestre_'+t])]);
   }
   if(partial&&socioMap.has(st.id))specials.push(['Acompañamiento Integral en el Aula',socioMap.get(st.id)]);
   const bp=behaviorMap.get(st.id);
   const behavior=partial?bp?.descripcion:sp.comportamiento?.['trimestre_'+t];
   documents.push(renderSheet(c,st,model,rows,{specials,behavior,behaviorP3:!partial?bp?.descripcion:null,
    recommendation:V740.resolve(recommendations.get(st.id),partial?bp?.recomendacion:bp?.recomendacion?'Parcial 3: '+bp.recomendacion:null)}));
   for(const row of rows)exportRows.push({student:st,subject:row.name,value:row.value,p1:row.p1,p2:row.p2,p3:row.p3});
  }
  check();const fresh=await v64Roster(c.id);check();if(!same(fresh,roster))throw Error('La matrícula vigente cambió. No se generó ningún documento.');
  return {documents,exportRows,model,legacy:t===1||p==='annual'};
 }
 async function open(){
  if(!admin()){toast('Solo administración puede abrir este módulo.',true);return}
  const host=$('#adminBody'),owner=profile.id,root=document.createElement('div');root.className='card v738-panel';host.replaceChildren(root);
  const live=()=>root.isConnected&&admin()&&profile.id===owner;
  root.textContent='Cargando cursos…';
  try{
   const courses=(await r7Read('courses','id,nombre,jornada,activo',q=>q.eq('activo',true))).sort(compare);if(!live())return;
   root.innerHTML='<style>'+css+'</style><h2>Documentos Académicos</h2><div class="v738-filters"><label>Documento<select id="docType"><option value="report">Informe de aprendizaje</option><option value="annual">Informe final anual</option><option value="certificate">Certificado de promoción</option></select></label><label>Grado y jornada<select id="docCourse"><option value="">Seleccione…</option>'+courses.map(c=>'<option value="'+escape(c.id)+'">'+escape(c.nombre)+' · '+escape(c.jornada)+'</option>').join('')+'</select></label><label id="r8TermLabel">Trimestre<select id="r8Term"><option value="1">Primero</option><option value="2">Segundo</option><option value="3">Tercero</option></select></label><label id="r8PeriodLabel">Tipo de informe<select id="r8Period"></select></label><label id="r8StudentLabel">Estudiante<select id="docStudent" disabled><option value="">Seleccione el curso</option></select></label></div><p class="muted" id="r8Info" role="status"></p><div class="v738-actions"><button id="docPreview" class="primary" disabled>Ver documento individual</button><button id="docAll" disabled>Descargar todo el grado / PDF</button><button id="r8Excel" disabled>Excel de resultados</button><button id="r8Qual" hidden>Abrir informes cualitativos</button></div><div class="v738-result" id="docResult" aria-live="polite"></div>';
   const q=id=>root.querySelector('#'+id),sel=q('docCourse'),type=q('docType'),term=q('r8Term'),part=q('r8Period'),student=q('docStudent'),info=q('r8Info'),out=q('docResult'),single=q('docPreview'),all=q('docAll'),xl=q('r8Excel'),qual=q('r8Qual');
   term.value=String(V73Transition.currentTerm(ecuadorDate()));
   let roster=[],seq=0,rosterSeq=0,busy=false,loaded='';
   const course=()=>courses.find(c=>c.id===sel.value);
   const refreshButtons=()=>{
    const c=course(),isEarly=c&&early(c),ready=!!c&&loaded===c.id&&roster.length>0&&!busy&&!isEarly;
    single.disabled=!ready||!student.value;all.disabled=!ready;xl.hidden=type.value!=='report'||Number(term.value)===1||!!isEarly;xl.disabled=!ready||xl.hidden;
    qual.hidden=!isEarly;q('r8StudentLabel').hidden=!!isEarly;q('r8TermLabel').hidden=type.value!=='report';q('r8PeriodLabel').hidden=type.value!=='report';
    info.textContent=isEarly?'Inicial y Preparatoria: el registro cualitativo disponible es trimestral. Abra el módulo existente; no se generan parciales a partir de notas trimestrales.':type.value==='annual'?'Disponible después del cierre de los tres trimestres del curso.':type.value==='certificate'?'Se conserva el formato existente.':Number(term.value)===1?'Formato histórico del primer trimestre, sin resultados posteriores.':'Informe institucional de seguimiento. El documento oficial se emite en SIEE.';
   };
   const periods=()=>{const c=course()||{nombre:''},old=part.value;part.innerHTML=periodOptions(c,Number(term.value)).map(([v,n])=>'<option value="'+v+'">'+escape(n)+'</option>').join('');if([...part.options].some(o=>o.value===old))part.value=old};
   const reset=()=>{seq++;out.replaceChildren();periods();refreshButtons()};
   const load=async()=>{reset();const token=++rosterSeq,c=course();roster=[];loaded='';academicDocumentStudents=[];student.disabled=true;student.innerHTML='<option value="">'+(c?'Cargando estudiantes…':'Seleccione el curso')+'</option>';refreshButtons();if(!c||early(c)){student.innerHTML='<option value="">Seleccione el curso</option>';return}
    try{const rs=await v64Roster(c.id);if(!live()||rosterSeq!==token||sel.value!==c.id)return;roster=rs;academicDocumentStudents=rs;loaded=c.id;student.innerHTML='<option value="">Seleccione…</option>'+rs.map(s=>'<option value="'+escape(s.id)+'">'+escape(s.nombre)+'</option>').join('');student.disabled=false;refreshButtons()}catch(e){if(live()&&rosterSeq===token){out.textContent=e.message;refreshButtons()}}};
   function setBusy(v){busy=v;for(const e of [sel,type,term,part,student])e.disabled=v||(e===student&&loaded!==sel.value);refreshButtons()}
   async function generate(kind){
    if(!live()||busy)return;const c=course(),t=Number(term.value),p=type.value==='annual'?'annual':part.value,studentID=student.value,token=++seq;
    if(!c||early(c)||loaded!==c.id||!roster.length)return;
    if(type.value==='certificate'){if(kind==='single')return previewSelectedAcademicDocument();if(kind==='all')return printAllSelectedAcademicDocuments();return}
    const chosen=kind==='single'?roster.filter(x=>x.id===studentID):[...roster];if(!chosen.length)return;
    const ok=()=>live()&&token===seq&&sel.value===c.id;let win;
    if(kind==='all'){win=window.open('','_blank');if(!win){toast('Permite ventanas emergentes para imprimir los informes.',true);return}win.document.write('<p>Preparando informes…</p>');win.document.close()}
    setBusy(true);out.textContent='Consultando notas…';
    try{
     const a=await prepare(c,p==='annual'?3:t,p,chosen,roster,ok,m=>{if(ok())out.textContent=m});if(!ok())throw Error('Consulta cancelada.');
     if(kind==='excel'){
      if(!a.exportRows.length)throw Error('No hay resultados para exportar.');
      if(!await uebraEnsureExportLibrary('ExcelJS'))throw Error('Biblioteca Excel no disponible.');
      if(!ok())throw Error('Consulta cancelada.');
      const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('RESULTADOS');
      ws.columns=[{header:'Estudiante',width:45},{header:'Cédula',width:18},{header:'Asignatura',width:32},{header:'Resultado',width:15}];
      for(const r of a.exportRows)ws.addRow([r.student.nombre,String(r.student.cedula||''),r.subject,r.value===null?null:r.value]);
      ws.getColumn(4).numFmt='0.00';ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF173B60'}};ws.views=[{state:'frozen',ySplit:1}];
      const n=wb.addWorksheet('INFORMACIÓN');n.addRows([['Año lectivo',YEAR],['Curso',c.nombre],['Jornada',c.jornada],['Trimestre',t],['Informe',periodName(c,t,p)],['Uso','Seguimiento institucional; verificar antes de transferir al SIEE. No es plantilla de importación oficial.'],['Pendientes','Celda vacía']]);n.getColumn(1).width=22;n.getColumn(2).width=80;
      const bytes=await wb.xlsx.writeBuffer();if(!ok())throw Error('Consulta cancelada.');
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),link=document.createElement('a');link.href=url;link.download=('Informe_'+c.nombre+'_'+c.jornada+'_T'+t+'_'+p+'.xlsx').replace(/\s+/g,'_');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);out.textContent='Excel generado.';return;
     }
     const html=a.documents.join(''),printCss=a.legacy?academicPrintCss():'@page{size:A4 portrait;margin:11mm}body{margin:0;background:white}*{box-sizing:border-box}'+sheetCss+'@media print{*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}';
     const title='UEBRA+ · '+periodName(c,t,p);
     const print=async w=>{w.document.open();w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>'+escape(title)+'</title><style>'+printCss+'</style></head><body>'+html+'</body></html>');w.document.close();await Promise.all([...w.document.images].map(im=>im.decode?.().catch(()=>{})||Promise.resolve()));if(!ok()){w.close();return}w.focus();w.print()};
     if(kind==='all'){out.textContent=a.documents.length+' informes preparados en un solo PDF.';await print(win)}
     else{out.innerHTML='<button class="primary" id="r8Print">Imprimir / Guardar PDF</button><div class="v738-preview"><style>'+(a.legacy?academicPrintCss().replace('@page{size:A4 portrait;margin:10mm 12mm}','').replace('body{font-family:Arial,sans-serif;color:#111;margin:0;background:#fff}',''):sheetCss)+'</style>'+html+'</div>';q('r8Print').onclick=()=>{if(!ok())return;const w=window.open('','_blank');if(!w){toast('Permite ventanas emergentes.',true);return}print(w).catch(e=>{w.close();toast(e.message,true)})}}
    }catch(e){if(win&&!win.closed)win.close();if(ok())out.textContent='No se pudo generar: '+e.message}
    finally{if(live())setBusy(false)}
   }
   sel.onchange=load;type.onchange=reset;term.onchange=reset;part.onchange=reset;student.onchange=()=>{seq++;out.replaceChildren();refreshButtons()};single.onclick=()=>generate('single');all.onclick=()=>generate('all');xl.onclick=()=>generate('excel');qual.onclick=()=>{const c=course();if(c&&early(c)&&live())window.v72QualManagement(c.id)};
   periods();refreshButtons();
   v63Mount(host,()=>sel.value);
   v631Mount(host,()=>sel.value);
   const acta=host.querySelector('#v631Actas [data-course]');if(acta)for(const o of [...acta.options])if(courses.some(c=>c.id===o.value&&early(c)))o.remove();
  }catch(e){if(live())root.textContent='No se pudo cargar el módulo: '+e.message}
 }
 return Object.freeze({open,rank,early,elemental,periodOptions,periodName,compare,score,code,prepare,renderSheet});
})();
if(typeof module==='object'&&module.exports)module.exports=V738;
