import test from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createHash,randomBytes} from 'node:crypto';
import {sendAccountMail,welcomeMail,logAccountMail,tenantMailSettings} from '../services/payload/src/features/notifications/mail.ts';
const env={RESEND_API_KEY:'re_test-key',INVITATION_FROM:'Orbital <hello@example.test>'};
const mail={to:'person@example.test',subject:'Test',text:'Private text',key:'test-one'};
test('missing or malformed config never attempts to send',async()=>{
 for(const settings of [{},{...env,RESEND_API_KEY:''},{...env,INVITATION_FROM:'invalid'},{...env,RESEND_API_KEY:'re_bad\r\nHeader: x'}]){
  let called=false;const result=await sendAccountMail(mail,{env:settings,fetcher:async()=>{called=true;throw Error();}});assert.equal(result.status,'not_configured');assert.equal(called,false);
 }
});
test('welcome addresses the new owner with a stable idempotency key and no credentials',async()=>{
 let request;
 const result=await welcomeMail({id:12,email:mail.to,name:'Ana'},{id:7,name:'Tienda'},{env,fetcher:async(url,init)=>{request={url,init};return Response.json({id:'mail-1'});}});
 assert.equal(result.status,'accepted');assert.equal(request.init.headers['Idempotency-Key'],'welcome-7-12');
 const body=JSON.parse(request.init.body);assert.deepEqual(body.to,[mail.to]);assert.match(body.text,/Tienda/);assert.equal('password' in body,false);assert.equal('token' in body,false);
});
test('rejection, unavailable provider and unconfirmed response have safe diagnostics',async()=>{
 const rejected=await sendAccountMail(mail,{env,fetcher:async()=>Response.json({message:'private recipient token',key:env.RESEND_API_KEY},{status:403})});
 assert.equal(rejected.status,'rejected');assert.equal(rejected.httpStatus,403);assert.doesNotMatch(rejected.message,/private recipient|re_test-key/);
 assert.equal((await sendAccountMail(mail,{env,fetcher:async()=>{throw Error('private error');}})).status,'unavailable');
 assert.equal((await sendAccountMail(mail,{env,fetcher:async()=>Response.json({})})).status,'unavailable');
 let logged;logAccountMail('welcome',rejected,{warn:data=>{logged=JSON.stringify(data);}});assert.doesNotMatch(logged,/person@|Private text|re_test-key/);
});
test('tenant email credentials are decrypted, scoped and never silently fall back when corrupt',async()=>{
 const secret='x'.repeat(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',createHash('sha256').update(secret).digest(),iv);
 const encoded=Buffer.concat([iv,cipher.update(JSON.stringify({token:'re_tenant',from:'team@example.test'})),cipher.final(),cipher.getAuthTag()]).toString('base64');
 let query;const api={find:async args=>{query=args;return {docs:[{workspace:7,credentials:encoded}]};}};
 const result=await tenantMailSettings(api,7,{...env,INTEGRATIONS_SECRET:secret});assert.equal(result.RESEND_API_KEY,'re_tenant');assert.equal(result.INVITATION_FROM,'team@example.test');assert.deepEqual(query.where.and[0],{workspace:{equals:7}});
 await assert.rejects(tenantMailSettings(api,8,{...env,INTEGRATIONS_SECRET:secret}));
 await assert.rejects(tenantMailSettings(api,7,{...env,INTEGRATIONS_SECRET:'bad'}));
 assert.equal(await tenantMailSettings({find:async()=>({docs:[]})},7,env),env);
});
