import {createHmac,timingSafeEqual} from 'node:crypto';
import type {Endpoint,PayloadRequest} from 'payload';
import {reservationPool as db} from './store.ts';
import {seal,unseal,ModuleError} from '../../modules/security.ts';
export function verifyMetaSignature(raw:string,signature:string|null,secret:string){
 if(!secret||!signature||!/^sha256=[a-f0-9]{64}$/.test(signature))return false;
 return timingSafeEqual(Buffer.from(signature.slice(7),'hex'),createHmac('sha256',secret).update(raw).digest());
}
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function whatsappStatus(workspace:number){
 const row=(await db.query('SELECT enabled,phone_number_id,daily_limit,verified_at,credentials FROM reservation_whatsapp_config WHERE workspace_id=$1',[workspace])).rows[0];
 const counts=(await db.query("SELECT state,count(*)::int AS count FROM reservation_whatsapp_outbox WHERE workspace_id=$1 AND created_at>now()-interval '30 days' GROUP BY state",[workspace])).rows;
 let readable=true;let metadata:Record<string,string>={};try{if(row)metadata=unseal(row.credentials);}catch{readable=false;}
 const originOK=/^https:\/\//.test(process.env.SAAS_PUBLIC_URL||'')||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(process.env.SAAS_PUBLIC_URL||'');
 return {templates:{confirmationTemplate:metadata.confirmationTemplate||'',reminderTemplate:metadata.reminderTemplate||'',waitlistTemplate:metadata.waitlistTemplate||''},language:metadata.language||'es',verified:!!row?.verified_at,reconnectRequired:!readable,publicOriginConfigured:originOK,configured:!!row,enabled:row?.enabled||false,ready:!!row?.enabled&&!!row?.verified_at&&readable&&originOK&&!!process.env.META_APP_SECRET&&!!process.env.META_WEBHOOK_VERIFY_TOKEN,phoneNumberId:row?.phone_number_id||'',dailyLimit:row?.daily_limit||50,webhookConfigured:!!process.env.META_APP_SECRET&&!!process.env.META_WEBHOOK_VERIFY_TOKEN,states:Object.fromEntries(counts.map(r=>[r.state,r.count]))};
}
export async function saveWhatsapp(workspace:number,input:any,fetcher:typeof fetch=fetch){
 const prior=(await db.query('SELECT * FROM reservation_whatsapp_config WHERE workspace_id=$1',[workspace])).rows[0];
 let previous:Record<string,string>={};try{if(prior)previous=unseal(prior.credentials);}catch{if(!input.accessToken)throw new ModuleError('Vuelve a ingresar el token y las plantillas para reconectar WhatsApp.');}
 const credentials={accessToken:input.accessToken||previous.accessToken,confirmationTemplate:input.confirmationTemplate||previous.confirmationTemplate,reminderTemplate:input.reminderTemplate||previous.reminderTemplate,waitlistTemplate:input.waitlistTemplate||previous.waitlistTemplate,language:input.language||previous.language||'es',graphVersion:process.env.META_GRAPH_VERSION||'v27.0'};
 const phone=String(input.phoneNumberId||prior?.phone_number_id||'');const limit=Number(input.dailyLimit||50);
 if(!/^\d{5,30}$/.test(phone)||typeof credentials.accessToken!=='string'||!credentials.accessToken||credentials.accessToken.length>4000||!Number.isInteger(limit)||limit<1||limit>10000)throw new ModuleError('Revisa Phone Number ID, token y límite diario.');
 if(!/^v\d{1,2}\.\d$/.test(credentials.graphVersion)||!/^\w{2,10}$/.test(credentials.language))throw new ModuleError('Revisa la versión o idioma de Meta.');
 for(const template of [credentials.confirmationTemplate,credentials.reminderTemplate,credentials.waitlistTemplate])if(!/^[a-z0-9_]{1,100}$/.test(template||''))throw new ModuleError('Ingresa los nombres de las tres plantillas aprobadas de Meta.');
 if(input.enabled===true&&(!process.env.META_APP_SECRET||!process.env.META_WEBHOOK_VERIFY_TOKEN))throw new ModuleError('Configura META_APP_SECRET y META_WEBHOOK_VERIFY_TOKEN en el servidor antes de habilitar envíos.',409);
 let verified:Date|null=null;
 if(input.enabled===true){
  const origin=process.env.SAAS_PUBLIC_URL||'';
  if(!/^https:\/\//.test(origin)&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))throw new ModuleError('Configura SAAS_PUBLIC_URL con la dirección pública de la aplicación.',409);
  try{const check=await fetcher(`https://graph.facebook.com/${credentials.graphVersion}/${phone}?fields=id,display_phone_number`,{headers:{Authorization:'Bearer '+credentials.accessToken},signal:AbortSignal.timeout(15000)});const result=await check.json();if(!check.ok||String(result.id)!==phone)throw new Error('not authorized');verified=new Date();}catch{throw new ModuleError('Meta no autorizó este número. Revisa Phone Number ID y el token de acceso.',409);}
 }
 await db.query('INSERT INTO reservation_whatsapp_config(workspace_id,enabled,phone_number_id,credentials,daily_limit,verified_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(workspace_id) DO UPDATE SET enabled=excluded.enabled,phone_number_id=excluded.phone_number_id,credentials=excluded.credentials,daily_limit=excluded.daily_limit,verified_at=excluded.verified_at,updated_at=now()',[workspace,input.enabled===true,phone,seal(credentials),limit,verified]);
 return {saved:true,...await whatsappStatus(workspace)};
}
async function queue(workspace:number,booking:number|null,waiting:number|null,kind:string,key:string,payload:any,due:Date){
 if(!(await whatsappStatus(workspace)).ready)return false;
 await db.query("INSERT INTO reservation_whatsapp_outbox(workspace_id,booking_id,waitlist_id,kind,dedupe_key,sealed_payload,due_at) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(workspace_id,dedupe_key) DO NOTHING",[workspace,booking,waiting,kind,key,seal(payload),due.toISOString()]);return true;
}
export async function queueBookingNotifications(profile:any,booking:any,phone:string,manageURL:string){
 const payload={phone,parameters:[booking.customer_name,booking.details?.serviceName||'Servicio',new Intl.DateTimeFormat('es-CL',{timeZone:booking.details?.timezone||'America/Santiago',dateStyle:'medium',timeStyle:'short'}).format(new Date(booking.start_at)),manageURL],version:booking.version};
 const queued=await queue(profile.workspace_id,booking.id,null,'confirmation',`confirmation:${booking.id}:${booking.version}`,payload,new Date());
 const due=new Date(Date.parse(booking.start_at)-86400000);
 if(due.getTime()>Date.now())await queue(profile.workspace_id,booking.id,null,'reminder',`reminder:${booking.id}:${booking.version}`,payload,due);
 return queued;
}
export async function queueWaitlistOffer(profile:any,item:any){
 const origin=(process.env.SAAS_PUBLIC_URL||'').replace(/\/$/,'');
 if(!/^https:\/\//.test(origin)&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin))return false;
 return queue(profile.workspace_id,null,item.id,'waitlist',`waitlist:${item.id}`,{phone:item.phone,parameters:[item.customer_name,'Horario disponible',item.local_day||String(item.day).slice(0,10),origin+'/reservar/'+profile.slug],version:1},new Date());
}
export async function reservationMessageLifecycle(workspace:number,booking:any){
 try{
 const prior=(await db.query('SELECT sealed_payload FROM reservation_whatsapp_outbox WHERE workspace_id=$1 AND booking_id=$2 ORDER BY id DESC LIMIT 1',[workspace,booking.id])).rows[0];if(!prior)return;
 const payload=unseal(prior.sealed_payload) as any;
 await db.query("UPDATE reservation_whatsapp_outbox SET state='canceled',updated_at=now() WHERE workspace_id=$1 AND booking_id=$2 AND state='pending'",[workspace,booking.id]);
 if(['pending','confirmed'].includes(booking.status)&&Number(payload.version)!==Number(booking.version))await queueBookingNotifications({workspace_id:workspace},booking,payload.phone,payload.parameters[3]);
 }catch(error){if((error as any).code!=='42P01')throw error;}
}
/** Ambiguous delivery becomes unknown and is never automatically re-sent. */
export async function dispatchWhatsApp(fetcher:typeof fetch=fetch){
 await db.query("UPDATE reservation_whatsapp_outbox SET state='unknown',error_code='worker_interrupted',updated_at=now() WHERE state='sending' AND updated_at<now()-interval '5 minutes'");
 await db.query("DELETE FROM reservation_whatsapp_outbox WHERE created_at<now()-interval '90 days' AND state<>'sending'");
 await db.query("DELETE FROM reservation_public_rates WHERE expires_at<now()");await db.query("DELETE FROM reservation_public_links WHERE expires_at<now()");
 await db.query("UPDATE reservation_waitlist SET state=CASE WHEN state IN ('waiting','notified') THEN 'expired' ELSE state END,phone=NULL,customer_name='Registro vencido',customer_email='' WHERE expires_at<now() AND (customer_email<>'' OR phone IS NOT NULL)");
 const workspaces=(await db.query("SELECT c.workspace_id FROM reservation_whatsapp_config c JOIN module_grants g ON g.workspace_id=c.workspace_id AND g.module_id='reservations' AND g.enabled=true JOIN reservation_public_profiles p ON p.workspace_id=c.workspace_id AND p.enabled=true WHERE c.enabled=true")).rows;let sent=0;
 for(const {workspace_id:workspace}of workspaces){
  if(!(await whatsappStatus(workspace)).ready)continue;
  const client=await db.connect();let job:any,config:any;
  try{
   await client.query('BEGIN');config=(await client.query('SELECT * FROM reservation_whatsapp_config WHERE workspace_id=$1 AND enabled=true FOR UPDATE',[workspace])).rows[0];
   if(!config){await client.query('COMMIT');continue;}
   const count=(await client.query("SELECT count(*)::int AS n FROM reservation_whatsapp_outbox WHERE workspace_id=$1 AND state IN ('sending','sent','delivered','read','unknown') AND updated_at>=date_trunc('day',now())",[workspace])).rows[0].n;
   if(count>=config.daily_limit){await client.query('COMMIT');continue;}
   job=(await client.query("SELECT o.* FROM reservation_whatsapp_outbox o WHERE o.workspace_id=$1 AND o.state='pending' AND o.due_at<=now() ORDER BY o.due_at,o.id LIMIT 1 FOR UPDATE SKIP LOCKED",[workspace])).rows[0];if(!job){await client.query('COMMIT');continue;}
   if(job.waitlist_id){const waiting=(await client.query("SELECT state,consent FROM reservation_waitlist WHERE workspace_id=$1 AND id=$2 AND expires_at>now() AND day >= (now() AT TIME ZONE coalesce((SELECT value->>'timezone' FROM reservation_settings WHERE workspace_id=$1),'America/Santiago'))::date",[workspace,job.waitlist_id])).rows[0];if(!waiting||!waiting.consent||waiting.state!=='notified'){await client.query("UPDATE reservation_whatsapp_outbox SET state='canceled',updated_at=now() WHERE id=$1",[job.id]);await client.query('COMMIT');continue;}}
   if(job.booking_id){const booking=(await client.query('SELECT status,version,start_at FROM reservation_bookings WHERE workspace_id=$1 AND id=$2',[workspace,job.booking_id])).rows[0];const payload=unseal(job.sealed_payload) as any;if(!booking||!['pending','confirmed'].includes(booking.status)||new Date(booking.start_at).getTime()<=Date.now()||Number(payload.version)!==booking.version){await client.query("UPDATE reservation_whatsapp_outbox SET state='canceled',updated_at=now() WHERE id=$1",[job.id]);await client.query('COMMIT');continue;}}
   await client.query("UPDATE reservation_whatsapp_outbox SET state='sending',updated_at=now() WHERE id=$1",[job.id]);await client.query('COMMIT');
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
  const credentials=unseal(config.credentials);const payload=unseal(job.sealed_payload) as any;
  try{
   const res=await fetcher(`https://graph.facebook.com/${credentials.graphVersion}/${config.phone_number_id}/messages`,{method:'POST',headers:{Authorization:'Bearer '+credentials.accessToken,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to:String(payload.phone).replace('+',''),type:'template',template:{name:credentials[job.kind+'Template'],language:{code:credentials.language},components:[{type:'body',parameters:payload.parameters.map((text:string)=>({type:'text',text}))}]}}),signal:AbortSignal.timeout(15000)});
   const result=await res.json();const id=result.messages?.[0]?.id;
   if(!res.ok||typeof id!=='string'){await db.query("UPDATE reservation_whatsapp_outbox SET state=$2,error_code=$3,updated_at=now() WHERE id=$1",[job.id,res.status>=500?'unknown':'failed',String(result.error?.code||res.status).slice(0,80)]);continue;}
   await db.query("UPDATE reservation_whatsapp_outbox SET state='sent',message_id=$2,updated_at=now() WHERE id=$1",[job.id,id]);sent++;
  }catch{await db.query("UPDATE reservation_whatsapp_outbox SET state='unknown',error_code='delivery_unconfirmed',updated_at=now() WHERE id=$1",[job.id]);}
 }return {sent};
}
export async function metaWebhookGET(req:PayloadRequest){const url=new URL(req.url!);const token=process.env.META_WEBHOOK_VERIFY_TOKEN;if(!token||url.searchParams.get('hub.mode')!=='subscribe'||url.searchParams.get('hub.verify_token')!==token)return reply({error:'Verificación no válida.'},403);return new Response(url.searchParams.get('hub.challenge')||'',{headers:{'Content-Type':'text/plain'}});}
export async function metaWebhookPOST(req:PayloadRequest){const raw=await req.text?.() || '';if(raw.length>1000000)return reply({error:'Solicitud demasiado extensa.'},413);if(!verifyMetaSignature(raw,req.headers.get('x-hub-signature-256'),process.env.META_APP_SECRET||''))return reply({error:'Firma no válida.'},403);let body;try{body=JSON.parse(raw);}catch{return reply({error:'JSON no válido.'},400);}for(const entry of body.entry||[])for(const change of entry.changes||[]){const config=(await db.query('SELECT workspace_id FROM reservation_whatsapp_config WHERE phone_number_id=$1',[String(change.value?.metadata?.phone_number_id||'')])).rows[0];if(!config)continue;for(const status of change.value?.statuses||[]){if(!['sent','delivered','read','failed'].includes(status.status))continue;await db.query("UPDATE reservation_whatsapp_outbox SET state=CASE WHEN state='read' THEN 'read' WHEN state='delivered' AND $3='sent' THEN 'delivered' ELSE $3 END,error_code=$4,updated_at=now() WHERE workspace_id=$1 AND message_id=$2",[config.workspace_id,status.id,status.status,status.errors?.[0]?.code?String(status.errors[0].code):null]);}}return reply({received:true});}
export const whatsappReservationEndpoints:Endpoint[]=[{path:'/reservation-whatsapp-webhook',method:'get',handler:metaWebhookGET},{path:'/reservation-whatsapp-webhook',method:'post',handler:metaWebhookPOST}];
