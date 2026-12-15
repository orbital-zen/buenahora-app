import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {handleModules, ModuleInstallations} from '../src/modules/index.ts';
import {seal, unseal, storeOrigin} from '../src/modules/security.ts';

process.env.INTEGRATIONS_SECRET='test-module-secret-longer-than-thirty-two-bytes';
process.env.INTEGRATION_ALLOWED_HOSTS='shop.example.test';
const capabilities={module:'woo-dte-chile',apiVersion:1,environment:'certification'};
function fixture() {
  const records=[], calls=[], upstream=[];
  const grant={id:1,workspace:12,moduleId:"woo-dte-chile",enabled:true};
  const store={id:1,credentials:seal({url:'https://shop.example.test',key:'not-for-wp',secret:'not-for-wp'})};
  const req={method:'POST',headers:new Headers({Authorization:'JWT test'}),user:{id:7,role:'admin',workspace:12},json:async()=>({}),payload:{
    find:async args=>{calls.push(args);assert.equal(args.where.workspace?.equals || args.where.and[0].workspace.equals,12);return {docs:args.collection==='module-grants' ? (grant.enabled && args.where.and.some(item=>item.moduleId?.equals===grant.moduleId) ? [grant] : []) : args.collection==='integrations'?[store]:records};},
    create:async args=>{calls.push(args);records.push({id:99,...args.data});return records.at(-1);},
    update:async args=>{calls.push(args);assert.equal(args.id,99);Object.assign(records[0],args.data);return records[0];},
  }};
  const woo=async(...args)=>{upstream.push(args);return args[1]==='capabilities'?capabilities:[];};
  const send=async body=>{req.method='POST';req.json=async()=>({moduleId:'woo-dte-chile',...body});return handleModules(req);};
  const install=()=>send({action:'install',username:'manager',password:'abcd efgh ijkl mnop qrst uvwx'});
  return {req,records,calls,upstream,store,woo,send,install,grant};
}
test('denies anonymous, disabled and ordinary members before DB access',async()=>{
  for(const user of [null,{role:'member',workspace:12},{role:'admin',disabled:true,workspace:12},{role:'admin'}]) {
    const f=fixture();f.req.user=user;const r=await handleModules(f.req);assert.ok([401,403].includes(r.status));assert.equal(f.calls.length,0);
  }
});
test('cookie-only direct Payload request cannot mutate modules',async()=>{const f=fixture();f.req.headers=new Headers({cookie:'payload-token=fake'});assert.equal((await f.install()).status,401);assert.equal(f.calls.length,0);});
test('collection CRUD and credential field cannot bypass endpoint',()=>{for(const fn of Object.values(ModuleInstallations.access)) assert.equal(fn({}),false);assert.equal(ModuleInstallations.fields.find(x=>x.name==='credentials').access.read({}),false);});
test('SSRF: deny non HTTPS, unexpected host, path, embedded credentials and port',()=>{
  for(const value of ['http://shop.example.test','https://evil.test','https://shop.example.test@evil.test','https://user:pass@shop.example.test','https://shop.example.test:444','https://shop.example.test/private','https://shop.example.test?x=1','https://127.0.0.1']) assert.throws(()=>storeOrigin(value));
  assert.equal(storeOrigin('https://shop.example.test'),'https://shop.example.test');
});
test('cipher interoperates with existing Astro AES-GCM and detects tampering',async()=>{
  const iv=webcrypto.getRandomValues(new Uint8Array(12));const hash=await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(process.env.INTEGRATIONS_SECRET));const key=await webcrypto.subtle.importKey('raw',hash,'AES-GCM',false,['encrypt']);
  const ciphertext=await webcrypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify({url:'https://shop.example.test'})));
  assert.equal(unseal(Buffer.concat([iv,Buffer.from(ciphertext)]).toString('base64')).url,'https://shop.example.test');
  const bytes=Buffer.from(seal({secret:'hello'}),'base64');bytes[15]^=1;assert.throws(()=>unseal(bytes.toString('base64')));
});

test('canonical Órbita endpoints preserve legacy clients with the same handlers',async()=>{
 const {modulesEndpoints}=await import('../src/modules/index.ts');
 const {reservationEndpoints}=await import('../src/features/appointments/api.ts');
 for(const endpoints of [modulesEndpoints,reservationEndpoints])for(const old of endpoints.filter(e=>e.path.startsWith('/orbital-'))){
  const current=endpoints.find(e=>e.path===old.path.replace('/orbital-','/orbita-')&&e.method===old.method);
  assert.ok(current);assert.equal(current.handler,old.handler);
 }
});