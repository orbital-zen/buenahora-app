export type SalesRequest={from:string;to:string;label:string};
const clean=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const shift=(day:string,offset:number)=>new Date(Date.parse(day+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
export function salesRequest(text:string,today:string,followup=false):SalesRequest|{question:string}|null{
 const q=clean(text);
 if(/^(?:crea(?:r)?|agrega(?:r)?|edita(?:r)?|modifica(?:r)?|elimina(?:r)?|borra(?:r)?|abre|abrir|invita(?:r)?|agenda(?:r)?|reprograma(?:r)?)\b/.test(q)||/@recordatorio/.test(q))return null;
 if(!/ventas?|vendido|ingresos|cuantos pedidos|cuantas ordenes/.test(q)&&!(followup&&/semana|mes|hoy|ayer|dias|periodo/.test(q)))return null;
 const day=new Date(today+'T12:00:00Z'),weekday=(day.getUTCDay()+6)%7;
 const dates=q.match(/\d{4}-\d{2}-\d{2}/g);
 if(dates?.length===2)return validSalesRange(dates[0],dates[1])?{from:dates[0],to:dates[1],label:`${dates[0]} al ${dates[1]}`}:{question:'Revisa las fechas: deben ser válidas, estar ordenadas y abarcar hasta 366 días.'};
 if(/\b(?:desde|entre|del\s+\d|hasta)\b/.test(q)){
  if(dates?.length===1&&/hasta hoy/.test(q)&&validSalesRange(dates[0],today))return {from:dates[0],to:today,label:`${dates[0]} al ${today}`};
  return {question:'¿Qué fecha inicial y final necesitas? Puedes escribir 2026-11-01 al 2026-11-15.'};
 }
 if(/anteayer/.test(q))return {from:shift(today,-2),to:shift(today,-2),label:'Anteayer'};
 if(/ayer/.test(q))return {from:shift(today,-1),to:shift(today,-1),label:'Ayer'};
 if(/hoy/.test(q))return {from:today,to:today,label:'Hoy'};
 const days=/ultimos?\s+(\d+)\s+dias/.exec(q);
 if(days){const n=Number(days[1]);return n>=1&&n<=366?{from:shift(today,1-n),to:today,label:`Últimos ${n} días`}:{question:'¿Qué período de hasta 366 días quieres consultar?'};}
 if(/semana\s+(pasada|anterior)|ultima semana/.test(q))return {from:shift(today,-weekday-7),to:shift(today,-weekday-1),label:'Semana pasada'};
 if(/semana/.test(q))return {from:shift(today,-weekday),to:today,label:'Esta semana'};
 if(/mes\s+(pasado|anterior)|ultimo mes/.test(q)){
  const end=shift(today.slice(0,8)+'01',-1);return {from:end.slice(0,8)+'01',to:end,label:'Mes pasado'};
 }
 if(/\bmes\b/.test(q))return {from:today.slice(0,8)+'01',to:today,label:'Este mes'};
 if(/\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|ano|anual|semestre|trimestre|periodo|del\s+\d|desde|entre)\b/.test(q))return {question:'¿Qué fecha inicial y final necesitas? Puedes escribir, por ejemplo, 2026-11-01 al 2026-11-15.'};
 return {from:today.slice(0,8)+'01',to:today,label:'Este mes'};
}
export function validSalesRange(from:string,to:string){
 const valid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
 return valid(from)&&valid(to)&&from<=to&&(Date.parse(to)-Date.parse(from))/86400000<366;
}
export function previousSalesRange(from:string,to:string){const days=(Date.parse(to)-Date.parse(from))/86400000+1;return {previousFrom:shift(from,-days),previousTo:shift(from,-1)};}
