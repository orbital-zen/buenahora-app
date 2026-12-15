import test from 'node:test';import assert from 'node:assert/strict';
import {widgetDefinitions,defaultLayout,validPreferences,businessDay,shiftDay,validComponent} from '../src/lib/api/contracts.ts';
import {permittedTools,validToolInput,authorizedOwner,toolPolicy} from '../services/payload/src/features/assistant/policy.ts';
const owner={id:1,workspace:10,role:'owner'},member={id:2,workspace:10,role:'member',permissions:['overview','calendar']};
test('preferences validate each responsive layout, reject duplicates, unknown widgets and oversized configurations',()=>{const layout=defaultLayout(widgetDefinitions.map(w=>w.id));const prefs={version:1,tab:'today',layouts:{desktop:layout,tablet:layout,mobile:layout}};assert.equal(validPreferences(prefs),true);for(const value of [{...prefs,version:2},{...prefs,tab:'admin'},{...prefs,layouts:{...prefs.layouts,mobile:[{id:'sql',size:'medium'}]}},{...prefs,layouts:{...prefs.layouts,desktop:[layout[0],layout[0]]}}])assert.equal(validPreferences(value),false);});
test('home illustration is optional and accepts only the profile choices', () => {
  const layouts = { desktop: [], tablet: [], mobile: [] };
  for (const attentionIllustration of [undefined, 'woman', 'man', 'none']) {
    assert.ok(validPreferences({ version: 1, tab: 'today', layouts, attentionIllustration }));
  }
  assert.equal(validPreferences({ version: 1, tab: 'today', layouts, attentionIllustration: 'custom.png' }), false);
});
test('role defaults preserve reading order and every widget declares its source and supported sizes',()=>{assert.equal(defaultLayout(['appointments','upcoming'],'member')[0].id,'appointments');for(const w of widgetDefinitions){assert.ok(w.sizes.includes(w.defaultSize));assert.ok(w.source);assert.ok(w.refresh>0);assert.equal(w.version,1);}});
test('tools never escalate permissions, modules or disabled accounts',()=>{assert.ok(permittedTools(owner,['reservations']).includes('prepareAppointment'));assert.ok(!permittedTools(owner,['reservations']).includes('getTaxDocuments'));assert.ok(!permittedTools(member,['billing-cl']).includes('getTaxDocuments'));assert.ok(!permittedTools({...member,role:'viewer'},['reservations']).includes('prepareAppointment'));assert.deepEqual(permittedTools({...owner,disabled:true},['reservations','billing-cl']),[]);assert.equal(toolPolicy('prepareAppointment',owner,['reservations']).confirmation,'exact-server-snapshot');});
test('tools reject tenant, SQL, arbitrary code, invalid dates and ambiguous writes',()=>{for(const v of [{workspace:99},{sql:'select * from users'},{day:'2026-02-30'},{day:'tomorrow'},{id:-1},{serviceId:'1'}])assert.equal(validToolInput('getAppointments',v),false);assert.equal(validToolInput('prepareAppointment',{serviceId:1,startAt:'2026-12-04T12:00:00Z',customerName:'Cliente',customerEmail:'client@example.test'}),true);assert.equal(validToolInput('prepareAppointment',{serviceId:1,startAt:'2026-12-04T12:00:00',customerName:'Cliente',customerEmail:'client@example.test'}),false);assert.equal(validToolInput('prepareCancellation',{}),false);});
test('company and individual ownership are both mandatory',()=>{assert.equal(authorizedOwner(owner,10,1),true);assert.equal(authorizedOwner(owner,20,1),false);assert.equal(authorizedOwner(owner,10,2),false);assert.equal(authorizedOwner({...owner,disabled:true},10,1),false);});
test('Chilean daylight saving uses IANA timezone and calendar arithmetic',()=>{assert.equal(businessDay(new Date('2026-12-04T02:00:00Z'),'America/Santiago'),'2026-12-03');assert.equal(businessDay(new Date('2026-07-04T03:00:00Z'),'America/Santiago'),'2026-07-03');assert.equal(shiftDay('2026-12-31',1),'2027-01-01');});
test('generative registry refuses executable components and missing provenance',()=>{assert.equal(validComponent({type:'script',data:'alert(1)',source:'x'}),false);assert.equal(validComponent({type:'AppointmentList',data:{rows:[]}}),false);assert.equal(validComponent({type:'AppointmentList',data:{rows:[],timezone:'America/Santiago',total:0},source:'Reservas'}),true);});
test('packing fills rows without changing reading order, including restricted module sets',async()=>{const {packedColumns}=await import('../src/lib/api/contracts.ts');const items=[{id:'appointments',size:'medium'},{id:'upcoming',size:'expanded'},{id:'attention',size:'medium'},{id:'availability',size:'expanded'},{id:'insight',size:'expanded'}];assert.deepEqual(packedColumns(items,'desktop'),[6,6,4,8,12]);assert.deepEqual(packedColumns(items,'mobile'),[12,12,12,12,12]);assert.deepEqual(items.map(w=>w.id),['appointments','upcoming','attention','availability','insight']);});

test('financial periods follow business calendar dates',async()=>{const {periodStart}=await import('../src/lib/api/contracts.ts');assert.equal(periodStart('2026-12-03','week'),'2026-11-30');assert.equal(periodStart('2026-12-03','month'),'2026-12-01');});

test('default workspace prioritizes daily operations while invoice-only accounts keep billing first',()=>{
 const ids=widgetDefinitions.map(w=>w.id);const layout=defaultLayout(ids,'owner');
 assert.deepEqual(layout.map(w=>w.id),['appointments','upcoming','attention','availability','billing','fichas','insight']);
 assert.equal(layout[0].size,'compact');assert.deepEqual(defaultLayout(['billing','documents','insight']).map(w=>w.id),['billing','insight']);
});
