async function v59DownloadDetail(trim,btn){
 if(profile?.rol!=='ADMIN'||![1,2,3].includes(trim))return;
 const owner=profile.id,course={...consolidatedCourse},valid=()=>profile?.id===owner&&profile?.rol==='ADMIN'&&consolidatedCourse?.id===course.id&&btn.isConnected;
 btn.disabled=true;
 try{
  if(!(await uebraEnsureExportLibrary('ExcelJS'))||!valid())return;
  const active=await uebraExportReadAll(()=>sb.from('students').select('id,nombre,cedula').eq('course_id',course.id).eq('estado','ACTIVO').order('id'));
  active.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
  const subjects=[...new Map(consolidatedRows.map(r=>[r.asignatura_normalizada,r.asignatura])).values()];
  if(!active.length||!subjects.length)throw Error('No hay estudiantes o asignaturas.');
  const wb=new ExcelJS.Workbook();wb.creator='UEBRA+';
  const summary=wb.addWorksheet('Resumen');summary.addRow(['Estudiante','Asignatura','Formativa /10','Ponderación formativa','Aporte propio proyecto /10','Sumativa /10','Ponderación sumativa /3','Trimestral /10','Estado']);
  const number=v=>v==null?null:uebraExportGradeValue(v);
  const style=(ws,identity)=>{ws.views=[{state:'frozen',xSplit:identity,ySplit:1}];ws.getRow(1).height=55;ws.getRow(1).eachCell(c=>{c.font={name:'Century Gothic',bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF173F6B'}};c.alignment={wrapText:true,vertical:'middle'}});ws.columns.forEach((c,i)=>{c.width=i===0?38:23});ws.eachRow((r,i)=>{if(i>1)r.eachCell(c=>{c.font={name:'Century Gothic',size:10};if(typeof c.value==='number')c.numFmt='0.00';if(i%2===0)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF0F5FA'}}})});ws.autoFilter={from:{row:1,column:1},to:{row:ws.rowCount,column:ws.columnCount}}};
  for(const [idx,subject] of subjects.entries()){
   if(!valid())return;btn.textContent=`Consultando ${idx+1}/${subjects.length}…`;
   const r=await sb.rpc('uebra_v59_detail',{p_course_id:course.id,p_asignatura:subject,p_trimestre:trim});if(r.error)throw Error(subject+': '+r.error.message);if(!valid())return;
   const d=r.data;if(!d||!Array.isArray(d.items)||!Array.isArray(d.grades)||!Array.isArray(d.components))throw Error('Respuesta incompleta: '+subject);
   const cm=new Map(d.components.map(x=>[x.id,x])),gm=new Map(d.grades.map(x=>[x.student_id+'|'+x.grade_item_id,x]));if(cm.size!==active.length||active.some(s=>!cm.has(s.id)))throw Error('Cambió la matrícula; actualice el consolidado.');
   const ws=wb.addWorksheet(excelSafeName((idx+1)+' '+subject));
   ws.addRow(['Estudiante','Cédula',...d.items.flatMap(i=>[`${i.nombre} · ${i.fecha||''} (original)`,`${i.nombre} · ${i.fecha||''} (definitiva)`]),'Formativa /10',d.optional?'Formativa 100 % /10':'Formativa 70 % /7','Aporte propio proyecto /10','Sumativa /10','Sumativa 30 % /3','Trimestral oficial /10','Estado']);
   for(const s of active){const x=cm.get(s.id),f=number(x.formativa),su=number(x.sumativa),total=number(x.total),own=d.optional?null:number(x.aporte_propio),fp=f==null?null:d.optional?f:f*.7,sp=d.optional||su==null?null:su*.3,status=total==null?'PENDIENTE':'COMPLETO';const parts=[f,fp,own,su,sp,total,status];ws.addRow([s.nombre,String(s.cedula||''),...d.items.flatMap(i=>{const g=gm.get(s.id+'|'+i.id);return [number(g?.nota),number(g?.efectiva)]}),...parts]);summary.addRow([s.nombre,subject,...parts]);}style(ws,2);
  }
  style(summary,2);const info=wb.addWorksheet('Información');info.addRow(['Curso',course.nombre,course.jornada]);info.addRow(['Trimestre',trim]);info.addRow(['Vacío = sin nota o no aplica; cero = nota registrada.']);info.addRow(['Ponderaciones informativas; trimestral oficial consultado directamente en Supabase.']);info.addRow(['Aporte propio = registro individual de la asignatura; sumativa = resultado según reglas del proyecto.']);info.addRow(['Solo estudiantes activos y asignaturas cuantitativas del consolidado.']);info.getColumn(1).width=100;
  await v54CheckRoster(course.id,active,owner);if(!valid())return;const buffer=await wb.xlsx.writeBuffer();if(!valid())return;const url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=url;a.download=`Consolidado_detallado_${course.nombre}_${course.jornada}_T${trim}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('Consolidado detallado descargado');
 }catch(e){if(valid())toast('No se generó el archivo: '+e.message,true)}finally{btn.disabled=false;btn.textContent='📥 Consolidado detallado'}
}
