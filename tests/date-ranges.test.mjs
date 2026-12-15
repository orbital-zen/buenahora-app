import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addDays,adjustTaskRange,eventRange,eventDates,calendarInstant,validEventDates,adjustEventRange,calendarSegments} from '../src/features/appointments/calendar/model.ts';

test('task date moves preserve duration across months, years and DST; resize cannot invert dates',()=>{
 const range={start:'2026-12-30',end:'2027-01-02'};
 assert.deepEqual(adjustTaskRange(range,'move',3),{start:'2027-01-02',end:'2027-01-05'});
 assert.deepEqual(adjustTaskRange(range,'start',10),{start:'2027-01-02',end:'2027-01-02'});
 assert.deepEqual(adjustTaskRange(range,'end',-20),{start:'2026-12-30',end:'2026-12-30'});
 assert.equal(addDays('2026-09-05',1),'2026-09-06');assert.equal(addDays('2028-02-28',1),'2028-02-29');
 assert.deepEqual(range,{start:'2026-12-30',end:'2027-01-02'});
});
test('legacy events default to one hour; move and resize persist dates and times over midnight',()=>{
 const event={date:'2026-12-31',time:'23:30'};
 assert.deepEqual(eventDates(eventRange(event).start,eventRange(event).end),{date:'2026-12-31',time:'23:30',endDate:'2027-01-01',endTime:'00:30'});
 assert.deepEqual(adjustEventRange(event,'move',90),{date:'2027-01-01',time:'01:00',endDate:'2027-01-01',endTime:'02:00'});
 assert.deepEqual(adjustEventRange(event,'end',1440),{date:'2026-12-31',time:'23:30',endDate:'2027-01-02',endTime:'00:30'});
 assert.equal(eventRange(adjustEventRange(event,'start',999)).end-eventRange(adjustEventRange(event,'start',999)).start,15*60000);
 assert.equal(eventRange(adjustEventRange(event,'end',-999)).end-eventRange(adjustEventRange(event,'end',-999)).start,15*60000);
});
test('invalid dates, times, missing endpoint fields and inverted event ranges are rejected',()=>{
 const event={date:'2026-11-19',time:'09:00'};
 assert.ok(validEventDates(event));assert.ok(validEventDates({...event,endDate:'2026-11-20',endTime:'10:00'}));
 for(const bad of [{date:'2026-02-30',time:'09:00'},{...event,time:'24:00'},{...event,endDate:'2026-11-19'},{...event,endDate:'2026-11-19',endTime:'08:00'},{...event,endDate:'2026-11-19',endTime:'09:00'}])assert.equal(validEventDates(bad),false);

});
test('calendar splits multi-day events and assigns separate lanes only within overlapping clusters',()=>{
 const events=[{id:'a',title:'A',description:'',date:'2026-11-19',time:'09:00',endDate:'2026-11-19',endTime:'11:00'},{id:'b',title:'B',description:'',date:'2026-11-19',time:'10:00',endDate:'2026-11-19',endTime:'12:00'},{id:'c',title:'C',description:'',date:'2026-11-19',time:'13:00'},{id:'d',title:'D',description:'',date:'2026-11-19',time:'23:30',endDate:'2026-11-20',endTime:'01:00'}];
 const segments=calendarSegments(events,['2026-11-19','2026-11-20']);
 assert.equal(segments.find(s=>s.event.id==='a').lanes,2);assert.notEqual(segments.find(s=>s.event.id==='a').lane,segments.find(s=>s.event.id==='b').lane);assert.equal(segments.find(s=>s.event.id==='c').lanes,1);
 assert.deepEqual(segments.filter(s=>s.event.id==='d').map(({start,end,first,last})=>({start,end,first,last})),[{start:1410,end:1440,first:true,last:false},{start:0,end:60,first:false,last:true}]);
});

test('whole-day events keep midnight boundaries and a minimum of one day when resized', () => {
  const event = {date:'2026-11-24', time:'00:00', endDate:'2026-11-26', endTime:'00:00', allDay:true};
  const resized = {...event, ...adjustEventRange(event,'end',-4320)};
  assert.ok(validEventDates(resized));
  assert.equal(resized.endDate,'2026-11-25');
  assert.equal(resized.endTime,'00:00');
  assert.equal(validEventDates({...event,endTime:'00:15'}),false);
});
test('calendar timezone conversion uses business time and handles skipped and repeated hours', () => {
  assert.equal(calendarInstant('2026-11-24','10:00','America/Santiago'), Date.parse('2026-11-24T13:00:00Z'));
  assert.equal(calendarInstant('2026-03-08','02:30','America/New_York'), undefined);
  assert.equal(calendarInstant('2026-11-01','01:30','America/New_York'), Date.parse('2026-11-01T05:30:00Z'));
});
