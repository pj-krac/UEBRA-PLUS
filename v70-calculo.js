/* V70.1 — escala de referencia confirmada por la institución. No altera la nota de cada destreza. */
const V70Calc=(()=>{
 'use strict';
 const letters=Object.freeze(['A+','A-','B+','B-','C+','C-','D+','D-','E+','E-']);
 const value=new Map(letters.map((l,i)=>[l,10-i]));
 function summarize(values){
  const valid=values.filter(x=>value.has(x)),count=valid.length;
  if(!count)return {count:0,expected:values.length,sum:0,average:null,letter:null};
  const sum=valid.reduce((a,x)=>a+value.get(x),0);
  // Se compara la fracción exacta con los límites, no se redondea el promedio intermedio.
  const rounded=Math.floor((2*sum+count)/(2*count));
  return {count,expected:values.length,sum,average:sum/count,letter:letters[10-rounded]};
 }
 function fromRecords(indicators,records){return summarize(records.flatMap(r=>indicators.map(i=>r?.[String(i)]??null)))}
 // Solo las destrezas que el usuario puede ver y editar se modifican en el borrador.
 function draftNotes(previous,entries){
  const notes={...previous};
  for(const [key,grade] of entries){if(grade==='')delete notes[key];else if(value.has(grade))notes[key]=grade;else throw Error('Valoración inválida');}
  return notes;
 }
 function removedKeys(previous,notes){return Object.keys(previous||{}).filter(k=>!Object.prototype.hasOwnProperty.call(notes,k)).sort();}
 return Object.freeze({letters,summarize,fromRecords,draftNotes,removedKeys});
})();
if(typeof module==='object'&&module.exports)module.exports=V70Calc;
