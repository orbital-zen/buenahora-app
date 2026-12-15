import type {APIRoute} from 'astro';
import {currentUser,json,payload,sameOrigin} from '@/lib/api/server';
import {isAdmin} from '@/lib/permissions';
import {saveConnection} from '@/lib/integrations/connections';
import {verifyOpenAIConnection,validOpenAIConnection} from '@/features/assistant/server/providers/openai-connection';
const providers=['google','email','whatsapp','openai'];
export const GET:APIRoute=async ctx=>{if(!await currentUser(ctx))return json({error:'Inicia sesión.'},401);try{const data=await payload(ctx,'integrations?depth=0&limit=100');return json({connected:data.docs.map((d:any)=>d.provider).filter((p:string)=>providers.includes(p))});}catch{return json({error:'No pudimos consultar las integraciones.'},503);}};
export const POST:APIRoute=async ctx=>{
 if(!sameOrigin(ctx)||!isAdmin(await currentUser(ctx)))return json({error:'No tienes permiso.'},403);
 try{const {provider,credentials:c}=await ctx.request.json();if(!['email','openai'].includes(provider)||!c||Object.values(c).some(v=>typeof v!=='string'||v.length>2048))return json({error:'Configuración no válida.'},400);
 if(provider==='openai'){if(!validOpenAIConnection(c))return json({error:'Completa la API key y el modelo.'},400);await verifyOpenAIConnection(c);await saveConnection(ctx,provider,{apiKey:c.apiKey,model:c.model});}
 else {if(!/^re_/.test(c.token)||![c.from,c.to].every(v=>typeof v==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))||/[\r\n]/.test(c.token+c.from+c.to))return json({error:'Revisa el remitente, destinatario y API key.'},400);await saveConnection(ctx,provider,{token:c.token,from:c.from,to:c.to});}
 return json({ok:true});}catch{return json({error:'No pudimos verificar y guardar la conexión.'},400);}
};
export const DELETE:APIRoute=async ctx=>{if(!sameOrigin(ctx)||!isAdmin(await currentUser(ctx)))return json({error:'No tienes permiso.'},403);try{const {provider}=await ctx.request.json();if(!['openai','email','google'].includes(provider))return json({error:'Integración no válida.'},400);const found=await payload(ctx,'integrations?depth=0&limit=1&where[provider][equals]='+provider);if(found.docs[0])await payload(ctx,'integrations/'+found.docs[0].id,{method:'DELETE'});return json({ok:true});}catch{return json({error:'No pudimos desconectar la integración.'},503);}};
