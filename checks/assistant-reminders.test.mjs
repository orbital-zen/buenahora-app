import test from 'node:test';
import assert from 'node:assert/strict';
import {validReminders,dueReminders,reminderKey} from '../services/payload/src/features/reminders/model.ts';
import {dispatchPersonalReminders} from '../services/payload/src/features/reminders/delivery.ts';

const r={id:'one',title:'Revisar propuesta',at:'2026-01-01T10:00:00.000Z'};
test('reminders validate bounds, dates and duplicate IDs',()=>{
 assert.ok(validReminders([r]));
 for(const rows of [[r,r],[{...r,title:' '}],[{...r,at:'2026-02-30T10:00:00.000Z'}],[{...r,id:'../other'}],Array(201).fill(r)])assert.equal(validReminders(rows),false);
 assert.deepEqual(dueReminders([r,{...r,id:'done',done:true},{...r,id:'future',at:'2099-01-01T00:00:00.000Z'}],Date.parse('2026-01-02')), [r]);
 assert.notEqual(reminderKey('a','1',r),reminderKey('b','1',r));
});
function fixture({workspace='7',disabled=false,cancel=false,deleted=false}={}){
 const notices=[];
 const doc={id:10,key:'focus:1',workspace:7,privateOwner:'1',value:{privateOwner:'1',reminders:[r]}};
 const fake={find:async args=>args.collection==='documents'?{docs:[doc],hasNextPage:false}:{docs:notices.filter(n=>n.key===args.where.key.equals)},findByID:async args=>args.collection==='users'?{id:1,workspace,disabled,role:'admin',deletedAt:deleted?'2026-01-01':undefined}:{...doc,value:{...doc.value,reminders:cancel?[]:[r]}},create:async args=>{notices.push(args.data);return args.data;}};
 return {fake,notices};
}
test('delivery is idempotent and always targets the private owner',async()=>{
 const {fake,notices}=fixture();await dispatchPersonalReminders(fake);await dispatchPersonalReminders(fake);
 assert.equal(notices.length,1);assert.equal(notices[0].recipient,1);assert.equal(notices[0].workspace,7);assert.equal(notices[0].text,r.title);
});
test('delivery refuses other tenants, disabled users, cancelled reminders and deleted users',async()=>{
 for(const options of [{workspace:'8'},{disabled:true},{cancel:true},{deleted:true}]){const {fake,notices}=fixture(options);await dispatchPersonalReminders(fake);assert.equal(notices.length,0,JSON.stringify(options));}
});

import {parseReminderCommand,matchReminderPeople} from '../src/features/assistant/reminders/command.ts';
import {validReminderPeople} from '../services/payload/src/features/reminders/model.ts';
test('the requested command separates the title, tomorrow at 10am and recipient mentions',()=>{
 const draft=parseReminderCommand('crear @recordatorio Ajustes del negocio a las 10am de mañana, notifica a @carlos y a mi',new Date(2026,10,30,15,0));
 assert.equal(draft.title,'Ajustes del negocio');assert.equal(new Date(draft.at).getDate(),1);assert.equal(new Date(draft.at).getMonth(),11);assert.equal(new Date(draft.at).getHours(),10);assert.equal(new Date(draft.at).getMinutes(),0);assert.deepEqual(draft.mentions,['carlos']);assert.equal(draft.includeSelf,true);
});
test('reminder parsing handles pm, relative dates, invalid hours and ambiguous names explicitly',()=>{
 const now=new Date(2026,10,30,8,0);
 assert.equal(new Date(parseReminderCommand('crear @recordatorio Revisar a las 3pm mañana',now).at).getHours(),15);
 assert.equal(new Date(parseReminderCommand('recuérdame revisar en 30 minutos',now).at).getTime()-now.getTime(),1800000);
 assert.ok(parseReminderCommand('crear @recordatorio Revisar a las 25 mañana',now).issue);
 assert.equal(parseReminderCommand('hola',now),null);
 const people=[{id:'1',name:'Carlos Soto'},{id:'2',name:'Carlos Pérez'},{id:'3',name:'Ana Martínez'}];
 assert.deepEqual(matchReminderPeople(['carlos','ana','noexiste'],people),{ids:['3'],unresolved:['carlos','noexiste']});
});
test('recipient writes reject cross-tenant, disabled and unknown users',async()=>{
 const reminders=[{...r,recipients:['2']}];
 assert.equal(validReminders([{...r,recipients:['2','2']}]),false);assert.equal(validReminders([{...r,recipients:[]}]),false);
 assert.equal(await validReminderPeople({find:async()=>({docs:[{id:2,workspace:7}]})},7,reminders),true);
 for(const docs of [[],[{id:2,workspace:8}],[{id:2,workspace:7,disabled:true}]])assert.equal(await validReminderPeople({find:async()=>({docs})},7,reminders),false);
});
test('scheduled reminders deliver separately to active recipients in the same workspace only',async()=>{
 const reminder={...r,recipients:['1','2','3']};const document={id:10,key:'focus:1',workspace:7,privateOwner:'1',value:{privateOwner:'1',reminders:[reminder]}};
 const notices=[];const fake={find:async args=>args.collection==='documents'?{docs:[document],hasNextPage:false}:{docs:notices.filter(n=>n.key===args.where.key.equals)},findByID:async args=>args.collection==='documents'?document:{id:Number(args.id),workspace:String(args.id)==='3'?8:7,role:'member'},create:async args=>{notices.push(args.data);return args.data;}};
 await dispatchPersonalReminders(fake);await dispatchPersonalReminders(fake);
 assert.deepEqual(notices.map(n=>n.recipient),[1,2]);assert.equal(new Set(notices.map(n=>n.key)).size,2);
});

import {reminderQuestion,answerReminder} from '../src/features/assistant/reminders/command.ts';
test('incomplete reminders ask for missing details and retain recipients across replies',()=>{
 const now=new Date(2026,10,30,15,0);
 let draft=parseReminderCommand('@recordatorio agrega Proyecto uno y notificamente a mi y a @carlos',now);
 assert.equal(draft.title,'Proyecto uno');assert.deepEqual(draft.mentions,['carlos']);assert.equal(draft.includeSelf,true);assert.match(reminderQuestion(draft),/Cuándo/);
 draft=answerReminder(draft,'mañana',now);assert.match(reminderQuestion(draft),/hora mañana/);assert.equal(draft.at,undefined);
 draft=answerReminder(draft,'10am',now);assert.equal(new Date(draft.at).getHours(),10);assert.equal(new Date(draft.at).getDate(),1);assert.deepEqual(draft.mentions,['carlos']);assert.equal(reminderQuestion(draft),undefined);
});
test('an explicit day without a time asks instead of inventing 9am',()=>{
 const now=new Date(2026,10,30,8);
 const draft=parseReminderCommand('agrega esto a @recordatorios Proyecto uno mañana y notifica a @juan',now);
 assert.equal(draft.title,'Proyecto uno');assert.equal(draft.at,undefined);assert.match(reminderQuestion(draft),/hora mañana/);
 const corrected=answerReminder(draft,'hoy a las 6pm',now);assert.equal(new Date(corrected.at).getDate(),30);assert.equal(new Date(corrected.at).getHours(),18);
});
test('title and recipient follow-ups accept details without losing the scheduled time',()=>{
 const now=new Date(2026,10,30,8);let draft=parseReminderCommand('crear @recordatorio mañana a las 10am',now);
 assert.match(reminderQuestion(draft),/Qué necesitas/);draft=answerReminder(draft,'Revisar pedidos',now);assert.equal(draft.title,'Revisar pedidos');assert.equal(new Date(draft.at).getHours(),10);
 let recipients=parseReminderCommand('crear @recordatorio Revisar mañana a las 10am notifica al equipo',now);assert.match(reminderQuestion(recipients),/quién/);recipients=answerReminder(recipients,'a mi y @ana.martinez',now);assert.equal(reminderQuestion(recipients),undefined);assert.deepEqual(recipients.mentions,['ana.martinez']);
});

import {validOpenAIConnection,verifyOpenAIConnection} from '../src/features/assistant/server/providers/openai-connection.ts';
test('OpenAI connections validate credentials and use the fixed official model endpoint',async()=>{
 const credentials={apiKey:'sk-'+ 'x'.repeat(32),model:'model-for-test'};
 assert.equal(validOpenAIConnection(credentials),true);
 for(const bad of [{apiKey:'short',model:'ok'},{...credentials,model:'https://evil.test'},{...credentials,apiKey:'sk-'+ 'x'.repeat(20)+'\n'},{...credentials,model:'a'.repeat(121)}])assert.equal(validOpenAIConnection(bad),false);
 let called=false;await verifyOpenAIConnection(credentials,async(url,init)=>{called=true;assert.equal(url,'https://api.openai.com/v1/models/model-for-test');assert.equal(init.redirect,'error');return Response.json({id:'model-for-test'});});assert.equal(called,true);
 await assert.rejects(verifyOpenAIConnection(credentials,async()=>new Response('private diagnostic',{status:401})),error=>!error.message.includes('private diagnostic'));
});