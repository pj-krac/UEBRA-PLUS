/* V73.1 | Motor de referencia MIEE 082-A. Puramente funcional. No cambia notas ni RPC oficiales. */
(function (global) {
 'use strict';
 const YEAR='2026-2027';
 const QUAL=Object.freeze(['A+','A-','B+','B-','C+','C-','D+','D-','E+','E-','NE']);
 const bounds=Object.freeze({2:['2026-12-02','2027-03-12'],3:['2027-03-15','2027-06-25']});
 const proposed=Object.freeze([{parcial:1,inicio:'2026-12-02',fin:'2027-01-08'},{parcial:2,inicio:'2027-01-11',fin:'2027-02-05'},{parcial:3,inicio:'2027-02-08',fin:'2027-03-12'}].map(Object.freeze));
 const normalized=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[._-]/g,' ').replace(/\s+/g,' ').trim();
 function level(course){
  const s=normalized(course);
  if(/^(INICIAL (I|II|1|2)|PREPARATORIA|PRIMERO EGB)$/.test(s))return 'QUAL';
  if(/^(SEGUNDO|TERCERO|CUARTO) EGB$/.test(s))return 'ELEMENTAL';
  if(/^(QUINTO|SEXTO|SEPTIMO|OCTAVO|NOVENO|DECIMO) EGB$/.test(s)||/^(PRIMERO|SEGUNDO|TERCERO) (BGU|BACHILLERATO)$/.test(s))return 'NUMERIC';
  return null;
 }
 function validDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x}
 function calendarValid(term,ps){
  if(!bounds[term]||!Array.isArray(ps)||ps.length!==3)return false;
  return ps.every((p,i)=>Number(p.parcial)===i+1&&validDate(p.inicio)&&validDate(p.fin)&&p.inicio<=p.fin&&p.inicio>=bounds[term][0]&&p.fin<=bounds[term][1]&&(i===0||p.inicio>ps[i-1].fin))
   &&ps[0].inicio===bounds[term][0]&&ps[2].fin===bounds[term][1];
 }
 function partial(date,ps){if(!validDate(date)||!Array.isArray(ps))return 0;let found=ps.filter(p=>validDate(p.inicio)&&validDate(p.fin)&&date>=p.inicio&&date<=p.fin);return found.length===1?Number(found[0].parcial):0}
 function kindAllowed(l,p,k){return (l==='ELEMENTAL'||l==='NUMERIC')&&(p===1||p===2?k==='F':p===3?(k==='F'||k==='S'):false)}
 // Enter grades as decimal hundredths. No binary rounding in the averages.
 function cents(value){
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const s=String(value).trim().replace(',','.');
  if(!/^\d{1,2}(?:\.\d{1,2})?$/.test(s))throw new Error('Nota inválida: '+s);
  const [a,b='']=s.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'));
  if(n<0||n>1000)throw new Error('Aporte fuera de escala 0,00–10,00');
  return n;
 }
 const avg=arr=>arr.length?Math.floor(arr.reduce((a,b)=>a+b,0)/arr.length):null;
 const val=n=>n===null?null:n/100;
 const fmt=n=>n===null||n===undefined?'—':Number(n).toFixed(2).replace('.',',');
 function elementalCode(n){const x=cents(n);return x===null?null:QUAL[10-Math.floor(Math.max(100,x)/100)]}
 function evaluate(l,inputs,project,policy='PROMEDIO_SIMPLE'){
  if(!['ELEMENTAL','NUMERIC'].includes(l))return {status:'NO_APLICA',total:null};
  if(!Array.isArray(inputs))throw Error('Lista de evidencias inválida');
  // Modelo de simulación T2/T3 solo para Media, Superior y BGU. Elemental mantiene su modelo. El cálculo oficial sigue en Supabase.
  const projectOnly=l==='NUMERIC'&&policy==='SOLO_PROYECTO',weighted=l==='NUMERIC';
  const issues=[], seen=new Set(), groups={1:[],2:[],3:[]},form=[],sum=[],f3=[],other=[];
  let p3form=0,otherSum=0;
  for(const it of inputs){
   const p=Number(it.partial),k=it.kind,id=String(it.id??'');
   if(!id||seen.has(id)){issues.push('Evidencia duplicada o sin identificador');continue}seen.add(id);
   if(!kindAllowed(l,p,k)){issues.push('Insumo sin clasificación válida');continue}
   if(projectOnly&&k==='S')continue; // Los aportes sumativos anteriores se conservan, pero no intervienen.
   if(it.review){issues.push('Mejora o evidencia por revisar');continue}
   let score;
   try{score=cents(it.score)}catch(e){issues.push(e.message);continue}
   if(score===null){issues.push('Insumo pendiente');continue}
   groups[p].push(score);(k==='F'?form:sum).push(score);
   if(p===3&&k==='F'){p3form++;f3.push(score)}if(p===3&&k==='S'){otherSum++;other.push(score)}
  }
  let proj;
  try{proj=cents(project)}catch(e){issues.push(e.message);proj=null}
  if(proj===null)issues.push('Proyecto interdisciplinar pendiente');
  else {groups[3].push(proj);sum.push(proj)}
  if(!groups[1].length)issues.push('Sin aportes de P1');
  if(!groups[2].length)issues.push('Sin aportes de P2');
  if(!projectOnly&&!otherSum)issues.push('Sin otra valoración sumativa');
  if(l==='ELEMENTAL'&&!p3form)issues.push('Sin aporte formativo de P3');
  const p1=avg(groups[1]),p2=avg(groups[2]),f=avg(form),exam=avg(other);
  const institutional=l==='NUMERIC'&&policy==='INSTITUCIONAL';
  const s=projectOnly?proj:institutional?(proj===null||exam===null?null:Math.floor((proj+2*exam)/3)):avg(sum);
  const p3=l==='ELEMENTAL'&&!projectOnly?avg(groups[3]):s;
  const weightedProject=projectOnly&&proj!==null?Math.floor(proj*30/100):institutional&&proj!==null&&exam!==null?Math.floor(proj/10):null;
  const weightedExam=institutional&&proj!==null&&exam!==null?Math.floor(exam/5):null;
  const weightedF=weighted&&f!==null?Math.floor(f*70/100):null;
  const weightedS=weighted&&s!==null?(institutional?weightedProject+weightedExam:Math.floor(s*30/100)):null;
  const bruto=issues.length?null:!weighted?avg([p1,p2,p3]):weightedF+weightedS;
  const total=bruto===null?null:Math.max(100,bruto);
  return {status:issues.length?'PENDIENTE':'SIMULACION_COMPLETA',p1:val(p1),p2:val(p2),p3:val(p3),p3Formativa:val(avg(f3)),otrasSumativas:val(exam),ponderadoProyecto:val(weightedProject),ponderadoExamen:val(weightedExam),formativa:val(f),sumativa:val(s),ponderadoF:val(weightedF),ponderadoS:val(weightedS),total:val(total),totalBruto:val(bruto),ajusteMinimo:bruto!==null&&bruto<100,equivalencia:l==='ELEMENTAL'&&total!==null?elementalCode(val(total)):null,issues:[...new Set(issues)]};
 }
 function annual(values){if(!Array.isArray(values)||values.length!==3)return null;const c=values.map(cents);return c.includes(null)?null:val(avg(c))}
 function improvementSum(original,additional){
  const o=cents(original),a=cents(additional);
  if(o===null||a===null||a<100)return {status:'PENDIENTE',value:null};
  if(o===0)return {status:'NO_APLICA_0',value:0};
  if(o===700)return {status:'CONSULTAR_7_EXACTO',value:val(o)};
  if(o>=900)return {status:'NO_APLICA',value:val(o)};
  const cap=o<700?700:900;
  return {status:o<700?'CON_REFUERZO':'DIRECTA',value:val(Math.max(o,Math.min(cap,avg([o,a]))))};
 }
 function improvementForm(original,additional){const o=cents(original),a=cents(additional);return o===null||a===null||a<100?null:val(Math.max(o,avg([o,a])))}
 function minInputs(hours){const h=Number(hours);return Number.isInteger(h)&&h>0?(h<=3?3:h<=5?5:9):null}
 const api=Object.freeze({YEAR,QUAL,bounds,proposed,level,validDate,calendarValid,partial,kindAllowed,cents,fmt,elementalCode,evaluate,annual,improvementSum,improvementForm,minInputs});
 if(typeof module==='object'&&module.exports)module.exports=api;else global.V731Engine=api;
})(typeof globalThis==='object'?globalThis:this);
