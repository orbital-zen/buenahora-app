/** Protocol fixture only: no real AI service is contacted. */
import test from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'node:http';
test('compatible provider streams text, assembles fragmented tool calls and honors cancellation',async()=>{
 let received;
 const server=createServer(async(req,res)=>{let raw='';for await(const chunk of req)raw+=chunk;received=JSON.parse(raw);res.writeHead(200,{'Content-Type':'text/event-stream'});for(const delta of [{content:'Resultado de prueba. '},{tool_calls:[{index:0,id:'call-test',function:{name:'getAppointments',arguments:'{"day":'}}]},{tool_calls:[{index:0,function:{arguments:'"2026-12-04"}'}}]}])res.write('data: '+JSON.stringify({choices:[{delta}]})+'\n\n');res.end('data: [DONE]\n\n');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 process.env.CHATBOT_PROVIDER='custom';process.env.CHATBOT_MODEL='test-fixture';process.env.CHATBOT_BASE_URL='http://127.0.0.1:'+server.address().port;
 try{
 const {getProvider}=await import('../src/features/assistant/server/providers/index.ts');const provider=getProvider();let text='';
 const result=await provider.stream('TEST SYSTEM',[{role:'user',text:'TEST query'}],[{name:'getAppointments',description:'TEST',input_schema:{type:'object'}}],delta=>text+=delta);
 assert.equal(text,'Resultado de prueba. ');assert.equal(result.toolCalls[0].name,'getAppointments');assert.deepEqual(result.toolCalls[0].input,{day:'2026-12-04'});assert.equal(received.messages[0].role,'system');assert.equal(received.stream,true);
 const stop=new AbortController();stop.abort();await assert.rejects(()=>provider.stream('TEST',[],[],()=>{},stop.signal),{name:'AbortError'});
 }finally{await new Promise(resolve=>server.close(resolve));delete process.env.CHATBOT_PROVIDER;delete process.env.CHATBOT_MODEL;delete process.env.CHATBOT_BASE_URL;}
});
