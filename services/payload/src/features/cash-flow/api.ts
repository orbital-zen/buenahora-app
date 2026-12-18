import type {Endpoint,PayloadRequest} from 'payload';
import type {PoolClient} from 'pg';
import {createHash} from 'node:crypto';
import {reservationPool as db} from '../appointments/store.ts';
import {businessDay} from '../assistant/contracts.ts';
import {ModuleError,positiveId} from '../../modules/security.ts';
import {isAdmin} from '../../access/permissions.ts';
import {moduleGranted} from '../../modules/grants.ts';
import {validateCashFlowEntry,CashFlowInputError,type CashFlowFilter,type CashFlowSummary} from '../../../../../modules/cash-flow/domain.ts';

const MODULE='cash-flow';
const PAGE_SIZE=20;
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const workspaceOf=(user:any)=>Number(typeof user.workspace==='object'?user.workspace?.id:user.workspace);

/** Financial data: only the owner/admin of a workspace with the module granted. Workspace never comes from the client. */
async function guard(req:PayloadRequest){
  if(!req.user||req.user.disabled)throw new ModuleError('Inicia sesión.',401);
  if(!isAdmin(req.user))throw new ModuleError('Solo el titular o un administrador puede ver el flujo de caja.',403);
  const workspace=workspaceOf(req.user);
  if(!Number.isSafeInteger(workspace)||workspace<1)throw new ModuleError('Negocio no válido.',403);
  if(!(await moduleGranted(req,MODULE,workspace)))throw new ModuleError('Flujo de caja no está activo para este negocio.',403);
  return workspace;
}
async function bodyOf(req:PayloadRequest){
  const raw=await req.text?.()||'';
  if(raw.length>4000)throw new ModuleError('Solicitud demasiado extensa.',413);
  try{const body=JSON.parse(raw);if(body&&typeof body==='object'&&!Array.isArray(body))return body;}catch{}
  throw new ModuleError('Solicitud no válida.');
}
async function transaction<T>(workspace:number,fn:(client:PoolClient)=>Promise<T>){
  const client=await db.connect();
  try{
    await client.query('BEGIN');
    if(!(await client.query('SELECT id FROM workspaces WHERE id=$1 FOR UPDATE',[workspace])).rows[0])throw new ModuleError('Negocio no válido.',404);
    if(!(await client.query("SELECT 1 FROM module_grants WHERE workspace_id=$1 AND module_id=$2 AND enabled=true",[workspace,MODULE])).rowCount)
      throw new ModuleError('Flujo de caja no está activo para este negocio.',403);
    const result=await fn(client);
    await client.query('COMMIT');
    return result;
  }catch(error){await client.query('ROLLBACK');throw error;}
  finally{client.release();}
}
const audit=(client:PoolClient,workspace:number,entry:number,actor:number,action:string,data:unknown)=>
  client.query('INSERT INTO cash_flow_audit(workspace_id,entry_id,actor_id,action,data) VALUES($1,$2,$3,$4,$5)',[workspace,entry,actor,action,JSON.stringify(data)]);
function timezoneOf(value:unknown){
  if(typeof value==='string')try{new Intl.DateTimeFormat('es',{timeZone:value});return value;}catch{}
  return 'America/Santiago';
}
async function workspaceTimezone(workspace:number,connection:Pick<PoolClient,'query'>=db) {
  const settings=(await connection.query('SELECT value FROM reservation_settings WHERE workspace_id=$1',[workspace])).rows[0]?.value;
  return timezoneOf(settings?.timezone);
}

async function assertOccurred(client:PoolClient,workspace:number,day:string) {
  const timezone=await workspaceTimezone(workspace,client);
  if(day>businessDay(new Date(),timezone))throw new CashFlowInputError('La fecha del movimiento no puede ser futura.');
}

/** Only settled movements entered by actual cash date contribute to the summary. */
export async function cashFlowSummary(workspace:number,months:number,filter:CashFlowFilter='all',page=1):Promise<CashFlowSummary>{
  const timezone=await workspaceTimezone(workspace);
  const today=businessDay(new Date(),timezone);
  const result=await db.query(`
    WITH bounds AS (
      SELECT (date_trunc('month',$2::date::timestamp) - make_interval(months=>$3::integer-1))::date AS first,
        $2::date AS last
    ), series AS (
      SELECT to_char(m,'YYYY-MM') AS month FROM bounds,generate_series(bounds.first::timestamp,bounds.last::timestamp,interval '1 month') m
    ), manual AS (
      SELECT e.* FROM cash_flow_entries e,bounds WHERE e.workspace_id=$1 AND e.voided_at IS NULL AND e.currency='CLP'
        AND e.occurred_on BETWEEN bounds.first AND bounds.last
    ), monthly_totals AS (
      SELECT to_char(occurred_on,'YYYY-MM') AS month,
        coalesce(sum(amount_minor) FILTER (WHERE kind='income'),0)::bigint AS income,
        coalesce(sum(amount_minor) FILTER (WHERE kind='expense'),0)::bigint AS expense
      FROM manual GROUP BY 1
    ), monthly AS (
      SELECT s.month,
        coalesce(t.income,0) AS "incomeMinor",coalesce(t.expense,0) AS "expenseMinor"
      FROM series s LEFT JOIN monthly_totals t USING(month) ORDER BY s.month
    ), filtered AS (
      SELECT * FROM manual WHERE $4::text = 'all' OR kind = $4
    ), page_count AS (
      SELECT count(*) AS total, greatest(1,(count(*)+$6::bigint-1)/$6) AS pages FROM filtered
    ), paging AS (
      SELECT total, pages, least($5::bigint,pages) AS page FROM page_count
    ), page_entries AS (
      SELECT * FROM filtered ORDER BY occurred_on DESC,id DESC
      LIMIT $6 OFFSET (SELECT (page-1)*$6 FROM paging)
    )
    SELECT json_build_object(
      'from',(SELECT first::text FROM bounds),'to',(SELECT last::text FROM bounds),
      'monthly',coalesce((SELECT json_agg(monthly ORDER BY month) FROM monthly),'[]'::json),
      'expenseCategories',coalesce((SELECT json_agg(c ORDER BY c."amountMinor" DESC) FROM (SELECT category,sum(amount_minor)::bigint AS "amountMinor" FROM manual WHERE kind='expense' GROUP BY category) c),'[]'::json),
      'incomeCategories',coalesce((SELECT json_agg(c ORDER BY c."amountMinor" DESC) FROM (SELECT category,sum(amount_minor)::bigint AS "amountMinor" FROM manual WHERE kind='income' GROUP BY category) c),'[]'::json),
      'pagination',(SELECT json_build_object('page',page,'totalPages',pages,'totalEntries',total,'filter',$4::text) FROM paging),
      'entries',coalesce((SELECT json_agg(json_build_object('id',id,'kind',kind,'category',category,'occurredOn',occurred_on::text,'amountMinor',amount_minor,
        'description',description,'version',version,'createdAt',created_at,'updatedAt',updated_at) ORDER BY occurred_on DESC,id DESC)
        FROM page_entries),'[]'::json)
    ) AS summary`,[workspace,today,months,filter,page,PAGE_SIZE]);
  const summary=result.rows[0].summary;
  // bigint sums arrive as JSON numbers; amounts are bounded well below Number.MAX_SAFE_INTEGER.
  return {...summary,months,currency:'CLP',timezone};
}

export async function cashFlowGET(req:PayloadRequest){
  try{
    const workspace=await guard(req);
    const params=new URL(req.url||'http://local/').searchParams;
    const months=params.get('months')==='12'?12:6;
    const filter=params.get('kind')??'all';
    const page=Number(params.get('page')??'1');
    if(!Number.isSafeInteger(page)||page<1||(filter!=='all'&&filter!=='income'&&filter!=='expense'))
      throw new ModuleError('Página o filtro no válido.');
    return response(await cashFlowSummary(workspace,months,filter,page));
  }catch(error){return failure(error);}
}
export async function cashFlowPOST(req:PayloadRequest){
  try{
    const workspace=await guard(req);
    const actor=Number(req.user!.id);
    const body=await bodyOf(req);
    if(body.action==='create'){
      const entry=validateCashFlowEntry(body.entry);
      const key=body.requestKey;
      if(typeof key!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key))
        throw new ModuleError('Identificador de solicitud no válido.');
      const fingerprint=createHash('sha256').update(JSON.stringify(entry)).digest('hex');
      return response(await transaction(workspace,async client=>{
        const existing=(await client.query(
          'SELECT id,request_fingerprint FROM cash_flow_entries WHERE workspace_id=$1 AND request_key=$2',
          [workspace,key],
        )).rows[0];
        if(existing){
          if(existing.request_fingerprint!==fingerprint)
            throw new ModuleError('Este envío ya registró otro movimiento. Revisa la lista antes de crear uno nuevo.',409);
          return {saved:true,id:existing.id,version:1};
        }
        await assertOccurred(client,workspace,entry.occurredOn);
        const row=(await client.query(`INSERT INTO cash_flow_entries(workspace_id,kind,category,occurred_on,amount_minor,description,created_by,request_key,request_fingerprint)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,version`,[workspace,entry.kind,entry.category,entry.occurredOn,entry.amountMinor,entry.description,actor,key,fingerprint])).rows[0];
        await audit(client,workspace,row.id,actor,'create',entry);
        return {saved:true,id:row.id,version:row.version};
      }));
    }
    if(body.action==='update'||body.action==='void'){
      const id=positiveId(body.id);
      if(!Number.isSafeInteger(body.version)||body.version<1)throw new ModuleError('Actualiza la página antes de guardar.');
      return response(await transaction(workspace,async client=>{
        const current=(await client.query('SELECT *,occurred_on::text AS occurred_text FROM cash_flow_entries WHERE workspace_id=$1 AND id=$2 FOR UPDATE',[workspace,id])).rows[0];
        if(!current)throw new ModuleError('Movimiento no disponible.',404);
        if(body.action==='void'&&current.voided_at&&current.version===body.version+1&&current.voided_by===actor)
          return {voided:true,id};
        if(current.voided_at)throw new ModuleError('Movimiento no disponible.',404);
        if(current.version!==body.version){
          if(body.action==='update'&&current.version===body.version+1){
            const entry=validateCashFlowEntry(body.entry);
            const latest=(await client.query('SELECT actor_id,action,data FROM cash_flow_audit WHERE workspace_id=$1 AND entry_id=$2 ORDER BY id DESC LIMIT 1',[workspace,id])).rows[0];
            if(latest?.actor_id===actor&&latest.action==='update'&&Object.entries(entry).every(([key,value])=>latest.data.after?.[key]===value))
              return {saved:true,id,version:current.version};
          }
          throw new ModuleError('El movimiento cambió. Actualiza la página para ver la última versión.',409);
        }
        const before={kind:current.kind,category:current.category,occurredOn:current.occurred_text,amountMinor:Number(current.amount_minor),description:current.description};
        if(body.action==='void'){
          await client.query('UPDATE cash_flow_entries SET voided_at=now(),voided_by=$3,version=version+1,updated_at=now() WHERE workspace_id=$1 AND id=$2',[workspace,id,actor]);
          await audit(client,workspace,id,actor,'void',{before});
          return {voided:true,id};
        }
        const entry=validateCashFlowEntry(body.entry);
        await assertOccurred(client,workspace,entry.occurredOn);
        const row=(await client.query(`UPDATE cash_flow_entries SET kind=$3,category=$4,occurred_on=$5,amount_minor=$6,description=$7,version=version+1,updated_at=now()
          WHERE workspace_id=$1 AND id=$2 RETURNING version`,[workspace,id,entry.kind,entry.category,entry.occurredOn,entry.amountMinor,entry.description])).rows[0];
        await audit(client,workspace,id,actor,'update',{before,after:entry});
        return {saved:true,id,version:row.version};
      }));
    }
    throw new ModuleError('Operación no disponible.');
  }catch(error){return failure(error);}
}
function failure(error:unknown){
  if(error instanceof CashFlowInputError)return response({error:error.message},400);
  if(error instanceof ModuleError)return response({error:error.message},error.status);
  return response({error:'No pudimos completar la solicitud del flujo de caja.'},503);
}
export const cashFlowEndpoints:Endpoint[]=[{path:'/cash-flow',method:'get',handler:cashFlowGET},{path:'/cash-flow',method:'post',handler:cashFlowPOST}];
