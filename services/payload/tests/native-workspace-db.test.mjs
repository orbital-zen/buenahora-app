import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
const connection=process.env.NATIVE_TEST_DATABASE_URL;
test('PostgreSQL: isolation, persistence, confirmations, real test bookings and idempotency',{skip:!connection},async()=>{
 const url=new URL(connection);assert.ok(['localhost','127.0.0.1'].includes(url.hostname));assert.ok(url.pathname.endsWith('_test'));
 process.env.DATABASE_URL=connection;process.env.WORKSPACE_INTERNAL_SECRET='test-only-workspace-secret-32-characters';
 const {reservationPool:db}=await import('../src/features/appointments/store.ts');const {pool:billingDB}=await import('../src/features/billing/ledger.ts');
 const {workspaceGET,workspacePOST}=await import('../src/features/assistant/api.ts');const {defaultSettings,validateEntry}=await import('../src/features/appointments/domain.ts');
 try{
 const suffix=randomUUID();const tenant=(await db.query('INSERT INTO workspaces(name) VALUES($1) RETURNING id',['TEST '+suffix])).rows[0].id;const foreign=(await db.query('INSERT INTO workspaces(name) VALUES($1) RETURNING id',['FOREIGN TEST '+suffix])).rows[0].id;
 const ownerID=(await db.query("INSERT INTO users(name,email,workspace_id,role) VALUES('TEST owner',$1,$2,'owner') RETURNING id",[suffix+'@example.test',tenant])).rows[0].id;const otherID=(await db.query("INSERT INTO users(name,email,workspace_id,role) VALUES('TEST other',$1,$2,'owner') RETURNING id",[suffix+'other@example.test',foreign])).rows[0].id;
 const owner={id:ownerID,workspace:tenant,role:'owner'},other={id:otherID,workspace:foreign,role:'owner'};
 await db.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,'reservations',$2,true,'fixture')",[tenant,tenant+':reservations']);
 const fakePayload={find:async({collection,where})=>collection==='module-installations'?{docs:(await db.query("SELECT * FROM module_installations WHERE workspace_id=$1 AND module_id='billing-cl'",[where.and[0].workspace.equals])).rows}:collection==='module-grants'?{docs:(await db.query('SELECT * FROM module_grants WHERE workspace_id=$1 AND module_id=$2 AND enabled=true',[where.and[0].workspace.equals,where.and[1].moduleId.equals])).rows}:{docs:[],hasNextPage:false}};
 const req=(user,body,path='')=>Object.assign(new Request('http://localhost/api/native-workspace'+path,{headers:{authorization:'JWT fixture'}}),{user,payload:fakePayload,text:async()=>JSON.stringify(body),json:async()=>body});
 const post=async(user,body)=>{const r=await workspacePOST(req(user,body));return {status:r.status,data:await r.json()};};const get=async(user,path)=>{const r=await workspaceGET(req(user,null,path));return {status:r.status,data:await r.json()};};
 const prefs={version:1,tab:'today',layouts:{desktop:[{id:'appointments',size:'medium'}],tablet:[],mobile:[]}};
 assert.equal((await post(owner,{action:'preferences',value:prefs,revision:0})).status,200);assert.deepEqual((await get(owner,'?action=preferences')).data.value,prefs);assert.equal((await get(other,'?action=preferences')).data.value,null);assert.equal((await post(owner,{action:'preferences',value:prefs,revision:0})).status,409);
 const c=(await post(owner,{action:'new-conversation'})).data;assert.equal((await post(other,{action:'rename',id:c.id,title:'stolen'})).status,404);assert.equal((await get(other,'?action=messages&id='+c.id)).status,404);
 assert.equal((await post(owner,{action:'draft',id:c.id,text:'mi borrador'})).status,200);assert.equal((await get(owner,'?action=conversations')).data.conversations[0].draft,'mi borrador');assert.equal((await post(owner,{action:'assistant-message',id:c.id,text:'forged',components:[]})).status,403);
 const date=new Date();date.setUTCDate(date.getUTCDate()+2);const day=date.toISOString().slice(0,10);
 await db.query('INSERT INTO reservation_settings(workspace_id,value) VALUES($1,$2)',[tenant,JSON.stringify({...defaultSettings,allowPayLater:true,schedule:[0,1,2,3,4,5,6].map(weekday=>({weekday,start:'09:00',end:'18:00'}))})]);
 const service=(await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'service','TEST consultation',true,$2) RETURNING id",[tenant,JSON.stringify(validateEntry("service","TEST consultation",{durationMinutes:30,priceMinor:10000},true).value)])).rows[0].id;
 const slots=await post(owner,{action:'tool',name:'getAvailability',input:{day,serviceId:service}});assert.equal(slots.status,200,JSON.stringify(slots));assert.ok(slots.data.data.slots.length>0);
 const input={serviceId:service,startAt:slots.data.data.slots[0].start,customerName:'TEST client',customerEmail:'client@example.test'};
 const prepared=await post(owner,{action:'tool',name:'prepareAppointment',input,conversation:c.id});assert.equal(prepared.status,200,JSON.stringify(prepared));assert.equal((await db.query('SELECT count(*)::integer AS count FROM reservation_bookings WHERE workspace_id=$1',[tenant])).rows[0].count,0);
 assert.equal((await post(other,{action:'confirm',id:prepared.data.data.id})).status,404);
 const confirmed=await post(owner,{action:'confirm',id:prepared.data.data.id});assert.equal(confirmed.status,200,JSON.stringify(confirmed));assert.ok(confirmed.data.data.booking.id);
 const repeat=await post(owner,{action:'confirm',id:prepared.data.data.id});assert.equal(repeat.data.data.booking.id,confirmed.data.data.booking.id);assert.equal((await db.query('SELECT count(*)::integer AS count FROM reservation_bookings WHERE workspace_id=$1',[tenant])).rows[0].count,1);

 // Clone only disposable fixture records to exercise a week across local midnight and professional scope.
 const professional=(await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'professional','TEST professional',true,'{}') RETURNING id",[tenant])).rows[0].id;
 const template=confirmed.data.data.booking.id;
 for(const [stamp,key,assigned] of [['2026-12-07T02:30:00Z','inside',professional],['2026-12-07T03:30:00Z','outside',professional],['2026-12-02T15:00:00Z','unassigned',null]]){
  await db.query("INSERT INTO reservation_bookings(workspace_id,request_key,fingerprint,service_id,professional_id,customer_name,customer_email,start_at,end_at,quantity,amount_minor,currency,status,payment_status,details,created_by) SELECT workspace_id,$2,fingerprint,service_id,$3,customer_name,customer_email,$4::timestamptz,$4::timestamptz+interval '30 minutes',quantity,amount_minor,currency,status,payment_status,details,created_by FROM reservation_bookings WHERE id=$1",[template,suffix+key,assigned,stamp]);
 }
 const weekly=await post(owner,{action:'tool',name:'getAppointments',input:{day:'2026-12-06',period:'week',professionalId:professional}});
 assert.equal(weekly.status,200,JSON.stringify(weekly));assert.equal(weekly.data.data.rows.length,1);assert.equal(weekly.data.data.rows[0].startAt,'2026-12-07T02:30:00.000Z');assert.equal(weekly.data.data.total,1);
 const missingProfessional=await post(owner,{action:'tool',name:'getAppointments',input:{day:'2026-12-06',period:'week',professionalId:2147483647}});assert.equal(missingProfessional.data.data.rows.length,0);
 const badProfessional=await post(owner,{action:'tool',name:'getAppointments',input:{day:'2026-12-06',period:'week',professionalId:-1}});assert.equal(badProfessional.status,400);
 const foreignWeek=await post(other,{action:'tool',name:'getAppointments',input:{day:'2026-12-06',period:'week',professionalId:professional}});assert.equal(foreignWeek.status,403);
 await db.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,'reservations',$2,true,'fixture')",[foreign,foreign+':reservations']);
 const authorizedOther=await post(other,{action:'tool',name:'getAppointments',input:{day:'2026-12-06',period:'week',professionalId:professional}});assert.equal(authorizedOther.status,200);assert.equal(authorizedOther.data.data.rows.length,0);assert.equal(authorizedOther.data.data.total,0);

 await db.query('DELETE FROM reservation_bookings WHERE workspace_id=$1 AND id<>$2',[tenant,template]);
 const overview=await get(owner,'?action=summary&source=reservations');
 assert.equal(overview.status,200);assert.ok(overview.data.schedule.upcomingTotal>=1);
 assert.ok(overview.data.schedule.upcoming[0].customerName);
 assert.equal(overview.data.schedule.availabilityPreview.serviceId,service);
 assert.ok(Array.isArray(overview.data.schedule.availabilityPreview.slots));
 const foreignOverview=await get(other,'?action=summary&source=reservations');
 assert.equal(foreignOverview.data.schedule.upcomingTotal,0);
 assert.equal(foreignOverview.data.schedule.availabilityPreview,null);
 const bookings=await post(owner,{action:'tool',name:'getAppointments',input:{day}});assert.equal(bookings.data.data.rows.length,1);
 assert.equal((await post(other,{action:'tool',name:'getAppointmentDetails',input:{id:confirmed.data.data.booking.id}})).status,404);
 const move=await post(owner,{action:'tool',name:'prepareReschedule',input:{id:confirmed.data.data.booking.id,startAt:slots.data.data.slots[4].start},conversation:c.id});assert.equal(move.status,200);
 const moved=await post(owner,{action:'confirm',id:move.data.data.id});assert.equal(moved.status,200,JSON.stringify(moved));assert.equal(Date.parse(moved.data.data.booking.startAt),Date.parse(slots.data.data.slots[4].start));
 const cancel=await post(owner,{action:'tool',name:'prepareCancellation',input:{id:confirmed.data.data.booking.id},conversation:c.id});assert.equal(cancel.status,200);const canceled=await post(owner,{action:'confirm',id:cancel.data.data.id});assert.equal(canceled.status,200,JSON.stringify(canceled));assert.equal(canceled.data.data.booking.status,'canceled');
 assert.equal((await post(owner,{action:'tool',name:'getAppointments',input:{workspace:foreign}})).status,400);
 const history=await get(owner,'?action=messages&id='+c.id);assert.ok(history.data.messages.some(m=>m.components.some(c=>c.type==='ConfirmationCard')));assert.ok(history.data.messages.some(m=>m.components.some(c=>c.type==='ActionResult')));
 await db.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,'billing-cl',$2,true,'fixture')",[tenant,tenant+':billing-cl']);
 await db.query("INSERT INTO module_installations(workspace_id,module_id,workspace_key,version,enabled,credentials) VALUES($1,'billing-cl',$2,'0.3.0',true,'TEST-OPAQUE-NOT-A-CERTIFICATE')",[tenant,tenant+':billing-cl']);
 const document=(await db.query("INSERT INTO billing_documents(workspace_id,store_key,provider,order_id,op_key,environment,issuer,type,amount,snapshot,state) VALUES($1,'TEST','payload','TEST',$2,'certification','TEST-ISSUER',39,12000,'TEST-SNAPSHOT','rejected') RETURNING id",[tenant,randomUUID()])).rows[0].id;
 const tax=await post(owner,{action:'tool',name:'getTaxDocuments',input:{state:'rejected'}});assert.equal(tax.status,200,JSON.stringify(tax));assert.equal(tax.data.data[0].id,document);assert.ok(!JSON.stringify(tax).includes('TEST-SNAPSHOT'));
 const taxForeign=await post(other,{action:'tool',name:'getTaxDocumentDetails',input:{id:document}});assert.equal(taxForeign.status,403);
 const billed=await post(owner,{action:'tool',name:'getBillingSummary',input:{period:'week'}});assert.equal(billed.status,200);assert.equal(billed.data.data.total,0); // rejected documents are not counted
 await db.query("INSERT INTO billing_documents(workspace_id,store_key,provider,order_id,op_key,environment,issuer,type,folio,amount,snapshot,state) SELECT $1::integer,'TEST','payload','TEST-'||g,'TEST-'||g,'certification','TEST-ISSUER-'||$1::text,39,g,1000,'TEST-SNAPSHOT','accepted' FROM generate_series(1,101) g",[tenant]);
 const full=await post(owner,{action:'tool',name:'getBillingSummary',input:{period:'today'}});assert.equal(full.data.data.count,101);assert.equal(full.data.data.total,101000);assert.equal(full.data.data.limited,false);
 const sql=await post(owner,{action:'tool',name:'executeSQL',input:{}});assert.equal(sql.status,403);
 const second=(await post(owner,{action:'new-conversation'})).data;
 const pending=await post(owner,{action:'tool',name:'prepareAppointment',input:{...input,startAt:slots.data.data.slots[8].start},conversation:second.id});assert.equal(pending.status,200);
 await post(owner,{action:'dismiss',id:pending.data.data.id});assert.equal((await post(owner,{action:'confirm',id:pending.data.data.id})).status,409);
 for(let i=0;i<12;i++)assert.equal((await post(owner,{action:'turn',id:second.id,text:'TEST query '+i})).status,200);
 assert.equal((await post(owner,{action:'turn',id:second.id,text:'rate limited'})).status,429);
 const logs=(await db.query('SELECT * FROM native_audit WHERE workspace_id=$1',[tenant])).rows;assert.ok(logs.length>=4);assert.ok(!JSON.stringify(logs).includes('client@example.test'));
 await post(owner,{action:'delete',id:c.id});assert.equal((await get(owner,'?action=messages&id='+c.id)).status,404);
 }finally{await db.end();await billingDB.end();}
});
