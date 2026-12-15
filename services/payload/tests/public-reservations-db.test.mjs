/** Disposable PostgreSQL only. Meta responses below are explicit test transport fixtures. */
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID,createHmac} from 'node:crypto';
const connection=process.env.NATIVE_TEST_DATABASE_URL;
test('public bookings: real availability, confirmation, private links, waiting, consent, tenant isolation and signed Meta delivery',{skip:!connection},async()=>{
 const url=new URL(connection);assert.ok(['127.0.0.1','localhost'].includes(url.hostname));assert.ok(url.pathname.endsWith('_test'));
 process.env.DATABASE_URL=connection;process.env.INTEGRATIONS_SECRET='test-only-public-reservations-seal-key-32';process.env.META_APP_SECRET='test-only-meta-app-secret';process.env.META_WEBHOOK_VERIFY_TOKEN='test-only-webhook-verify';process.env.SAAS_PUBLIC_URL='http://127.0.0.1:4362';
 const {reservationPool:db}=await import('../src/features/appointments/store.ts');const {publicBookingGET,publicBookingPOST,publicSettingsPOST}=await import('../src/features/appointments/public.ts');const {saveWhatsapp,dispatchWhatsApp,metaWebhookPOST,metaWebhookGET,verifyMetaSignature}=await import('../src/features/appointments/whatsapp.ts');const {defaultSettings,validateEntry}=await import('../src/features/appointments/domain.ts');
 try{
 const suffix=randomUUID().replaceAll('-','');const workspace=(await db.query("INSERT INTO workspaces(name) VALUES('TEST public reservations') RETURNING id")).rows[0].id;
 const foreign=(await db.query("INSERT INTO workspaces(name) VALUES('TEST other public business') RETURNING id")).rows[0].id;
 const owner=(await db.query("INSERT INTO users(name,email,workspace_id,role) VALUES('TEST public owner',$1,$2,'owner') RETURNING id",[suffix+'@example.test',workspace])).rows[0].id;
 const other=(await db.query("INSERT INTO users(name,email,workspace_id,role) VALUES('TEST other owner',$1,$2,'owner') RETURNING id",[suffix+'other@example.test',foreign])).rows[0].id;
 for(const id of [workspace,foreign])await db.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,'reservations',$2,true,'fixture')",[id,id+':reservations']);
 await db.query('INSERT INTO reservation_settings(workspace_id,value) VALUES($1,$2)',[workspace,JSON.stringify({...defaultSettings,allowPayLater:true,schedule:[0,1,2,3,4,5,6].map(weekday=>({weekday,start:'09:00',end:'18:00'}))})]);
 const service=(await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'service','TEST consultation',true,$2) RETURNING id",[workspace,JSON.stringify(validateEntry('service','TEST consultation',{durationMinutes:30,priceMinor:0},true).value)])).rows[0].id;
 const phoneNumberId='123456'+workspace;
 const actor={id:owner,workspace,role:'owner'},outsider={id:other,workspace:foreign,role:'owner'};
 const payload={findByID:async({collection,id})=>{assert.equal(collection,'users');const row=(await db.query('SELECT id,name,workspace_id AS workspace,role,disabled FROM users WHERE id=$1',[id])).rows[0];if(!row)throw new Error('not found');return row;},find:async({collection,where})=>collection==='module-grants'?{docs:(await db.query('SELECT * FROM module_grants WHERE workspace_id=$1 AND module_id=$2 AND enabled=true',[where.and[0].workspace.equals,where.and[1].moduleId.equals])).rows}:{docs:[],hasNextPage:false}};
 const req=(user,body,path='')=>({user,payload,url:'http://localhost/api/public-reservations'+path,headers:new Headers(),json:async()=>body,text:async()=>JSON.stringify(body)});
 const slug='test-'+suffix;
 const profile={action:'profile',slug,name:'TEST public business',description:'Test only',address:'',privacyText:'TEST privacy notice',cancellationHours:2,enabled:true,serviceIds:[service]};
 assert.equal((await publicSettingsPOST(req(null,profile))).status,403);
 assert.equal((await publicSettingsPOST(req(actor,profile))).status,200);
 const get=await publicBookingGET(req(null,null,'?slug='+slug));assert.equal(get.status,200);const metadata=await get.json();assert.equal(metadata.services.length,1);assert.ok(!JSON.stringify(metadata).includes('@example.test'));
 const call=async body=>{const res=await publicBookingPOST(req(null,{slug,...body}));return {status:res.status,data:await res.json()};};
 assert.equal((await call({action:'availability',serviceId:2147483647,day:'2026-12-09'})).status,404);
 const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);const available=await call({action:'availability',serviceId:service,day});assert.equal(available.status,200,JSON.stringify(available));assert.ok(available.data.slots.length>1);
 const input={action:'create',serviceId:service,day,startAt:available.data.slots[0].start,customerName:'TEST public client',customerEmail:'public@example.test',phone:'+56912345678',privacyAccepted:true,whatsappConsent:false,requestKey:randomUUID()};
 assert.equal((await call({...input,privacyAccepted:false})).status,400);
 const created=await call(input);assert.equal(created.status,200,JSON.stringify(created));assert.equal(created.data.booking.status,'confirmed');assert.equal(created.data.whatsappQueued,false);assert.ok(created.data.managePath.includes('#gestion='));const token=created.data.managePath.split('#gestion=')[1];
 const duplicate=await call(input);assert.equal(duplicate.data.booking.id,created.data.booking.id);assert.equal((await db.query('SELECT count(*)::int AS n FROM reservation_bookings WHERE workspace_id=$1',[workspace])).rows[0].n,1);
 assert.equal((await call({action:'details',token:'x'.repeat(43)})).status,404);
 const detail=await call({action:'details',token});assert.equal(detail.data.booking.id,created.data.booking.id);assert.ok(!JSON.stringify(detail).includes('customer_email'));
 await db.query('UPDATE reservation_catalog SET value=jsonb_set(value,\'{durationMinutes}\',\'540\'::jsonb) WHERE workspace_id=$1 AND id=$2',[workspace,service]);
 const busy=await call({action:'availability',serviceId:service,day});assert.equal(busy.data.slots.length,0);
 const waiting=await call({...input,action:'waitlist',requestKey:randomUUID(),customerEmail:'waiting@example.test',whatsappConsent:true});assert.equal(waiting.status,200,JSON.stringify(waiting));assert.equal(waiting.data.waiting,true);
 await saveWhatsapp(workspace,{enabled:true,phoneNumberId,accessToken:'TEST_ONLY_NEVER_REAL_TOKEN',confirmationTemplate:'test_confirmation',reminderTemplate:'test_reminder',waitlistTemplate:'test_waitlist',language:'es',dailyLimit:1},async()=>Response.json({id:phoneNumberId,display_phone_number:'TEST ONLY'}));
 const sealed=(await db.query('SELECT credentials FROM reservation_whatsapp_config WHERE workspace_id=$1',[workspace])).rows[0].credentials;assert.ok(!sealed.includes('TEST_ONLY_NEVER_REAL_TOKEN'));
 const cancel=await call({action:'cancel',token,version:created.data.booking.version});assert.equal(cancel.status,200,JSON.stringify(cancel));assert.equal(cancel.data.booking.status,'canceled');
 const notified=(await db.query('SELECT state FROM reservation_waitlist WHERE workspace_id=$1',[workspace])).rows[0];assert.equal(notified.state,'notified');assert.equal((await db.query('SELECT count(*)::int AS n FROM reservation_bookings WHERE workspace_id=$1',[workspace])).rows[0].n,1);
 let sent=0;const transport=async(endpoint,options)=>{assert.equal(endpoint,'https://graph.facebook.com/v27.0/'+phoneNumberId+'/messages');const data=JSON.parse(options.body);assert.equal(data.type,'template');assert.equal(data.template.components[0].parameters.length,4);sent++;return Response.json({messages:[{id:'TEST_WAMID_'+sent}]});};
 await Promise.all([dispatchWhatsApp(transport),dispatchWhatsApp(transport)]);assert.equal(sent,1);await dispatchWhatsApp(transport);assert.equal(sent,1);
 const raw=JSON.stringify({entry:[{changes:[{value:{metadata:{phone_number_id:phoneNumberId},statuses:[{id:'TEST_WAMID_1',status:'delivered'}]}}]}]});const signature='sha256='+createHmac('sha256',process.env.META_APP_SECRET).update(raw).digest('hex');assert.equal(verifyMetaSignature(raw,signature,process.env.META_APP_SECRET),true);assert.equal(verifyMetaSignature(raw+' ',signature,process.env.META_APP_SECRET),false);
 const hook=req(null,{});hook.text=async()=>raw;hook.headers.set('x-hub-signature-256',signature);assert.equal((await metaWebhookPOST(hook)).status,200);assert.equal((await db.query('SELECT state FROM reservation_whatsapp_outbox WHERE workspace_id=$1',[workspace])).rows[0].state,'delivered');hook.headers.set('x-hub-signature-256','sha256='+'0'.repeat(64));assert.equal((await metaWebhookPOST(hook)).status,403);
 const challenge=req(null,null,'?hub.mode=subscribe&hub.verify_token=test-only-webhook-verify&hub.challenge=1234');assert.equal(await(await metaWebhookGET(challenge)).text(),'1234');
 assert.equal((await call({action:'unsubscribe',token:waiting.data.withdrawToken})).status,200);assert.equal((await db.query('SELECT state FROM reservation_waitlist WHERE workspace_id=$1',[workspace])).rows[0].state,'removed');
 const foreignProfile={...profile,slug:'other-'+suffix,serviceIds:[] ,enabled:false};assert.equal((await publicSettingsPOST(req(outsider,foreignProfile))).status,200);await db.query('UPDATE reservation_public_profiles SET enabled=true WHERE workspace_id=$1',[foreign]);assert.equal((await call({action:'details',slug:foreignProfile.slug,token})).status,404);
 // A second real booking can be rescheduled only with the exact private token and version.
 const fresh=await call({...input,requestKey:randomUUID()});assert.equal(fresh.status,200,JSON.stringify(fresh));const freshToken=fresh.data.managePath.split('#gestion=')[1];const nextDay=new Date(Date.now()+4*86400000).toISOString().slice(0,10);const newSlots=await call({action:'manage-availability',token:freshToken,day:nextDay});assert.ok(newSlots.data.slots.length);
 assert.equal((await call({action:'reschedule',token:freshToken,version:999,startAt:newSlots.data.slots[0].start})).status,409);const moved=await call({action:'reschedule',token:freshToken,version:fresh.data.booking.version,startAt:newSlots.data.slots[0].start});assert.equal(moved.status,200,JSON.stringify(moved));assert.equal(moved.data.booking.startAt,newSlots.data.slots[0].start);

 await db.query('UPDATE reservation_whatsapp_config SET daily_limit=10 WHERE workspace_id=$1',[workspace]);
 const laterDay=new Date(Date.now()+5*86400000).toISOString().slice(0,10);const laterSlots=await call({action:'availability',serviceId:service,day:laterDay});
 const opted=await call({...input,day:laterDay,startAt:laterSlots.data.slots[0].start,requestKey:randomUUID(),whatsappConsent:true});assert.equal(opted.status,200,JSON.stringify(opted));assert.equal(opted.data.whatsappQueued,true);
 let attempts=0;const unavailableTransport=async()=>{attempts++;throw new Error('TEST ambiguous delivery timeout');};
 await dispatchWhatsApp(unavailableTransport);assert.equal(attempts,1);await dispatchWhatsApp(unavailableTransport);assert.equal(attempts,1);
 assert.equal((await db.query("SELECT state FROM reservation_whatsapp_outbox WHERE workspace_id=$1 AND booking_id=$2 AND kind='confirmation'",[workspace,opted.data.booking.id])).rows[0].state,'unknown');
 const revoked=await publicSettingsPOST(req(actor,{...profile,enabled:false}));assert.equal(revoked.status,200);assert.equal((await publicBookingGET(req(null,null,'?slug='+slug))).status,404);
 }finally{await db.end();}
});
