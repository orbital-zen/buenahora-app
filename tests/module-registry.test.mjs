import test from 'node:test';
import assert from 'node:assert/strict';
import {availableModules} from '../modules/registry.ts';
import {patientsEnabled} from '../modules/patients/module.ts';
import {professionLabel,professions} from '../services/payload/src/features/profile/policy.ts';

test('canonical module IDs and patient dependency',()=>{
 assert.deepEqual(availableModules.map(({id,name})=>({id,name})),[{id:'billing-cl',name:'Facturación'},{id:'reservations',name:'Agendamiento'},{id:'patients',name:'Pacientes'}]);
 for(const modules of [[],['reservations'],['patients'],['billing-cl','patients']])assert.equal(patientsEnabled(modules),false);
 assert.equal(patientsEnabled(['patients','reservations']),true);
});
test('profession preserves stored value with only psychology enabled',()=>{
 assert.deepEqual(professions,[{value:'professional',label:'Psicólogo(a)'}]);
 assert.equal(professionLabel('professional'),'Psicólogo(a)');
 assert.equal(professionLabel('reception'),'');
 assert.equal(professionLabel(undefined),'');
});
