import {createDecipheriv,createHash} from "node:crypto";
export type MailResult={status:"accepted"|"not_configured"|"rejected"|"unavailable";message:string;httpStatus?:number};
type Mail={to:string;subject:string;text:string;key:string};
type MailOptions={env?:Record<string,string|undefined>;fetcher?:typeof fetch};
export async function sendAccountMail(mail:Mail,options:MailOptions={}):Promise<MailResult>{
  const env=options.env||process.env,token=env.RESEND_API_KEY?.trim(),from=env.INVITATION_FROM?.trim();
  if(!token||!from)return {status:"not_configured",message:"El correo de salida no está configurado. Configura la integración de correo o RESEND_API_KEY e INVITATION_FROM en Payload."};
  const address=from.match(/<([^<>]+)>$/)?.[1]||from;
  if(/[\r\n]/.test(from+token)||!/^re_/.test(token)||!/^([^\s@<>]+)@([^\s@<>]+)\.[^\s@<>]+$/.test(address))return {status:"not_configured",message:"Revisa la API key y la dirección del remitente configuradas."};
  try {
    const response=await (options.fetcher||fetch)("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","Idempotency-Key":mail.key},body:JSON.stringify({from,to:[mail.to],subject:mail.subject,text:mail.text}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)return {status:"rejected",httpStatus:response.status,message:response.status===429?"El proveedor limitó los envíos. Espera antes de intentarlo otra vez.":"El proveedor rechazó el correo (HTTP "+response.status+"). Revisa la clave, sus permisos y el remitente verificado."};
    const result=await response.json().catch(()=>null);
    if(typeof result?.id!=="string"||!result.id)return {status:"unavailable",message:"El proveedor no confirmó la recepción del correo. Revisa su registro antes de reenviar."};
    return {status:"accepted",message:"El proveedor aceptó el correo para envío. Esto no confirma su llegada a la bandeja del destinatario."};
  }catch{return {status:"unavailable",message:"No se pudo confirmar el envío por un problema de conexión o tiempo de espera. Revisa el proveedor antes de reenviar."};}
}
export function logAccountMail(kind:string,result:MailResult,logger?:{warn:(data:any)=>unknown}){
  if(result.status==='accepted')return;
  const data={event:'account_email',kind,status:result.status,httpStatus:result.httpStatus};
  if(logger)logger.warn(data);else console.warn(data);
}
export async function tenantMailSettings(payload:any,workspace:string|number,env:Record<string,string|undefined>=process.env):Promise<Record<string,string|undefined>>{
  const rows=await payload.find({collection:'integrations',where:{and:[{workspace:{equals:workspace}},{provider:{equals:'email'}}]},limit:1,depth:0,overrideAccess:true});
  const row=rows.docs[0];if(!row)return env;
  if(String(typeof row.workspace==='object'?row.workspace.id:row.workspace)!==String(workspace))throw Error('Invalid mail scope');
  const secret=env.INTEGRATIONS_SECRET||'';if(secret.length<32)throw Error('Mail encryption is not configured');
  const raw=Buffer.from(row.credentials,'base64');if(raw.length<30)throw Error('Invalid encrypted mail configuration');
  const decipher=createDecipheriv('aes-256-gcm',createHash('sha256').update(secret).digest(),raw.subarray(0,12));decipher.setAuthTag(raw.subarray(-16));
  const credentials=JSON.parse(Buffer.concat([decipher.update(raw.subarray(12,-16)),decipher.final()]).toString('utf8'));
  if(typeof credentials.token!=='string'||typeof credentials.from!=='string')throw Error('Invalid mail configuration');
  return {RESEND_API_KEY:credentials.token,INVITATION_FROM:credentials.from};
}
export async function welcomeMail(user:{id:string|number;email:string;name:string},workspace:{id:string|number;name:string},options:MailOptions={}):Promise<MailResult>{
  return sendAccountMail({to:user.email,subject:'Tu cuenta de BuenaHora está lista',text:'Hola, '+user.name+'.\n\nTu cuenta y el negocio «'+workspace.name+'» ya están creados en BuenaHora. Puedes entrar con el correo y la contraseña que elegiste durante el registro.\n\nSi no creaste esta cuenta, ignora este mensaje.\n\nEl equipo de BuenaHora',key:'welcome-'+workspace.id+'-'+user.id},options);
}
