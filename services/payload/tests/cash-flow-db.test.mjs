/** Disposable PostgreSQL only (NATIVE_TEST_DATABASE_URL ending in _test). Fictitious amounts and example.test accounts. */
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
const connection=process.env.NATIVE_TEST_DATABASE_URL;
test('cash flow: permissions, dated manual movements, idempotent creation, paging and audit',{skip:!connection},async()=>{
 const url=new URL(connection);assert.ok(['127.0.0.1','localhost'].includes(url.hostname));assert.ok(url.pathname.endsWith('_test'));
 process.env.DATABASE_URL=connection;
 const {reservationPool:db}=await import('../src/features/appointments/store.ts');
 const {cashFlowGET,cashFlowPOST}=await import('../src/features/cash-flow/api.ts');
 try{
  const suffix=randomUUID().replaceAll('-','');
  const workspace=(await db.query("INSERT INTO workspaces(name) VALUES('TEST cash flow') RETURNING id")).rows[0].id;
  const foreign=(await db.query("INSERT INTO workspaces(name) VALUES('TEST other cash flow') RETURNING id")).rows[0].id;
  const user=async(role,tenant,tag)=>(await db.query("INSERT INTO users(name,email,workspace_id,role) VALUES($1,$2,$3,$4) RETURNING id",['TEST '+tag,suffix+tag+'@example.test',tenant,role])).rows[0].id;
  const owner=await user('owner',workspace,'owner'),member=await user('member',workspace,'member'),outsider=await user('owner',foreign,'outsider');
  const grant=(tenant,module,enabled=true)=>db.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,$2,$3,$4,'fixture') ON CONFLICT(workspace_key) DO UPDATE SET enabled=excluded.enabled",[tenant,module,tenant+':'+module,enabled]);
  const payload={find:async({collection,where})=>{assert.equal(collection,'module-grants');return {docs:(await db.query('SELECT * FROM module_grants WHERE workspace_id=$1 AND module_id=$2 AND enabled=true',[where.and[0].workspace.equals,where.and[1].moduleId.equals])).rows};}};
  const actor=(id,role,tenant)=>({id,role,workspace:tenant,permissions:['calendar']});
  const ownerActor=actor(owner,'owner',workspace),memberActor=actor(member,'member',workspace),outsiderActor=actor(outsider,'owner',foreign);
  const get=async(who,months=6,page=1,kind='all')=>{
    const query=new URLSearchParams({months,page,kind});
    const res=await cashFlowGET({user:who,payload,url:'http://local/api/cash-flow?'+query,headers:new Headers()});
    return {status:res.status,data:await res.json()};
  };
  const post=async(who,body)=>{const res=await cashFlowPOST({user:who,payload,method:'POST',headers:new Headers(),text:async()=>JSON.stringify(body)});return {status:res.status,data:await res.json()};};
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
  const tomorrow=new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10);
  const rent={kind:'expense',category:'arriendo',occurredOn:today,amountMinor:180000,description:'TEST box'};

  assert.equal((await get(ownerActor)).status,403,'module not granted');
  await grant(workspace,'cash-flow');
  assert.equal((await get(null)).status,401);
  assert.equal((await get(memberActor)).status,403,'members cannot read financial data');
  assert.equal((await post(memberActor,{action:'create',entry:rent})).status,403);
  assert.equal((await get(outsiderActor)).status,403,'other business has no grant');

  for(const bad of [{...rent,amountMinor:0},{...rent,amountMinor:12.5},{...rent,amountMinor:'180000'},{...rent,category:'talleres'},{...rent,kind:'transfer'},{...rent,occurredOn:'2026-02-30'},{...rent,description:'x'.repeat(201)}])
   assert.equal((await post(ownerActor,{action:'create',requestKey:randomUUID(),entry:bad})).status,400,JSON.stringify(bad));
  assert.equal((await post(ownerActor,{action:'create',entry:rent})).status,400);
  const future=await post(ownerActor,{action:'create',requestKey:randomUUID(),entry:{...rent,occurredOn:tomorrow}});
  assert.equal(future.status,400);
  assert.match(future.data.error,/futura/);
  const createRent={action:'create',requestKey:randomUUID(),entry:rent};
  const [created,retried]=await Promise.all([post(ownerActor,createRent),post(ownerActor,createRent)]);
  assert.equal(created.status,200,JSON.stringify(created));
  assert.deepEqual(retried,created);
  assert.equal((await post(ownerActor,{...createRent,entry:{...rent,amountMinor:1}})).status,409);
  const income=await post(ownerActor,{action:'create',requestKey:randomUUID(),entry:{kind:'income',category:'atenciones',occurredOn:today,amountMinor:90000,description:''}});assert.equal(income.status,200);

  let summary=(await get(ownerActor)).data;
  assert.equal(summary.months,6);assert.equal(summary.monthly.length,6);
  assert.equal(summary.to,today,'the reporting period ends on the business date');
  const current=summary.monthly.at(-1);assert.equal(current.month,today.slice(0,7));
  assert.equal(Number(current.expenseMinor),180000);assert.equal(Number(current.incomeMinor),90000);
  assert.equal(summary.entries.length,2);assert.deepEqual(summary.expenseCategories.map(c=>[c.category,Number(c.amountMinor)]),[['arriendo',180000]]);
  assert.equal((await get(ownerActor,12)).data.monthly.length,12);

  // A paid appointment's scheduled date must not create a second cash movement.
  const service=(await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'service','TEST session',true,'{}') RETURNING id",[workspace])).rows[0].id;
  const booking=(status,payment,amount)=>db.query(`INSERT INTO reservation_bookings(workspace_id,request_key,fingerprint,service_id,customer_name,customer_email,start_at,end_at,quantity,amount_minor,currency,status,payment_status,details,created_by)
   VALUES($1,$2,'f',$3,'TEST patient','patient@example.test',now()-interval '1 hour',now()-interval '10 minutes',1,$4,'CLP',$5,$6,'{}',$7)`,[workspace,randomUUID(),service,amount,status,payment,owner]);
  await booking('completed','paid',40000);await booking('canceled','paid',40000);await booking('confirmed','unpaid',40000);
  await grant(workspace,'reservations');
  summary=(await get(ownerActor)).data;
  assert.equal(summary.monthly.reduce((sum,m)=>sum+Number(m.incomeMinor),0),90000);

  const id=created.data.id;
  assert.equal((await post(ownerActor,{action:'update',id,version:1,entry:{...rent,occurredOn:tomorrow}})).status,400);
  assert.equal((await post(ownerActor,{action:'update',id,version:99,entry:{...rent,amountMinor:200000}})).status,409);
  const updated=await post(ownerActor,{action:'update',id,version:1,entry:{...rent,amountMinor:200000}});assert.equal(updated.status,200);assert.equal(updated.data.version,2);
  assert.deepEqual(await post(ownerActor,{action:'update',id,version:1,entry:{...rent,amountMinor:200000}}),updated,'retrying a saved edit returns its result');
  assert.equal((await post(ownerActor,{action:'update',id,version:1,entry:{...rent,amountMinor:210000}})).status,409,'an old version cannot overwrite different values');
  const otherOwner=actor(await user('owner',workspace,'other-owner'),'owner',workspace);
  assert.equal((await post(otherOwner,{action:'update',id,version:1,entry:{...rent,amountMinor:200000}})).status,409,'another actor cannot claim an edit replay');
  assert.equal((await post(outsiderActor,{action:'void',id,version:2})).status,403);
  await grant(foreign,'cash-flow');
  assert.equal((await post(outsiderActor,{action:'void',id,version:2})).status,404,'cannot touch another business');
  assert.equal((await get(outsiderActor)).data.entries.length,0);
  assert.equal((await post(ownerActor,{action:'void',id,version:2})).status,200);
  assert.equal((await post(ownerActor,{action:'void',id,version:2})).status,200,'retrying a saved void succeeds without another audit row');
  assert.equal((await post(otherOwner,{action:'void',id,version:2})).status,404,'another actor cannot claim a void replay');
  summary=(await get(ownerActor)).data;assert.equal(summary.entries.length,1);assert.equal(Number(summary.monthly.at(-1).expenseMinor),0);
  assert.equal((await post(ownerActor,{action:'void',id,version:3})).status,404,'voided entries stay closed');
  const row=(await db.query('SELECT voided_at,voided_by FROM cash_flow_entries WHERE id=$1',[id])).rows[0];assert.ok(row.voided_at);assert.equal(row.voided_by,owner);
  assert.deepEqual(await post(ownerActor,createRent),created,'a replay after voiding does not recreate the entry');
  assert.deepEqual((await db.query('SELECT action FROM cash_flow_audit WHERE entry_id=$1 ORDER BY id',[id])).rows.map(r=>r.action),['create','update','void']);
  const previousMonth=summary.monthly.at(-2).month+'-01';
  const extra=await db.query(`INSERT INTO cash_flow_entries(workspace_id,kind,category,occurred_on,amount_minor,created_by)
    SELECT $1,'expense','arriendo',$2::date,100,$3 FROM generate_series(1,321) RETURNING id`,[workspace,previousMonth,owner]);
  const firstPage=(await get(ownerActor,6,1,'expense')).data;
  const lastPage=(await get(ownerActor,6,17,'expense')).data;
  assert.deepEqual(firstPage.pagination,{page:1,totalPages:17,totalEntries:321,filter:'expense'});
  assert.equal(firstPage.entries.length,20);
  assert.equal(lastPage.entries.length,1);
  assert.equal(lastPage.entries[0].id,extra.rows[0].id);
  assert.equal(lastPage.monthly.at(-2).expenseMinor,32100);
  assert.equal(lastPage.monthly.at(-1).incomeMinor,90000,'filters do not alter totals');
  assert.equal((await get(ownerActor,6,0)).status,400);
  const oldest=lastPage.entries[0];
  assert.equal((await post(ownerActor,{action:'update',id:oldest.id,version:oldest.version,entry:{...rent,occurredOn:previousMonth}})).status,200);
  assert.equal((await post(ownerActor,{action:'void',id:oldest.id,version:oldest.version+1})).status,200);
  assert.deepEqual((await get(ownerActor,6,17,'expense')).data.pagination,{page:16,totalPages:16,totalEntries:320,filter:'expense'});
  await db.query(`INSERT INTO cash_flow_entries(workspace_id,kind,category,occurred_on,amount_minor,created_by)
    VALUES($1,'expense','arriendo',$2,1234,$3)`,[workspace,tomorrow,owner]);
  const cutoff=(await get(ownerActor)).data;
  assert.equal(cutoff.pagination.totalEntries,321,'future rows are excluded from the ledger view');
  assert.equal(cutoff.monthly.at(-1).expenseMinor,0);
  await grant(workspace,'cash-flow',false);
  assert.equal((await get(ownerActor)).status,403,'disabling the module blocks access without deleting data');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM cash_flow_entries WHERE workspace_id=$1',[workspace])).rows[0].n,324);
 }finally{await db.end();}
});
