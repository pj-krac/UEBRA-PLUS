/* V63: Word local, sin escritura de datos académicos. */
async function v63Download(cid,tr,button,status){
 const owner=profile?.id,valid=()=>owner&&profile?.id===owner&&button.isConnected;
 if(!cid||!valid())return;button.disabled=true;status.textContent='Consultando nómina…';
 try{
 const r=await sb.rpc('v63_entrega_data',{p_course_id:cid});if(r.error)throw Error(r.error.message);const d=r.data;
 if(!valid())return;if(!d||d.curso?.id!==cid||!d.tutor||!d.estudiantes?.length)throw Error('No hay nómina activa o tutor asignado.');
 if(d.anio!=='2026-2027')throw Error('El membrete de la plantilla corresponde a 2026–2027. Actualice la plantilla para el nuevo año.');
 const reps=new Map();let note='';
 if(profile.rol==='ADMIN') {try{const f=await sb.rpc('admin_students_family_report',{p_jornada:null,p_course_id:cid,p_estado:'ACTIVO',p_vinculacion:null});if(!f.error){for(const x of f.data||[]){if(x.student_id&&x.representante)reps.set(x.student_id,x.representante);}}else note=' Representantes en blanco: consulta no disponible.';}catch(e){note=' Representantes en blanco: consulta no disponible.';}}
 if(!await uebraEnsureExportLibrary('JSZip'))throw Error('Biblioteca Word no disponible');if(!valid())return;
 const res=await fetch('./document-assets/entrega-informes.docx',{cache:'reload'});if(!res.ok)throw Error('Plantilla no disponible');const zip=await JSZip.loadAsync(await res.arrayBuffer());
 const xml=new DOMParser().parseFromString(await zip.file('word/document.xml').async('string'),'application/xml');const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const direct=(e,n)=>Array.from(e.children).filter(x=>x.namespaceURI===W&&x.localName===n),all=(e,n)=>Array.from(e.getElementsByTagNameNS(W,n)),make=n=>xml.createElementNS(W,'w:'+n),attr=(e,n,v)=>e.setAttributeNS(W,'w:'+n,v);
 const body=all(xml,'body')[0],ps=direct(body,'p'),tables=direct(body,'tbl');if(ps.length!==15||tables.length!==2)throw Error('Plantilla incompatible');
 function put(p,value){const old=all(p,'r')[0],rp=old&&direct(old,'rPr')[0],run=make('r');if(rp)run.append(rp.cloneNode(true));else{const pr=make('rPr'),font=make('rFonts');attr(font,'ascii','Century Gothic');attr(font,'hAnsi','Century Gothic');pr.append(font);run.append(pr);}const t=make('t');t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');t.textContent=value;run.append(t);for(const ch of [...p.children])if(ch.localName!=='pPr')ch.remove();p.append(run);}
 const trimester=['','PRIMER','SEGUNDO','TERCER'][tr];if(!trimester)throw Error('Trimestre inválido');
 const fecha='__________ días del mes de __________ de ______';
 put(ps[1],trimester+' TRIMESTRE');put(ps[4],`En la ciudad de Cuenca, a los ${fecha}, previa convocatoria institucional, se procede a realizar la entrega de los informes de aprendizaje correspondientes al ${trimester.toLowerCase()} trimestre del año lectivo ${d.anio} a los padres de familia y/o representantes legales de los estudiantes.`);put(ps[8],`${d.curso.nombre} Jornada ${d.curso.jornada}`);
 const rows=direct(tables[0],'tr'),sample=rows[1].cloneNode(true);for(const row of rows.slice(1))row.remove();
 function rowprop(row,name){let p=direct(row,'trPr')[0];if(!p){p=make('trPr');row.prepend(p);}p.append(make(name));}rowprop(rows[0],'tblHeader');
 for(const st of [...d.estudiantes].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'))){const row=sample.cloneNode(true);rowprop(row,'cantSplit');const cells=direct(row,'tc');put(direct(cells[0],'p')[0],st.nombre);put(direct(cells[1],'p')[0],String(reps.get(st.id)||''));for(const n of all(cells[1],'noWrap'))n.remove();tables[0].append(row);}
 const sig=direct(direct(direct(tables[1],'tr')[0],'tc')[0],'p');put(sig[0],d.tutor);put(sig[1],'TUTOR/A');
 // Eliminar párrafos vacíos sobrantes antes de la firma, conservar espacio de firma.
 for(const i of [10,12])if(ps[i]&&!all(ps[i],'drawing').length&&!all(ps[i],'br').length)ps[i].remove();
 zip.file('word/document.xml',new XMLSerializer().serializeToString(xml));const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});if(!valid())return;
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`ENTREGA_INFORMES_${d.curso.nombre}_${d.curso.jornada}_T${tr}.docx`.replace(/\s+/g,'_');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);status.textContent=`Documento generado: ${d.estudiantes.length} estudiantes.${note} Representantes sin nombre disponible quedan en blanco.`;
 }catch(e){if(valid())status.textContent='No se pudo generar: '+e.message;}finally{if(valid())button.disabled=false;}
}
function v63Mount(host,getCourse){
 if(!host||host.querySelector('#v63Entrega'))return;
 const card=document.createElement('div');card.id='v63Entrega';card.className='card';
 card.innerHTML='<h3>Registro de entrega-recepción de informes</h3><p class="muted">Documento Word con nómina activa y firma del tutor. La fecha se completa manualmente.</p><div class="report-filters"><label data-v63-course>Grado y jornada<select aria-label="Grado y jornada"></select></label><label>Trimestre<select data-v63-trim><option value="1">Primero</option><option value="2">Segundo</option><option value="3">Tercero</option></select></label></div><button class="primary" style="margin-top:12px" type="button">Descargar registro Word</button><p role="status" class="muted"></p>';
 host.append(card);const b=card.querySelector('button'),s=card.querySelector('[data-v63-trim]'),out=card.querySelector('[role=status]'),label=card.querySelector('[data-v63-course]'),cs=label.querySelector('select'),source=host.querySelector('#docCourse');
 if(source&&profile?.rol==='ADMIN'){
  for(const opt of source.options)cs.append(opt.cloneNode(true));cs.value=source.value;
 }else{const cid=getCourse();if(cid){const opt=new Option('Curso de tutoría seleccionado',cid);cs.append(opt);cs.value=cid;}label.hidden=true;}
 b.onclick=()=>{const cid=cs.value;if(!cid){out.textContent='Seleccione un grado y jornada en este registro.';return;}v63Download(cid,Number(s.value),b,out);};
}
