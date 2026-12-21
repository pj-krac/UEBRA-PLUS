/* Data Sync PRO 71.2 — lectura de correo como hipervínculo, sin cambiar RPC ni permisos. */
(()=>{
'use strict';
const labels={
 'estudiante.nombre':'Estudiante · nombre','familia.nombres':'Cuenta familiar · nombres','familia.celular':'Cuenta familiar · celular','familia.email':'Cuenta familiar · correo','vinculo.parentesco':'Vínculo · parentesco',
 'ficha.estudiante':'Ficha · estudiante','ficha.representante_nombres':'Ficha · representante','ficha.representante_parentesco':'Ficha · parentesco','ficha.representante_celular':'Ficha · celular','ficha.representante_email':'Ficha · correo','ficha.representante_profesion':'Ficha · profesión','ficha.representante_tel_domicilio':'Ficha · teléfono de domicilio','ficha.representante_tel_trabajo':'Ficha · teléfono de trabajo','ficha.representante_tel_emergencia':'Ficha · teléfono de emergencia'
};
const groups=[
 ['est','Nombre del estudiante',[[2,'estudiante']]],
 ['rep','Representante y parentesco',[[21,'representante_nombres'],[23,'representante_parentesco']]],
 ['contact','Celular y correo del representante',[[27,'representante_celular'],[29,'representante_email']]],
 ['extra','Profesión y otros teléfonos de ficha',[[24,'representante_profesion'],[25,'representante_tel_domicilio'],[26,'representante_tel_trabajo'],[28,'representante_tel_emergencia']]]
];
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
const headerCheck={2:'ESTUDIANTE',3:'CEDULA EST.',21:'APELLIDOS Y NOMBRES (REPRESENTANTE)',22:'CEDULA REPRE',23:'PARENTESCO',24:'PROFESION',25:'TEL. DOMICILIO',26:'TEL. TRABAJO',27:'TEL. CELULAR',28:'TEL. EMERGENCIA',29:'E-MAIL'};
const isCourse=name=>/^(INICIAL I{1,2}|(?:PRIMERO|SEGUNDO|TERCERO|CUARTO|QUINTO|SEXTO|SEPTIMO|OCTAVO|NOVENO|DECIMO) EGB|(?:PRIMERO|SEGUNDO|TERCERO) BGU)_[MV]$/.test(name);
function cellText(cell,allowMailLink=false){
 const v=cell.value;
 if(v==null)return {text:'',bad:false};
 if(typeof v==='string')return {text:v.trim(),bad:false};
 if(typeof v==='number'&&Number.isSafeInteger(v)&&v>=0)return {text:String(v),numeric:true,bad:false};
 // Excel almacena correos como objetos de hipervínculo. Solo leer el texto de
 // la columna E-MAIL; no abrir enlaces ni aceptar destinos discordantes.
 if(allowMailLink&&v&&typeof v==='object'&&typeof v.text==='string'&&typeof v.hyperlink==='string'&&/^mailto:/i.test(v.hyperlink)){
  const display=v.text.trim();
  try{
   const target=decodeURIComponent(v.hyperlink.slice(7)).trim();
   if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(display)&&display.toLowerCase()===target.toLowerCase()){
    return {text:display,bad:false};
   }
  }catch{}
 }
 return {text:'',bad:true}; // Fórmulas, fechas, errores y otros enlaces se revisan manualmente.
}
function parseWorkbook(wb,active){
 const rows=[],skipped=[],courses=new Set();
 for(const sheet of wb.worksheets){
  const course=norm(sheet.name);
  if(!isCourse(course)){skipped.push(sheet.name);continue;}
  if(courses.has(course))throw Error('Hay dos hojas con el mismo grado y jornada.');
  courses.add(course);
  for(const [col,label] of Object.entries(headerCheck)){
   if(norm(cellText(sheet.getRow(1).getCell(Number(col))).text)!==label)throw Error('Encabezado no reconocido en '+sheet.name+' (columna '+col+').');
  }
  sheet.eachRow({includeEmpty:false},(row,num)=>{
   if(num===1)return;
   const name=cellText(row.getCell(2)),d=cellText(row.getCell(3)),rep=cellText(row.getCell(22));
   if(!name.text&&!d.text&&!name.bad&&!d.bad)return;
   const datos={};let bad=!!(name.bad||d.bad||rep.bad||!name.text||!d.text||!rep.text||(d.numeric&&d.text.length!==10)||(rep.numeric&&rep.text.length!==10));
   for(const [id,_,cols] of groups){
    for(const [col,key] of cols){
     const v=cellText(row.getCell(col),col===29);
     if(active.has(id)&&v.bad)bad=true;
     if(active.has(id)&&v.numeric&&col===27)bad=true; // No adivinar ceros iniciales de teléfonos.
     if(active.has(id)&&v.text)datos[key]=v.text;
    }
   }
   // Nombre para identificar la fila aunque no se esté actualizando.
   rows.push({fila:course+':'+num,curso:course,documento:d.text,representante_documento:rep.text,invalido:bad,datos,nombre_referencia:name.text});
  });
 }
 if(!rows.length)throw Error('No se encontraron filas en hojas de grado y jornada reconocidas.');
 if(rows.length>1000)throw Error('Máximo 1000 filas por archivo.');
 return {rows,skipped,courses:[...courses]};
}
function open(){
 if(!r7Admin())return;
 const owner=profile.id,host=$('#adminBody'),admin=$('#admin');
 host.innerHTML=`<section id="v71Sync" class="v71-panel">
 <div class="v71-hero"><div><p>SECRETARÍA · 2026-2027</p><h2>Data Sync PRO 71.2</h2><span>Compare el Excel corregido con la ficha y la cuenta familiar antes de guardar.</span></div><div class="v71-hero-icon" aria-hidden="true">↻</div></div>
 <div class="v71-card"><h3>Archivo y alcance</h3><label class="v71-upload">Archivo de matrícula (.xlsx)<input type="file" id="v71File" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
 <div class="v71-options">${groups.map(([id,name])=>`<label><input type="checkbox" data-gr="${id}" checked> ${esc(name)}</label>`).join('')}</div>
 <p class="v71-note">No modifica documentos, cursos, estados, permisos de acceso, contraseñas, notas, asistencias ni fichas familiares ya enviadas.</p>
 <div class="v71-actions"><button type="button" class="primary" id="v71Compare">Comparar Excel</button><button type="button" id="v71History">Historial de lotes</button><button type="button" id="v71Clear">Limpiar</button></div>
 <p id="v71Msg" role="status" aria-live="polite"></p></div>
 <div id="v71Results"></div><div id="v71HistoryBox"></div></section>`;
 const root=$('#v71Sync'),el=id=>root.querySelector('#'+id),valid=()=>root.isConnected&&r7Admin()&&profile.id===owner&&!admin.classList.contains('hide');
 let raw=[],report=[],selected=new Set(),page=0,seq=0,busy=false,skip=[],courseNames=[],destroy=false;
 const text=(v)=>esc(v===null||v===undefined||v===''?'—':String(v));
 const msg=(s,error=false)=>{if(valid()){el('v71Msg').textContent=s;el('v71Msg').className=error?'v71-error':'';}};
 const setBusy=(v)=>{busy=v;for(const id of ['v71Compare','v71Clear','v71History','v71File'])el(id).disabled=v;root.querySelectorAll('[data-gr]').forEach(x=>x.disabled=v);const a=el('v71Apply');if(a)a.disabled=v||!selected.size||!el('v71Confirm')?.checked;const pick=el('v71Select');if(pick)pick.disabled=v||!filtered().some(r=>r.status==='CAMBIO');};
 function clear(clearFile=false){
  seq++;raw=[];report=[];selected.clear();skip=[];courseNames=[];page=0;el('v71Results').replaceChildren();el('v71HistoryBox').replaceChildren();if(clearFile)el('v71File').value='';msg('');
 }
 function dispose(){
  if(destroy)return;destroy=true;seq++;raw=[];report=[];selected.clear();skip=[];courseNames=[];root.replaceChildren();observer.disconnect();
 }
 const observer=new MutationObserver(()=>{if(!valid())dispose();});
 observer.observe(host,{childList:true});observer.observe(admin,{attributes:true,attributeFilter:['class']});
 el('v71Clear').onclick=()=>clear(true);
 el('v71File').onchange=()=>clear();
 root.querySelectorAll('[data-gr]').forEach(x=>x.onchange=()=>clear());
 el('v71Compare').onclick=async()=>{
  if(busy||!valid()||!navigator.onLine)return msg('Se requiere sesión administrativa y conexión.',true);
  const file=el('v71File').files[0],active=new Set([...root.querySelectorAll('[data-gr]:checked')].map(x=>x.dataset.gr));
  if(!file||!file.name.toLowerCase().endsWith('.xlsx')||file.size>15*1024*1024)return msg('Seleccione un archivo .xlsx de hasta 15 MB.',true);
  if(!active.size)return msg('Seleccione al menos un grupo de datos.',true);
  clear();const token=++seq;setBusy(true);msg('Leyendo el archivo en este dispositivo…');
  try{
   if(!await uebraEnsureExportLibrary('ExcelJS'))throw Error('No se pudo cargar ExcelJS.');
   const wb=new ExcelJS.Workbook();await wb.xlsx.load(await file.arrayBuffer());
   if(!valid()||seq!==token)return;
   const result=parseWorkbook(wb,active);raw=result.rows;skip=result.skipped;courseNames=result.courses;
   msg('Comparando '+raw.length+' registros con la base institucional…');
   const rpc=await sb.rpc('v71_datasync_preview',{p_rows:raw.map(({nombre_referencia,...r})=>r)});
   if(!valid()||seq!==token)return;
   if(rpc.error)throw Error('No se pudo comparar. Verifique la instalación SQL o la conexión.');
   if(!Array.isArray(rpc.data)||rpc.data.length!==raw.length)throw Error('La comparación retornó un resultado incompleto.');
   const names=new Map(raw.map(x=>[x.fila,x.nombre_referencia]));
   report=rpc.data.map(x=>({...x,nombre:names.get(x.fila)||x.nombre}));
   msg('Comparación terminada. Revise los cambios antes de seleccionar.');
   mount();
  }catch(e){if(valid()&&seq===token){raw=[];report=[];msg(e.message||'No fue posible leer el archivo.',true);}}
  finally{if(valid()&&seq===token)setBusy(false);}
 };
 function mount(){
  const count=s=>report.filter(r=>r.status===s).length;
  const courseOpts=[...new Set(report.map(x=>x.curso))];
  const reviewCounts=new Map();
  for(const r of report.filter(r=>r.status==='REVISAR')){
   const label=r.motivo||'Revisión pendiente';reviewCounts.set(label,(reviewCounts.get(label)||0)+1);
  }
  const reviewSummary=reviewCounts.size?`<details style="margin:8px 0 18px"><summary>Motivos de revisión (${count('REVISAR')})</summary><ul>${[...reviewCounts].sort((a,b)=>b[1]-a[1]).map(([label,n])=>`<li>${text(label)}: <b>${n}</b></li>`).join('')}</ul></details>`:'';
  el('v71Results').innerHTML=`<div class="v71-stats"><div><b>${report.length}</b><span>Registros</span></div><div><b>${count('CAMBIO')}</b><span>Con cambios</span></div><div><b>${count('IGUAL')}</b><span>Sin cambios</span></div><div class="v71-review"><b>${count('REVISAR')}</b><span>Revisión manual</span></div></div>
  <div class="v71-card"><h3>Comparación de datos</h3>${reviewSummary}${count('CAMBIO')===0?'<p class="v71-note"><strong>No hay cambios autorizados para seleccionar.</strong> Los casos en revisión no se aplican automáticamente.</p>':''}<p class="v71-note">${courseNames.length} hojas reconocidas. Los cursos y estudiantes ausentes del Excel se conservan. ${skip.length?'Hojas omitidas: '+esc(skip.join(', '))+'.':''}</p>
  <div class="v71-filters"><label>Estado<select id="v71Status"><option value="CAMBIO">Con cambios</option><option value="REVISAR">Revisión manual</option><option value="IGUAL">Sin cambios</option><option value="">Todos</option></select></label><label>Grado y jornada<select id="v71Course"><option value="">Todos</option>${courseOpts.map(x=>`<option value="${text(x)}">${text(x)}</option>`).join('')}</select></label><label>Buscar estudiante<input type="search" id="v71Search" placeholder="Nombre"></label></div>
  <div class="v71-actions"><button type="button" id="v71Select">Seleccionar cambios filtrados</button><button type="button" id="v71Unselect">Quitar selección</button><strong id="v71Selected"></strong></div><div id="v71Rows"></div>
  <div class="v71-actions"><button type="button" id="v71Prev">Anterior</button><span id="v71Page"></span><button type="button" id="v71Next">Siguiente</button></div>
  <div class="v71-confirm"><label><input type="checkbox" id="v71Confirm"> He revisado las correcciones y confirmo que los datos pertenecen a las mismas personas vinculadas.</label><button type="button" class="primary" id="v71Apply" disabled>Aplicar cambios seleccionados</button></div></div>`;
  if(!count('CAMBIO'))el('v71Status').value=count('REVISAR')?'REVISAR':'IGUAL';
  for(const id of ['v71Status','v71Course','v71Search'])el(id).oninput=()=>{page=0;draw()};
  el('v71Select').onclick=()=>{if(busy)return;filtered().filter(x=>x.status==='CAMBIO').forEach(x=>selected.add(x.fila));el('v71Confirm').checked=false;draw()};
  el('v71Unselect').onclick=()=>{if(busy)return;selected.clear();el('v71Confirm').checked=false;draw()};
  el('v71Prev').onclick=()=>{page--;draw()};el('v71Next').onclick=()=>{page++;draw()};
  el('v71Confirm').onchange=selection;
  el('v71Apply').onclick=apply;
  draw();
 }
 function filtered(){
  const state=el('v71Status').value,course=el('v71Course').value,q=norm(el('v71Search').value);
  return report.filter(x=>(!state||state===x.status)&&(!course||course===x.curso)&&(!q||norm(x.nombre).includes(q)));
 }
 function selection(){
  el('v71Selected').textContent=selected.size+' seleccionados';
  el('v71Apply').disabled=busy||!selected.size||!el('v71Confirm').checked;
 }
 function draw(){
  const items=filtered(),size=25,last=Math.max(0,Math.ceil(items.length/size)-1);page=Math.max(0,Math.min(page,last));
  el('v71Prev').disabled=page===0;el('v71Next').disabled=page===last;
  el('v71Select').disabled=busy||!items.some(r=>r.status==='CAMBIO');
  el('v71Page').textContent=items.length?('Página '+(page+1)+' de '+(last+1)+' · '+items.length+' registros'):'Sin resultados';
  el('v71Rows').innerHTML=items.slice(page*size,(page+1)*size).map(r=>{
   const changes=Object.entries(r.cambios||{});const state={CAMBIO:'Cambios',IGUAL:'Sin cambios',REVISAR:'Revisar'}[r.status]||'Revisar';
   return `<article class="v71-row"><div class="v71-row-head">${r.status==='CAMBIO'?`<input type="checkbox" data-pick="${text(r.fila)}" ${selected.has(r.fila)?'checked':''} aria-label="Seleccionar corrección de ${text(r.nombre)}">`:''}<div class="v71-person"><strong>${text(r.nombre)}</strong><small>${text(r.curso)} · fila ${text(String(r.fila).split(':').pop())}</small></div><span class="v71-badge ${r.status==='REVISAR'?'warning':r.status==='CAMBIO'?'change':''}">${state}</span></div>${r.motivo?`<p class="v71-note">${text(r.motivo)}</p>`:changes.length?`<details><summary>Ver ${changes.length} campos</summary><div class="v71-table"><table><thead><tr><th>Campo</th><th>Antes</th><th>Excel corregido</th></tr></thead><tbody>${changes.map(([k,v])=>`<tr><th>${text(labels[k]||k)}</th><td>${text(r.antes[k])}</td><td>${text(v)}</td></tr>`).join('')}</tbody></table></div></details>`:''}</article>`;
  }).join('')||'<p class="v71-note">No hay registros para estos filtros.</p>';
  root.querySelectorAll('[data-pick]').forEach(x=>x.onchange=()=>{if(busy){x.checked=selected.has(x.dataset.pick);return}x.checked?selected.add(x.dataset.pick):selected.delete(x.dataset.pick);el('v71Confirm').checked=false;selection()});selection();
 }
 async function apply(){
  if(busy||!valid()||!navigator.onLine||!selected.size||!el('v71Confirm').checked)return;
  const chosen=report.filter(x=>selected.has(x.fila)&&x.status==='CAMBIO');
  if(chosen.length!==selected.size)return msg('Selección inválida. Compare nuevamente.',true);
  if(!confirm('¿Aplicar '+chosen.length+' correcciones? Los cambios se auditarán.'))return;
  const tokens=Object.fromEntries(chosen.map(x=>[x.fila,x.token]));
  const data=raw.filter(x=>selected.has(x.fila)),lote=crypto.randomUUID(),token=++seq;
  setBusy(true);msg('Validando y guardando el lote…');
  try{
   const r=await sb.rpc('v71_datasync_apply',{p_rows:data.map(({nombre_referencia,...r})=>r),p_tokens:tokens,p_lote:lote});
   if(!valid()||seq!==token)return;
   if(r.error||r.data?.success!==true||Number(r.data.filas)!==chosen.length)throw Error('No se pudo confirmar el lote. Revise el historial y vuelva a comparar antes de repetir.');
   clear(true);msg('Lote registrado: '+chosen.length+' registros actualizados.');setBusy(false);await history();
  }catch(e){if(valid()){clear();msg(e.message,true);setBusy(false);}}
 }
 async function history(){
  if(!valid()||busy||!navigator.onLine)return;
  el('v71HistoryBox').textContent='Consultando historial…';
  try{
   const token=seq,r=await sb.rpc('v71_datasync_history');
   if(!valid()||token!==seq)return;
   if(r.error||!Array.isArray(r.data))throw Error();
   el('v71HistoryBox').innerHTML=`<div class="v71-card"><h3>Últimos lotes registrados</h3>${r.data.length?`<div class="v71-table"><table><thead><tr><th>Fecha</th><th>Registros</th><th>Campos</th></tr></thead><tbody>${r.data.map(x=>`<tr><td>${text(new Date(x.fecha).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}))}</td><td>${text(x.filas)}</td><td>${text(x.campos)}</td></tr>`).join('')}</tbody></table></div>`:'<p>No hay lotes registrados.</p>'}</div>`;
  }catch{if(valid())el('v71HistoryBox').textContent='No se pudo consultar el historial.'}
 }
}
const grid=document.querySelector('#admin .admin-grid');
if(grid&&!grid.querySelector('[data-admin="datasync"]')){
 const button=document.createElement('button');button.type='button';button.dataset.admin='datasync';button.className='v71-entry';button.innerHTML='<span aria-hidden="true">↻</span> Data Sync PRO';button.onclick=open;grid.appendChild(button);
}
})();
