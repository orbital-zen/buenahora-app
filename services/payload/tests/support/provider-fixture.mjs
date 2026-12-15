/** TEST ONLY: deterministic protocol fixture, never a real AI provider. */
import {createServer} from 'node:http';
const server=createServer(async(req,res)=>{
 let raw='';for await(const data of req)raw+=data;const b=JSON.parse(raw);
 res.writeHead(200,{'Content-Type':'text/event-stream'});
 const emit=delta=>res.write('data: '+JSON.stringify({choices:[{delta}]})+'\n\n');
 if(b.messages.at(-1)?.role==='tool'){
 for(const content of ['[Proveedor de prueba local] ','La lista muestra las reservas consultadas en el backend de pruebas.'])emit({content});
 }else if(b.messages.at(-1)?.content?.includes('detener')){
 let count=0;const timer=setInterval(()=>{if(res.destroyed||++count>30){clearInterval(timer);res.end('data: [DONE]\n\n');}else emit({content:'[Prueba de streaming] '});},200);return;
 }else emit({tool_calls:[{index:0,id:'test-call-'+Date.now(),type:'function',function:{name:'getAppointments',arguments:JSON.stringify({day:'2026-12-04'})}}]});
 res.end('data: [DONE]\n\n');
});
server.listen(3029,'127.0.0.1',()=>console.log('TEST ONLY provider at http://127.0.0.1:3029'));
