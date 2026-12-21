/* V63.5: Word local, sin escritura de datos académicos. */
async function v63Download(cid,tr,button,status,period='term'){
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
 function put(p,value,format=false,bold=false){const old=all(p,'r')[0],rp=old&&direct(old,'rPr')[0],run=make('r');const pr=rp?rp.cloneNode(true):make('rPr');if(format){for(const ch of [...pr.children])if(['rFonts','sz','szCs','color','b','bCs','i','iCs'].includes(ch.localName))ch.remove();const font=make('rFonts');for(const k of ['ascii','hAnsi','cs','eastAsia'])attr(font,k,'Century Gothic');pr.prepend(font);for(const [k,v] of [['b',bold?'1':'0'],['bCs',bold?'1':'0'],['color','000000'],['sz','20'],['szCs','20']]){const e=make(k);attr(e,'val',v);pr.append(e);}}run.append(pr);const t=make('t');t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');t.textContent=value;run.append(t);for(const ch of [...p.children])if(ch.localName!=='pPr')ch.remove();p.append(run);}

 const trimester=['','PRIMER','SEGUNDO','TERCER'][tr];if(!trimester||!['term','p1','p2','annual'].includes(period)||(tr===1&&period!=='term')||(period==='annual'&&tr!==3))throw Error('Período inválido');
 const level=V731Engine.level(d.curso.nombre),combined=tr!==1&&period==='term'&&['QUAL','ELEMENTAL'].includes(level);
 const heading=period==='annual'?'INFORME FINAL ANUAL':period==='p1'||period==='p2'?('PARCIAL '+period.slice(1)+' · '+trimester+' TRIMESTRE'):combined?'PARCIAL 3 E INFORME TRIMESTRAL · '+trimester+' TRIMESTRE':trimester+' TRIMESTRE';
 const description=period==='annual'?'al informe final anual':period==='p1'||period==='p2'?('al parcial '+period.slice(1)+' del '+trimester.toLowerCase()+' trimestre'):combined?'al parcial 3 e informe trimestral del '+trimester.toLowerCase()+' trimestre':'al '+trimester.toLowerCase()+' trimestre';
 const fecha='__________ días del mes de __________ de ______';
 put(ps[1],heading);put(ps[4],`En la ciudad de Cuenca, a los ${fecha}, previa convocatoria institucional, se procede a realizar la entrega de los informes de aprendizaje correspondientes ${description} del año lectivo ${d.anio} a los padres de familia y/o representantes legales de los estudiantes.`,true);put(ps[8],`${d.curso.nombre} Jornada ${d.curso.jornada}`);
 put(ps[5],all(ps[5],'t').map(x=>x.textContent).join(''),true);put(ps[6],'Para constancia de lo actuado, el tutor registrará la asistencia a la reunión. Cada representante consignará la fecha efectiva de recepción del informe y su firma, incluso cuando lo retire posteriormente.',true);
 const table=tables[0],rows=direct(table,'tr'),sample=rows[1].cloneNode(true),head=rows[0];for(const row of rows.slice(1))row.remove();
 const tp=direct(table,'tblPr')[0];let layout=direct(tp,'tblLayout')[0];if(!layout){layout=make('tblLayout');tp.append(layout);}attr(layout,'type','fixed');const grid=direct(table,'tblGrid')[0],width=direct(grid,'gridCol').reduce((n,c)=>n+Number(c.getAttributeNS(W,'w')),0);const widths=[.239,.239,.159,.165,.198].map(x=>Math.round(width*x));widths[4]+=width-widths.reduce((a,b)=>a+b,0);grid.replaceChildren();for(const w of widths){const c=make('gridCol');attr(c,'w',w);grid.append(c);}
 function rowprop(row,name){let p=direct(row,'trPr')[0];if(!p){p=make('trPr');row.prepend(p);}if(!direct(p,name).length)p.append(make(name));}
 function fill(row,values,header=false){const originals=direct(row,'tc');for(const c of originals)c.remove();for(let i=0;i<5;i++){const c=originals[Math.min(i,2)].cloneNode(true),cp=direct(c,'tcPr')[0];for(const n of all(c,'noWrap'))n.remove();let va=direct(cp,'vAlign')[0];if(!va){va=make('vAlign');cp.append(va);}attr(va,'val','center');const cw=direct(cp,'tcW')[0];attr(cw,'w',widths[i]);attr(cw,'type','dxa');const p=direct(c,'p')[0];put(p,values[i],true,header);const pp=direct(p,'pPr')[0];if(pp){for(const n of direct(pp,'ind'))n.remove();const ind=make('ind');attr(ind,'left','0');attr(ind,'right','0');attr(ind,'firstLine','0');pp.append(ind);let j=direct(pp,'jc')[0];if(!j){j=make('jc');pp.append(j);}attr(j,'val',header||i>=2?'center':'left');}if(!header&&i===2){const run=direct(p,'r')[0];const pr=direct(run,'rPr')[0];const t=direct(run,'t')[0];t.textContent='Sí ';for(const [symbol,txt] of [[true,'☐'],[false,'  No '],[true,'☐']]){const rr=make('r'),rp=pr.cloneNode(true),tt=make('t');if(symbol){const f=direct(rp,'rFonts')[0];for(const k of ['ascii','hAnsi','cs','eastAsia'])attr(f,k,'Segoe UI Symbol');}tt.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');tt.textContent=txt;rr.append(rp,tt);p.append(rr);}}row.append(c);}rowprop(row,'cantSplit');const rp=direct(row,'trPr')[0];for(const h of direct(rp,'trHeight'))h.remove();const h=make('trHeight');attr(h,'val','850');attr(h,'hRule','exact');const th=direct(rp,'tblHeader')[0];rp.insertBefore(h,th||null);}
 fill(head,['ESTUDIANTE','REPRESENTANTE','ASISTIÓ','FECHA DE RECEPCIÓN','FIRMA'],true);rowprop(head,'tblHeader');
 for(const st of [...d.estudiantes].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'))){const row=sample.cloneNode(true);fill(row,[st.nombre,String(reps.get(st.id)||''),'','','']);table.append(row);}
 const signature=tables[1], signatureRow=direct(signature,'tr')[0], signatureCells=direct(signatureRow,'tc'), signatureWidth=4535;
 const signatureGrid=direct(signature,'tblGrid')[0], signatureCols=direct(signatureGrid,'gridCol');
 attr(signatureCols[0],'w',signatureWidth);attr(direct(direct(signatureCells[0],'tcPr')[0],'tcW')[0],'w',signatureWidth);
 const signaturePr=direct(signature,'tblPr')[0], signatureTotal=direct(signaturePr,'tblW')[0];attr(signatureTotal,'type','dxa');attr(signatureTotal,'w',signatureWidth+Number(signatureCols[1].getAttributeNS(W,'w')));
 let signatureLayout=direct(signaturePr,'tblLayout')[0];if(!signatureLayout){signatureLayout=make('tblLayout');signaturePr.insertBefore(signatureLayout,direct(signaturePr,'tblLook')[0]||null);}attr(signatureLayout,'type','fixed');
 const sig=direct(signatureCells[0],'p');put(sig[0],d.tutor,true);put(sig[1],'TUTOR/A',true,true);
 for(const p of sig.slice(0,2)){const pp=direct(p,'pPr')[0];const ind=direct(pp,'ind')[0];if(ind){for(const k of ['left','right','firstLine'])attr(ind,k,'0');}let j=direct(pp,'jc')[0];if(!j){j=make('jc');pp.insertBefore(j,direct(pp,'rPr')[0]||null);}attr(j,'val','center');}
 rowprop(signatureRow,'cantSplit');
 // Eliminar párrafos vacíos sobrantes antes de la firma, conservar espacio de firma.
 for(const i of [10,12])if(ps[i]&&!all(ps[i],'drawing').length&&!all(ps[i],'br').length)ps[i].remove();
 zip.file('word/document.xml',new XMLSerializer().serializeToString(xml));const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});if(!valid())return;
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`ENTREGA_INFORMES_${d.curso.nombre}_${d.curso.jornada}_T${tr}${period==='term'?'':'_'+period.toUpperCase()}.docx`.replace(/\s+/g,'_');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);status.textContent=`Documento generado: ${d.estudiantes.length} estudiantes.${note} Representantes sin nombre disponible quedan en blanco.`;
 }catch(e){if(valid())status.textContent='No se pudo generar: '+e.message;}finally{if(valid())button.disabled=false;}
}
function v63Mount(host,getCourse){
 if(!host||host.querySelector('#v63Entrega'))return;
 const card=document.createElement('div');card.id='v63Entrega';card.className='card';
 card.innerHTML='<h3>Registro de entrega-recepción de informes</h3><p class="muted">Documento Word con nómina activa y firma del tutor. La fecha se completa manualmente.</p><div class="report-filters"><label data-v63-course>Grado y jornada<select aria-label="Grado y jornada"></select></label><label>Trimestre<select data-v63-trim><option value="1">Primero</option><option value="2">Segundo</option><option value="3">Tercero</option></select></label><label>Tipo de informe<select data-v63-period></select></label></div><button class="primary" style="margin-top:12px" type="button">Descargar registro Word</button><p role="status" class="muted"></p>';
 host.append(card);const b=card.querySelector('button'),s=card.querySelector('[data-v63-trim]'),out=card.querySelector('[role=status]'),label=card.querySelector('[data-v63-course]'),cs=label.querySelector('select'),source=host.querySelector('#docCourse');
 if(source&&profile?.rol==='ADMIN'){
  for(const opt of source.options)cs.append(opt.cloneNode(true));cs.value=source.value;
 }else{const cid=getCourse();if(cid){const opt=new Option('Curso de tutoría seleccionado',cid);cs.append(opt);cs.value=cid;}label.hidden=true;}
 const part=card.querySelector('[data-v63-period]');
 function periods(){const selected=part.value,tr=Number(s.value),name=cs.selectedOptions[0]?.textContent?.split(' · ')[0]||'',level=V731Engine.level(name);
 const list=tr===1?[['term','Informe trimestral histórico']]:[['p1','Parcial 1'],['p2','Parcial 2'],['term',['QUAL','ELEMENTAL'].includes(level)?'Parcial 3 e informe trimestral':'Informe trimestral'],...(tr===3?[['annual','Informe final anual']]:[])];
 part.replaceChildren(...list.map(([v,l])=>new Option(l,v)));if(list.some(([v])=>v===selected))part.value=selected;
 }
 s.value=String(V73Transition.currentTerm(ecuadorDate()));s.onchange=cs.onchange=periods;periods();
 b.onclick=async()=>{const cid=cs.value;if(!cid){out.textContent='Seleccione un grado y jornada en este registro.';return;}const tr=Number(s.value),p=part.value;cs.disabled=s.disabled=part.disabled=true;try{await v63Download(cid,tr,b,out,p)}finally{cs.disabled=s.disabled=part.disabled=false}};
}
