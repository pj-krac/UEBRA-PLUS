/* UEBRA+ V75.2 · Gestión breve y constancia PDF generada localmente desde el expediente vigente. */
(function(global){
 'use strict';
 const dates=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
 const valueDate=v=>dates(typeof v==='string'?v.slice(0,10):'');
 const date=v=>valueDate(v)?valueDate(v).split('-').reverse().join('/'):'No consta';
 const time=v=>v&&!Number.isNaN(Date.parse(v))?new Date(v).toLocaleString('es-EC',{timeZone:'America/Guayaquil',dateStyle:'short',timeStyle:'short'}):'No consta';
 const grade=v=>v==null||v===''||!Number.isFinite(Number(v))?'No consta':Number(v).toFixed(2).replace('.',',');
 const statuses={RECIBIDA:'Recibida',EN_REVISION:'En revisión',PROGRAMADA:'Programada',REALIZADA:'Realizada',NO_PROCEDE:'No procede'};
 const origins={FAMILIA:'Portal UEBRA Familias',DOCENTE_ESTUDIANTE:'Pedido del estudiante registrado por el docente',DOCENTE_REPRESENTANTE:'Pedido del representante registrado por el docente'};
 const modality={DIRECTA:'Mejora directa',REFUERZO:'Mejora con refuerzo',REVISAR:'Revisión institucional'};
 const clean=v=>String(v??'').trim();
 const digital=r=>r.origen==='FAMILIA'&&!!clean(r.peticion)&&!!clean(r.solicitante_nombre)&&!!clean(r.id);
 const reception=r=>r.v744_plazo?.control_recepcion||'';
 function communication(r,today){
  // Solo se utiliza una fecha que conste realmente en el registro; nunca se infiere la entrega de la fecha de solicitud.
  const confirmed=r.naturaleza==='S'?valueDate(r.v744_plazo?.entrega):'';
  const prior=valueDate(r.comunicacion);
  const valid=v=>!!v&&v>='2026-12-02'&&v<=today&&v<=valueDate(r.recibido);
  return valid(confirmed)?confirmed:valid(prior)?prior:'';
 }
 function reference(r){
  if(r.escrito_validado===true&&clean(r.referencia_escrito))return clean(r.referencia_escrito);
  if(digital(r))return 'Petición escrita registrada en UEBRA Familias. Referencia '+r.id+'. Registro digital; no certifica firma electrónica.';
  return '';
 }
 function requirements(r,today){
  const comm=communication(r,today),ref=reference(r),control=reception(r);
  const commOptional=r.naturaleza==='F'&&control==='EN_PLAZO';
  return {comm,ref,digital:digital(r),commOptional,needsComm:!comm&&!commOptional,needsWritten:!ref,adminReview:['FUERA_DE_PLAZO','HORA_POR_VERIFICAR'].includes(control),control};
 }
 function combineObservation(previous,added){
  previous=clean(previous);added=clean(added);
  if(!added)return previous.slice(0,800);
  if(!previous||previous===added)return added.slice(0,800);
  if(previous.includes(added))return previous.slice(0,800);
  const separator='\n';
  const max=800-added.length-separator.length;
  if(max<=0)return added.slice(0,800);
  // El historial conserva el texto previo completo; no se altera ninguna nota.
  return previous.slice(0,max).trimEnd()+separator+added;
 }
 function buildArgs(r,action,input,today,warning=''){
  const req=requirements(r,today),userNote=clean(input.note);
  const comm=valueDate(input.comm)||req.comm||null;
  const programmed=valueDate(input.schedule)||null;
  const ref=req.ref||clean(input.ref);
  const written=!!req.ref||(input.written===true&&ref.length>=3);
  let observation=clean(r.observacion);
  const base={p_id:r.id,p_revision:r.revision,p_action:action,p_comunicacion:comm,p_escrito:written,p_ref:ref||null,p_programada:programmed,p_observacion:null,p_realizada:null};
  if(action==='NO_PROCEDE'||action==='REABRIR'){
   if(userNote.length<5)throw Error('Indique el motivo de la decisión (5 caracteres como mínimo).');
   base.p_observacion=userNote;return base;
  }
  if(action==='REALIZAR'){
   if(r.estado!=='PROGRAMADA'||!r.resultado_disponible)throw Error('Primero registre la mejora de calificación en Calificaciones.');
   const done=valueDate(input.done);
   if(!done||done>today||done<valueDate(r.recibido))throw Error('Confirme una fecha real de evaluación válida.');
   const confirmation=r.modalidad==='REFUERZO'?'El docente confirma la aplicación del refuerzo pedagógico y de la evaluación adicional el ':'El docente confirma la aplicación de la evaluación adicional el ';
   const fact=confirmation+date(done)+'. El resultado se contrasta con la mejora vigente registrada en Calificaciones al confirmar el cierre.';
   base.p_realizada=done;base.p_observacion=combineObservation(observation,[fact,userNote].filter(Boolean).join(' '));return base;
  }
  if(action==='REVISAR'){
   // Una revisión no certifica por sí sola el respaldo digital; se conserva la evidencia previa o la verificada expresamente.
   const accepted=r.escrito_validado===true&&!!clean(r.referencia_escrito)||input.written===true&&clean(input.ref).length>=3;
   base.p_escrito=accepted;base.p_ref=accepted?(r.referencia_escrito||clean(input.ref)):null;
   base.p_observacion=combineObservation(observation,userNote)||null;return base;
  }
  if(action!=='PROGRAMAR')throw Error('Acción no reconocida.');
  if(r.modalidad==='REVISAR')throw Error('Este caso debe resolverse mediante revisión institucional.');
  if((!comm&&!req.commOptional)||(comm&&(comm<='2026-12-01'||comm>today||comm>valueDate(r.recibido))))throw Error('Registre la fecha real de comunicación de la nota; no puede ser posterior a la recepción.');
  if(!written)throw Error('Verifique el respaldo escrito y registre su referencia.');
  if(!programmed||programmed<valueDate(r.recibido)||(comm&&programmed<comm))throw Error('Seleccione una fecha de evaluación válida.');
  if(req.adminReview&&userNote.length<10)throw Error('La revisión administrativa requiere un motivo documentado.');
  if(warning&&userNote.length<5)throw Error('Explique brevemente el motivo de programar la fecha excepcional.');
  const kind=r.modalidad==='REFUERZO'?' Se prevé refuerzo pedagógico antes de la evaluación.':'';
  const deadline=r.v750?.limite?' Plazo de aplicación registrado: '+date(r.v750.limite)+'.':'';
  const receipt=req.digital?' Petición escrita digital revisada; no se certifica firma electrónica.':'';
  const fact='Fecha de evaluación programada: '+date(programmed)+'.'+kind+deadline+receipt;
  base.p_observacion=combineObservation(observation,[fact,userNote].filter(Boolean).join(' '))||fact;
  return base;
 }
 const validResult=r=>r.estado==='REALIZADA'&&!r.resultado_desactualizado&&!!r.resultado_id&&!!valueDate(r.fecha_realizacion)&&r.nota_final!=null;
 function type(r){
  if(r.estado==='REALIZADA'&&!validResult(r))return {title:'Constancia de seguimiento',tag:'RESULTADO POR REVISAR',tone:'amber',button:'Descargar constancia de seguimiento'};
  if(r.estado==='REALIZADA')return {title:'Constancia de atención a la solicitud de mejora',tag:'ATENDIDA',tone:'green',button:'Descargar constancia de atención'};
  if(r.estado==='PROGRAMADA')return {title:'Constancia de programación de evaluación',tag:'PROGRAMADA',tone:'navy',button:'Descargar constancia de programación'};
  if(r.estado==='NO_PROCEDE')return {title:'Constancia de decisión de solicitud de mejora',tag:'NO PROCEDE',tone:'amber',button:'Descargar constancia de decisión'};
  return {title:'Constancia de recepción de solicitud de mejora',tag:r.estado==='EN_REVISION'?'EN REVISIÓN':'RECIBIDA',tone:'navy',button:'Descargar constancia de recepción'};
 }
 const lastEvent=(events,action)=>[...events].filter(x=>x.evento===action&&x.ocurrido_en).sort((a,b)=>Date.parse(b.ocurrido_en)-Date.parse(a.ocurrido_en))[0];
 function relevantEvent(events,r,action){
  const matching=events.filter(x=>x.evento===action&&(x.nuevo?.revision==null||Number(x.nuevo.revision)<=Number(r.revision)));
  return lastEvent(matching,action);
 }
 function assertSnapshot(r,events){
  if(!r?.id||!Number.isInteger(Number(r.revision))||!Array.isArray(events)||!Object.hasOwn(statuses,r.estado))throw Error('Expediente incompleto; actualice antes de descargar.');
  const newer=events.some(e=>e.nuevo?.revision!=null&&Number(e.nuevo.revision)>Number(r.revision));
  if(newer)throw Error('La solicitud cambió durante la consulta. Actualice e intente nuevamente.');
  return true;
 }
 // PDF A4 en memoria, con fuentes PDF estándar y codificación WinAnsi. No envía datos a servicios externos.
 const C={navy:[.075,.19,.30],ink:[.10,.17,.23],muted:[.33,.40,.46],line:[.83,.87,.89],pale:[.95,.97,.98],gold:[.75,.59,.24],green:[.09,.40,.27],amber:[.55,.31,.06],white:[1,1,1]};
 const cp1252={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
 const safeText=v=>String(v??'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').trim();
 const hex=v=>Array.from(safeText(v)).map(ch=>{const n=ch.codePointAt(0);const k=cp1252[ch]??(n>=32&&n<=255?n:63);return k.toString(16).padStart(2,'0');}).join('');
 const width=(s,size)=>Array.from(s).reduce((n,c)=>n+(c===' '?0.28:"ilI.,;:'!|`".includes(c)?0.28:"mwMW@%".includes(c)?0.92:/[A-ZÁÉÍÓÚÜÑ]/.test(c)?0.72:0.58),0)*size;
 function wrap(text,size,max){
  const lines=[];
  for(const paragraph of safeText(text).split('\n')){
   let line='';
   for(let word of paragraph.split(/\s+/).filter(Boolean)){
    while(width(word,size)>max){
     let i=1;while(i<word.length&&width(word.slice(0,i+1),size)<=max)i++;
     if(line){lines.push(line);line=''}lines.push(word.slice(0,i));word=word.slice(i);
    }
    if(!word)continue;
    if(line&&width(line+' '+word,size)>max){lines.push(line);line=word}else line+=(line?' ':'')+word;
   }
   if(line)lines.push(line);else if(!paragraph)lines.push('');
  }
  return lines.length?lines:['No consta'];
 }
 const fmt=n=>Number(n.toFixed(3)).toString();
 const rgb=c=>c.map(fmt).join(' ');
 function makePDF(r,events,logo=null,generated=new Date()){
  assertSnapshot(r,events);const info=type(r);
  const W=595.28,H=841.89,L=44,R=W-L,CONTENT=R-L,TOP=92,BOTTOM=782;
  let y=TOP,page=[],pages=[];
  const out=s=>page.push(s);
  const rect=(x,t,w,h,fill,stroke)=>{if(fill)out(rgb(fill)+' rg');if(stroke)out(rgb(stroke)+' RG 0.7 w');out([x,H-t-h,w,h].map(fmt).join(' ')+' re '+(fill&&stroke?'B':fill?'f':'S'));};
  const line=(x1,t1,x2,t2,c=C.line,w=.7)=>out(rgb(c)+' RG '+fmt(w)+' w '+fmt(x1)+' '+fmt(H-t1)+' m '+fmt(x2)+' '+fmt(H-t2)+' l S');
  const text=(str,x,t,size=10,bold=false,col=C.ink)=>out('BT /'+(bold?'F2':'F1')+' '+fmt(size)+' Tf '+rgb(col)+' rg 1 0 0 1 '+fmt(x)+' '+fmt(H-t-size)+' Tm <'+hex(str)+'> Tj ET');
  function begin(){
   page=[];y=TOP;rect(0,0,W,6,C.navy);rect(0,6,W,3,C.gold);
   let nameX=L;
   if(logo?.bytes?.length&&logo.width>0&&logo.height>0){const maxW=72,maxH=51,scale=Math.min(maxW/logo.width,maxH/logo.height),w=logo.width*scale,h=logo.height*scale;out('q '+fmt(w)+' 0 0 '+fmt(h)+' '+fmt(L)+' '+fmt(H-22-h)+' cm /Im1 Do Q');nameX=L+82}
   text('UNIDAD EDUCATIVA',nameX,24,9,true,C.muted);
   text('BENJAMÍN RAMÍREZ ARTEAGA',nameX,39,15,true,C.navy);
   text('UEBRA+  |  Vicerrectorado · Gestión académica',nameX,60,9,false,C.muted);
   line(L,82,R,82,C.gold,1.5);
  }
  function footer(num,total){
   line(L,794,R,794,C.line);
   text('Documento de uso institucional · expediente académico reservado',L,802,8,false,C.muted);
   text('Página '+num+' de '+total,R-72,802,8,false,C.muted);
   text('Referencia: '+r.id,L,815,7.5,false,C.muted);
  }
  function next(){pages.push(page);begin()}
  function ensure(h){if(y+h>BOTTOM)next()}
  function heading(label){ensure(24);y+=4;text(label,L,y,11,true,C.navy);y+=15;line(L,y,R,y);y+=5}
  function paragraph(label,val,{size=10,color=C.ink}={}){
   const arr=wrap(val,size,CONTENT-2);const spacing=size+2.3;
   ensure(17+spacing);text(label,L,y,8.5,true,C.muted);y+=11.5;
   for(const s of arr){ensure(spacing);text(s,L,y,size,false,color);y+=spacing}y+=4;
  }
  function pair(a,b){
   const gap=18,half=(CONTENT-gap)/2,arr=[wrap(a[1],10,half),wrap(b[1],10,half)];
   const h=12+Math.max(...arr.map(x=>x.length))*12.5+4;
   if(h>BOTTOM-TOP-20){paragraph(...a);paragraph(...b);return}
   ensure(h);for(let i=0;i<2;i++){const x=L+i*(half+gap),item=i===0?a:b;text(item[0],x,y,8.5,true,C.muted);arr[i].forEach((s,j)=>text(s,x,y+12+j*12.5,10));}y+=h;
  }
  function event(label,detail){
   const lines=wrap(detail,9.5,CONTENT-23),h=13+lines.length*12+4;ensure(Math.min(h,32));rect(L,y+4,5,5,C.gold);text(label,L+15,y,10,true,C.navy);y+=13;
   for(const s of lines){ensure(14);text(s,L+15,y,9.5);y+=12;}y+=4;
  }
  const actor=e=>e?clean(e.actor_nombre)||'Usuario institucional':'No consta responsable en el historial';
  const eventDate=e=>e?time(e.ocurrido_en):'No consta fecha de registro';
  begin();
  const titleLines=wrap(info.title,19,CONTENT);for(const s of titleLines){text(s,L,y,19,true,C.navy);y+=25;}y+=3;
  const tone=C[info.tone]||C.navy;
  const badgeW=Math.min(CONTENT,width(info.tag,9)+24);
  rect(L,y,badgeW,20,tone);text(info.tag,L+10,y+4,9,true,C.white);
  const generatedText='Emitida: '+time(generated);text(generatedText,R-width(generatedText,9),y+4,9,false,C.muted);y+=28;
  paragraph('Código de solicitud / revisión',r.id+'  ·  Rev. '+r.revision,{size:9});
  heading('Identificación de la solicitud');
  pair(['Estudiante',r.estudiante||'No consta'],['Grado y jornada',[r.curso,r.jornada].filter(Boolean).join(' · ')||'No consta']);
  pair(['Asignatura',r.asignatura||'No consta'],['Período','Trimestre '+r.trimestre+' · Parcial '+r.parcial+' · '+(r.naturaleza==='S'?'Sumativa':'Formativa')]);
  paragraph('Actividad',r.actividad||'No consta');
  pair(['Modalidad',modality[r.modalidad]||r.modalidad||'No consta'],['Nota original',grade(r.nota_original)]);
  heading('Trazabilidad de la atención');
  event('Recepción · '+date(r.recibido),[r.solicitante_nombre||'Solicitante no identificado',origins[r.origen]||r.origen,time(r.creado_en)].filter(Boolean).join(' · '));
  paragraph('Petición registrada',r.peticion||'No consta');
  if(r.comunicacion)paragraph('Comunicación de la nota registrada',date(r.comunicacion));
  else if(r.naturaleza==='F'&&reception(r)==='EN_PLAZO')paragraph('Control de recepción','En plazo según el registro del sistema. No consta una fecha independiente de comunicación.');
  if(r.escrito_validado&&r.referencia_escrito)paragraph('Referencia del respaldo escrito',r.referencia_escrito);
  if(r.fecha_programada){
   const p=relevantEvent(events.filter(e=>!e.nuevo?.fecha_programada||valueDate(e.nuevo.fecha_programada)===valueDate(r.fecha_programada)),r,'PROGRAMAR');
   if(r.estado==='RECIBIDA'||r.estado==='EN_REVISION')paragraph('Fecha propuesta / pendiente de confirmación',date(r.fecha_programada));
   else event((r.estado==='NO_PROCEDE'?'Programación anterior · ':'Evaluación programada · ')+date(r.fecha_programada),actor(p)+' · Registro de programación: '+eventDate(p));
  }
  if(r.estado==='REALIZADA'){
   const e=relevantEvent(events,r,'REALIZAR');
   event('Evaluación realizada · '+date(r.fecha_realizacion),actor(e)+' · Registro del cierre: '+eventDate(e));
   heading(!validResult(r)?'Resultado registrado · requiere revisión':'Resultado de la evaluación de mejora');
   pair(['Evaluación adicional',grade(r.nota_adicional)],['Calificación definitiva registrada',grade(r.nota_final)]);
   if(r.nota_refuerzo!=null&&r.resultado_id)pair(['Calificación del refuerzo registrada',grade(r.nota_refuerzo)],['Referencia del resultado vinculado',r.resultado_id]);
   else if(r.nota_refuerzo!=null)paragraph('Calificación del refuerzo registrada',grade(r.nota_refuerzo));
   else if(r.resultado_id)paragraph('Referencia del resultado vinculado',r.resultado_id,{size:9});
   if(!validResult(r))paragraph('Advertencia','El resultado vinculado cambió, dejó de estar vigente o está incompleto. Esta constancia no acredita un cierre vigente.',{color:C.amber});
  }else if(r.estado==='NO_PROCEDE'){
   const e=relevantEvent(events,r,'NO_PROCEDE');
   event('Decisión registrada',actor(e)+' · '+eventDate(e));
  }else if(r.estado==='PROGRAMADA'){
   paragraph('Estado del resultado',r.resultado_disponible?'Existe una mejora registrada, pendiente de verificación y cierre.':'Evaluación aún pendiente de constancia de realización.');
  }else if(r.estado==='EN_REVISION'){
   const e=relevantEvent(events,r,'REVISAR')||relevantEvent(events,r,'REABRIR');if(e)event('Última revisión registrada',actor(e)+' · '+eventDate(e));
  }
  if(r.observacion)paragraph('Observación / registro de gestión',r.observacion);
  y+=4;const note='Constancia generada a partir de los datos y eventos guardados en UEBRA+. No constituye una firma electrónica certificada ni reemplaza los instrumentos de evaluación o las evidencias pedagógicas.';
  for(const s of wrap(note,8.5,CONTENT)){ensure(13);text(s,L,y,8.5,false,C.muted);y+=12}
  pages.push(page);
  // Agregar pie sin modificar las coordenadas ni el orden de contenido.
  pages.forEach((p,i)=>{page=p;footer(i+1,pages.length)});
  return serializePDF(pages,logo);
 }
 function serializePDF(pages,logo){
  const enc=new TextEncoder(),ascii=s=>enc.encode(s),chunks=[],offsets=[0];let len=0;
  const push=b=>{if(typeof b==='string')b=ascii(b);chunks.push(b);len+=b.length;};
  const hasLogo=!!(logo?.bytes?.length&&logo.width>0&&logo.height>0);
  const first=hasLogo?6:5;
  const kids=pages.map((_,i)=>(first+i*2)+' 0 R').join(' ');
  const stream=(id,dict,bytes)=>{obj(id,dict+' /Length '+bytes.length+' >>\nstream\n',bytes,'\nendstream')};
  function obj(id,...parts){offsets[id]=len;push(id+' 0 obj\n');parts.forEach(push);push('\nendobj\n');}
  push('%PDF-1.4\n');push(new Uint8Array([37,226,227,207,211,10]));
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids ['+kids+'] /Count '+pages.length+' >>');
  obj(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  if(hasLogo)stream(5,'<< /Type /XObject /Subtype /Image /Width '+logo.width+' /Height '+logo.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',logo.bytes);
  pages.forEach((p,i)=>{const id=first+i*2;obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>'+(hasLogo?' /XObject << /Im1 5 0 R >>':'')+' >> /Contents '+(id+1)+' 0 R >>');stream(id+1,'<<',ascii(p.join('\n')));});
  const start=len;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  const result=new Uint8Array(len);let pos=0;for(const c of chunks){result.set(c,pos);pos+=c.length;}return result;
 }
 async function loadLogo(){
  if(typeof document==='undefined'||typeof Image==='undefined')return null;
  try{
   const im=new Image();const ready=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('logo')),1600);im.onload=()=>{clearTimeout(timer);resolve()};im.onerror=()=>{clearTimeout(timer);reject(Error('logo'))};});im.src='./logo-uebra.png';await ready;
   const max=300,scale=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
   const base=canvas.toDataURL('image/jpeg',.88).split(',')[1];return {width:canvas.width,height:canvas.height,bytes:Uint8Array.from(atob(base),c=>c.charCodeAt(0))};
  }catch(_){return null}
 }
 async function download(r,events,stillLive=()=>true){
  assertSnapshot(r,events);const logo=await loadLogo();if(!stillLive())return false;
  const bytes=makePDF(r,events,logo),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const a=document.createElement('a');a.href=url;a.download='UEBRA_constancia_'+r.estado.toLowerCase()+'_'+String(r.id).replace(/[^\w-]/g,'').slice(0,36)+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);return true;
 }
 const api=Object.freeze({requirements,communication,reference,buildArgs,combineObservation,type,validResult,assertSnapshot,makePDF,download});
 if(typeof module==='object'&&module.exports)module.exports=api;else global.V752=api;
})(typeof window==='undefined'?globalThis:window);

if(typeof document!=='undefined'){const release=document.querySelector('#app .v60-release');if(release)release.textContent='V75.2 · MIEE';}
