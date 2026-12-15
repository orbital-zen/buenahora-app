import { pool } from './ledger.ts';
import { ModuleError } from '../../modules/security.ts';
import { validDay } from '../appointments/domain.ts';
import {shiftDay} from '../assistant/contracts.ts';
/** Deterministic read model over the existing fiscal ledger; no engine or SII requests. */
export async function workspaceBillingSummary(tenant:number,input:any){
 if(!validDay(input.from)||!validDay(input.to)||input.from>input.to||typeof input.timezone!=='string')throw new ModuleError('Período no válido.');
 try{new Intl.DateTimeFormat('es-CL',{timeZone:input.timezone});}catch{throw new ModuleError('Zona horaria no válida.');}
 const span=Math.round((Date.parse(input.to)-Date.parse(input.from))/86400000)+1;
 if(span>366)throw new ModuleError('Consulta un período de hasta un año.');
 let previousFrom=shiftDay(input.from,-span),previousTo=shiftDay(input.from,-1);
 if(input.period==='week'){previousFrom=shiftDay(input.from,-7);previousTo=shiftDay(input.to,-7);}
 if(input.period==='month'){
 const date=new Date(input.from+'T12:00:00Z');date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()-1);previousFrom=date.toISOString().slice(0,10);
 const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();date.setUTCDate(Math.min(Number(input.to.slice(-2)),last));previousTo=date.toISOString().slice(0,10);
 }
 const result=await pool.query(`WITH bounds AS (
 SELECT $2::date AS first,$3::date AS last,$5::date AS previous_first,$6::date AS previous_last
 ), scoped AS (
 SELECT (created_at AT TIME ZONE $4)::date AS day,amount FROM billing_documents,bounds
 WHERE workspace_id=$1 AND type IN (33,39) AND folio IS NOT NULL AND state NOT IN ('queued','draft','failed','rejected')
 AND (created_at AT TIME ZONE $4)::date BETWEEN bounds.previous_first AND bounds.last
 ), daily AS (
 SELECT day::text AS date,sum(amount)::text AS amount,count(*)::integer AS count FROM scoped,bounds WHERE day BETWEEN first AND last GROUP BY day ORDER BY day
 ) SELECT json_build_object(
 'total',coalesce((SELECT sum(amount) FROM scoped,bounds WHERE day BETWEEN first AND last),0)::text,
 'count',(SELECT count(*) FROM scoped,bounds WHERE day BETWEEN first AND last),
 'previous',coalesce((SELECT sum(amount) FROM scoped,bounds WHERE day BETWEEN previous_first AND previous_last),0)::text,
 'rows',coalesce((SELECT json_agg(daily) FROM daily),'[]'::json),
 'currency','CLP','limited',false) AS summary`,[tenant,input.from,input.to,input.timezone,previousFrom,previousTo]);
 const s=result.rows[0].summary;const number=(value:unknown)=>{const n=Number(value);if(!Number.isSafeInteger(n))throw new ModuleError('El monto supera el rango de cálculo seguro.',503);return n;};
 return {...s,total:number(s.total),count:number(s.count),previous:number(s.previous),previousFrom,previousTo,rows:s.rows.map((r:any)=>({...r,amount:number(r.amount)}))};
}
