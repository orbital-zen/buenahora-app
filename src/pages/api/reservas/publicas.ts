import type {APIRoute} from 'astro';
import {createHash} from 'node:crypto';
import {json,sameOrigin,setting} from '@/lib/api/server';
const handle:APIRoute=async ctx=>{
 if(ctx.request.method==='POST'&&!sameOrigin(ctx))return json({error:'Solicitud no válida.'},403);
 const base=setting(ctx,'PAYLOAD_URL').replace(/\/$/,'');if(!base)return json({error:'Las reservas públicas aún no están conectadas.'},503);
 try{const raw=ctx.request.method==='POST'?await ctx.request.text():undefined;if(raw&&raw.length>12000)return json({error:'Solicitud demasiado extensa.'},413);
 let address='direct';try{address=ctx.clientAddress;}catch{}
 const result=await fetch(base+'/api/public-reservations'+(ctx.request.method==='GET'?ctx.url.search:''),{method:ctx.request.method,headers:{'Content-Type':'application/json','x-orbita-public-secret':setting(ctx,'WORKSPACE_INTERNAL_SECRET'),'x-orbita-client':createHash('sha256').update(address+setting(ctx,'WORKSPACE_INTERNAL_SECRET')).digest('hex')},body:raw,signal:AbortSignal.timeout(20000),redirect:'error'});
 return json(await result.json(),result.status);
 }catch{return json({error:'No pudimos conectar con el negocio. Intenta nuevamente.'},503);}
};export const GET=handle;export const POST=handle;
