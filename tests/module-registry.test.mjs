import test from 'node:test';
import assert from 'node:assert/strict';
import {availableModules} from '../modules/registry.ts';
import {clinicalRecordsEnabled} from '../modules/clinical-records/module.ts';
import {patientsEnabled} from '../modules/patients/module.ts';
import {cashFlowEnabled} from '../modules/cash-flow/module.ts';
import {professionLabel,professions} from '../services/payload/src/features/profile/policy.ts';

test('canonical module IDs and patient dependency',()=>{
 assert.deepEqual(availableModules.map(({id,name})=>({id,name})),[{id:'billing-cl',name:'Facturación'},{id:'reservations',name:'Agendamiento'},{id:'patients',name:'Pacientes'},{id:'clinical-records',name:'Fichas'},{id:'cash-flow',name:'Flujo de caja'}]);
 for(const modules of [[],['reservations'],['patients'],['billing-cl','patients']])assert.equal(patientsEnabled(modules),false);
 assert.equal(patientsEnabled(['patients','reservations']),true);
});
test('profession preserves stored value with only psychology enabled',()=>{
 assert.deepEqual(professions,[{value:'professional',label:'Psicólogo(a)'}]);
 assert.equal(professionLabel('professional'),'Psicólogo(a)');
 assert.equal(professionLabel('reception'),'');
 assert.equal(professionLabel(undefined),'');
});

test('empty Fichas scaffold is independent and only enabled by its own grant',()=>{
 assert.equal(clinicalRecordsEnabled([]),false);
 assert.equal(clinicalRecordsEnabled(['patients','reservations']),false);
 assert.equal(clinicalRecordsEnabled(['clinical-records']),true);
 assert.deepEqual(availableModules.find(module=>module.id==='clinical-records').requires,[]);
});

test('Flujo de caja is independent and only enabled by its own grant',()=>{
 assert.equal(cashFlowEnabled([]),false);
 assert.equal(cashFlowEnabled(['reservations','billing-cl']),false);
 assert.equal(cashFlowEnabled(['cash-flow']),true);
 assert.deepEqual(availableModules.find(module=>module.id==='cash-flow').requires,[]);
});
