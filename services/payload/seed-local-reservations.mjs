/** Explicit visual fixtures for the isolated local owner account. Never production. */
import {Pool} from 'pg';import {createHash} from 'node:crypto';
import {defaultSettings,validateEntry,localInstant,slotAvailable} from './src/features/appointments/domain.ts';
const connection=new URL(process.env.DATABASE_URL||'');
if(process.env.LOCAL_VISUAL_FIXTURES!=='1'||!['localhost','127.0.0.1'].includes(connection.hostname)||connection.pathname!=='/orbital_local')throw new Error('Requires explicit isolated local database.');
const db=new Pool({connectionString:connection.href});const client=await db.connect();
try{await client.query('BEGIN');
const owner=(await client.query("SELECT id,workspace_id,name FROM users WHERE email='cristian@pixelografo.cl' AND role='owner' AND coalesce(disabled,false)=false")).rows[0];if(!owner)throw new Error('Local owner unavailable.');
const workspace=owner.workspace_id;await client.query('SELECT pg_advisory_xact_lock($1)',[workspace]);
await client.query('INSERT INTO reservation_settings(workspace_id,value) VALUES($1,$2) ON CONFLICT(workspace_id) DO NOTHING',[workspace,JSON.stringify({...defaultSettings,allowPayLater:true})]);
const settings=(await client.query('SELECT value FROM reservation_settings WHERE workspace_id=$1',[workspace])).rows[0].value;
const catalog=async(kind,name,value)=>{const key='local-visual-v1-'+kind+'-'+name;let row=(await client.query('SELECT * FROM reservation_catalog WHERE workspace_id=$1 AND request_key=$2',[workspace,key])).rows[0];if(!row){const validated=validateEntry(kind,name,value,true);row=(await client.query('INSERT INTO reservation_catalog(workspace_id,kind,name,active,value,request_key) VALUES($1,$2,$3,true,$4,$5) RETURNING *',[workspace,kind,name,JSON.stringify(validated.value),key])).rows[0];}return row;};
const pros=[await catalog('professional',owner.name,{userId:owner.id})];
// Adapt only the explicitly labelled visual fixture. Preserve historical records.
await client.query("UPDATE reservation_catalog SET active=false,version=version+1 WHERE workspace_id=$1 AND kind='professional' AND request_key IN ($2,$3)",[workspace,'local-visual-v1-professional-Valentina Silva · prueba','local-visual-v1-professional-Diego Muñoz · prueba']);
await client.query("UPDATE reservation_catalog SET value=jsonb_set(value,'{professionalIds}',$2::jsonb),version=version+1 WHERE workspace_id=$1 AND kind='service' AND request_key LIKE 'local-visual-v1-service-%'",[workspace,JSON.stringify([pros[0].id])]);
await client.query("UPDATE reservation_bookings SET professional_id=$2,details=jsonb_set(details,'{professionalName}',to_jsonb($3::text)) WHERE workspace_id=$1 AND details->>'fixture'='local-visual-v1'",[workspace,pros[0].id,owner.name]);
const services=[];for(const [name,duration,price]of [['Consulta inicial · prueba',45,30000],['Sesión de seguimiento · prueba',30,20000],['Evaluación · prueba',30,25000]])services.push(await catalog('service',name,{durationMinutes:duration,priceMinor:price,professionalIds:pros.map(p=>p.id)}));
const people=['Camila Rojas','Matías Soto','Francisca Díaz','Nicolás Pérez','Javiera Torres','Sebastián Ruiz','Antonia Vega','Tomás Castro'];
const parts=new Intl.DateTimeFormat('en-CA',{timeZone:settings.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=t=>parts.find(p=>p.type===t).value;const today=`${v('year')}-${v('month')}-${v('day')}`;
const days=[today];for(let delta=1;days.length<4;delta++){const day=new Date(Date.parse(today+'T12:00:00Z')+delta*86400000).toISOString().slice(0,10);if(settings.schedule.some(p=>p.weekday===new Date(day+'T12:00:00Z').getUTCDay()))days.push(day);}
// Visual examples may appear on a day off. Keep the business schedule and real availability unchanged.
const todaySettings = {
  ...settings,
  schedule: [{ weekday: new Date(today + 'T12:00:00Z').getUTCDay(), start: '00:00', end: '23:59' }],
};
const entries=(await client.query('SELECT * FROM reservation_catalog WHERE workspace_id=$1',[workspace])).rows;
let created=0,existing=0;
for(let d=0;d<days.length;d++){const times=d===0?['09:00','09:45','10:30','11:30','14:45','15:30','16:15','17:15','18:45','19:45']:['09:30','11:00','14:00','16:00'];
for(let i=0;i<times.length;i++){const key=`local-visual-v1:${days[d]}:${i}`;if((await client.query('SELECT id FROM reservation_bookings WHERE workspace_id=$1 AND request_key=$2',[workspace,key])).rowCount){existing++;continue;}
 const service=services[i%3],pro=pros[0],start=localInstant(days[d],times[i],settings.timezone),end=new Date(+start+service.value.durationMinutes*60000);
 const bookings=(await client.query('SELECT * FROM reservation_bookings WHERE workspace_id=$1',[workspace])).rows;
 if(!slotAvailable({start,service,professionalId:pro.id,locationId:null,quantity:1,catalog:entries,bookings,settings:d===0?todaySettings:settings,now:new Date(+start-60000)}))continue;
 const status=d===0&&i===2?'canceled':d===0&&i===4?'no_show':d===0&&i===8?'pending':+end<Date.now()?'completed':i%3===0?'pending':'confirmed';
 const name=people[(i+d*2)%people.length]+' · prueba',email=`visual-${d}-${i}@example.test`;await catalog('customer',name,{email});
 const details={serviceName:service.name,professionalName:pro.name,timezone:settings.timezone,durationMinutes:service.value.durationMinutes,servicePriceMinor:service.value.priceMinor,bufferBefore:0,bufferAfter:0,resourceIds:[],extras:[],fixture:'local-visual-v1'};
 const fingerprint=createHash('sha256').update(key).digest('hex');
 const row=(await client.query('INSERT INTO reservation_bookings(workspace_id,request_key,fingerprint,service_id,professional_id,customer_name,customer_email,start_at,end_at,quantity,amount_minor,currency,status,payment_status,details,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,1,$10,$11,$12,\'unpaid\',$13,$14) RETURNING id',[workspace,key,fingerprint,service.id,pro.id,name,email,start,end,service.value.priceMinor,settings.currency,status,JSON.stringify(details),owner.id])).rows[0];
 await client.query('INSERT INTO reservation_audit(workspace_id,actor_id,action,record_id,data) VALUES($1,$2,\'local-visual-fixture\',$3,$4)',[workspace,owner.id,row.id,JSON.stringify({fixture:'local-visual-v1',notifications:false})]);created++;
}}
await client.query('COMMIT');console.log(JSON.stringify({local:true,created,existing,days,professionals:pros.length,services:services.length,notificationsSent:0}));
} catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();await db.end();}
