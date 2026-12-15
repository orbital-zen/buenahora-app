/** TEST ONLY. Real Payload auth and business handlers, disposable local PostgreSQL. */
import {createServer} from 'node:http';
import {getPayload,createLocalReq} from 'payload';
const url=new URL(process.env.NATIVE_TEST_DATABASE_URL||'');
if(!['127.0.0.1','localhost'].includes(url.hostname)||!url.pathname.endsWith('_test'))throw new Error('Requires local _test database.');
process.env.INTEGRATIONS_SECRET='test-only-public-reservations-fixture-key-32';process.env.DATABASE_URL=url.href;process.env.NODE_ENV='production';process.env.PAYLOAD_SECRET='native-local-test-payload-secret-at-least-32';process.env.WORKSPACE_INTERNAL_SECRET='native-local-test-internal-secret-at-least-32';
const config=(await import('../../src/payload.config.ts')).default;const cfg=await config;const p=await getPayload({config});const {reservationPool:db}=await import('../../src/features/appointments/store.ts');
const suffix=Date.now();const w=await p.create({collection:'workspaces',data:{name:'Entorno de pruebas · BuenaHora'}});
const u=await p.create({collection:'users',data:{name:'Persona de prueba',email:`native-${suffix}@example.test`,password:'orbital-local-test-password',role:'owner',workspace:w.id}});
await db.query("INSERT INTO module_grants(workspace_id,module_id,workspace_key,enabled,changed_by) VALUES($1,'reservations',$2,true,'fixture')",[w.id,w.id+':reservations']);
const {defaultSettings,validateEntry}=await import('../../src/features/appointments/domain.ts');
await db.query('INSERT INTO reservation_settings(workspace_id,value) VALUES($1,$2)',[w.id,JSON.stringify({...defaultSettings,allowPayLater:true,schedule:[0,1,2,3,4,5,6].map(weekday=>({weekday,start:'09:00',end:'18:00'}))})]);
await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'service','Consulta de prueba',true,$2)",[w.id,JSON.stringify(validateEntry('service','Consulta de prueba',{durationMinutes:30,priceMinor:0},true).value)]);
const professionalIds=[];
for (const name of ['Profesional de prueba B']) {
 const created=await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'professional',$2,true,$3) RETURNING id",[w.id,name,JSON.stringify(validateEntry('professional',name,{},true).value)]);
 professionalIds.push(created.rows[0].id);
}
await db.query("UPDATE reservation_catalog SET value=jsonb_set(value,'{professionalIds}',$2::jsonb) WHERE workspace_id=$1 AND kind='service'",[w.id,JSON.stringify([professionalIds[0]])]);
const busyService=(await db.query("INSERT INTO reservation_catalog(workspace_id,kind,name,active,value) VALUES($1,'service','Servicio sin cupos de prueba',true,$2) RETURNING id",[w.id,JSON.stringify(validateEntry('service','Servicio sin cupos de prueba',{durationMinutes:540,priceMinor:0,professionalIds:[professionalIds[0]]},true).value)])).rows[0].id;
const {localInstant}=await import('../../src/features/appointments/domain.ts');
const {reservationsPOST}=await import('../../src/features/appointments/api.ts');
const session=await p.login({collection:'users',data:{email:u.email,password:'orbital-local-test-password'}});
const busyDay=new Date(Date.now()+5*86400000).toISOString().slice(0,10);
const busyBody={action:'create-booking',serviceId:busyService,professionalId:professionalIds[0],quantity:1,startAt:localInstant(busyDay,'09:00','America/Santiago').toISOString(),customerName:'TEST ocupación de jornada',customerEmail:'busy-test@example.test',requestKey:'busy-fixture-'+suffix};
const busyReq=await createLocalReq({payload:p,user:u,req:{url:'http://127.0.0.1:3019/api/orbita-reservations',headers:new Headers({Authorization:'JWT '+session.token}),json:async()=>busyBody}},p);
const busyResult=await reservationsPOST(busyReq);if(!busyResult.ok)throw new Error('Test busy booking failed: '+await busyResult.text());
const publicSlug='pruebas-orbital-'+suffix;
const {publicSettingsPOST}=await import('../../src/features/appointments/public.ts');
const serviceIds=(await db.query("SELECT id FROM reservation_catalog WHERE workspace_id=$1 AND kind='service'",[w.id])).rows.map(row=>row.id);
const profile={action:'profile',slug:publicSlug,name:'Entorno de pruebas · Reservas',description:'Reservas reales en una base de pruebas local. No uses datos personales reales.',address:'Entorno local',privacyText:'Entorno de pruebas. Usa únicamente datos de prueba. Los registros se eliminan al cerrar el entorno.',enabled:true,cancellationHours:2,serviceIds};
const publicReq=await createLocalReq({payload:p,user:u,req:{url:'http://127.0.0.1:3019/api/reservation-public-settings',headers:new Headers(),text:async()=>JSON.stringify(profile)}},p);
const configured=await publicSettingsPOST(publicReq);if(!configured.ok)throw new Error('Test public profile failed: '+await configured.text());
const server=createServer(async(incoming,out)=>{
 try{
 const requestURL=new URL(incoming.url,'http://127.0.0.1:3019');const path=requestURL.pathname;let raw='';for await(const data of incoming)raw+=data;
 const headers=new Headers(Object.entries(incoming.headers).map(([k,v])=>[k,String(v)]));
 let response;
 if(path==='/api/users/login')response=Response.json(await p.login({collection:'users',data:JSON.parse(raw)}));
 else{
 const {user}=await p.auth({headers});
 if(path==='/api/users/me'){const populated=user?{...user,workspace:await p.findByID({collection:'workspaces',id:typeof user.workspace==='object'?user.workspace.id:user.workspace,overrideAccess:true})}:null;response=Response.json({user:populated});}
 else{
 const req=await createLocalReq({payload:p,user,req:{url:requestURL.href,headers,method:incoming.method,text:async()=>raw,json:async()=>JSON.parse(raw)}},p);
 const match=/^\/api\/(users|documents|integrations|notifications|workspace-files|workspace-folders|files)(?:\/(\d+))?$/.exec(path);
 if(match){
  const collection=match[1],id=match[2];const options={collection,overrideAccess:false,req,depth:0};
  if(incoming.method==='GET'&&id)response=Response.json(await p.findByID({...options,id}));
  else if(incoming.method==='GET'){
   const where={};for(const [key,value]of requestURL.searchParams){if(!key.startsWith('where['))continue;const keys=key.match(/[^\[\]]+/g).slice(1);let target=where;for(const part of keys.slice(0,-1))target=target[part]??={};target[keys.at(-1)]=value==='true'?true:value==='false'?false:value;}
   response=Response.json(await p.find({...options,where,limit:1000,...(requestURL.searchParams.get('sort')?{sort:requestURL.searchParams.get('sort')}: {})}));
  }else if(incoming.method==='POST')response=Response.json({doc:await p.create({...options,data:JSON.parse(raw)})},{status:201});
  else if(incoming.method==='PATCH'&&id)response=Response.json({doc:await p.update({...options,id,data:JSON.parse(raw)})});
  else if(incoming.method==='DELETE'&&id)response=Response.json(await p.delete({...options,id}));
  else response=Response.json({error:'Test method unavailable'},{status:405});
 }
 else {const endpoint=cfg.endpoints.find(e=>'/api'+e.path===path&&e.method===incoming.method.toLowerCase());response=endpoint?await endpoint.handler(req):Response.json({error:'TEST route unavailable'},{status:404});}
 }
 }
 out.writeHead(response.status,Object.fromEntries(response.headers));out.end(Buffer.from(await response.arrayBuffer()));
 }catch(error){out.writeHead(500,{'Content-Type':'application/json'});out.end(JSON.stringify({error:'Test fixture request failed'}));console.error(error.name,error.message?.slice(0,300));}
});
server.listen(3019,'127.0.0.1',()=>console.log(JSON.stringify({fixture:true,url:'http://127.0.0.1:3019',email:u.email,password:'orbital-local-test-password',publicSlug})));
process.on('SIGTERM',async()=>{server.close();await db.end();await p.destroy();process.exit(0);});
