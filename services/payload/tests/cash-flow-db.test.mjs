/** Disposable PostgreSQL only (NATIVE_TEST_DATABASE_URL ending in _test). Fictitious amounts and example.test accounts. */
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
const connection=process.env.NATIVE_TEST_DATABASE_URL;
test('cash flow: admin-only access, module grant, validation, versioned edits, voiding, bookings income and tenant isolation',{skip:!connection},async()=>{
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
  const get=async(who,months=6)=>{const res=await cashFlowGET({user:who,payload,url:'http://local/api/cash-flow?months='+months,headers:new Headers()});return {status:res.status,data:await res.json()};};
  const post=async(who,body)=>{const res=await cashFlowPOST({user:who,payload,method:'POST',headers:new Headers(),text:async()=>JSON.stringify(body)});return {status:res.status,data:await res.json()};};
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
  const rent={kind:'expense',category:'arriendo',occurredOn:today,amountMinor:180000,description:'TEST box'};

  assert.equal((await get(ownerActor)).status,403,'module not granted');
  await grant(workspace,'cash-flow');
  assert.equal((await get(null)).status,401);
  assert.equal((await get(memberActor)).status,403,'members cannot read financial data');
  assert.equal((await post(memberActor,{action:'create',entry:rent})).status,403);
  assert.equal((await get(outsiderActor)).status,403,'other business has no grant');

  for(const bad of [{...rent,amountMinor:0},{...rent,amountMinor:12.5},{...rent,amountMinor:'180000'},{...rent,category:'talleres'},{...rent,kind:'transfer'},{...rent,occurredOn:'2026-02-30'},{...rent,description:'x'.repeat(201)}])
   assert.equal((await post(ownerActor,{action:'create',entry:bad})).status,400,JSON.stringify(bad));
  const created=await post(ownerActor,{action:'create',entry:rent});assert.equal(created.status,200,JSON.stringify(created));
  const income=await post(ownerActor,{action:'create',entry:{kind:'income',category:'talleres',occurredOn:today,amountMinor:90000,description:''}});assert.equal(income.status,200);

  let summary=(await get(ownerActor)).data;
  assert.equal(summary.months,6);assert.equal(summary.monthly.length,6);assert.equal(summary.bookingsIncluded,false);
  const current=summary.monthly.at(-1);assert.equal(current.month,today.slice(0,7));
  assert.equal(Number(current.expenseMinor),180000);assert.equal(Number(current.incomeMinor),90000);assert.equal(Number(current.bookingsMinor),0);
  assert.equal(summary.entries.length,2);assert.deepEqual(summary.expenseCategories.map(c=>[c.category,Number(c.amountMinor)]),[['arriendo',180000]]);
  assert.equal((await get(ownerActor,12)).data.monthly.length,12);

  // Paid bookings count as income only when Agendamiento is active; canceled and unpaid bookings never count.
  const service=(await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'service','TEST session',true,'{}') RETURNING id",[workspace])).rows[0].id;
  const booking=(status,payment,amount)=>db.query(`INSERT INTO reservation_bookings(workspace_id,request_key,fingerprint,service_id,customer_name,customer_email,start_at,end_at,quantity,amount_minor,currency,status,payment_status,details,created_by)
   VALUES($1,$2,'f',$3,'TEST patient','patient@example.test',now()-interval '1 hour',now()-interval '10 minutes',1,$4,'CLP',$5,$6,'{}',$7)`,[workspace,randomUUID(),service,amount,status,payment,owner]);
  await booking('completed','paid',40000);await booking('canceled','paid',40000);await booking('confirmed','unpaid',40000);
  assert.equal(Number((await get(ownerActor)).data.monthly.at(-1).bookingsMinor),0,'reservations not granted');
  await grant(workspace,'reservations');
  summary=(await get(ownerActor)).data;assert.equal(summary.bookingsIncluded,true);
  // A booking one hour ago may fall in the previous month right after midnight on day 1; check the whole period.
  assert.equal(summary.monthly.reduce((sum,m)=>sum+Number(m.bookingsMinor),0),40000);

  const id=created.data.id;
  assert.equal((await post(ownerActor,{action:'update',id,version:99,entry:{...rent,amountMinor:200000}})).status,409);
  const updated=await post(ownerActor,{action:'update',id,version:1,entry:{...rent,amountMinor:200000}});assert.equal(updated.status,200);assert.equal(updated.data.version,2);
  assert.equal((await post(outsiderActor,{action:'void',id,version:2})).status,403);
  await grant(foreign,'cash-flow');
  assert.equal((await post(outsiderActor,{action:'void',id,version:2})).status,404,'cannot touch another business');
  assert.equal((await get(outsiderActor)).data.entries.length,0);
  assert.equal((await post(ownerActor,{action:'void',id,version:2})).status,200);
  summary=(await get(ownerActor)).data;assert.equal(summary.entries.length,1);assert.equal(Number(summary.monthly.at(-1).expenseMinor),0);
  assert.equal((await post(ownerActor,{action:'void',id,version:3})).status,404,'voided entries stay closed');
  const row=(await db.query('SELECT voided_at,voided_by FROM cash_flow_entries WHERE id=$1',[id])).rows[0];assert.ok(row.voided_at);assert.equal(row.voided_by,owner);
  assert.deepEqual((await db.query('SELECT action FROM cash_flow_audit WHERE entry_id=$1 ORDER BY id',[id])).rows.map(r=>r.action),['create','update','void']);
  await grant(workspace,'cash-flow',false);
  assert.equal((await get(ownerActor)).status,403,'disabling the module blocks access without deleting data');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM cash_flow_entries WHERE workspace_id=$1',[workspace])).rows[0].n,2);
 }finally{await db.end();}
});
