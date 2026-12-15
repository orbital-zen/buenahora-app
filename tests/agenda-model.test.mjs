import test from 'node:test';import assert from 'node:assert/strict';
import {groupAgendaWeek,agendaWeek,filterAgenda,nextAppointment,appointmentDuration} from '../src/features/appointments/agenda-model.ts';
const rows=[{id:2,customerName:'María Pérez',serviceName:'Consulta',professionalName:'Ana',startAt:'2026-12-04T14:00:00Z',endAt:'2026-12-04T14:30:00Z',status:'confirmed'},{id:1,customerName:'Pedro',serviceName:'Control',professionalName:'Luis',startAt:'2026-12-04T12:00:00Z',endAt:'2026-12-04T13:00:00Z',status:'pending'},{id:3,customerName:'Persona cancelada',startAt:'2026-12-04T11:00:00Z',endAt:'2026-12-04T15:00:00Z',status:'canceled'}];
test('agenda orders real records without mutating source and combines filters',()=>{assert.deepEqual(filterAgenda(rows,'all','consulta').map(r=>r.id),[2]);assert.deepEqual(filterAgenda(rows,'pending','luis').map(r=>r.id),[1]);assert.deepEqual(filterAgenda(rows).map(r=>r.id),[3,1,2]);assert.equal(rows[0].id,2);assert.deepEqual(filterAgenda(rows,'completed'),[]);});
test('next attention ignores canceled and expired records, preserving active time window',()=>{assert.equal(nextAppointment(rows,Date.parse('2026-12-04T12:30:00Z')).id,1);assert.equal(nextAppointment(rows,Date.parse('2026-12-04T13:30:00Z')).id,2);assert.equal(nextAppointment(rows,Date.parse('2026-12-04T16:00:00Z')),undefined);assert.equal(nextAppointment([]),undefined);assert.equal(appointmentDuration(rows[0]),30);});
test('week crosses month and year boundaries without fixed timezone offsets',()=>{assert.deepEqual(agendaWeek('2026-12-03'),['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05','2026-12-06']);assert.equal(agendaWeek('2027-01-01')[0],'2026-12-28');});

test('weekly agenda groups appointments using the company timezone, including local midnight',()=>{
 const records=[{...rows[0],id:11,startAt:'2026-12-07T02:30:00Z',endAt:'2026-12-07T03:00:00Z'},{...rows[0],id:12,startAt:'2026-12-07T03:30:00Z',endAt:'2026-12-07T04:00:00Z'}];
 const week=groupAgendaWeek(records,'2026-12-06','America/Santiago');
 assert.equal(week.length,7);assert.deepEqual(week.at(-1).rows.map(r=>r.id),[11]);assert.equal(week.reduce((n,d)=>n+d.rows.length,0),1);
});
