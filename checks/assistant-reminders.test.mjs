import test from 'node:test';
import assert from 'node:assert/strict';
import {validReminders,dueReminders,reminderKey} from '../services/payload/src/personal-reminders.ts';
import {dispatchPersonalReminders} from '../services/payload/src/personal-reminder-delivery.ts';
import {localReply} from '../src/lib/chatbot/local.ts';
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
test('event selection and creation use the existing event workflow',()=>{
 const ctx={date:'2026-01-02',tasks:[{title:'Vencida',status:'todo',due:'2026-01-01'}],notes:[],spaces:[],events:[]};
 assert.deepEqual(localReply('@evento crear Lanzamiento',ctx).action,'new-event');
 assert.deepEqual(localReply('editar evento Lanzamiento',ctx).command,{kind:'evento',operation:'modificar',query:'Lanzamiento'});
 assert.match(localReply('resumen del dia',ctx).text,/1 tareas vencidas/);
});

import {isChatBackSwipe} from '../src/scripts/chat-swipe.ts';
test('drawer swipe ignores vertical scrolling, short drags and the wrong direction',()=>{
 assert.equal(isChatBackSwipe(120,20),true);
 for(const [x,y] of [[30,0],[100,120],[-120,0],[90,80]])assert.equal(isChatBackSwipe(x,y),false);
});
test('day briefing groups available tasks and events without counting completed tasks',()=>{
 const result=localReply('mi dia',{date:'2026-11-30',tasks:[{title:'A',status:'todo',due:'2026-11-29'},{title:'B',status:'todo',due:'2026-11-30'},{title:'C',status:'done',due:'2026-11-29'}],events:[{title:'Reunión',date:'2026-11-30',time:'09:00'}],notes:[],spaces:[]});
 assert.equal(result.briefing.overdue.length,1);assert.equal(result.briefing.today.length,1);assert.equal(result.briefing.events.length,1);
});

import {parseReminderCommand,matchReminderPeople} from '../src/lib/chatbot/reminder-command.ts';
import {validReminderPeople} from '../services/payload/src/personal-reminders.ts';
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

import {reminderQuestion,answerReminder} from '../src/lib/chatbot/reminder-command.ts';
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

import {entitySuggestions} from '../src/lib/chatbot/entity-suggestions.ts';
test('typed @ prefixes find the matching entity without offering a menu for bare @',()=>{
 for(const [query,kind] of [['@n','nota'],['@no','nota'],['@nota','nota'],['@t','tarea'],['@e','espacio'],['@not','nota'],['@tar','tarea'],['@esp','espacio'],['@eve','evento'],['@rec','recordatorio'],['@NOTAS','nota']])assert.equal(entitySuggestions(query)[0]?.kind,kind);
 assert.deepEqual(entitySuggestions('@'),[]);assert.deepEqual(entitySuggestions('@ana'),[]);
});

test('content mentions tolerate stretched letters, typos, omissions and swaps for every type',()=>{
 for(const [kind,queries] of [
  ['nota',['notaaas','nooootas','nooottazz','ntoas','notss','nótaaas']],
  ['tarea',['taaareaaas','tareas','taeras','tarsa']],
  ['espacio',['eeespaaaciooos','espaios','esapcios']],
  ['evento',['eeeventooos','evntos','evnetos']],
  ['recordatorio',['reeecordatoriooos','recordatprio','recodratorios','recoratorios']],
 ])for(const query of queries)assert.equal(entitySuggestions('@'+query)[0]?.kind,kind,query);
 for(const query of ['@','@ana','@carlos','@juan','@diego','@administrador','@xyz','@nonsense','@nota.persona','@'+'n'.repeat(500)+'x'.repeat(500)])assert.deepEqual(entitySuggestions(query),[],query);
 assert.deepEqual(entitySuggestions('@ntoas',false),[]);
});

test('pending and event answers expose bounded structured rows with accurate totals',()=>{
 const context={date:'2026-11-30',tasks:Array.from({length:14},(_,i)=>({title:'Tarea '+i,status:i===13?'done':'todo',due:'2026-11-29'})),events:[{title:'Reunión de hoy',date:'2026-11-30',time:'10:00'},{title:'Pasada',date:'2026-11-29'}],notes:[],spaces:[]};
 const pending=localReply('mis pendientes',context).list;assert.equal(pending.total,13);assert.equal(pending.items.length,10);assert.equal(pending.kind,'tarea');assert.equal(pending.items[0].status,'Vencida');
 const events=localReply('eventos de hoy',context).list;assert.equal(events.total,1);assert.equal(events.items[0].detail,'10:00');
 const none=localReply('tareas de hoy',context).list;assert.equal(none.total,0);assert.deepEqual(none.items,[]);
});
test('sales answers use available commerce data and never invent missing metrics',()=>{
 const context={date:'2026-11-30',tasks:[],notes:[],spaces:[],events:[]};
 const missing=localReply('cuantas ventas llevamos',context);assert.equal(missing.metrics,undefined);assert.match(missing.text,/No hay métricas/);
 const commerce={sales:24500,orders:7,currency:'CLP',period:'Últimos 7 días',demo:false,series:[{label:'2026-11-29',value:24500}]};
 for(const query of ['cuantas ventas llevamos','cuantos pedidos','ingresos del negocio'])assert.deepEqual(localReply(query,{...context,commerce}).metrics,commerce);
 const demo=localReply('ventas',{...context,commerce:{...commerce,demo:true}});assert.equal(demo.metrics.demo,true);
});

import {salesRequest,validSalesRange,previousSalesRange} from '../src/lib/chatbot/sales-request.ts';
import {navigationIntent,extraCreateIntent,taskChangeIntent,validAssistantOperation,assistantRoutes} from '../src/lib/chatbot/capabilities.ts';
test('sales requests preserve explicit periods, follow-up context and month boundaries',()=>{
 const today='2026-11-30';
 assert.deepEqual(salesRequest('cuantas ventas llevamos en la semana',today),{from:'2026-11-30',to:'2026-11-30',label:'Esta semana'});
 assert.deepEqual(salesRequest('y la semana pasada?',today,true),{from:'2026-11-23',to:'2026-11-29',label:'Semana pasada'});
 assert.equal(salesRequest('y la semana pasada?',today),null);
 assert.deepEqual(salesRequest('ventas ultimos 7 dias',today),{from:'2026-11-24',to:today,label:'Últimos 7 días'});
 assert.deepEqual(salesRequest('ventas mes pasado','2026-01-05'),{from:'2025-12-01',to:'2025-12-31',label:'Mes pasado'});
 assert.equal(salesRequest('ventas hoy',today).from,today);
 assert.equal(salesRequest('ventas ayer',today).from,'2026-11-29');
 assert.ok(salesRequest('ventas del 1 al 15 de noviembre',today).question);
 assert.ok(salesRequest('ventas entre 2026-02-30 y 2026-03-01',today).question);
 assert.equal(salesRequest('crear tarea revisar ventas de la semana',today),null);
 assert.equal(salesRequest('crear @recordatorio Revisar ventas mañana',today),null);
 assert.deepEqual(previousSalesRange('2026-11-23','2026-11-29'),{previousFrom:'2026-11-16',previousTo:'2026-11-22'});
 assert.equal(validSalesRange('2026-02-30','2026-03-01'),false);assert.equal(validSalesRange('2026-02-02','2026-02-01'),false);assert.equal(validSalesRange('2024-01-01','2026-01-01'),false);
});
test('assistant operations cover real modules and reject arbitrary actions and accounting',()=>{
 assert.equal(navigationIntent('abre servicios').route,'schedule:service');
 assert.equal(navigationIntent('gestiona las integraciones').route,'integrations');
 assert.equal(navigationIntent('abrir archivos').route,'files');
 assert.ok(navigationIntent('abre contabilidad').question);
 assert.equal(assistantRoutes.some(route=>route.id==='accounting'),false);
 assert.deepEqual(extraCreateIntent('invita a un miembro Carlos'),{action:'new-member',title:'Carlos'});
 assert.deepEqual(extraCreateIntent('crear acceso Banco'),{action:'new-access',title:'Banco'});
 for(const op of [{type:'navigate',route:'accounting'},{type:'navigate',route:'https://evil.test'},{type:'create',action:'delete-all',title:''},{type:'search',kind:'users',operation:'eliminar',query:'todos'},{type:'sales',query:'x'.repeat(401)}])assert.equal(validAssistantOperation(op),false);
 assert.equal(validAssistantOperation({type:'navigate',route:'team'}),true);
 assert.equal(validAssistantOperation({type:'search',kind:'tarea',operation:'modificar',query:'Revisar pedidos'}),true);
});
test('task changes preserve target and ask for missing target without guessing',()=>{
 assert.deepEqual(taskChangeIntent('completa la tarea Revisar pedidos','2026-11-30'),{query:'Revisar pedidos',patch:{status:'done'}});
 assert.deepEqual(taskChangeIntent('completa','2026-11-30'),{query:'',patch:{status:'done'}});
 assert.deepEqual(taskChangeIntent('marca la tarea Revisar pedidos en progreso','2026-11-30'),{query:'Revisar pedidos',patch:{status:'doing'}});
 assert.deepEqual(taskChangeIntent('reprograma la tarea Revisar pedidos para mañana','2026-11-30'),{query:'Revisar pedidos',patch:{due:'2026-12-01'}});
 assert.equal(taskChangeIntent('reprograma la tarea Revisar pedidos para 2026-02-30','2026-11-30'),null);
});

import {validOpenAIConnection,verifyOpenAIConnection} from '../src/lib/chatbot/openai-connection.ts';
test('OpenAI connections validate credentials and use the fixed official model endpoint',async()=>{
 const credentials={apiKey:'sk-'+ 'x'.repeat(32),model:'model-for-test'};
 assert.equal(validOpenAIConnection(credentials),true);
 for(const bad of [{apiKey:'short',model:'ok'},{...credentials,model:'https://evil.test'},{...credentials,apiKey:'sk-'+ 'x'.repeat(20)+'\n'},{...credentials,model:'a'.repeat(121)}])assert.equal(validOpenAIConnection(bad),false);
 let called=false;await verifyOpenAIConnection(credentials,async(url,init)=>{called=true;assert.equal(url,'https://api.openai.com/v1/models/model-for-test');assert.equal(init.redirect,'error');return Response.json({id:'model-for-test'});});assert.equal(called,true);
 await assert.rejects(verifyOpenAIConnection(credentials,async()=>new Response('private diagnostic',{status:401})),error=>!error.message.includes('private diagnostic'));
});

import {isNewAssistantRequest} from '../src/lib/chatbot/capabilities.ts';
test('follow-up task names containing analytics or pending keywords remain task answers',()=>{
 for(const name of ['Revisar pedidos pendientes','Revisar ventas','Campaña de la semana','Preparar notas del evento'])assert.equal(isNewAssistantRequest(name),false,name);
 for(const request of ['mis pendientes','ventas de la semana','cuantas ventas llevamos','crear nota Campaña','abre integraciones'])assert.equal(isNewAssistantRequest(request),true,request);
});

import {pollSummaryDisplay} from '../src/lib/saas/poll-display.ts';
test('a recorded first-option vote shows results without incorrectly marking an ongoing poll finished',()=>{
 const voted=pollSummaryDisplay({total:1,recipients:['a','b','c'],myVote:0});
 assert.equal(voted.className,'poll-voted');assert.equal(voted.stage,'En curso');assert.equal(voted.showResults,true);assert.equal(voted.buttonKind,'secondary');
 const finished=pollSummaryDisplay({total:3,recipients:['a','b','c'],myVote:1});assert.equal(finished.className,'poll-finished');assert.equal(finished.stage,'Finalizada');
 const pending=pollSummaryDisplay({total:0,recipients:['a','b','c']});assert.equal(pending.className,'poll-in-progress');assert.equal(pending.showResults,false);
});
