/* V72.1 — archivo de consulta de insumos y valoraciones. Solo lecturas con RLS existente. */
(()=>{
'use strict';
const text=v=>String(v??'');
const fold=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const safe=v=>text(v).normalize('NFC').replace(/[^\p{L}\p{N}._-]+/gu,'_').replace(/^\.+/,'').slice(0,80)||'Sin_nombre';
const key=(...v)=>JSON.stringify(v);
const termName=t=>t==='all'?'T1-T3':'T'+t;
const onTerm=(r,t)=>t==='all'||Number(r.trimestre)===Number(t);
const groupBy=(rows,fn)=>{const m=new Map();for(const r of rows){const k=fn(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return m};
const byId=rows=>new Map(rows.map(r=>[r.id,r]));
const admin=()=>profile?.rol==='ADMIN'&&profile?.activo===true;
const present=v=>v!==undefined&&v!==null&&(typeof v!=='string'||v.trim()!=='');
const strGrade=v=>{if(!present(v))return null;const n=Number(v);return Number.isFinite(n)?n:text(v)};
const primary=[
 ['courses',['id'],'id,clave,nombre,jornada,activo'],
 ['students',['id'],'id,course_id,nombre,cedula,estado'],
 ['teachers',['id'],'id,nombre,activo'],
 ['grade_items',['id'],'*'],
 ['student_grades',['id'],'*'],
 ['grade_improvements',['id'],'*'],
 ['project_grades',['course_id','student_id','asignatura','trimestre'],'*']
];
const extra=[
 ['reading_animation_assessments',['id'],'*'],
 ['reading_animation_assessment_parameters',['assessment_id','parametro_codigo'],'*'],
 ['reading_animation_scores',['assessment_id','student_id','parametro_codigo'],'*'],
 ['ovp_evaluations',['course_id','student_id','trimestre','indicador_codigo'],'*'],
 ['socioemotional_evaluations',['course_id','student_id','trimestre','habilidad_codigo'],'*']
];
function requireLive(live){if(!live()||!navigator.onLine)throw Error('Descarga cancelada: cambió la sesión, la pantalla o la conexión.')}
function ensureUnique(rows,keys,table){
 const found=new Set();
 for(const r of rows){
  if(keys.some(k=>r[k]===undefined||r[k]===null))throw Error(table+': falta una clave de registro.');
  const k=key(...keys.map(k=>r[k]));
  if(found.has(k))throw Error(table+': se detectó un registro duplicado durante la lectura.');
  found.add(k);
 }
}
async function stableRead(spec,live,update){
 const [table,keys,columns]=spec;
 const count=async()=>{requireLive(live);const r=await sb.from(table).select(columns,{count:'exact',head:true});requireLive(live);return !r.error&&Number.isInteger(r.count)?r.count:null};
 const read=async()=>{
  let rows=[],offset=0;
  for(;;){
   requireLive(live);
   let q=sb.from(table).select(columns);for(const k of keys)q=q.order(k,{ascending:true});
   const r=await q.range(offset,offset+499);requireLive(live);
   if(r.error)throw Error(table+': '+r.error.message);
   if(!Array.isArray(r.data))throw Error(table+': respuesta inválida.');
   if(!r.data.length)break;
   rows.push(...r.data);offset+=r.data.length;
   update(table+' · '+rows.length.toLocaleString('es-EC')+' filas leídas');
   if(offset>1000000)throw Error(table+': límite de seguridad de exportación.');
  }
  ensureUnique(rows,keys,table);return rows;
 };
 update('Consultando '+table+'…');
 const before=await count(),rows=await read(),after=await count();
 if(before!==null&&before!==rows.length||after!==null&&after!==rows.length)throw Error(table+': el conteo cambió durante la lectura; vuelve a generar el respaldo.');
 let verified='Conteo exacto visible antes y después';
 if(before===null||after===null){
  const repeat=await read();if(JSON.stringify(rows)!==JSON.stringify(repeat))throw Error(table+': las dos lecturas no coinciden.');
  verified='Doble lectura coincidente (conteo exacto no disponible)';
 }
 return {rows,verified};
}
function subjectLabel(item){return text(item.asignatura).trim()||'Sin asignatura'}
function sortCourses(a,b,rank){
 const shift=v=>fold(v)==='MATUTINA'?0:fold(v)==='VESPERTINA'?1:2;
 return shift(a.jornada)-shift(b.jornada)||text(a.jornada).localeCompare(text(b.jornada),'es')||rank(a.nombre)-rank(b.nombre)||text(a.nombre).localeCompare(text(b.nombre),'es')||text(a.clave).localeCompare(text(b.clave),'es')||text(a.id).localeCompare(text(b.id));
}
function selectCourses(data,scope,rank){
 const all=data.courses.slice().sort((a,b)=>sortCourses(a,b,rank));
 if(scope.kind==='course')return all.filter(c=>c.id===scope.course);
 if(scope.kind==='shift')return all.filter(c=>c.jornada===scope.shift);
 if(scope.kind==='all')return all;
 throw Error('Alcance no válido.');
}
function makeModel(data,scope,rank,exceptions){
 const courses=selectCourses(data,scope,rank);
 if(!courses.length)throw Error('No hay cursos para el alcance seleccionado.');
 const directory=byId(data.students),teachers=byId(data.teachers),courseDirectory=byId(data.courses),itemDirectory=byId(data.grade_items),gradeDirectory=byId(data.student_grades);
 const courseIds=new Set(courses.map(c=>c.id));
 // Los registros se vinculan por ID de insumo, no por el grado actual del estudiante.
 // Conserva la procedencia original aunque el alumno se haya trasladado.
 for(const i of data.grade_items)if(!courseDirectory.has(i.course_id))throw Error('Hay un insumo cuyo curso no está visible; no se puede certificar su alcance.');
 for(const g of data.student_grades)if(!itemDirectory.has(g.grade_item_id))throw Error('Hay calificaciones cuyos insumos no están visibles; revisa los permisos antes de respaldar.');
 for(const m of data.grade_improvements)if(!gradeDirectory.has(m.student_grade_id))throw Error('Hay mejoramientos cuyas notas originales no están visibles.');
 for(const p of data.project_grades)if(!courseDirectory.has(p.course_id))throw Error('Hay aportes cuyo curso no está visible.');
 const selectedItems=data.grade_items.filter(i=>courseIds.has(i.course_id)&&onTerm(i,scope.term));
 const selectedItemIds=new Set(selectedItems.map(i=>i.id));
 const selectedGrades=data.student_grades.filter(g=>selectedItemIds.has(g.grade_item_id));
 const selectedGradeIds=new Set(selectedGrades.map(g=>g.id));
 const selectedImprovements=data.grade_improvements.filter(m=>selectedGradeIds.has(m.student_grade_id));
 const selectedProjects=data.project_grades.filter(g=>courseIds.has(g.course_id)&&onTerm(g,scope.term));
 const itemsByCourse=groupBy(selectedItems,i=>i.course_id),gradesByItem=groupBy(selectedGrades,g=>g.grade_item_id),improvementsByGrade=groupBy(selectedImprovements,m=>m.student_grade_id),projectsByCourse=groupBy(selectedProjects,g=>g.course_id);
 const studentsByCourse=groupBy(data.students,s=>s.course_id);
 const animations=(data.reading_animation_assessments||[]).filter(x=>courseIds.has(x.course_id)&&onTerm(x,scope.term)),animationByCourse=groupBy(animations,x=>x.course_id),animationScores=groupBy(data.reading_animation_scores||[],x=>x.assessment_id),animationParams=groupBy(data.reading_animation_assessment_parameters||[],x=>x.assessment_id);
 const ovp=groupBy((data.ovp_evaluations||[]).filter(x=>onTerm(x,scope.term)),x=>x.course_id),socio=groupBy((data.socioemotional_evaluations||[]).filter(x=>onTerm(x,scope.term)),x=>x.course_id);
 const models=courses.map(c=>{
  const items=(itemsByCourse.get(c.id)||[]).slice().sort((a,b)=>Number(a.trimestre)-Number(b.trimestre)||subjectLabel(a).localeCompare(subjectLabel(b),'es')||text(a.fecha).localeCompare(text(b.fecha))||text(a.id).localeCompare(text(b.id)));
  const grades=items.flatMap(i=>gradesByItem.get(i.id)||[]),improvements=grades.flatMap(g=>improvementsByGrade.get(g.id)||[]),projects=projectsByCourse.get(c.id)||[];
  const assessments=animationByCourse.get(c.id)||[],scores=assessments.flatMap(a=>animationScores.get(a.id)||[]),params=assessments.flatMap(a=>animationParams.get(a.id)||[]);
  const o=ovp.get(c.id)||[],s=socio.get(c.id)||[];
  const ids=new Set([...(studentsByCourse.get(c.id)||[]).map(x=>x.id),...grades.map(x=>x.student_id),...projects.map(x=>x.student_id),...scores.map(x=>x.student_id),...o.map(x=>x.student_id),...s.map(x=>x.student_id)]);
  if([...ids].some(x=>!directory.has(x)))exceptions.push(c.nombre+' · '+c.jornada+': hay registros con estudiante no visible; se conserva su ID.');
  const students=[...ids].map(id=>directory.get(id)||{id,nombre:'Estudiante no visible',cedula:null,estado:'NO VISIBLE',course_id:null}).sort((a,b)=>text(a.nombre).localeCompare(text(b.nombre),'es')||text(a.id).localeCompare(text(b.id)));
  const teacherIds=new Set([...items,...projects,...assessments].map(x=>x.teacher_id).filter(Boolean));
  if([...teacherIds].some(id=>!teachers.has(id)))exceptions.push(c.nombre+' · '+c.jornada+': hay docentes no visibles; se conserva su ID.');
  return {course:c,students,teachers:[...teacherIds].map(id=>teachers.get(id)||{id,nombre:'Docente no visible'}),items,grades,improvements,projects,assessments,scores,params,ovp:o,socio:s,qual:null};
 });
 return models;
}
function getWorkbookRows(m){
 const students=byId(m.students),teachers=byId(m.teachers),items=byId(m.items),grades=byId(m.grades),assessments=byId(m.assessments);
 const student=id=>students.get(id)||{id,nombre:'Estudiante no visible',estado:'NO VISIBLE'};
 const teacher=id=>teachers.get(id)?.nombre||text(id);
 const who=id=>{const s=student(id);return [text(s.cedula),s.nombre,s.estado||'',s.id]};
 const notes=m.grades.map(g=>{const i=items.get(g.grade_item_id);return [Number(i.trimestre),subjectLabel(i),teacher(i.teacher_id),...who(g.student_id),i.nombre,i.tipo,i.fecha||'',i.activo===false?'INACTIVO':'ACTIVO',strGrade(g.nota),present(g.nota)?'GUARDADA':'VALOR VACÍO',g.observacion||'',g.id,i.id,g.updated_at||g.created_at||'']});
 const imp=m.improvements.map(x=>{const g=grades.get(x.student_grade_id),i=items.get(g.grade_item_id);return [Number(i.trimestre),subjectLabel(i),teacher(i.teacher_id),...who(g.student_id),i.nombre,strGrade(g.nota),x.modalidad||'',strGrade(x.nota_trabajo_refuerzo),strGrade(x.nota_evaluacion_mejora),x.id,x.student_grade_id,x.updated_at||x.created_at||'']});
 const apps=m.projects.map(x=>[Number(x.trimestre),x.asignatura,teacher(x.teacher_id),...who(x.student_id),strGrade(x.nota_aporte),x.id||'',x.updated_at||x.created_at||'']);
 const anim=m.scores.map(x=>{const a=assessments.get(x.assessment_id);return [Number(a.trimestre),teacher(a.teacher_id),...who(x.student_id),a.nombre,a.fecha||'',x.parametro_codigo,strGrade(x.nota),a.id]});
 const special=x=>[Number(x.trimestre),...who(x.student_id),x.indicador_codigo||x.habilidad_codigo||'',x.valor??null];
 const qual=[];
 if(m.qual){
  const catalog=new Map(m.qual.catalogo.map(x=>[key(Number(x.grupo),Number(x.indicador)),x]));
  for(const r of m.qual.registros){
   if(Number(r.grupo)<1)continue;
   for(const [code,value] of Object.entries(r.notas||{})){
    const d=catalog.get(key(Number(r.grupo),Number(code)));
    qual.push([Number(r.trimestre),...who(r.student_id),r.grupo,d?.area||'',d?.ambito||'',code,d?.descripcion||'',value,r.resumen??null,r.anual??null,r.revision??null,r.actualizado_en||'']);
   }
  }
 }
 return {notes,imp,apps,anim,ovp:m.ovp.map(special),socio:m.socio.map(special),qual};
}
function addSheet(wb,name,headers,rows,widths){
 if(headers.length>16384||rows.length>1048575)throw Error('Excel: se excedió el límite de hoja '+name);
 const ws=wb.addWorksheet(name,{views:[{state:'frozen',xSplit:Math.min(3,headers.length-1),ySplit:1}]});
 ws.addRow(headers);
 const header=ws.getRow(1);header.height=50;header.eachCell(c=>{c.font={name:'Century Gothic',bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF173F6B'}};c.alignment={wrapText:true,vertical:'middle'}});
 headers.forEach((h,i)=>{ws.getColumn(i+1).width=widths?.[i]||(/ESTUDIANTE|DOCENTE|DESCRIPCION|INSUMO|OBSERVACION|AMBITO/.test(fold(h))?39:/ID/.test(h)?39:21);if(fold(h)==='CEDULA')ws.getColumn(i+1).numFmt='@'});
 for(const vals of rows)ws.addRow(vals.map(v=>v===undefined?null:v));
 ws.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,ws.rowCount),column:headers.length}};
 return ws;
}
function worksheetName(n,term,subject){
 const clean=text(subject).replace(/[\\/\[\]:*?]/g,' ').replace(/^'+|'+$/g,'').trim()||'Materia';
 return ('T'+term+' '+String(n).padStart(2,'0')+' '+clean).slice(0,31).replace(/'+$/,'').trim();
}
function buildWorkbook(m,scope){
 const wb=new ExcelJS.Workbook();wb.creator='UEBRA+';wb.subject='Respaldo detallado de insumos';const c=m.course,r=getWorkbookRows(m);
 const identity=['Cédula','Estudiante','Estado actual','ID estudiante'];
 const stats=[['Institución','Unidad Educativa Benjamín Ramírez Arteaga'],['Curso',c.nombre],['Jornada',c.jornada],['Estado curso',c.activo===false?'INACTIVO':'ACTIVO'],['Trimestres',termName(scope.term)],['Insumos',m.items.length],['Registros formativos',m.grades.length],['Mejoramientos',m.improvements.length],['Aportes',m.projects.length],['Animación (registros)',m.scores.length],['OVP (registros)',m.ovp.length],['Acompañamiento (registros)',m.socio.length],['Destrezas cualitativas (valores)',r.qual.length],['Origen','Registros visibles por RLS; las lecturas no son una instantánea.'],['Matriz','Nota original realmente guardada; el cero es una nota, la celda vacía no.'],['Alcance','La matriz incluye el listado actual y los estudiantes que tienen notas del insumo.'],['Privacidad','Uso institucional reservado; no compartir públicamente.']];
 addSheet(wb,'Resumen',['Dato','Valor'],stats,[38,87]);
 const noteCount=groupBy(m.grades,g=>g.grade_item_id);
 const teachers=byId(m.teachers);
 addSheet(wb,'Insumos',['Trimestre','Asignatura','Docente','Insumo','Tipo','Descripción','Fecha','Estado','Registros de nota','ID insumo','ID docente'],m.items.map(i=>[Number(i.trimestre),subjectLabel(i),teachers.get(i.teacher_id)?.nombre||text(i.teacher_id),i.nombre,i.tipo,i.descripcion||'',i.fecha||'',i.activo===false?'INACTIVO':'ACTIVO',(noteCount.get(i.id)||[]).length,i.id,i.teacher_id]));
 addSheet(wb,'Notas guardadas',['Trimestre','Asignatura','Docente',...identity,'Insumo','Tipo','Fecha','Estado insumo','Nota original','Estado registro','Observación','ID nota','ID insumo','Actualización'],r.notes);
 addSheet(wb,'Mejoramientos',['Trimestre','Asignatura','Docente',...identity,'Insumo','Nota original','Modalidad','Trabajo de refuerzo','Evaluación de mejora','ID mejora','ID nota','Actualización'],r.imp);
 addSheet(wb,'Aportes de proyectos',['Trimestre','Asignatura','Docente',...identity,'Nota aporte','ID aporte','Actualización'],r.apps);
 if(m.assessments.length||m.scores.length)addSheet(wb,'Animación a la lectura',['Trimestre','Docente',...identity,'Evaluación','Fecha','Código parámetro','Nota','ID evaluación'],r.anim);
 if(m.ovp.length)addSheet(wb,'OVP',['Trimestre',...identity,'Código indicador','Valor registrado'],r.ovp);
 if(m.socio.length)addSheet(wb,'Acompañamiento',['Trimestre',...identity,'Código habilidad','Valor registrado'],r.socio);
 if(m.qual)addSheet(wb,'Destrezas cualitativas',['Trimestre',...identity,'Grupo','Área','Ámbito','Código','Destreza','Valor registrado','Resumen guardado','Anual guardado','Revisión','Actualización'],r.qual);
 // Por materia y trimestre, una matriz práctica de las notas originales, como el registro docente.
 const grouped=groupBy(m.items,i=>key(Number(i.trimestre),subjectLabel(i)));
 const gradeMap=new Map();
 for(const g of m.grades){const k=key(g.grade_item_id,g.student_id);if(gradeMap.has(k))throw Error('Más de una nota visible para el mismo insumo y estudiante.');gradeMap.set(k,g)}
 const students=byId(m.students),gradesByItem=groupBy(m.grades,g=>g.grade_item_id);
 let n=0;
 for(const items of grouped.values()){
  // Divide matrices excepcionalmente amplias, sin omitir insumos.
  for(let start=0;start<items.length;start+=300){
   const chunk=items.slice(start,start+300),first=chunk[0],ids=new Set(m.students.filter(s=>s.course_id===c.id).map(s=>s.id));
   for(const i of chunk)for(const g of gradesByItem.get(i.id)||[])ids.add(g.student_id);
   const roster=[...ids].map(id=>students.get(id)).sort((a,b)=>text(a.nombre).localeCompare(text(b.nombre),'es')||text(a.id).localeCompare(text(b.id)));
   const headers=['N.º','Cédula','Estudiante','Estado actual','ID estudiante',...chunk.map((i,j)=>'I'+(start+j+1)+' · '+i.nombre+' · '+(i.fecha||'Sin fecha')+' · '+(teachers.get(i.teacher_id)?.nombre||text(i.teacher_id))+(i.activo===false?' [INACTIVO]':''))];
   const values=roster.map((s,i)=>[i+1,text(s.cedula),s.nombre,s.estado||'',s.id,...chunk.map(item=>strGrade(gradeMap.get(key(item.id,s.id))?.nota))]);
   addSheet(wb,worksheetName(++n,first.trimestre,subjectLabel(first)),headers,values,[7,17,42,20,39,...chunk.map(()=>27)]);
  }
 }
 return wb;
}
function rawCourse(m){
 return {curso:m.course,estudiantes:m.students,docentes:m.teachers,grade_items:m.items,student_grades:m.grades,grade_improvements:m.improvements,project_grades:m.projects,reading_animation_assessments:m.assessments,reading_animation_assessment_parameters:m.params,reading_animation_scores:m.scores,ovp_evaluations:m.ovp,socioemotional_evaluations:m.socio,v70_qualitative_visibles:m.qual?{catalogo:m.qual.catalogo,registros:m.qual.registros,anio:m.qual.anio}:null};
}
async function readQualitative(m,scope,live){
 if(m.course.activo!==true)return null; // La RPC V70 no admite cursos inactivos.
 requireLive(live);
 const r=await window.v72ReadQualitative(m.course.id);requireLive(live);
 if(!r||!Array.isArray(r.registros)||!Array.isArray(r.catalogo)||!Array.isArray(r.estudiantes))throw Error('Respuesta cualitativa incompleta.');
 const roster=byId(m.students);
 for(const s of r.estudiantes)if(!roster.has(s.id)){m.students.push({...s,course_id:m.course.id,estado:'ACTIVO'});roster.set(s.id,s)}
 return {anio:r.anio,catalogo:r.catalogo,registros:r.registros.filter(x=>Number(x.grupo)>0&&onTerm(x,scope.term))};
}
function counts(m){return {insumos:m.items.length,notas_formativas:m.grades.length,mejoras_formativas:m.improvements.length,aportes:m.projects.length,animacion:m.scores.length,ovp:m.ovp.length,acompanamiento:m.socio.length,registros_cualitativos:m.qual?.registros.length??null}}
async function packageBackup(scope,env){
 const {live,update,rank,early}=env;
 requireLive(live);
 const manifest={version:'V72.1',inicio:new Date().toISOString(),alcance:scope,fuente:'Registros visibles por las políticas RLS; consultas sucesivas, sin instantánea de la base de datos.',tablas:{},cursos:[],advertencias:[],errores_auxiliares:[]};
 const data={};
 for(const spec of primary){
  const result=await stableRead(spec,live,update);
  data[spec[0]]=result.rows;manifest.tablas[spec[0]]={filas_visibles:result.rows.length,verificacion:result.verified};
 }
 for(const spec of extra){
  requireLive(live);
  try{
   const result=await stableRead(spec,live,update);data[spec[0]]=result.rows;manifest.tablas[spec[0]]={filas_visibles:result.rows.length,verificacion:result.verified};
  }catch(e){requireLive(live);manifest.errores_auxiliares.push(spec[0]+': '+e.message);manifest.tablas[spec[0]]={error:e.message};data[spec[0]]=[]}
 }
 if(data.reading_animation_scores.length&&!data.reading_animation_assessments.length)manifest.errores_auxiliares.push('Animación a la lectura: se encontraron notas sin evaluaciones visibles.');
 if(data.reading_animation_assessments.length){
  const ids=new Set(data.reading_animation_assessments.map(a=>a.id));
  if(data.reading_animation_scores.some(r=>!ids.has(r.assessment_id)))manifest.errores_auxiliares.push('Animación a la lectura: hay notas cuya evaluación no está visible.');
 }
 const models=makeModel(data,scope,rank,manifest.errores_auxiliares);
 const zip=new JSZip(),paths=new Set();
 manifest.advertencias.push('El respaldo no incluye el historial de cambios de las auditorías, resultados de recuperación/supletorios ni configuraciones de proyectos; incluye las notas originales y mejoramientos formativos actualmente visibles.','En Inicial y Preparatoria la RPC V70 entrega únicamente los estudiantes con matrícula activa, grupos autorizados y año lectivo vigente. No se exportan recomendaciones ni certificados.');
 for(const [idx,m] of models.entries()){
  requireLive(live);const c=m.course;update('Generando '+(idx+1)+'/'+models.length+' · '+c.nombre+' · '+c.jornada);
  if(early(c)){
   if(c.activo!==true)manifest.advertencias.push(c.nombre+' · '+c.jornada+': cualitativas no consultadas porque el curso está inactivo.');
   else try{m.qual=await readQualitative(m,scope,live)}catch(e){requireLive(live);manifest.errores_auxiliares.push(c.nombre+' · '+c.jornada+' · Destrezas: '+e.message)}
  }
  let folder=safe(c.jornada)+'/'+String(rank(c.nombre)+1).padStart(2,'0')+'_'+safe(c.nombre)+(c.clave?'_'+safe(c.clave):'');
  if(paths.has(folder))folder+='_'+safe(c.id);if(paths.has(folder))throw Error('Nombre de curso duplicado.');
  paths.add(folder);
  const wb=buildWorkbook(m,scope),bytes=await wb.xlsx.writeBuffer();requireLive(live);
  const base='Notas_detalladas_'+safe(c.nombre)+'_'+safe(c.jornada)+'_'+termName(scope.term);
  zip.file(folder+'/'+base+'.xlsx',bytes);zip.file(folder+'/registros_originales.json',JSON.stringify(rawCourse(m),null,2));
  manifest.cursos.push({id:c.id,curso:c.nombre,jornada:c.jornada,activo:c.activo,ruta:folder,...counts(m)});
 }
 manifest.parcial=manifest.errores_auxiliares.length>0;
 manifest.fin_lectura=new Date().toISOString();
 zip.file('MANIFIESTO.json',JSON.stringify(manifest,null,2));
 zip.file('INDICE.txt',['UEBRA+ V72.1 · Respaldo detallado de insumos','Alcance: '+scope.kind+' | '+termName(scope.term),'Inicio: '+manifest.inicio,'Fin de lectura: '+manifest.fin_lectura,'Estado: '+(manifest.parcial?'PARCIAL — revisar MANIFIESTO.json':'Lecturas principales completadas; revisar alcance y límites en MANIFIESTO.json'),'Los Excel permiten consultar la nota original por estudiante, insumo, materia y trimestre. Los JSON conservan los registros visibles y sus identificadores.','No restaurar directamente en producción. Información confidencial.',...manifest.cursos.map(c=>c.ruta+' | insumos '+c.insumos+' | notas '+c.notas_formativas+' | mejoras '+c.mejoras_formativas+' | aportes '+c.aportes),...manifest.advertencias,...manifest.errores_auxiliares.map(e=>'ERROR: '+e)].join('\n'));
 update('Comprimiendo archivo…');
 const bytes=await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:3}},v=>{if(live())update('Comprimiendo '+Math.round(v.percent)+' %…')});requireLive(live);
 return {bytes,manifest};
}
function download(bytes,name,live){
 requireLive(live);const url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
window.v721MountInputBackup=function(root,options){
 if(!admin()||!root?.isConnected)return;
 const owner=profile.id,host=document.createElement('section');host.className='v721-backup';host.setAttribute('aria-label','Respaldo de notas por insumo');
 host.innerHTML='<div class="v721-backup-head"><div><h3>Respaldo de notas por insumo</h3><p class="muted">Excel con las notas originales y JSON de registros visibles. Incluye insumos inactivos y calificaciones conservadas de estudiantes retirados o trasladados.</p></div><label>Trimestres del respaldo<select data-backup="term"><option value="all">Todos (T1, T2 y T3)</option><option value="1">Primero</option><option value="2">Segundo</option><option value="3">Tercero</option></select></label></div><div class="v72-actions"><button data-backup="course">ZIP del grado</button><button data-backup="shift">ZIP de la jornada</button><button class="primary" data-backup="all">ZIP institucional detallado</button><button data-backup="cancel" hidden>Cancelar</button></div><p class="v721-privacy">Datos académicos confidenciales. Guarda el archivo en almacenamiento institucional protegido; no es una copia restaurable de Supabase.</p><div class="v72-status" data-backup="status" role="status" aria-live="polite"></div>';
 const controls=root.querySelector('[data-w="status"]');root.insertBefore(host,controls);
 const el=k=>host.querySelector('[data-backup="'+k+'"]'),courseSelect=root.querySelector('[data-w="course"]'),shiftSelect=root.querySelector('[data-w="shift"]');
 let busy=false,sequence=0;
 const baseLive=()=>root.isConnected&&host.isConnected&&profile?.id===owner&&admin()&&options.live();
 function sync(){el('course').disabled=busy||!courseSelect.value;el('shift').disabled=busy||!shiftSelect.value;el('all').disabled=busy;el('term').disabled=busy;el('cancel').hidden=!busy}
 sync();courseSelect.addEventListener('change',sync);shiftSelect.addEventListener('change',sync);
 el('cancel').onclick=()=>{sequence++;busy=false;el('status').textContent='Respaldo cancelado. No se descargó ningún archivo.';sync()};
 async function run(kind){
  if(busy||!baseLive()||!navigator.onLine)return;
  const scope={kind,course:kind==='course'?courseSelect.value:null,shift:kind==='shift'?shiftSelect.value:null,term:el('term').value};
  if(kind==='course'&&!scope.course||kind==='shift'&&!scope.shift)return;
  if(!confirm('¿Descargar calificaciones confidenciales en este equipo autorizado? El ZIP no es una copia restaurable de la base de datos.'))return;
  busy=true;const token=++sequence,live=()=>baseLive()&&sequence===token;
  const update=s=>{if(live())el('status').textContent=s};
  sync();update('Preparando componentes de descarga…');
  try{
   if(!await uebraEnsureExportLibrary('ExcelJS')||!await uebraEnsureExportLibrary('JSZip'))throw Error('No se pudieron cargar las bibliotecas de Excel o ZIP.');
   requireLive(live);
   const {bytes,manifest}=await packageBackup(scope,{live,update,rank:options.rank,early:options.early});
   requireLive(live);
   if(manifest.parcial&&!confirm('Los insumos principales se exportaron, pero hay '+manifest.errores_auxiliares.length+' incidencia(s) en los datos auxiliares. ¿Descargar el ZIP marcado PARCIAL?\n\n'+manifest.errores_auxiliares.slice(0,8).join('\n'))){update('No se descargó el respaldo parcial. '+manifest.errores_auxiliares.join(' | '));return}
   const selected=scope.kind==='course'?(manifest.cursos[0]?.curso+'_'+manifest.cursos[0]?.jornada):scope.kind==='shift'?scope.shift:'INSTITUCIONAL';
   const stamp=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),p=Object.fromEntries(stamp.map(x=>[x.type,x.value]));
   download(bytes,'UEBRA_'+(manifest.parcial?'PARCIAL_':'')+'RESPALDO_INSUMOS_'+safe(selected)+'_'+termName(scope.term)+'_'+p.year+p.month+p.day+'_'+p.hour+p.minute+p.second+'.zip',live);
   const sum=k=>manifest.cursos.reduce((n,c)=>n+Number(c[k]||0),0);
   update((manifest.parcial?'ZIP PARCIAL descargado. ':'ZIP descargado. ')+manifest.cursos.length+' cursos · '+sum('insumos')+' insumos · '+sum('notas_formativas')+' notas formativas · '+sum('aportes')+' aportes. Revisa MANIFIESTO.json.');
  }catch(e){if(live())update('No se generó el respaldo: '+e.message+'. No se descargaron archivos incompletos.')}
  finally{if(live()){busy=false;sync()}}
 }
 for(const kind of ['course','shift','all'])el(kind).onclick=()=>run(kind);
};
})();
