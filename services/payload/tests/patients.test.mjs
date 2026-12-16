import test from 'node:test';
import assert from 'node:assert/strict';
import {reservationsGET,reservationsPOST} from '../src/features/appointments/api.ts';
import {platformAdminEndpoints} from '../src/features/platform-admin/api.ts';

test('patient directory denies missing grants, foreign grants and ordinary members before SQL',async()=>{
  for(const [role,granted,workspace] of [['owner',[],7],['owner',['patients'],7],['owner',['reservations'],7],['owner',['patients','reservations'],8],['member',['patients','reservations'],7]]){
    const req={url:'http://localhost/api/orbita-reservations?directory=patients',headers:new Headers({authorization:'JWT fixture'}),user:{id:1,workspace:7,role},payload:{find:async args=>{
      const and=args.where.and;
      assert.equal(and[0].workspace.equals,7);
      return {docs:workspace===7&&granted.includes(and[1].moduleId.equals)?[{enabled:true}]:[]};
    }}};
    assert.equal((await reservationsGET(req)).status,403);
    req.json=async()=>({action:'save-entry',kind:'customer'});
    assert.equal((await reservationsPOST(req)).status,403);
  }
});

test('administrator enforces patient dependency within the business transaction',async t=>{
  const original=process.env.SAAS_ADMIN_USER_IDS;process.env.SAAS_ADMIN_USER_IDS='99';
  t.after(()=>{if(original===undefined)delete process.env.SAAS_ADMIN_USER_IDS;else process.env.SAAS_ADMIN_USER_IDS=original;});
  const post=platformAdminEndpoints.find(item=>item.method==='post').handler;
  for(const [moduleId,enabled,granted,status] of [['patients',true,[],409],['reservations',false,['reservations','patients'],409],['patients',true,['reservations'],200],['patients',false,['reservations','patients'],200]]){
    let writes=0,rollback=false,committed=false;
    const req={user:{id:99},headers:new Headers({authorization:'JWT fixture'}),json:async()=>({action:'module',workspace:7,moduleId,enabled}),payload:{
      db:{beginTransaction:async()=>'tx',sessions:{tx:{db:{execute:async()=>{}}}},commitTransaction:async()=>{committed=true;},rollbackTransaction:async()=>{rollback=true;}},
      findByID:async args=>{assert.equal(args.id,7);return{id:7};},
      find:async args=>{assert.equal(args.collection,'module-grants');return{docs:args.where.and?granted.map(moduleId=>({moduleId})):[]};},
      create:async args=>{assert.equal(args.data.workspace,7);writes++;return args.data;},
    }};
    assert.equal((await post(req)).status,status);
    assert.equal(writes,status===200?1:0);assert.equal(committed,status===200);assert.equal(rollback,status!==200);
  }
});
