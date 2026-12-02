/* V57: consulta autorizada, generación local sin persistir datos académicos. */
async function v57DownloadActa(c,button,select){
 const owner=profile?.id, tr=Number(select.value), valid=()=>!!owner&&profile?.id===owner&&button.isConnected&&select.value===String(tr);
 if(!valid()||!navigator.onLine)return toast('Se requiere sesión y conexión.',true);
 button.disabled=true;select.disabled=true;
 try{
 const {data:d,error}=await sb.rpc('v57_junta_acta_data',{p_course_id:c.course_id,p_trimestre:tr});
 if(error)throw Error(error.message);if(!valid())return;
 if(!d||d.curso?.id!==c.course_id||Number(d.trimestre)!==tr||!d.tutor||!Array.isArray(d.docentes)||!Array.isArray(d.asignaturas))throw Error('Respuesta académica incompleta');
 if(!await uebraEnsureExportLibrary('JSZip')||!valid())return;
 const res=await fetch('./document-assets/acta-junta.docx');if(!res.ok)throw Error('Plantilla no disponible');
 const zip=await JSZip.loadAsync(await res.arrayBuffer());const xml=new DOMParser().parseFromString(await zip.file('word/document.xml').async('string'),'application/xml');
 const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main', direct=(e,n)=>Array.from(e.children).filter(x=>x.namespaceURI===W&&x.localName===n), all=(e,n)=>Array.from(e.getElementsByTagNameNS(W,n)), rows=t=>direct(t,'tr'), cells=r=>direct(r,'tc'), cell=(t,r,c)=>cells(rows(t)[r])[c];
 const tables=direct(all(xml,'body')[0],'tbl');if(tables.length!==12)throw Error('Plantilla incompatible');
 const make=n=>xml.createElementNS(W,'w:'+n);
 function put(e,value){const ps=e.localName==='p'?[e]:direct(e,'p');if(!ps.length)throw Error('Celda incompatible');const p=ps[0],old=all(p,'r')[0],run=make('r'),rp=old&&direct(old,'rPr')[0];if(rp)run.append(rp.cloneNode(true));for(const [i,line] of String(value??'').split('\n').entries()){if(i)run.append(make('br'));const t=make('t');t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');t.textContent=line;run.append(t);}for(const pp of ps)for(const ch of Array.from(pp.children))if(ch.localName!=='pPr')ch.remove();p.append(run);}
 const trimester=['','PRIMER','SEGUNDO','TERCER'][tr],fmt=n=>n==null?'':Number(n).toFixed(2).replace('.',',');
 for(const t of all(xml,'t'))t.textContent=t.textContent.replaceAll('{{TRIMESTRE}}',trimester).replaceAll('{{TUTOR}}',d.tutor).replaceAll('{{CURSO}}',d.curso.nombre).replaceAll('{{JORNADA}}',d.curso.jornada);
 const q=tables[3], qr=rows(q), model=qr[2].cloneNode(true);for(const r of qr.slice(2,5))r.remove();for(const x of d.docentes){const r=model.cloneNode(true);put(cells(r)[0],x.docente);put(cells(r)[1],x.asignaturas);put(cells(r)[2],'');q.insertBefore(r,qr[5]);}
 const a=cell(tables[5],1,0), inner=direct(a,'tbl'), low=inner[0], avg=inner[1], heading=Array.from(a.children).find(e=>all(e,'t').some(t=>t.textContent==='{{ASIGNATURA}}'));if(!heading||!low||!avg)throw Error('Plantilla académica incompatible');
 const lowModel=rows(low)[2].cloneNode(true);for(const s of d.asignaturas){if(!s.bajo_rendimiento?.length)continue;const h=heading.cloneNode(true);put(h,s.asignatura.toUpperCase());a.insertBefore(h,heading);const t=low.cloneNode(true);rows(t).slice(1).forEach(r=>r.remove());for(const x of s.bajo_rendimiento){if(x.nota==null||Number(x.nota)<0||Number(x.nota)>=7)throw Error('Nota fuera del filtro');const r=lowModel.cloneNode(true);put(cells(r)[0],x.estudiante);put(cells(r)[1],fmt(x.nota));put(cells(r)[2],'');t.append(r);}a.insertBefore(t,heading);a.insertBefore(make('p'),heading);}
 heading.remove();low.remove();const ar=rows(avg),am=ar[1].cloneNode(true),total=ar.at(-1);ar.slice(1,-1).forEach(r=>r.remove());for(const s of d.asignaturas){const r=am.cloneNode(true);put(cells(r)[0],s.asignatura.toUpperCase());put(cells(r)[1],fmt(s.promedio));avg.insertBefore(r,total);}put(cells(total)[1],fmt(d.promedio_total));
 zip.file('word/document.xml',new XMLSerializer().serializeToString(xml));const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});if(!valid())return;
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`ACTA_JUNTA_${d.curso.nombre}_${d.curso.jornada}_T${tr}.docx`.replace(/[^\p{L}\p{N}_.-]+/gu,'_');link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Acta descargada. Complete los acuerdos y firmas durante la junta.');
 }catch(e){if(valid())toast('No se pudo generar el acta: '+e.message,true);}finally{if(button.isConnected){button.disabled=false;select.disabled=false;}}
}
function v57MountActa(c){const back=document.querySelector('#tutorConsolidatedBack');if(!back)return;const wrap=document.createElement('div');wrap.className='card';const label=document.createElement('label');label.textContent='Acta de Junta de Docentes · Trimestre ';const select=document.createElement('select');for(let i=1;i<=3;i++){const o=document.createElement('option');o.value=String(i);o.textContent=['','Primero','Segundo','Tercero'][i];select.append(o);}label.append(select);const button=document.createElement('button');button.textContent='📄 Descargar acta en Word';button.onclick=()=>v57DownloadActa(c,button,select);wrap.append(label,button);document.querySelector('#consolidatedResult').before(wrap);}
