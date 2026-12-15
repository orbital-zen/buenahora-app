import {presentation} from '../profile/presentation.ts';
import type {Endpoint,PayloadRequest} from 'payload';
import {createHash,randomBytes} from 'node:crypto';
import {reservationPool as db,audit,reservationTransaction} from './store.ts';
import {publicReservationService} from './api.ts';
import {ModuleError,positiveId} from '../../modules/security.ts';
import {isAdmin,canView,canWrite} from '../../access/permissions.ts';
import {moduleGranted} from '../../modules/grants.ts';
import {validDay,validateSettings,defaultSettings} from './domain.ts';
import {businessDay} from '../assistant/contracts.ts';
import {queueBookingNotifications,queueWaitlistOffer,whatsappStatus,saveWhatsapp} from './whatsapp.ts';
export const hashPublicToken=(value:string)=>createHash('sha256').update(value).digest('hex');
export const publicPhone=(value:unknown)=>typeof value==='string'&&/^\+[1-9]\d{7,14}$/.test(value);
const slugOK=(value:unknown)=>typeof value==='string'&&/^[a-z0-9][a-z0-9-]{2,79}$/.test(value);
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
const workspaceOf=(user:any)=>Number(typeof user.workspace==='object'?user.workspace?.id:user.workspace);
export async function publicRate(req:PayloadRequest,slug:string){
 const minute=Math.floor(Date.now()/60000);
 const trusted=process.env.WORKSPACE_INTERNAL_SECRET && req.headers.get('x-orbita-public-secret')===process.env.WORKSPACE_INTERNAL_SECRET;
 const client=trusted?req.headers.get('x-orbita-client')||'proxy':'direct';
 const key=hashPublicToken(slug+':'+client+':'+minute);
 const count=await db.query("INSERT INTO reservation_public_rates(key,hits,expires_at) VALUES($1,1,now()+interval '2 minutes') ON CONFLICT(key) DO UPDATE SET hits=reservation_public_rates.hits+1 RETURNING hits",[key]);
 if(count.rows[0].hits>90)throw new ModuleError('Demasiadas solicitudes. Intenta en un minuto.',429);
}
async function bodyOf(req:PayloadRequest){const raw=await req.text?.() || '';if(raw.length>12000)throw new ModuleError('Solicitud demasiado extensa.',413);let body;try{body=JSON.parse(raw);}catch{throw new ModuleError('Solicitud no válida.');}if(!body||typeof body!=='object'||Array.isArray(body))throw new ModuleError('Solicitud no válida.');return body;}
async function profileFor(slug:unknown){if(!slugOK(slug))throw new ModuleError('Página de reservas no disponible.',404);const result=await db.query("SELECT p.*,w.name AS business_name FROM reservation_public_profiles p JOIN workspaces w ON w.id=p.workspace_id JOIN module_grants g ON g.workspace_id=p.workspace_id AND g.module_id='reservations' AND g.enabled=true WHERE p.slug=$1 AND p.enabled=true",[slug]);if(!result.rows[0])throw new ModuleError('Página de reservas no disponible.',404);return result.rows[0];}
async function catalogFor(profile:any){return (await db.query("SELECT id,kind,name,value FROM reservation_catalog WHERE workspace_id=$1 AND active=true AND kind IN ('service','professional','location') ORDER BY name",[profile.workspace_id])).rows;}
function selectedService(profile:any,catalog:any[],id:unknown){const service=catalog.find(row=>row.kind==='service'&&row.id===positiveId(id)&&profile.service_ids.includes(row.id));if(!service)throw new ModuleError('Servicio no disponible.',404);if(service.value.minExtras>0||service.value.packageId)throw new ModuleError('Este servicio requiere que el negocio gestione la reserva.');return service;}
async function engine(req:PayloadRequest,profile:any,command:any,write=false){const result=await publicReservationService(req,profile,command,write);const data=await result.json();if(!result.ok)throw new ModuleError(data.error||'No pudimos completar la reserva.',result.status);return data;}
const safePublicBooking=(booking:any)=>({id:booking.id,customerName:booking.customer_name,serviceId:booking.service_id,professionalId:booking.professional_id,locationId:booking.location_id,serviceName:booking.details?.serviceName,professionalName:booking.details?.professionalName,startAt:booking.start_at,endAt:booking.end_at,status:booking.status,version:booking.version,amount:Number(booking.amount_minor),currency:booking.currency,timezone:booking.details?.timezone});
async function linkBooking(profile:any,token:unknown){if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))throw new ModuleError('Enlace no válido o vencido.',404);const result=await db.query("SELECT b.* FROM reservation_public_links l JOIN reservation_bookings b ON b.id=l.booking_id AND b.workspace_id=l.workspace_id WHERE l.token_hash=$1 AND l.workspace_id=$2 AND l.expires_at>now()",[hashPublicToken(token),profile.workspace_id]);if(!result.rows[0])throw new ModuleError('Enlace no válido o vencido.',404);return result.rows[0];}
export async function publicBookingGET(req:PayloadRequest){try{const url=new URL(req.url!);await publicRate(req,'public-reservations');const profile=await profileFor(url.searchParams.get('slug'));await publicRate(req,profile.slug);const catalog=await catalogFor(profile);const services=catalog.filter(row=>row.kind==='service'&&profile.service_ids.includes(row.id));const settings=(await db.query('SELECT value FROM reservation_settings WHERE workspace_id=$1',[profile.workspace_id])).rows[0]?.value||defaultSettings;const config=validateSettings(settings);
 const active=(await db.query("SELECT p.presentation FROM reservation_practice_profiles p JOIN users u ON p.user_id=u.id AND u.workspace_id=p.workspace_id WHERE p.workspace_id=$1 AND p.published AND u.disabled IS NOT TRUE AND u.role IN ('owner','admin')",[profile.workspace_id])).rows[0];
 return response({presentation:active ? presentation(active.presentation) : null,business:{name:profile.name,description:profile.description,address:profile.address,privacyText:profile.privacy_text,cancellationHours:profile.cancellation_hours,slug:profile.slug},timezone:config.timezone,currency:config.currency,today:businessDay(new Date(),config.timezone),services:services.map(row=>({id:row.id,name:row.name,description:row.value.description||'',durationMinutes:row.value.durationMinutes,price:Number(row.value.priceMinor),professionalIds:row.value.professionalIds||[],locationIds:row.value.locationIds||[]})),professionals:catalog.filter(row=>row.kind==='professional'&&services.some(s=>s.value.professionalIds?.includes(row.id))).map(row=>({id:row.id,name:row.name})),locations:catalog.filter(row=>row.kind==='location'&&services.some(s=>s.value.locationIds?.includes(row.id))).map(row=>({id:row.id,name:row.name,address:row.value.address||''})),whatsapp:(await whatsappStatus(profile.workspace_id)).ready});
}catch(error){return failure(error);}}
export async function publicBookingPOST(req:PayloadRequest){try{
 const body=await bodyOf(req);await publicRate(req,'public-reservations');const profile=await profileFor(body.slug);await publicRate(req,profile.slug);
 if(body.website)return response({error:'Solicitud no válida.'},400);
 if(body.action==='unsubscribe'){
  if(typeof body.token!=='string')throw new ModuleError('Enlace no válido.',404);
  const result=await db.query("UPDATE reservation_waitlist SET state='removed' WHERE workspace_id=$1 AND token_hash=$2 RETURNING id",[profile.workspace_id,hashPublicToken(body.token)]);
  if(!result.rowCount)throw new ModuleError('Enlace no válido.',404);await db.query("UPDATE reservation_whatsapp_outbox SET state='canceled',updated_at=now() WHERE workspace_id=$1 AND waitlist_id=$2 AND state='pending'",[profile.workspace_id,result.rows[0].id]);return response({removed:true});
 }
 if(['details','cancel','reschedule','manage-availability'].includes(body.action)){
  const booking=await linkBooking(profile,body.token);
  if(body.action==='details')return response({booking:safePublicBooking(booking)});
  if(!['confirmed','pending'].includes(booking.status))throw new ModuleError('Esta reserva ya no admite cambios.',409);
  if(Date.parse(booking.start_at)-Date.now()<profile.cancellation_hours*3600000)throw new ModuleError('El plazo para cambiar esta reserva terminó. Contacta al negocio.',409);
  if(body.action==='manage-availability')return response(await engine(req,profile,{action:'availability',booking:booking.id,service:booking.service_id,professional:booking.professional_id,location:booking.location_id,day:body.day}));
  if(body.version!==booking.version)throw new ModuleError('La reserva cambió. Actualiza el detalle antes de continuar.',409);
  const result=await engine(req,profile,body.action==='cancel'?{action:'booking-status',id:booking.id,version:booking.version,status:'canceled',reason:'Cancelación solicitada desde el enlace privado del cliente.'}:{action:'reschedule-booking',id:booking.id,version:booking.version,startAt:body.startAt,reason:'Cambio solicitado desde el enlace privado del cliente.'},true);

  return response({booking:safePublicBooking(result.booking)});
 }
 const catalog=await catalogFor(profile);const service=selectedService(profile,catalog,body.serviceId);
 const selection={service:service.id,professional:body.professionalId?positiveId(body.professionalId):undefined,location:body.locationId?positiveId(body.locationId):undefined,day:body.day};
 if((service.value.professionalIds?.length||selection.professional)&&!service.value.professionalIds?.includes(selection.professional))throw new ModuleError('Selecciona un profesional de este servicio.');
 if((service.value.locationIds?.length||selection.location)&&!service.value.locationIds?.includes(selection.location))throw new ModuleError('Selecciona una sucursal de este servicio.');
 if(body.action==='availability')return response(await engine(req,profile,{action:'availability',...selection}));
 if(!['create','waitlist'].includes(body.action)||body.privacyAccepted!==true)throw new ModuleError('Acepta el aviso de privacidad para continuar.');
 if(typeof body.customerName!=='string'||!body.customerName.trim()||body.customerName.length>160||typeof body.customerEmail!=='string'||body.customerEmail.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.customerEmail))throw new ModuleError('Revisa el nombre y el correo.');
 if(body.phone&&!publicPhone(body.phone))throw new ModuleError('Usa un teléfono con código de país, por ejemplo +56912345678.');
 if(body.whatsappConsent===true&&!publicPhone(body.phone))throw new ModuleError('Ingresa un teléfono válido para recibir avisos por WhatsApp.');
 if(typeof body.requestKey!=='string'||!/^[A-Za-z0-9_-]{10,100}$/.test(body.requestKey))throw new ModuleError('Identificador de solicitud no válido.');
 if(body.action==='waitlist'){
  if(!validDay(body.day))throw new ModuleError('Selecciona una fecha válida.');
  const settings=validateSettings((await db.query('SELECT value FROM reservation_settings WHERE workspace_id=$1',[profile.workspace_id])).rows[0]?.value||defaultSettings);
  if(body.day<businessDay(new Date(),settings.timezone)||Date.parse(body.day+'T12:00:00Z')>Date.now()+(settings.horizonDays+1)*86400000)throw new ModuleError('La fecha está fuera del período de reservas.');
  // Availability validation also checks the service, professional and location assignments.
  const available=await engine(req,profile,{action:'availability',...selection});if(available.slots.length)throw new ModuleError('Hay horarios disponibles para esta fecha. Selecciona uno para reservar.',409);
  const token=randomBytes(32).toString('base64url');
  const inserted=await db.query("INSERT INTO reservation_waitlist(workspace_id,service_id,professional_id,location_id,day,customer_name,customer_email,phone,consent,token_hash,request_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT(workspace_id,request_key) DO UPDATE SET token_hash=excluded.token_hash WHERE reservation_waitlist.state IN ('waiting','notified') AND reservation_waitlist.customer_email=excluded.customer_email AND reservation_waitlist.service_id=excluded.service_id AND reservation_waitlist.day=excluded.day AND reservation_waitlist.professional_id IS NOT DISTINCT FROM excluded.professional_id AND reservation_waitlist.location_id IS NOT DISTINCT FROM excluded.location_id",[profile.workspace_id,service.id,selection.professional||null,selection.location||null,body.day,body.customerName.trim(),body.customerEmail.toLowerCase(),body.phone||null,body.whatsappConsent===true,hashPublicToken(token),body.requestKey]);
  if(!inserted.rowCount)throw new ModuleError('La solicitud ya se usó con otros datos.',409);
  return response({waiting:true,withdrawToken:token,message:'Solicitud registrada en la lista de espera. Todavía no tienes una reserva.'});
 }
 const settings=validateSettings((await db.query('SELECT value FROM reservation_settings WHERE workspace_id=$1',[profile.workspace_id])).rows[0]?.value||defaultSettings);
 if(Number(service.value.priceMinor)>0&&!settings.allowPayLater)throw new ModuleError('El negocio debe habilitar el pago posterior o un medio de pago para ofrecer este servicio en línea.',409);
 const result=await engine(req,profile,{action:'create-booking',serviceId:service.id,professionalId:selection.professional,locationId:selection.location,quantity:1,startAt:body.startAt,customerName:body.customerName.trim(),customerEmail:body.customerEmail.toLowerCase(),requestKey:body.requestKey},true);
 const token=randomBytes(32).toString('base64url');
 await db.query("INSERT INTO reservation_public_links(token_hash,workspace_id,booking_id,expires_at) VALUES($1,$2,$3,$4::timestamptz+interval '30 days')",[hashPublicToken(token),profile.workspace_id,result.booking.id,result.booking.end_at]);
 await db.query("UPDATE reservation_waitlist SET state='booked' WHERE workspace_id=$1 AND service_id=$2 AND customer_email=$3 AND state IN ('waiting','notified')",[profile.workspace_id,service.id,body.customerEmail.toLowerCase()]);
 const origin=(process.env.SAAS_PUBLIC_URL||'').replace(/\/$/,'');const managePath='/reservar/'+profile.slug+'#gestion='+token;
 let queued=false;if(body.whatsappConsent===true)try{queued=await queueBookingNotifications(profile,result.booking,body.phone,origin+managePath);}catch{/* Booking succeeded; delivery remains unconfirmed. */}
 await audit(db as any,profile.workspace_id,profile.owner_id,'public-create-booking',result.booking.id,{channel:'public',whatsappConsent:body.whatsappConsent===true});
 return response({booking:safePublicBooking(result.booking),managePath,whatsappQueued:queued});
}catch(error){return failure(error);}}
export async function offerWaitlistForDay(req:PayloadRequest,profile:any,booking:any){
 const day=businessDay(new Date(booking.start_at),booking.details?.timezone||'America/Santiago');
 const waiting=await db.query("SELECT *,day::text AS local_day FROM reservation_waitlist WHERE workspace_id=$1 AND service_id=$2 AND day=$3 AND state='waiting' AND expires_at>now() ORDER BY created_at,id LIMIT 20",[profile.workspace_id,booking.service_id,day]);
 for(const item of waiting.rows){if(!item.consent||!item.phone)continue;const availability=await engine(req,profile,{action:'availability',service:item.service_id,professional:item.professional_id||undefined,location:item.location_id||undefined,day:item.local_day});if(availability.slots?.length&&await queueWaitlistOffer(profile,item))await db.query("UPDATE reservation_waitlist SET state='notified' WHERE workspace_id=$1 AND id=$2 AND state='waiting'",[profile.workspace_id,item.id]);}
}
async function privateGuard(req:PayloadRequest,write=false){if(!req.user||req.user.disabled||!(write?canWrite:canView)(req.user,'calendar'))throw new ModuleError('Sin acceso a reservas.',403);if(!(await moduleGranted(req,'reservations')))throw new ModuleError('Agendamiento no habilitado.',403);return workspaceOf(req.user);}
export async function publicSettingsGET(req:PayloadRequest){try{const workspace=await privateGuard(req);if(!isAdmin(req.user))throw new ModuleError('Sólo los administradores pueden configurar reservas públicas.',403);const profile=(await db.query('SELECT * FROM reservation_public_profiles WHERE workspace_id=$1',[workspace])).rows[0]||null;const catalog=(await db.query("SELECT id,name FROM reservation_catalog WHERE workspace_id=$1 AND kind='service' AND active=true ORDER BY name",[workspace])).rows;const waiting=(await db.query("SELECT id,service_id,professional_id,day::text AS day,customer_name,customer_email,phone,consent,state,created_at FROM reservation_waitlist WHERE workspace_id=$1 AND expires_at>now() ORDER BY created_at DESC LIMIT 100",[workspace])).rows;return response({profile,services:catalog,waiting,whatsapp:await whatsappStatus(workspace)});}catch(error){return failure(error);}}
export async function publicSettingsPOST(req:PayloadRequest){try{const workspace=await privateGuard(req,true);if(!isAdmin(req.user))throw new ModuleError('Sólo los administradores pueden configurar reservas públicas.',403);const body=await bodyOf(req);
 if(body.action==='whatsapp'){const saved=await saveWhatsapp(workspace,body);await audit(db as any,workspace,req.user!.id,'whatsapp-config',workspace,{enabled:body.enabled===true});return response(saved);}
 if(body.action==='remove-waitlist'){await db.query("UPDATE reservation_waitlist SET state='removed' WHERE workspace_id=$1 AND id=$2",[workspace,positiveId(body.id)]);await db.query("UPDATE reservation_whatsapp_outbox SET state='canceled',updated_at=now() WHERE workspace_id=$1 AND waitlist_id=$2 AND state='pending'",[workspace,positiveId(body.id)]);return response({removed:true});}
 if(body.action!=='profile')throw new ModuleError('Operación no disponible.');
 if(!slugOK(body.slug)||typeof body.name!=='string'||!body.name.trim()||body.name.length>160||typeof body.privacyText!=='string'||body.privacyText.length>2000||body.enabled===true&&!body.privacyText.trim())throw new ModuleError('Revisa el nombre, el enlace y el aviso de privacidad.');
 if(!Array.isArray(body.serviceIds)||body.serviceIds.length>100||body.serviceIds.some((id:any)=>!Number.isSafeInteger(id)||id<1)||body.enabled===true&&!body.serviceIds.length)throw new ModuleError('Selecciona los servicios que se podrán reservar.');
 const ids=(await db.query("SELECT id FROM reservation_catalog WHERE workspace_id=$1 AND kind='service' AND active=true AND id=ANY($2::int[])",[workspace,body.serviceIds])).rows;if(ids.length!==new Set(body.serviceIds).size)throw new ModuleError('Hay servicios no disponibles para esta empresa.');
 const cutoff=Number(body.cancellationHours);if(!Number.isInteger(cutoff)||cutoff<0||cutoff>720)throw new ModuleError('Revisa el plazo de cancelación.');
 await reservationTransaction(workspace,async client=>{await client.query("INSERT INTO reservation_public_profiles(workspace_id,owner_id,slug,enabled,service_ids,name,description,address,privacy_text,cancellation_hours) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(workspace_id) DO UPDATE SET owner_id=excluded.owner_id,slug=excluded.slug,enabled=excluded.enabled,service_ids=excluded.service_ids,name=excluded.name,description=excluded.description,address=excluded.address,privacy_text=excluded.privacy_text,cancellation_hours=excluded.cancellation_hours,updated_at=now()",[workspace,req.user!.id,body.slug,body.enabled===true,JSON.stringify([...new Set(body.serviceIds)]),body.name.trim(),String(body.description||'').slice(0,1000),String(body.address||'').slice(0,300),body.privacyText,cutoff]);await audit(client,workspace,req.user!.id,'public-profile',workspace,{enabled:body.enabled===true});});return response({saved:true});
}catch(error){return failure(error);}}
function failure(error:unknown){const status=error instanceof ModuleError?error.status:503;return response({error:error instanceof ModuleError?error.message:'No pudimos completar la solicitud.'},status);}
export async function practiceProfile(req:PayloadRequest) {
  try {
    const write=req.method==='POST';
    const workspace=await privateGuard(req,write);
    if(!isAdmin(req.user)) throw new ModuleError('Sin permiso para editar la página de reservas.',403);
    const user=req.user!.id;
    if(!write) {
      const row=(await db.query('SELECT presentation,published,revision FROM reservation_practice_profiles WHERE workspace_id=$1 AND user_id=$2',[workspace,user])).rows[0];
      const page=(await db.query('SELECT slug,enabled FROM reservation_public_profiles WHERE workspace_id=$1',[workspace])).rows[0];
      return response({presentation:row?.presentation || null,published:row?.published || false,revision:row?.revision || 0,slug:page?.enabled?page.slug:null});
    }
    const body=await bodyOf(req);
    if(!Number.isSafeInteger(body.revision)||typeof body.published!=='boolean') throw new ModuleError('Revisa los datos del perfil.');
    let value;
    try { value=presentation(body.presentation); } catch { throw new ModuleError('Revisa los campos de tu presentación.'); }
    const saved=await reservationTransaction(workspace,async client=>{
      const current=(await client.query('SELECT revision FROM reservation_practice_profiles WHERE workspace_id=$1 AND user_id=$2',[workspace,user])).rows[0];
      if((current?.revision || 0)!==body.revision) throw new ModuleError('El perfil cambió. Recarga la página para ver los cambios.',409);
      if(body.published && (await client.query('SELECT 1 FROM reservation_practice_profiles WHERE workspace_id=$1 AND published AND user_id<>$2',[workspace,user])).rowCount)
        throw new ModuleError('Ya hay otro perfil visible en esta página.',409);
      const row=await client.query(`INSERT INTO reservation_practice_profiles(workspace_id,user_id,presentation,published)
        VALUES($1,$2,$3,$4) ON CONFLICT(workspace_id,user_id) DO UPDATE SET presentation=excluded.presentation,
        published=excluded.published,revision=reservation_practice_profiles.revision+1 RETURNING revision`,[workspace,user,JSON.stringify(value),body.published]);
      await audit(client,workspace,user,'practice-profile',workspace,{published:body.published});
      return row.rows[0];
    });
    return response(saved);
  } catch(e) {return failure(e);}
}
export const publicReservationEndpoints:Endpoint[]=[{path:'/practice-profile',method:'get',handler:practiceProfile},{path:'/practice-profile',method:'post',handler:practiceProfile},{path:'/public-reservations',method:'get',handler:publicBookingGET},{path:'/public-reservations',method:'post',handler:publicBookingPOST},{path:'/reservation-public-settings',method:'get',handler:publicSettingsGET},{path:'/reservation-public-settings',method:'post',handler:publicSettingsPOST}];

export async function cancellationWaitlist(req:PayloadRequest,workspace:number,booking:any){
 const profile=(await db.query('SELECT * FROM reservation_public_profiles WHERE workspace_id=$1 AND enabled=true',[workspace])).rows[0];
 if(profile)await offerWaitlistForDay(req,profile,booking);
}
