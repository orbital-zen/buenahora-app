/** Layout-only fixture. Uses a separate local Astro build, never a live account or database. */
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import test from 'node:test';
import {availableModules} from '../modules/registry.ts';
import {checkShell} from './shell-layout.mjs';

test('authenticated workspace navigation and scrolling through today’s reservations',async()=>{
  const host='127.0.0.1';
  const user = {id:1,role:'owner',name:'Alex Reyes',jobTitle:'',workspace:1};
  const reservations = Array.from({length:41}, (_, index) => ({
    id: index + 1, customerName: index === 38 ? 'María Fernanda del Carmen González Sepúlveda' : index === 39 ? 'Ana Ríos'
      : ['Camila Rojas','Matías Soto','Francisca Díaz','Javiera Torres','Nicolás Pérez'][index] || 'Paciente de prueba ' + (index + 1),
    startAt: new Date(Date.parse('2026-12-12T13:00:00Z') + index*3600000).toISOString(), serviceName: 'Sesión individual', status: index === 0 ? 'completed' : index >= 37 ? 'pending' : 'confirmed',
  }));
  const legacyOrder = [{id:'upcoming',size:'expanded'}, {id:'appointments',size:'compact'}, {id:'attention',size:'medium'}, {id:'availability',size:'medium'}];
  let billingEnabled=false,billingError=false,delaySummary=false,patientsEnabled=false,clinicalRecordsEnabled=false;
  let businessSearch="";
  let practice={revision:0,presentation:null,published:false,slug:"fixture"};
  const fixture=createServer((req,res)=>{
    const url = new URL(req.url, 'http://localhost');
    const action = url.searchParams.get('action');
    const dataSummary = {
      available: ['appointments','upcoming','attention','availability','insight',...(clinicalRecordsEnabled?['fichas']:[]),...(billingEnabled?['billing']:[])],
      today: '2026-12-12', timezone: 'America/Santiago', currency: 'CLP',
      billingToday:billingError?null:{total:60000,count:2}, documents:billingError?null:[],
      sources: {reservations:'ready',billing:billingEnabled?(billingError?'error':'ready'):'unavailable'},
      schedule: {today: reservations.slice(0,40), todayTotal: 41, upcoming: reservations.slice(1,5), upcomingTotal: 4,
        pendingToday: reservations.slice(37), daily: [{day:'2026-12-12',count:41,completed:1,pending:4}],
        availabilityPreview:{day:'2026-12-12',serviceId:7,serviceName:'Sesión individual',professionalId:9,locationId:11,durationMinutes:45,
          slots:Array.from({length:16},(_,i)=>{const minute=660+i*15;const time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');return{start:`2026-12-12T${time}:00-03:00`,time};})}},
    };
    if(url.pathname==='/api/platform-admin'){
      res.setHeader('Content-Type','application/json');
      if(req.method==='POST'){
        let text='';req.on('data',chunk=>text+=chunk);req.on('end',()=>{
          const body=JSON.parse(text);
          assert.equal(body.action,'module');assert.equal(body.workspace,1);assert.equal(body.moduleId,'clinical-records');
          assert.equal(typeof body.enabled,'boolean');clinicalRecordsEnabled=body.enabled;
          res.end(JSON.stringify({ok:true}));
        });return;
      }
      businessSearch=url.searchParams.get('q')||'';
      const business={id:1,name:'Negocio de prueba',plan:'starter',billingStatus:'trial',createdAt:'2026-12-01',userCount:1};
      const match=!businessSearch||['Negocio de prueba','Alex Reyes','owner@example.test'].some(value=>value.toLowerCase().includes(businessSearch.toLowerCase()));
      return res.end(JSON.stringify({workspaces:{docs:match?[business]:[],totalDocs:match?1:0,page:1,totalPages:1},selected:match?business:null,owners:[{...user,email:'owner@example.test'}],users:{docs:[],totalDocs:0,page:1,totalPages:1},modules:availableModules.map(module=>({...module,enabled:module.id==='clinical-records'?clinicalRecordsEnabled:module.id==='patients'?patientsEnabled:module.id==='billing-cl'?billingEnabled:true}))}));
    }
    if (url.pathname === '/api/practice-profile' && req.method === 'POST') {
      let text='';
      req.on('data',chunk=>text+=chunk);
      req.on('end',()=>{
        practice={...practice,...JSON.parse(text),revision:practice.revision+1};
        res.end(JSON.stringify({revision:practice.revision}));
      });
      return;
    }
    const data={
      '/api/practice-profile':practice,
      '/api/users/me':{user},
      '/api/users/login':{user,token:'layout-fixture'},
      '/api/orbita-module-access':{modules:['reservations',...(billingEnabled?['billing-cl']:[]),...(patientsEnabled?['patients']:[]),...(clinicalRecordsEnabled?['clinical-records']:[])]},
    };
    res.setHeader('Content-Type','application/json');
    if (url.pathname === '/api/native-workspace' && action === 'preferences') {
      return res.end(JSON.stringify({revision:1,value:{version:1,tab:'today',
        layouts:{desktop:legacyOrder,tablet:legacyOrder,mobile:legacyOrder}}}));
    }
    if (url.pathname === '/api/native-workspace' && action === 'summary') {
      if(delaySummary){setTimeout(()=>res.end(JSON.stringify(dataSummary)),300);return;}
      return res.end(JSON.stringify(dataSummary));
    }
    if (url.pathname === '/api/orbita-reservations' && url.searchParams.has('day') && action !== 'today-bookings') {
      const day=url.searchParams.get('day');
      const rows=reservations.filter(r=>new Date(r.startAt).toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})===day);
      return res.end(JSON.stringify({bookings:rows.map(r=>({id:r.id,start_at:r.startAt,customer_name:r.customerName,status:r.status,details:{serviceName:r.serviceName}})),total:rows.length}));
    }
    if (url.pathname === '/api/orbita-reservations' && action === 'today-bookings') {
      const authorized = req.headers.authorization === 'JWT layout-fixture';
      const validCursor = url.searchParams.get('after') === '40' && url.searchParams.get('day') === '2026-12-12';
      res.statusCode = authorized && validCursor ? 200 : 400;
      return res.end(JSON.stringify({today: reservations.slice(40),hasMore:false}));
    }
    res.end(JSON.stringify(data[req.url]??{docs:[]}));
  });
  fixture.listen(0,host);
  await once(fixture,'listening');
  const server=spawn(process.execPath,['dist/server/entry.mjs'],{env:{HOST:host,PORT:'4387',ORBITA_PUBLIC_ORIGIN:'http://127.0.0.1:4387',PAYLOAD_URL:'http://'+host+':'+fixture.address().port,SAAS_ADMIN_USER_IDS:'1'},stdio:'inherit'});
  let browser;
  try {
    const base='http://'+host+':4387';
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
    const page=await browser.newPage({locale:'es-CL'});
    for(let i=0;i<60;i++){
      assert.equal(server.exitCode,null);
      if(await fetch(base+'/acceso').catch(()=>null))break;
      await new Promise(r=>setTimeout(r,100));
    }
    await page.clock.setFixedTime(new Date('2026-12-12T13:30:00Z'));
    await page.goto(base + '/acceso');
    await page.getByLabel('Correo electrónico').fill('agenda@example.test');
    await page.getByLabel('Contraseña', {exact:true}).fill('local-layout-fixture');
    await page.getByRole('button', {name:'Mostrar contraseña'}).click();
    assert.equal(await page.locator('#auth-password').getAttribute('type'), 'text');
    await page.getByRole('button', {name:'Ocultar contraseña'}).click();
    assert.equal(await page.locator('#auth-password').getAttribute('type'), 'password');
    await Promise.all([
      page.waitForURL(url=>url.pathname==='/administracion', {timeout:6000}),
      page.getByRole('button', {name:'Entrar a mi espacio'}).click(),
    ]);
    await page.goto(base+'/app');
    assert.equal(page.url(), base + '/app');
    assert.equal(await page.locator('body').getAttribute('data-authenticated'), 'true');
    assert.equal(await page.locator('.home-agenda-link').count(),0);
    assert.equal(await page.locator('#customize').textContent().then(text=>text.trim()),'Ordenar');
    const today = page.getByRole('region', {name:'Lista de reservas de hoy'});
    await today.waitFor();
    assert.equal(await page.locator('[data-widget="billing"], .fichas-preview').count(),0);
    const availabilityRequests=[];
    let failAvailability=true;
    await page.route('**/api/workspace/native',async route=>{
      const request=route.request();
      const body=request.method()==='POST'?request.postDataJSON():null;
      if(body?.action==='tool'&&body.name==='getAppointmentDetails'){
        const booking=reservations.find(row=>row.id===body.input.id);
        return route.fulfill({json:{type:'AppointmentCard',source:'Reservas',data:{...booking,professionalName:'Alex Reyes'}}});
      }
      if(body?.action!=='tool'||body.name!=='getAvailability')return route.continue();
      availabilityRequests.push(body.input);
      if(failAvailability){failAvailability=false;await new Promise(resolve=>setTimeout(resolve,250));return route.fulfill({status:503,json:{error:'Fallo de prueba'}});}
      const day=body.input.day;
      return route.fulfill({json:{type:'AvailabilityPicker',period:day,data:{day,serviceId:7,
        slots:day==='2026-12-14'?[]:Array.from({length:5},(_,i)=>({start:`${day}T${String(14+i).padStart(2,'0')}:00:00Z`,time:`${11+i}:00`}))}}});
    });
    assert.equal(await page.locator('#availability-times .slot:visible').count(),6);
    await page.locator('#pending-people .appointment-card:visible').first().click();
    const bookingDetail=page.locator('#detail-dialog[open] [data-component="AppointmentCard"]');
    await bookingDetail.waitFor();
    assert.deepEqual(await bookingDetail.evaluate(card=>{
      const cardStyle=getComputedStyle(card);
      const reschedule=getComputedStyle(card.querySelector('[data-reschedule]'));
      const cancel=getComputedStyle(card.querySelector('[data-cancel]'));
      return [cardStyle.padding,cardStyle.borderRadius,reschedule.backgroundColor,reschedule.color,cancel.backgroundColor,cancel.borderTopWidth,cancel.borderTopColor];
    }),['0px','0px','rgb(37, 37, 39)','rgb(255, 255, 255)','rgb(255, 255, 255)','1px','rgb(215, 211, 223)']);
    const originalViewport=page.viewportSize();
    for (const [width,columns] of [[685,2],[320,1]]) {
      await page.setViewportSize({width,height:919});
      assert.equal(await bookingDetail.locator('.detail-grid').evaluate(grid=>
        getComputedStyle(grid).gridTemplateColumns.split(' ').length
      ),columns);
    }
    await page.setViewportSize(originalViewport);
    await page.getByRole('button',{name:'Cerrar detalle',exact:true}).click();
    const homeStarts=await page.locator('#availability-times .slot').evaluateAll(buttons=>buttons.map(button=>Date.parse(button.dataset.slot)));
    assert.ok(homeStarts.slice(1).every((start,index)=>start-homeStarts[index]===45*60000));
    const previousAvailability=page.getByRole('button',{name:'Día anterior de disponibilidad',exact:true});
    const nextAvailability=page.getByRole('button',{name:'Día siguiente de disponibilidad',exact:true});
    assert.ok(await previousAvailability.isDisabled());
    const stableAvailability=await page.locator('#availability-times').elementHandle();
    await nextAvailability.click();
    assert.equal(await page.locator('#availability-times .slot:visible').count(),6);
    assert.ok(await stableAvailability.evaluate(el=>el.isConnected&&el.getAttribute('aria-busy')==='true'));
    await page.getByText('No pudimos consultar este día.',{exact:true}).waitFor();
    await page.locator('#availability-times').getByRole('button',{name:'Reintentar'}).click();
    await page.locator('#availability-times[aria-busy="false"] .slot').first().waitFor();
    assert.equal(await page.locator('#availability-times .slot:visible').count(),5);
    assert.ok((await page.locator('#availability-times .slot').first().getAttribute('data-slot')).startsWith('2026-12-13'));
    await nextAvailability.click();
    await page.getByText('No hay horarios disponibles para el 14 de diciembre.',{exact:true}).waitFor();
    assert.equal(await page.locator('#availability-times .slot').count(),0);
    await previousAvailability.click();
    await page.locator('#availability-times[aria-busy="false"] .slot').first().waitFor();
    assert.ok(availabilityRequests.every(input=>input.serviceId===7&&input.professionalId===9&&input.locationId===11));
    await page.unroute('**/api/workspace/native');
    await page.locator('.schedule-tabs').getByRole('tab',{name:'Próximas',exact:true}).click();
    await page.waitForSelector('.day-agenda[aria-busy="false"]');
    const initialDay=await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day');
    assert.equal(initialDay,'2026-12-13');
    assert.equal(await page.locator('.day-strip [data-agenda-day]').first().getAttribute('data-agenda-day'),'2026-12-13');
    assert.equal(await page.getByRole('button',{name:'Día anterior',exact:true}).isDisabled(),true);

    assert.ok(await page.locator('.day-appointments .day-time').count()>0);
    const hours=page.locator('.upcoming-list');
    await hours.hover();
    await page.mouse.wheel(0,300);
    await page.waitForFunction(()=>document.querySelector('.upcoming-list').scrollTop>0);
    assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),initialDay);

    await page.getByRole('button',{name:'Día siguiente',exact:true}).click();
    await page.waitForSelector('.day-agenda[aria-busy="false"]');
    assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'), new Date(Date.parse(initialDay+'T12:00:00Z')+86400000).toISOString().slice(0,10));
    assert.notEqual(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),initialDay);
    await page.getByRole('button',{name:'Día anterior',exact:true}).click();
    await page.waitForSelector('.day-agenda[aria-busy="false"]');
    assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),initialDay);
    assert.ok(await page.locator('.day-appointments .day-time').count()>0);
    await page.locator('.schedule-tabs').getByRole('tab',{name:'Hoy',exact:true}).click();
    assert.equal(await page.locator('#bento-grid [data-widget]').first().getAttribute('data-widget'), 'appointments');
    assert.equal(await page.locator('.today-progress figcaption').textContent(), '1 de 41 completadas');
    await page.locator('#pane-today .today-progress').waitFor();
    assert.equal(await page.locator('.hero-widget').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(254, 241, 184)');
    if (process.env.UX_CAPTURE) {
      for(const width of [1280,390,320]) {
        await page.setViewportSize({width,height:width===1280?980:900});
        await today.waitFor();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        assert.equal(await page.locator('.workspace-header').count(),1);
        await page.screenshot({path:'/tmp/home-'+width+'.png',fullPage:true,animations:'disabled'});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      }
      await page.setViewportSize({width:1280,height:920});
    }
    const attention = page.getByRole('region',{name:'Reservas pendientes de hoy'});
    await attention.getByText('Paciente de prueba 38').waitFor();
    for(const width of [1302,945,880,879,629,598,595,575,568,567,390,320]){
      await page.setViewportSize({width,height:1080});
      const orderButtonRightGap=await page.locator('#customize').evaluate(button=>
        button.closest('.today-heading').getBoundingClientRect().right-button.getBoundingClientRect().right
      );
      assert.ok(Math.abs(orderButtonRightGap)<1, `Order button right alignment at ${width}px`);
      const twoColumns=width>=568&&width<880;
      const desktopLayout=width>1100||twoColumns;
      await page.waitForFunction(()=>document.querySelectorAll('#pending-people .appointment-card:not([hidden])').length===4);
      await page.waitForFunction(paired=>document.querySelector('#pending-people .attention-people')?.classList.contains('pending-two-columns')===paired,twoColumns);
      await page.waitForFunction(desktop=>document.querySelector('#pending-people [data-booking="39"]')
        ?.classList.contains('pending-status-above')===desktop,width>1100);
      assert.ok(await attention.locator('.appointment-card').evaluateAll((cards,paired)=>{
        const [first,second,third]=cards.map(card=>card.getBoundingClientRect());
        return paired
          ? Math.abs(first.top-second.top)<1 && first.right<second.left && third.top>first.bottom
          : first.bottom<second.top;
      },twoColumns), `Pending card columns at ${width}px`);
      assert.ok(await attention.locator('[data-booking="39"], [data-booking="40"]').evaluateAll((cards,{desktopLayout,twoColumns})=>cards.every(card=>{
        const name=card.querySelector('.appointment-name');
        const avatar=card.querySelector('.appointment-avatar').getBoundingClientRect();
        const badge=card.querySelector('.status-label').getBoundingClientRect();
        const hours=card.querySelector('.appointment-meta').getBoundingClientRect();
        const title=name.getBoundingClientRect();
        const textCenter=(title.top+(twoColumns?hours.bottom:title.bottom))/2;
        const statusFits=desktopLayout
          ? card.classList.contains('pending-status-above')
            ? badge.bottom<Math.min(title.top,avatar.top)
            : badge.left>=title.right && Math.abs((badge.top+badge.bottom)/2-textCenter)<1
          : badge.top>=Math.max(hours.bottom,avatar.bottom) && Math.abs(badge.left-avatar.left)<1;
        const avatarAligned=!twoColumns||Math.abs((avatar.top+avatar.bottom)/2-textCenter)<1;
        const timeGap=hours.top-title.bottom;
        return statusFits && avatarAligned && title.left>avatar.right && timeGap>=0
          && (!twoColumns||timeGap<=2) && name.scrollWidth<=name.clientWidth;
      }),{desktopLayout,twoColumns}), `Pending card alignment at ${width}px`);
    }
    await page.setViewportSize({width:1054,height:919});
    await page.waitForFunction(()=>document.querySelectorAll('#pending-people .appointment-card:not([hidden])').length===4);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const compactHeight=await attention.evaluate(region=>{
      const widget=region.closest('.widget');
      const list=region.querySelector('.attention-people');
      const cards=[...list.querySelectorAll('.appointment-card')];
      const grid=document.querySelector('#bento-grid');
      const top=Math.min(widget.getBoundingClientRect().top,grid.getBoundingClientRect().top)
        +window.scrollY+list.getBoundingClientRect().top-widget.getBoundingClientRect().top;
      return Math.ceil(top+parseFloat(getComputedStyle(widget).paddingBottom)
        +cards[0].offsetHeight+cards[1].offsetHeight+2*parseFloat(getComputedStyle(list).rowGap)+42);
    });
    await page.setViewportSize({width:1054,height:compactHeight});
    await page.waitForFunction(()=>document.querySelectorAll('#pending-people .appointment-card:not([hidden])').length===2);
    const sharedStyles=await page.locator('#bento-grid').evaluate(grid=>{
      const pending=grid.querySelector('.attention-people:not([hidden]) .appointment-card');
      const today=grid.querySelector('.today-people .day-appointment-content');
      const padding=el=>['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(key=>getComputedStyle(el)[key]);
      const pills=[...grid.querySelectorAll('.today-people .status-label, .upcoming-list .status-label')];
      return {pending:padding(pending),today:padding(today),widths:pills.filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect().width)};
    });
    assert.deepEqual([sharedStyles.pending[1],sharedStyles.pending[3]],[sharedStyles.today[1],sharedStyles.today[3]]);
    assert.ok(parseFloat(sharedStyles.today[0])<parseFloat(sharedStyles.pending[0]));
    assert.ok(sharedStyles.widths.length>3);
    assert.ok(sharedStyles.widths.every(width=>width===104));

    assert.ok(await attention.locator('.appointment-card:visible').evaluateAll(cards =>
      cards.every(card => {
        const badge = card.querySelector('.status-label');
        const bounds = card.getBoundingClientRect();
        const status = badge.getBoundingClientRect();
        const title = card.querySelector('.appointment-name');
        const avatar = card.querySelector('.appointment-avatar').getBoundingClientRect();
        const hours = card.querySelector('.appointment-meta').getBoundingClientRect();
        return bounds.right <= card.closest('.widget').getBoundingClientRect().right
          && status.top >= hours.bottom && status.right < bounds.right
          && title.scrollWidth<=title.clientWidth
          && Math.abs(status.left-avatar.left)<1;
      })));
    const pendingPager=page.locator('.pending-browser > .widget-pager');
    const pendingCount=pendingPager.locator('.pending-page-count');
    assert.equal(await pendingCount.textContent(),'2 de 4 personas');
    await page.evaluate(()=>{
      window.pendingTransitions=[];
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){
        if(this.matches('.attention-people'))window.pendingTransitions.push(options.duration);
        return animate.call(this,frames,options);
      };
    });
    await page.getByRole('button',{name:'Pendientes siguientes'}).click();
    await attention.getByText('Paciente de prueba 41').waitFor({state:'visible'});
    assert.equal(await attention.locator('.appointment-card:visible').count(), 2);
    assert.equal(await page.getByRole('button',{name:'Pendientes siguientes'}).getAttribute('aria-disabled'),'true');
    assert.equal(await pendingCount.textContent(),'4 de 4 personas');
    assert.deepEqual(await page.evaluate(()=>window.pendingTransitions),[280]);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.getByRole('button',{name:'Pendientes anteriores'}).click();
    assert.deepEqual(await page.evaluate(()=>window.pendingTransitions),[280]);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await attention.locator('.appointment-card:visible').count(), 2);
    assert.equal(await pendingCount.textContent(),'2 de 4 personas');
    assert.ok(await pendingPager.evaluate(pager=>{
      const widget=pager.closest('[data-widget="attention"]');
      const cards=widget.querySelector('.attention-people:not([hidden])').getBoundingClientRect();
      const controls=pager.getBoundingClientRect();
      const count=pager.querySelector('.pending-page-count').getBoundingClientRect();
      const arrows=pager.querySelector('.pending-page-arrows').getBoundingClientRect();
      const footer=widget.getBoundingClientRect().bottom-parseFloat(getComputedStyle(widget).paddingBottom);
      return Math.abs(cards.left-count.left)<1 && Math.abs(cards.right-arrows.right)<1
        && Math.abs(count.top+count.height/2-arrows.top-arrows.height/2)<1
        && Math.abs(footer-controls.bottom)<1 && controls.top>=cards.bottom+7;
    }));
    await page.setViewportSize({width:1054,height:919});
    assert.equal(await page.locator('.hero-widget .upcoming-nav span').count(), 0);
    assert.equal(await page.locator('#schedule-today .schedule-preview-actions .upcoming-nav').count(), 1);
    await page.getByRole('button',{name:'Reservas siguientes de hoy'}).click();
    await page.waitForFunction(()=>document.querySelector('[data-booking-list="today"]')?.scrollTop > 0, null, {timeout:4000});
    await today.press('End');
    await today.getByText('Paciente de prueba 41', {exact:true}).waitFor();
    assert.equal(await today.locator('.appointment-card').count(), 41);
    await today.press('End');
    await today.locator('.appointment-card').last().scrollIntoViewIfNeeded();
    assert.ok(await today.evaluate(el => el.scrollTop > 0));
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    let preparedCount=0,confirmedCount=0,discardedCount=0;
    await page.route('**/api/workspace/native',async route=>{
      const request=route.request();
      const body=request.method()==='POST'?request.postDataJSON():null;
      if(body?.action==='new-conversation')return route.fulfill({json:{id:'10000000-0000-4000-8000-000000000001'}});
      if(body?.action==='tool'&&body.name==='prepareAppointment'){
        if(body.input.customerEmail==='sin-cupo@example.test')return route.fulfill({status:409,json:{error:'Ese horario ya no está disponible. Consulta otros horarios.'}});
        preparedCount++;
        assert.equal(body.conversation,'10000000-0000-4000-8000-000000000001');
        return route.fulfill({json:{type:'ConfirmationCard',source:'Revisión simulada',data:{id:`20000000-0000-4000-8000-${String(preparedCount).padStart(12,'0')}`,tool:'prepareAppointment',parameters:{...body.input},preview:{service:'Sesión individual',professional:'Alex Reyes',customer:body.input.customerName,startAt:body.input.startAt,timezone:'America/Santiago',amount:30000,currency:'CLP'}}}});
      }
      if(body?.action==='dismiss'){discardedCount++;return route.fulfill({json:{ok:true}});}
      if(body?.action==='confirm'){
        confirmedCount++;
        await new Promise(resolve=>setTimeout(resolve,100));
        if(confirmedCount===1)return route.fulfill({status:409,json:{error:'El horario dejó de estar disponible. Vuelve a revisar la reserva.'}});
        return route.fulfill({json:{type:'ActionResult',source:'Reservas simuladas',data:{ok:true,booking:{id:999,customerName:'Persona de prueba'},message:'Reserva creada'}}});
      }
      if(body?.action==='tool'&&body.name==='getProfessionals')return route.fulfill({json:{data:[]}});
      if(body?.action==='tool'&&body.name==='getServices')return route.fulfill({json:{data:[{id:7,name:'Sesión individual'},{id:8,name:'Evaluación'}]}});
      if(body?.action==='tool'&&body.name==='getAvailability')return route.fulfill({json:{type:'AvailabilityPicker',source:'Disponibilidad',period:body.input.day,data:{serviceId:body.input.serviceId,timezone:'America/Santiago',durationMinutes:body.input.serviceId===8?60:45,slots:Array.from({length:25},(_,index)=>{const minute=540+index*15;const time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');return{start:body.input.day+'T'+time+':00-03:00',time};})}}});

      if(body?.action==='tool'&&body.name==='getAppointments'){
        const rows=reservations.filter(row=>body.input.period==='week'||new Date(row.startAt).toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})===body.input.day).map(row=>({...row,endAt:new Date(Date.parse(row.startAt)+3600000).toISOString()}));
        return route.fulfill({json:{type:'AppointmentList',source:'Reservas',data:{rows,total:rows.length,timezone:'America/Santiago'}}});
      }
      return route.continue();
    });
    await page.goto(base+'/app/agendamiento?fecha=2026-12-14');
    await page.waitForURL('**/agendamiento?fecha=2026-12-14');
    assert.equal(await page.locator('#agenda-date-picker').inputValue(),'2026-12-14');
    const agendaPanel=page.locator('.agenda-day-card');
    assert.equal(await agendaPanel.locator('.agenda-calendar-surface,#agenda-list,.agenda-panel-footer').count(),3);
    assert.equal(await agendaPanel.locator('#agenda-date-title').textContent(),'14 dic 26');
    await page.locator('#agenda-date-picker').fill('2026-12-12');
    await page.locator('#agenda-date-picker').dispatchEvent('change');
    await page.locator('.agenda-person-content').first().waitFor();
    for(const width of [1100,390,320]){
      await page.setViewportSize({width,height:919});
      assert.ok(await page.locator('.agenda-person-content').evaluateAll(cards=>cards.every(card=>{
        const box=card.getBoundingClientRect();
        const pill=card.querySelector('.status-label').getBoundingClientRect();
        const avatar=card.querySelector('.person-avatar').getBoundingClientRect();
        const copy=card.querySelector('.agenda-person-copy').getBoundingClientRect();
        return avatar.width===32&&copy.width>60&&pill.bottom<=box.bottom+1&&pill.right<=box.right+1&&box.right<=innerWidth;
      })));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.UX_CAPTURE)await page.screenshot({path:`/tmp/agenda-panel-reservas-${width}.png`,fullPage:true});
    }
    await page.goto(base+'/app/agendamiento?fecha=2026-12-12&vista=semana');
    await page.locator('.agenda-person-content').first().waitFor();
    assert.equal(new URL(page.url()).searchParams.has('vista'),false);
    assert.equal(await page.locator('[data-agenda-view],.agenda-week-board').count(),0);
    assert.equal(await page.locator('#pane-agenda a[href="/app/agendamiento/gestion"]').count(),0);
    assert.equal(await page.locator('#agenda-list-title').textContent(),'Reservas del día');
    const selectedDay='2026-12-13';
    await page.locator(`#agenda-week [data-agenda-day="${selectedDay}"]`).click();
    await page.locator('.agenda-person-content').first().waitFor();
    assert.equal(await page.locator('#agenda-date-picker').inputValue(),selectedDay);
    const expectedDay=reservations.filter(row=>new Date(row.startAt).toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})===selectedDay);
    assert.deepEqual(await page.locator('.agenda-person-content').evaluateAll(cards=>cards.map(card=>Number(card.dataset.booking))),expectedDay.map(row=>row.id));
    await page.locator('#agenda-week [aria-pressed="true"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>document.querySelector('#agenda-date-picker').value==='2026-12-14');
    await page.waitForFunction(()=>document.activeElement?.matches('#agenda-week [aria-pressed="true"]'));
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(()=>document.querySelector('#agenda-date-picker').value==='2026-12-13');
    await page.locator('#agenda-search').fill('Matías');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#agenda-date-picker').inputValue(),'2026-12-13');
    await page.locator('#agenda-search').fill('');
    await page.locator('#agenda-week').scrollIntoViewIfNeeded();
    const weekBox=await page.locator('#agenda-week').boundingBox();
    const agendaTouch=await page.context().newCDPSession(page);
    const touchY=weekBox.y+weekBox.height/2;
    await agendaTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:weekBox.x+weekBox.width-16,y:touchY}]});
    for(let part=1;part<=8;part++)await agendaTouch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:weekBox.x+weekBox.width-16-(weekBox.width-32)*part/8,y:touchY}]});
    await agendaTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await agendaTouch.detach();
    await page.waitForFunction(()=>document.querySelector('#agenda-date-picker').value==='2026-12-14');
    await page.waitForTimeout(400);

    await page.evaluate(()=>{
      window.openingFrames=[];
      const observe=()=>{
        const dialog=document.querySelector('#detail-dialog');
        if(dialog.open&&getComputedStyle(dialog).visibility!=='hidden')window.openingFrames.push({height:dialog.getBoundingClientRect().height,ready:dialog.hasAttribute('data-wizard-sized'),loading:dialog.textContent.includes('Consultando horarios')||dialog.textContent.includes('Cargando servicios')});
        window.openingFrame=requestAnimationFrame(observe);
      };observe();
    });
    await page.locator('.agenda-panel-footer [data-action="booking-form"]').click();
    await page.locator('#detail-dialog').waitFor({state:'visible'});
    await page.waitForFunction(()=>window.openingFrames.length>2);
    const opening=await page.evaluate(()=>{cancelAnimationFrame(window.openingFrame);return window.openingFrames;});
    assert.ok(opening.every(frame=>frame.ready&&!frame.loading));
    assert.ok(Math.max(...opening.map(frame=>frame.height))-Math.min(...opening.map(frame=>frame.height))<1,'Initial visible modal frames keep their measured height');
    const availabilityForm=page.locator('#availability-form');
    const homeAvailability=await page.locator('[data-widget="availability"]').innerHTML();
    assert.equal(await availabilityForm.locator('select').inputValue(),'7');
    assert.equal(await availabilityForm.locator('.availability-date-range').count(),0);
    assert.equal(await availabilityForm.locator('[name="day"]').getAttribute('type'),'hidden');
    assert.equal(await availabilityForm.locator('button[type="submit"]').count(),0);
    await availabilityForm.locator('#availability-result .slot').first().waitFor();
    await availabilityForm.locator('select').selectOption('8');
    await page.waitForFunction(()=>document.querySelectorAll('#availability-result .slot').length===7&&document.querySelector('#availability-result .slot').dataset.service==='8');
    await availabilityForm.locator('select').selectOption('7');
    await page.waitForFunction(()=>document.querySelectorAll('#availability-result .slot').length===9&&document.querySelector('#availability-result .slot').dataset.service==='7');
    for(const width of [1017,390,320]){
      await page.setViewportSize({width,height:919});
      const dates=availabilityForm.locator('[data-availability-day]');
      await page.waitForTimeout(120);
      assert.ok(await page.locator('#detail-dialog').evaluate(dialog=>dialog.getBoundingClientRect().width<=760));
      if(width===1017)assert.equal(await dates.count(),5);
      assert.ok(await page.locator('#detail-dialog [data-close-dialog]').evaluate(button=>{
        const circle=button.getBoundingClientRect(),glyph=button.querySelector('svg').getBoundingClientRect();
        return Math.abs(circle.x+circle.width/2-glyph.x-glyph.width/2)<1&&Math.abs(circle.y+circle.height/2-glyph.y-glyph.height/2)<1;
      }));
      assert.ok(await availabilityForm.locator('select').evaluate(select=>parseFloat(getComputedStyle(select).paddingRight)>=48));
      assert.ok(await page.locator('.booking-wizard-body').evaluate(el=>{
        const style=getComputedStyle(el);return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.paddingTop==='0px'&&style.paddingRight==='0px';
      }));
      assert.ok(await page.locator('#detail-dialog [data-close-dialog]').evaluate(el=>{const rect=el.getBoundingClientRect();return rect.left>=0&&rect.right<=innerWidth&&rect.top>=0;}));
      assert.ok(await page.locator('.booking-wizard-steps').evaluate(list=>{
        const buttons=[...list.querySelectorAll('button')];return buttons.every(button=>Math.abs(button.getBoundingClientRect()[innerWidth>680?'x':'y']-buttons[0].getBoundingClientRect()[innerWidth>680?'x':'y'])<1);
      }));
      assert.ok(await availabilityForm.locator('.availability-date-browser').evaluate(browser=>{
        const strip=browser.querySelector('.availability-date-strip').getBoundingClientRect();
        const buttons=[...browser.querySelectorAll('.availability-date-navigation button')].map(button=>button.getBoundingClientRect());
        return buttons.every(button=>Math.abs(button.width-button.height)<1&&button.right<=strip.right+1&&button.top>strip.bottom)&&Math.abs(buttons[1].top-buttons[0].top)<1&&buttons[1].left>buttons[0].right;
      }));
      const count=await dates.count();
      const first=await dates.first().getAttribute('data-availability-day');
      await dates.first().focus();
      await page.keyboard.press('End');
      assert.equal(await dates.last().getAttribute('aria-pressed'),'true');
      await page.keyboard.press('ArrowRight');
      const keyboardNext=await dates.first().getAttribute('data-availability-day');
      assert.equal((Date.parse(keyboardNext)-Date.parse(first))/86400000,count);
      assert.ok(await dates.first().evaluate(button=>document.activeElement===button));
      await page.keyboard.press('ArrowLeft');
      assert.equal(await dates.first().getAttribute('data-availability-day'),first);
      assert.ok(await dates.last().evaluate(button=>document.activeElement===button));
      await page.keyboard.press('Home');
      assert.equal(await availabilityForm.locator('[name="day"]').inputValue(),first);
      await availabilityForm.getByRole('button',{name:'Fechas siguientes',exact:true}).click();
      const next=await dates.first().getAttribute('data-availability-day');
      assert.equal((Date.parse(next)-Date.parse(first))/86400000,count);
      await availabilityForm.getByRole('button',{name:'Fechas anteriores',exact:true}).click();
      assert.equal(await dates.first().getAttribute('data-availability-day'),first);
      const box=await availabilityForm.locator('.availability-date-strip').boundingBox();
      if(width===390){
        const touch=await page.context().newCDPSession(page);
        const y=box.y+box.height/2;
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width-56,y}]});
        for(let step=1;step<=8;step++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width-56-(box.width-68)*step/8,y}]});
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await touch.detach();
      }else{
        await page.mouse.move(box.x+box.width-56,box.y+box.height/2);
        await page.mouse.down();await page.mouse.move(box.x+12,box.y+box.height/2,{steps:8});await page.mouse.up();
      }
      await page.waitForTimeout(450);
      assert.equal(await dates.first().getAttribute('data-availability-day'),next);
      await dates.nth(1).click();
      const selected=await dates.nth(1).getAttribute('data-availability-day');
      assert.equal(await availabilityForm.locator('[name="day"]').inputValue(),selected);
      const slots=availabilityForm.locator('#availability-result .slot');await slots.first().waitFor();
      await page.waitForFunction(day=>document.querySelector('#availability-result .slot')?.dataset.slot.startsWith(day),selected);
      assert.equal(await slots.count(),9);
      const offered=await slots.evaluateAll(buttons=>buttons.map(button=>Date.parse(button.dataset.slot)));
      assert.ok(offered.slice(1).every((start,index)=>start-offered[index]===45*60000));
      assert.equal(await slots.first().locator('.slot-date').count(),1);
      assert.equal(await slots.first().locator('.slot-hour').textContent(),'09:00');
      assert.equal(await slots.first().getAttribute('type'),'button');
      assert.ok(await availabilityForm.locator('.availability-modal-slots').evaluate(el=>{
        const buttons=[...el.querySelectorAll('button')];
        const columns=getComputedStyle(el).gridTemplateColumns.split(' ').length;
        return buttons[0].offsetTop===buttons[columns-1].offsetTop&&buttons[columns].offsetTop>buttons[0].offsetTop;
      }));
      assert.equal(await availabilityForm.locator('.availability-modal-slots').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width===1017?5:width===390?3:2);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.UX_CAPTURE)await page.locator('#detail-dialog').screenshot({path:`/tmp/availability-modal-${width}.png`});
      await dates.nth(2).click();
      const changedDay=await dates.nth(2).getAttribute('data-availability-day');
      await page.waitForFunction(day=>document.querySelector('#availability-result .slot')?.dataset.slot.startsWith(day),changedDay);
      assert.equal(await page.locator('[data-widget="availability"]').innerHTML(),homeAvailability,'Modal dates and services do not change home availability');
    }
    const modalHeights=[];
    const assertAdaptiveModal=async()=>{
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.waitForFunction(()=>{
        const dialog=document.querySelector('#detail-dialog');
        return Math.abs(dialog.getBoundingClientRect().height-parseFloat(dialog.style.height))<1;
      });
      const box=await page.locator('#detail-dialog').boundingBox();
      assert.ok(box.height<=919-80+1);
      assert.ok(box.y>=20);
      modalHeights.push(box.height);
    };
    await page.evaluate(()=>{
      window.wizardMotion=[];window.wizardResizes=[];
      document.querySelector('#detail-dialog').addEventListener('transitionrun',event=>{if(event.propertyName==='height')window.wizardResizes.push('height');});
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){if(this.matches('.booking-wizard-stage,.booking-wizard-schedule'))window.wizardMotion.push(options.duration);return animate.call(this,frames,options);};
    });
    await page.locator('#availability-result .slot').first().click();
    await page.locator('#booking-form').waitFor();
    assert.ok(await page.locator('.booking-wizard-body').evaluate(el=>getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(el).paddingTop==='0px'));
    await assertAdaptiveModal();
    assert.ok((await page.evaluate(()=>window.wizardMotion)).includes(300));
    assert.equal(confirmedCount,0);
    const wizardURL=page.url();
    await page.locator('#booking-form [name="customerName"]').fill('Persona de prueba');
    await page.locator('#booking-form [name="customerEmail"]').fill('sin-cupo@example.test');
    await page.locator('[form="booking-form"][type="submit"]').click();
    await page.getByText('Ese horario ya no está disponible. Consulta otros horarios.',{exact:true}).waitFor();
    assert.equal(confirmedCount,0);
    assert.equal(await page.locator('#booking-form [name="customerName"]').inputValue(),'Persona de prueba');
    await page.locator('#booking-form [name="customerEmail"]').fill('persona@example.test');
    for(const width of [1017,390,320]){
      await page.setViewportSize({width,height:919});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.UX_CAPTURE)await page.locator('#detail-dialog').screenshot({path:`/tmp/booking-wizard-data-${width}.png`});
    }
    await page.locator('[form="booking-form"][type="submit"]').click();
    await page.locator('[data-wizard-confirm]').waitFor();
    assert.ok(await page.locator('.booking-wizard-body').evaluate(el=>getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)'&&parseFloat(getComputedStyle(el).paddingTop)>0));
    assert.ok(await page.locator('.booking-wizard-footer').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.booking-wizard-body').getBoundingClientRect().bottom));
    assert.equal(await page.locator('.booking-wizard-review dt').filter({hasText:/^Nombre$/}).count(),1);
    assert.equal(await page.locator('.profession-pill').textContent(),'Psicólogo(a)');
    assert.ok(await page.locator('.booking-wizard-review dt').evaluateAll(items=>items.every(el=>Number(getComputedStyle(el).fontWeight)>=600)));
    await assertAdaptiveModal();
    assert.equal(confirmedCount,0);
    assert.equal(page.url(),wizardURL);
    assert.ok(await page.locator('#detail-dialog').evaluate(dialog=>dialog.open));
    for(const width of [1017,390,320]){
      await page.setViewportSize({width,height:919});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.UX_CAPTURE)await page.locator('#detail-dialog').screenshot({path:`/tmp/booking-wizard-review-${width}.png`});
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('#detail-dialog').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    const motionCount=await page.evaluate(()=>window.wizardMotion.length);
    await page.locator('.booking-wizard-actions [data-wizard-step="1"]').click();
    await assertAdaptiveModal();
    assert.equal(await page.evaluate(()=>window.wizardMotion.length),motionCount);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await page.locator('#booking-form [name="customerName"]').inputValue(),'Persona de prueba');
    assert.equal(await page.locator('#booking-form [name="customerEmail"]').inputValue(),'persona@example.test');
    await page.locator('[form="booking-form"][type="submit"]').click();
    await page.locator('[data-wizard-confirm]').click();
    await page.getByText('El horario dejó de estar disponible. Vuelve a revisar la reserva.',{exact:true}).waitFor();
    assert.ok(await page.locator('#detail-dialog').evaluate(dialog=>dialog.open));
    await page.locator('.booking-wizard-actions [data-wizard-step="1"]').click();
    await page.locator('[form="booking-form"][type="submit"]').click();
    await page.locator('[data-wizard-confirm]').evaluate(button=>{if(button instanceof HTMLButtonElement){button.click();button.click();}});
    await page.locator('.booking-wizard-success h3').waitFor();
    await assertAdaptiveModal();
    assert.ok(modalHeights.some((height,index)=>index>0&&height>modalHeights[index-1]+1),'Modal grows for longer steps');
    assert.ok(modalHeights.some((height,index)=>index>0&&height<modalHeights[index-1]-1),'Modal shrinks for shorter steps');
    assert.ok((await page.evaluate(()=>window.wizardResizes.length))>0,'Height changes animate');
    assert.equal(confirmedCount,2);
    assert.equal(preparedCount,3);
    assert.ok(discardedCount>=2);
    assert.equal(page.url(),wizardURL);
    assert.equal(await page.locator('#tab-assistant').getAttribute('aria-selected'),'false');
    if(process.env.UX_CAPTURE)await page.locator('#detail-dialog').screenshot({path:'/tmp/booking-wizard-success.png'});
    await page.locator('[data-wizard-close]').click();
    await page.locator('#tab-today').click();
    await page.setViewportSize({width:1119,height:919});
    await page.waitForTimeout(450);
    const actions=await page.locator('#schedule-today [data-action="booking-form"], [data-widget="availability"] [data-action="availability-form"]').evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().bottom));
    assert.equal(actions.length,2);assert.ok(Math.abs(actions[0]-actions[1])<2,'New booking and change date align at the bottom of their cards');
    await page.evaluate(()=>{
      window.workspaceSwipes=[];
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){if(this.matches('#pane-today,#pane-assistant'))window.workspaceSwipes.push({id:this.id,frames,duration:options.duration});return animate.call(this,frames,options);};
    });
    await page.locator('#tab-assistant').click();
    await page.locator('#pane-assistant').waitFor({state:'visible'});
    await page.locator('#tab-today').click();
    const swipes=await page.evaluate(()=>window.workspaceSwipes);
    assert.deepEqual(swipes.map(swipe=>swipe.id),['pane-assistant','pane-today']);
    assert.ok(swipes.every(swipe=>swipe.duration===450&&swipe.frames[0].transform.includes('translateX')));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('#tab-assistant').click();
    assert.equal(await page.evaluate(()=>window.workspaceSwipes.length),2);
    await page.locator('#tab-today').click();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.unroute('**/api/workspace/native');
    const managementBookings=reservations.slice(0,4).map((booking,index)=>({
      id:booking.id,version:1,service_id:7,professional_id:null,location_id:null,
      customer_name:booking.customerName,customer_email:'cliente@example.test',
      start_at:new Date(Date.parse(booking.startAt)+(index>=2?86400000:0)).toISOString(),end_at:new Date(Date.parse(booking.startAt)+(index>=2?86400000:0)+45*60000).toISOString(),
      quantity:1,amount_minor:30000,currency:'CLP',status:booking.status,payment_status:'unpaid',hold_expires_at:null,
      details:{serviceName:booking.serviceName,professionalName:'Alex Reyes',locationName:'Consulta'},
    }));
    const managementQueries=[];
    await page.route('**/api/saas/reservations**',route=>{
      assert.equal(route.request().method(),'GET');
      const query=new URL(route.request().url()).searchParams;managementQueries.push(query);
      if(query.get('action')==='booking-details')return route.fulfill({json:{history:[]}});
      const bookings=managementBookings.filter(booking=>(!query.get('search')||booking.customer_name.includes(query.get('search')))&&(!query.get('day')||booking.start_at.startsWith(query.get('day'))));
      return route.fulfill({json:{settings:{timezone:'America/Santiago',currency:'CLP',allowPayLater:true},catalog:[],members:[],bookings,total:bookings.length,page:1,canWrite:true,canConfigure:true,actorId:1}});
    });
    await page.goto(base+'/app/agendamiento/gestion');
    await page.locator('.management-booking').first().waitFor();
    assert.equal(await page.locator('.management-booking').count(),4);
    assert.equal(await page.locator('.management-day').count(),2);
    assert.deepEqual(await page.locator('.management-day .management-booking').evaluateAll(cards=>cards.map(card=>card.closest('.management-day').querySelector('h2').id)),['management-day-2026-12-13','management-day-2026-12-13','management-day-2026-12-12','management-day-2026-12-12']);
    assert.equal(await page.locator('.reservation-table').count(),0);
    for(const width of [1017,390,320]){
      await page.setViewportSize({width,height:919});
      assert.equal(await page.locator('.management-agenda').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(254, 241, 184)');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(await page.locator('.management-booking').evaluateAll(cards=>cards.every(card=>card.querySelector('.appointment-avatar').getBoundingClientRect().width===32)));
      if(process.env.UX_CAPTURE)await page.screenshot({path:`/tmp/management-home-${width}.png`,fullPage:true});
    }
    await page.locator('.management-booking').first().click();
    await page.locator('#reservation-state-form').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#reservation-search input').fill('Camila');
    await page.locator('#reservation-search button').click();
    await page.waitForFunction(()=>document.querySelectorAll('.management-booking').length===1);
    await page.locator('#reservations-day').fill('2026-12-12');
    await page.waitForFunction(()=>document.querySelector('[data-clear-day]'));
    assert.ok(managementQueries.some(query=>query.get('search')==='Camila'&&query.get('day')==='2026-12-12'));
    await page.unroute('**/api/saas/reservations**');
    await page.route('**/api/reservas/configuracion',route=>{
      assert.equal(route.request().method(),'GET');
      return route.fulfill({json:{profile:{name:'Consulta anterior',slug:'enlace-guardado',enabled:false,service_ids:[],cancellation_hours:2,privacy_text:'Condiciones de ejemplo'},services:[],waiting:[],whatsapp:{phoneNumberId:'',dailyLimit:100,enabled:false,configured:false,templates:{},language:'es_CL',states:{}}}});
    });
    await page.goto(base+'/app/agendamiento/reservas-publicas');
    await page.waitForFunction(()=>document.querySelector('#public-booking-slug')?.value==='enlace-guardado');
    await page.locator('#public-profile-form [name="name"]').fill('Cristián Dinamarca & Atención');
    assert.equal(await page.locator('#public-booking-slug').inputValue(),'cristian-dinamarca-atencion');
    await page.locator('#public-booking-slug').fill('personalizado');
    await page.locator('#public-profile-form [name="name"]').fill('Clínica María');
    assert.equal(await page.locator('#public-booking-slug').inputValue(),'clinica-maria');
    await page.unroute('**/api/reservas/configuracion');
    await checkShell(page,base,process.env.SHELL_EVIDENCE ? (p,w)=>p.screenshot({path:process.env.SHELL_EVIDENCE+'/menu-'+w+'.png'}):undefined);
    await page.goto(base + '/app/agendamiento');
    await page.locator('#agenda-search').fill('prueba');
    await page.locator('[data-agenda-filter="pending"]').click();
    await page.locator('#agenda-clear').click();
    assert.equal(await page.locator('#agenda-search').inputValue(), '');
    assert.equal(await page.locator('[data-agenda-filter="all"]').getAttribute('aria-pressed'), 'true');
    let saves = 0;
    await page.route('**/api/saas/reservations', route => {
      if (route.request().method() === 'POST') saves++;
      return route.fulfill({json:{catalog:[],settings:{version:1,timezone:'America/Santiago',advanceMinutes:0,horizonDays:90,
        schedule:[{weekday:1,start:'09:00',end:'12:00'},{weekday:1,start:'14:00',end:'16:00'}]}}});
    });
    await page.goto(base + '/app/configuracion');
    const monday = page.locator('[data-periods="1"]');
    await monday.locator('[data-remove-period]').click();
    await page.locator('[data-add-period="1"]').click();
    const save = page.locator('#practice-settings-form [type=submit]');
    const status = page.locator('#practice-settings-status');
    await save.click();
    assert.match(await status.textContent(), /Completa/);
    await monday.locator('input').nth(2).fill('11:00');
    await monday.locator('input').nth(3).fill('13:00');
    await save.click();
    assert.match(await status.textContent(), /coincide/);
    assert.equal(saves, 0);
    await monday.locator('input').nth(2).fill('12:00');
    await save.click();
    await page.getByText('Horario y preferencias guardados.').waitFor();
    assert.equal(saves, 1);
    await page.setViewportSize({width:1190,height:950});
    await page.goto(base+'/app/perfil');
    const profession=page.locator('#profile-form [name=jobTitle]');
    await profession.waitFor();
    assert.equal(await profession.locator('option:enabled').count(),1);
    assert.equal(await profession.locator('option:enabled').textContent(),'Psicólogo(a)');
    let profileSaved=false;
    await page.route('**/api/saas/profile',async route=>{
      if(route.request().method()!=='PATCH')return route.continue();
      const body=route.request().postDataJSON();
      assert.equal(body.jobTitle,'professional');profileSaved=true;user.jobTitle=body.jobTitle;
      return route.fulfill({json:{user}});
    });
    await page.locator('#profile-form [type=submit]').click();
    await page.waitForFunction(()=>document.querySelector('#profile-form [data-form-status]')?.dataset.state==='saved');
    assert.ok(profileSaved);
    const editor=page.locator('#practice-form');
    await editor.waitFor({timeout:5000});
    await editor.locator('[name=name]').fill('Alex Reyes');
    await editor.locator('[name=pronouns]').fill('elle');
    await editor.locator('[name=bio]').fill('Psicoterapia para personas adultas');
    await editor.locator('[name=approach]').fill('Terapia sistémica con foco en los vínculos y las redes de apoyo.');
    await editor.locator('[name=specialties]').fill('Ansiedad, duelo y terapia afirmativa LGBTQ+');
    await editor.locator('[value=onda]').click();
    await editor.locator('[value=menta]').click();
    await editor.locator('[type=submit]').click();
    await page.getByText(/Borrador guardado/).waitFor({timeout:5000});
    assert.equal(practice.published,false);
    await page.reload();
    await editor.locator('[value=onda][aria-pressed=true]').waitFor({timeout:5000});
    assert.match(await editor.locator('.practice-copy').textContent(),/Terapia sistémica/);
    if(process.env.UX_CAPTURE)await page.locator('#practice').screenshot({path:'/tmp/perfil1190.png'});
    await page.setViewportSize({width:320,height:830});
    await editor.locator('[name=published]').check();
    await editor.locator('[type=submit]').click();
    await page.getByText('Presentación publicada.').waitFor({timeout:5000});
    assert.equal(practice.published,true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if(process.env.UX_CAPTURE)await page.locator('#practice').screenshot({path:'/tmp/perfil320.png'});
    await page.goto(base+'/app/pacientes');
    assert.equal(await page.locator('[data-management]').getAttribute('data-allowed'),'false');
    patientsEnabled=true;
    await page.route('**/api/saas/reservations**',async route=>{
      if(new URL(route.request().url()).searchParams.get('directory')!=='patients')return route.continue();
      return route.fulfill({json:{settings:{timezone:'America/Santiago',currency:'CLP'},members:[],bookings:[],total:0,page:1,canWrite:true,canConfigure:true,actorId:1,catalog:[{id:700,kind:'customer',name:'Paciente de prueba',active:true,version:1,value:{email:'paciente@example.test',phone:'+56912345678'}}]}});
    });
    await page.goto(base+'/app/pacientes');
    await page.getByRole('heading',{name:'Pacientes',exact:true}).waitFor();
    await page.getByRole('cell',{name:'Paciente de prueba',exact:true}).waitFor();
    await page.getByRole('button',{name:'Editar',exact:true}).click();
    await page.locator('#editor-dialog[open]').waitFor();
    assert.equal(await page.locator('#editor-dialog [name=name]').inputValue(),'Paciente de prueba');
    await page.getByRole('button',{name:'Cerrar ventana',exact:true}).click();
    await page.unroute('**/api/saas/reservations**');
    billingEnabled=true;
    await page.goto(base+'/app');
    await page.locator('.billing-document-pill').waitFor();
    assert.equal(await page.locator('.billing-document-pill').textContent(),'2 docs. hoy');
    assert.ok(await page.locator('[data-widget="billing"]').evaluate(card => {
      const icon = card.querySelector('.widget-top > svg').getBoundingClientRect();
      const button = card.querySelector('.widget-module-footer > a').getBoundingClientRect();
      return Math.abs(button.right-icon.right)<1 && button.top>icon.bottom;
    }));
    billingError=true;
    delaySummary=true;
    await page.locator('#refresh-data').click();
    await page.locator('#bento-grid[aria-busy="true"]').waitFor();
    assert.equal(await page.locator('[data-widget="attention"] .attention-bookings').count(),1,'Keep loaded pending reservations during refresh');
    await page.locator('#bento-grid[aria-busy="false"]').waitFor();
    assert.match(await page.locator('#sync-status').textContent(),/Facturación/);
    delaySummary=false;
    await page.reload();
    await page.locator('[data-widget="billing"] .widget-module-body strong').waitFor();
    assert.equal(await page.locator('[data-widget="billing"] .widget-module-body .empty-mark').count(),0);
    assert.equal(await page.locator('[data-widget="billing"] .widget-module-body strong').textContent(),'No se pudo cargar la información');
    assert.equal(await page.locator('[data-widget="billing"] .widget-module-footer p').textContent(),'No pudimos cargar los datos. Intenta nuevamente.');
    assert.equal(await page.locator('[data-widget="billing"] .widget-module-footer a').textContent(),'Ver facturación');
    billingError=false;
    assert.equal(await page.locator('.fichas-preview').count(),0);
    const blocked=await page.goto(base+'/app/fichas');
    assert.equal(blocked.status(),403);
    assert.equal(await page.locator('[data-clinical-records]').count(),0);
    await page.goto(base+'/administracion?workspace=1&tab=modules');
    await page.locator('#module-clinical-records').waitFor();
    assert.equal(await page.locator('#module-clinical-records').textContent(),'Activar');
    const family=page.getByRole('region',{name:'Agendamiento y sus módulos'});
    assert.equal(await family.locator('[data-module-card]').count(),3);
    assert.equal(await family.getByRole('heading',{name:'Pacientes',exact:true}).count(),1);
    assert.equal(await family.getByRole('heading',{name:'Fichas',exact:true}).count(),1);
    assert.equal(await family.locator('[data-module-card="billing-cl"]').count(),0);
    for(const width of [1087,390]){
      await page.setViewportSize({width,height:919});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.UX_CAPTURE)await family.screenshot({path:`/tmp/module-family-${width}.png`});
    }

    await page.locator('#module-clinical-records').click();
    await page.getByRole('button',{name:'Activar módulo',exact:true}).click();
    await page.locator('#module-clinical-records').filter({hasText:/^Desactivar$/}).waitFor();
    assert.equal(clinicalRecordsEnabled,true);
    await page.goto(base+'/app');
    await page.locator('[data-widget=fichas] a').waitFor();
    assert.equal(await page.locator('.fichas-preview h3').count(),0);
    await page.getByRole('link',{name:'Ver fichas',exact:true}).click();
    await page.locator('[data-clinical-records]').waitFor();
    assert.equal(await page.locator('[data-clinical-records]').textContent().then(text=>text.trim()),'Fichas');
    assert.equal(await page.locator('[data-clinical-records] :is(input,textarea,form,table)').count(),0);
    user.role='member';
    const restricted=await page.goto(base+'/app/fichas');
    assert.equal(restricted.status(),403);
    user.role='owner';
    await page.goto(base+'/administracion?workspace=1&tab=modules');
    await page.locator('#module-clinical-records').filter({hasText:/^Desactivar$/}).click();
    await page.getByRole('button',{name:'Desactivar módulo',exact:true}).click();
    await page.locator('#module-clinical-records').filter({hasText:/^Activar$/}).waitFor();
    assert.equal(clinicalRecordsEnabled,false);
    await page.locator('#toggle-businesses').click();
    const businessQuery=page.getByRole('searchbox',{name:'Buscar por nombre, correo o negocio'});
    for(const query of ['Alex','owner@example.test','Negocio']){
      await businessQuery.fill(query);
      await page.waitForResponse(response=>response.url().includes('/api/saas/platform-admin?')&&new URL(response.url()).searchParams.get('q')===query);
      await page.locator('#businesses [data-business="1"]').waitFor();
      assert.equal(businessSearch,query);
    }
    const disabled=await page.goto(base+'/app/fichas');
    assert.equal(disabled.status(),403);
    await page.goto(base+'/app');
    await page.locator('#pane-today .today-progress').waitFor({timeout:5000});
    assert.equal(await page.locator('[data-widget=fichas]').count(),0);
    assert.deepEqual(errors,[]);
  } finally {
    server.kill();
    fixture.close();
    await browser?.close();
  }
});
