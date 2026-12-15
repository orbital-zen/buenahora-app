import type {APIRoute} from 'astro';
import {payload,sameOrigin,setCookie,setting,json} from '@/lib/api/server';
export const POST:APIRoute=async ctx=>{
 if(!sameOrigin(ctx))return json({error:'Solicitud no válida.'},403);
 const form=await ctx.request.formData();const token=String(form.get('token')||''),password=String(form.get('password')||''),confirmation=String(form.get('confirmation')||'');
 if(token.length<20||token.length>512||password.length<12||password.length>128||password!==confirmation)return json({error:'Revisa el enlace y las contraseñas. Deben coincidir y tener entre 12 y 128 caracteres.'},400);
 try{const result=await payload(ctx,'users/reset-password',{method:'POST',body:JSON.stringify({token,password})},'');if(!result.token||!result.user)throw new Error('Activation incomplete');setCookie(ctx,result.token);const admins=setting(ctx,'SAAS_ADMIN_USER_IDS').split(',').map(id=>id.trim());return ctx.redirect(admins.includes(String(result.user.id))?'/administracion':'/app',303);}catch{return json({error:'El enlace venció o ya se utilizó. Solicita uno nuevo.'},403);}
};
