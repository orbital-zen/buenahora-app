import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHmac} from 'node:crypto';
import WebSocket from '../services/payload/node_modules/ws/wrapper.mjs';
const secret='orbita-qa-only-secret-with-more-than-32-characters';
const port=41923, origin='http://orbita.test';
function ticket(workspace,name='Persona real') {
 const content=Buffer.from(JSON.stringify({workspace,user:'u1',name,exp:Date.now()+60000})).toString('base64');
 return content+'.'+createHmac('sha256',secret).update(content).digest('hex');
}
const message=socket=>new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>{socket.off('message',listener);reject(Error('Missing realtime message'));},3000);
 const listener=data=>{clearTimeout(timeout);resolve(JSON.parse(String(data)));};
 socket.once('message',listener);
});
test('authenticated presence reports editing activity without crossing business rooms',{timeout:12000},async t=>{
 const server=spawn(process.execPath,['services/payload/realtime.mjs'],{env:{...process.env,REALTIME_SECRET:secret,REALTIME_PORT:String(port),REALTIME_ORIGIN:origin},stdio:['ignore','pipe','pipe']});
 const sockets=[];
 t.after(()=>{for(const socket of sockets)socket.terminate();server.kill();});
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Realtime could not start');}),new Promise((_,reject)=>setTimeout(()=>reject(Error('Realtime startup timed out')),4000).unref())]);
 async function connect(workspace){const socket=new WebSocket(`ws://127.0.0.1:${port}`,{origin});sockets.push(socket);await once(socket,'open');const ready=message(socket);socket.send(JSON.stringify({type:'auth',ticket:ticket(workspace)}));assert.equal((await ready).type,'ready');return socket;}
 const author=await connect('a'),peer=await connect('a'),other=await connect('b');
 const foreign=[];other.on('message',m=>foreign.push(m));
 const incoming=message(peer);
 author.send(JSON.stringify({type:'cursor',name:'Forged name',userId:'forged',space:'shared',x:42,y:24,action:'editing',nodeId:'card-1'}));
 const data=await incoming;assert.equal(data.name,'Persona real');assert.equal(data.userId,'u1');assert.equal(data.action,'editing');assert.equal(data.nodeId,'card-1');assert.equal(data.x,42);
 const invalid=message(peer);author.send(JSON.stringify({type:'cursor',space:'shared',x:1,y:2,action:'<script>',nodeId:'<img>'}));
 const cleaned=await invalid;assert.equal(cleaned.action,'viewing');assert.equal(cleaned.nodeId,'');
 await new Promise(resolve=>setTimeout(resolve,100));assert.equal(foreign.length,0);
});
