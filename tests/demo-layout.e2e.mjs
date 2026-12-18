import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const base=process.env.WORKSPACE_E2E_URL;
test('public demo button, drop feedback, local persistence and guided results',{skip:!base},async()=>{
  assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    // Only the sample data uses this clock. The next business day has all four slots.
    await page.clock.setFixedTime(new Date(new Date().toLocaleDateString('sv-SE', {
      timeZone: 'America/Santiago'
    }) + 'T23:00:00Z'));
    await page.goto(base+'/acceso');
    const demo=page.locator('.demo-link');
    assert.ok((await demo.boundingBox()).height>=48);
    await demo.click();
    await page.getByText('Demo · Datos de ejemplo').waitFor();
    await page.locator('html.lenis').waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('html.lenis').waitFor({state:'detached'});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.locator('html.lenis').waitFor();
    const recordAvailabilityMotion=()=>{
      window.availabilityMotion=[];
      window.scheduleMotion=[];
      window.agendaMotion=[];
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){
        if(this.matches('#availability-times .slot'))window.availabilityMotion.push({delay:options.delay,duration:options.duration});
        if(this.matches('#schedule-today,#schedule-upcoming'))window.scheduleMotion.push(options.duration);
        if(this.matches('.day-agenda'))window.agendaMotion.push(options.duration);
        return animate.call(this,frames,options);
      };
    };
    await page.addInitScript(recordAvailabilityMotion);
    await page.evaluate(recordAvailabilityMotion);
    for(const width of [1440,992,390]){
      const previous = width===1440 ? null : await page.locator('#bento-grid article').first().elementHandle();
      await page.setViewportSize({width,height:920});
      if(previous)await page.waitForFunction(card=>!card.isConnected,previous);
      const panel=page.locator('.schedule-panel');
      await panel.waitFor();
      await page.locator('.schedule-tabs').getByRole('tab',{name:'Hoy',exact:true}).click();
      const todayList=page.getByRole('region',{name:'Lista de reservas de hoy'});
      await todayList.waitFor();
      assert.equal(await todayList.locator('.appointment-card').count(),4);
      assert.equal(await todayList.locator('.appointment-avatar').count(),4);
      assert.equal(await todayList.locator('.appointment-avatar').first().textContent(),'CR');
      assert.equal(await todayList.locator('.day-appointment-content').first().evaluate(el=>getComputedStyle(el).paddingTop),'10px');
      assert.equal(await page.locator('#schedule-today .day-strip').count(),0);
      assert.equal(await page.locator('#schedule-today .widget-top a').count(),0);
      assert.ok(await page.locator('.schedule-preview').evaluate(preview =>
        Math.abs(preview.getBoundingClientRect().bottom-preview.parentElement.getBoundingClientRect().bottom)<1
        && getComputedStyle(preview).marginTop==='20px'
        && getComputedStyle(preview).paddingTop==='20px'));
      assert.equal(await page.locator('.schedule-panel-header a').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
      assert.equal(await page.locator('.schedule-preview-person').count(),2);
      assert.ok(await panel.getByRole('button',{name:'Nueva reserva',exact:true}).isVisible());
      assert.ok(await page.locator('[data-widget="upcoming"]').isHidden());
      if(width>=880){
        const geometry=await page.locator('#bento-grid').evaluate(grid=>{
          const rect=selector=>grid.querySelector(selector).getBoundingClientRect();
          const main=rect('.schedule-panel'),pending=rect('[data-widget="attention"]'),slots=rect('[data-widget="availability"]');
          return {beside:main.right<=pending.left,aligned:Math.abs(main.top-pending.top)<1,stacked:pending.bottom<=slots.top,bottom:Math.abs(main.bottom-slots.bottom)<1};
        });
        assert.ok(Object.values(geometry).every(Boolean),JSON.stringify(geometry));
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.schedule-panel')).backgroundColor==='rgb(254, 241, 184)');
      if(process.env.UX_CAPTURE)await page.screenshot({path:'/tmp/blue-demo-'+width+'.png',fullPage:true,animations:'disabled'});
      const tabNodes=await page.evaluateHandle(()=>['.schedule-panel','#schedule-today','#schedule-upcoming','[data-widget="attention"]','[data-widget="availability"]'].map(selector=>document.querySelector(selector)));
      await page.evaluate(()=>{window.scheduleMotion=[];});
      await page.locator('.schedule-tabs').getByRole('tab',{name:'Hoy',exact:true}).press('ArrowRight');
      await page.locator('.schedule-tabs [data-schedule-tab="upcoming"][aria-selected="true"]').waitFor();
      assert.equal(await page.locator('.schedule-tabs').getByRole('tab',{name:'Próximas',exact:true}).getAttribute('aria-selected'),'true');
      assert.ok(await page.evaluate(nodes=>nodes.every(node=>node.isConnected),tabNodes));
      assert.ok((await page.evaluate(()=>window.scheduleMotion)).includes(320));
      await tabNodes.dispose();
      const list=page.getByRole('region',{name:'Lista de próximas reservas'});
      await list.waitFor();
      assert.ok(await todayList.isHidden());
      assert.equal(await list.locator('.appointment-card').count(),8);
      assert.equal(await list.locator('.appointment-avatar').count(),8);
      await page.emulateMedia({reducedMotion:'reduce'});
      const hoverDay=page.locator('.day-strip button[aria-pressed="false"]').first();
      await hoverDay.hover();
      assert.equal(await hoverDay.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(225, 220, 242)');
      await page.emulateMedia({reducedMotion:'no-preference'});
      assert.equal(await page.locator('.day-agenda .day-strip').evaluate(el=>getComputedStyle(el).gap),'8px');
      assert.equal(await page.getByRole('link',{name:'Ver facturación',exact:true}).getAttribute('href'),'/app/facturacion');
      assert.equal(await page.locator('.billing-document-pill').textContent(),'2 docs. hoy');
      const times=page.locator('#availability-times .slot');
      assert.match(await times.first().locator('.slot-date').textContent(),/^\d{2} [a-záéíóúñ]+$/);
      assert.equal(await page.locator('[data-widget="availability"] .widget-subtitle').textContent(),'Sesión individual');

      const totalSlots = await times.count();
      assert.ok(totalSlots > 3, 'The demo needs more than one row of available hours');
      assert.equal(await page.locator('#availability-times .slot:visible').count(),totalSlots);
      const columns=width===1440?4:width===992?2:3;
      assert.equal(await page.locator('#availability-times').evaluate(grid =>
        getComputedStyle(grid).gridTemplateColumns.split(' ').length),columns);
      assert.ok(await times.evaluateAll(slots=>slots.every(slot=>slot.getBoundingClientRect().width>=72)));
      const nextSlots=page.getByRole('button',{name:'Día siguiente de disponibilidad',exact:true});
      const previousSlots=page.getByRole('button',{name:'Día anterior de disponibilidad',exact:true});
      const firstSlot=await times.first().getAttribute('data-slot');
      const stable=await page.evaluateHandle(()=>['.schedule-panel','[data-widget="availability"]','#availability-times','.availability-day-nav'].map(selector=>document.querySelector(selector)));
      await page.evaluate(()=>{window.availabilityMotion=[];});
      await nextSlots.click();
      await page.locator('#availability-times[aria-busy="false"]').waitFor();
      assert.ok(await page.evaluate(nodes=>nodes.every(node=>node.isConnected),stable));
      const motion=await page.evaluate(()=>window.availabilityMotion);
      assert.equal(motion.length,await times.count());
      assert.equal(motion[0].delay,0);
      assert.ok(motion.at(-1).delay>0&&motion.at(-1).delay<400);
      assert.ok(motion.every(step=>step.duration>=250&&step.duration<=500));
      const nextDaySlot=await times.first().getAttribute('data-slot');
      assert.equal(nextDaySlot.slice(0,10),new Date(Date.parse(firstSlot)+86400000).toISOString().slice(0,10));
      assert.equal(await page.locator('#availability-times .slot:visible').count(),await times.count());
      await previousSlots.click();
      await page.locator('#availability-times[aria-busy="false"]').waitFor();
      assert.equal(await times.first().getAttribute('data-slot'),firstSlot);
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.evaluate(()=>{window.availabilityMotion=[];});
      await nextSlots.click();
      await page.locator('#availability-times[aria-busy="false"]').waitFor();
      assert.equal((await page.evaluate(()=>window.availabilityMotion)).length,0);
      await previousSlots.click();
      await page.locator('#availability-times[aria-busy="false"]').waitFor();
      await page.emulateMedia({reducedMotion:'no-preference'});
      await stable.dispose();
      const selectedDay=await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day');
      assert.equal(await page.locator('.day-week-picker button').count(),4);
      const fourWeeks=await page.locator('.day-week-picker button').evaluateAll(nodes=>nodes.map(el=>el.dataset.agendaDay));
      assert.equal(fourWeeks[3],new Date(Date.parse(selectedDay+'T12:00:00Z')+21*86400000).toISOString().slice(0,10));
      await page.locator('.day-week-picker button').nth(3).click();
      assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),fourWeeks[3]);
      assert.equal(await list.locator('.appointment-card').count(),8);
      await page.locator('.day-agenda .day-strip button').last().click();
      assert.equal(await page.getByRole('button',{name:'Día siguiente',exact:true}).isDisabled(),false);
      await page.getByRole('button',{name:'Día siguiente',exact:true}).click();
      assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),new Date(Date.parse(selectedDay+'T12:00:00Z')+28*86400000).toISOString().slice(0,10));
      await page.getByText('No hay reservas para este día.',{exact:true}).waitFor();
      await page.locator('.day-week-picker button').last().click();
      assert.ok(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day') > fourWeeks[3]);
      await page.getByRole('button',{name:'Restablecer fecha',exact:true}).click();
      assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),selectedDay);
      assert.equal(await page.locator('.day-week-picker button').first().getAttribute('data-agenda-day'),selectedDay);
      assert.equal(await page.locator('[data-widget="upcoming"] .widget-top > svg').count(),0);
      assert.match(await page.locator('.schedule-panel .agenda-date-pill').textContent(),/^\d{1,2} [a-záéíóúñ]+ \d{2}$/);
      assert.equal(await page.locator('.day-agenda-heading').count(),0);
      assert.equal(await page.locator('#schedule-today .widget-top a').count(),0);


      const dayChoices=await page.locator('.day-strip [data-agenda-day]').evaluateAll(nodes=>nodes.map(el=>el.dataset.agendaDay));
      assert.equal(dayChoices[0],selectedDay);
      assert.equal(dayChoices.length,7);
      assert.equal(await page.getByRole('button',{name:'Día anterior',exact:true}).isDisabled(),true);

      await page.evaluate(()=>{window.agendaMotion=[];});
      await page.getByRole('button',{name:'Día siguiente',exact:true}).click();
      assert.ok((await page.evaluate(()=>window.agendaMotion)).includes(450));

      assert.equal(await list.locator('.appointment-card').count(),8);
      assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),new Date(Date.parse(selectedDay+'T12:00:00Z')+86400000).toISOString().slice(0,10));
      await page.getByRole('button',{name:'Día anterior',exact:true}).click();
      assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),selectedDay);
      assert.equal(await list.locator('.day-time').count(),8);

      assert.equal(await page.locator('.hero-widget').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(254, 241, 184)');
      assert.equal(await page.locator('[data-widget="billing"]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(232, 223, 255)');
      const swipeDay=await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day');
      const agenda=page.locator('.day-agenda');
      await agenda.scrollIntoViewIfNeeded();
      const touch=await page.context().newCDPSession(page);
      async function swipe(direction) {
        const box=await agenda.boundingBox();
        const x=direction<0?box.x+box.width-20:box.x+20, y=box.y+box.height/2;
        const end=x+direction*Math.min(140,box.width-40);
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        for(let part=1;part<=5;part++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(end-x)*part/5,y}]});
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      await swipe(-1);
      await page.waitForFunction(day=>document.querySelector('.day-strip [aria-pressed="true"]').dataset.agendaDay!==day,swipeDay);
      assert.notEqual(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),swipeDay);
      await swipe(1);
      await page.waitForFunction(day=>document.querySelector('.day-strip [aria-pressed="true"]').dataset.agendaDay===day,swipeDay);
      assert.equal(await page.locator('.day-strip [aria-pressed="true"]').getAttribute('data-agenda-day'),swipeDay);
      await touch.detach();
      await page.waitForTimeout(400);
      const beforeOrdering=await page.locator('#bento-grid').evaluate(grid=>{
        const base=grid.getBoundingClientRect();
        return [...grid.children].map(card=>{const r=card.getBoundingClientRect();return{id:card.dataset.orderId,x:r.x-base.x,y:r.y-base.y,width:r.width,height:r.height};});
      });
      await page.locator('#customize').click();
      const duringOrdering=await page.locator('#bento-grid').evaluate(grid=>{
        const base=grid.getBoundingClientRect();
        return [...grid.children].map(card=>{const r=card.getBoundingClientRect();return{id:card.dataset.orderId,x:r.x-base.x,y:r.y-base.y,width:r.width,height:r.height};});
      });
      assert.deepEqual(duringOrdering,beforeOrdering);
      assert.ok(await page.locator('.schedule-panel .schedule-tabs').isVisible());
      assert.equal(await page.locator('#bento-grid [data-widget="appointments"] .today-progress').count(), 1);
      assert.equal(await page.locator('#bento-grid [data-widget="upcoming"] .appointment-card:visible').count(), 8);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(await page.locator('#bento-grid .day-appointments').evaluateAll(lists=>lists.every(list=>{
        const rows=[...list.querySelectorAll('.day-appointment')];
        return rows.every((row,index)=>{
          const card=row.querySelector('.day-appointment-content').getBoundingClientRect();
          const pill=row.querySelector('.status-label').getBoundingClientRect();
          return pill.bottom<=card.bottom+1&&(!rows[index+1]||card.bottom<=rows[index+1].getBoundingClientRect().top+1);
        });
      })));
      assert.equal(await page.locator('#bento-grid .fichas-preview-content').count(),0);
      assert.equal(await page.locator('#bento-grid .widget :is(button,a):not([inert],[data-step],[data-pager-step],[data-more-bookings],[data-agenda-day],[data-agenda-step],[data-schedule-tab])').count(), 0);
      assert.equal(await page.locator('#editor-toolbar').count(), 0);
      const first=page.locator('#bento-grid > [data-order-id]').first();
      const other=page.locator('#bento-grid > [data-order-id]').nth(1);
      const name=await other.getAttribute('data-order-id');
      if(width<641){
        await first.focus();
        await first.press('Alt+ArrowDown');
      }else{
        await first.evaluate(el=>{el.scrollIntoView({block:"start",behavior:"instant"});window.scrollBy({top:-100,behavior:"instant"});});
        const a=await first.boundingBox(), grip=await other.locator('.widget-drag-grip').boundingBox();
        await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
        await page.mouse.down();
        await page.mouse.move(a.x+20,a.y+70,{steps:10});
        assert.ok(await first.evaluate(el=>el.classList.contains('drop-target')&&getComputedStyle(el,'::after').content!=='none'));
        await page.mouse.up();
      }
      assert.equal(await first.getAttribute('data-order-id'),name);
      await page.locator('#save-layout').click();
      assert.equal(await first.getAttribute('data-order-id'),name);
      await page.reload();
      await page.locator('.schedule-panel').waitFor();
      assert.equal(await first.getAttribute('data-order-id'),name);
      await page.locator('#customize').click();
      await first.waitFor();
      assert.equal(await first.getAttribute('data-order-id'),name);
      await page.locator('#save-layout').click();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      console.log('Verified',width);
    }
    await page.locator('#tab-assistant').click();
    await page.locator('#assistant-empty').waitFor();
    assert.equal(await page.locator('#assistant-empty').evaluate(el=>getComputedStyle(el).textAlign),'center');
    assert.equal(await page.locator('#pane-assistant .assistant-note').count(),0);
    assert.ok(await page.locator('#suggestions button').evaluateAll(buttons=>buttons.every(button=>
      button.getBoundingClientRect().height===document.querySelector('#open-history').getBoundingClientRect().height&&getComputedStyle(button,'::after').content==='none')));
    await page.locator('#composer-input').fill('¿Qué reservas tengo hoy?');
    await page.locator('#composer-input').press('Enter');
    const assistantCard = page.locator('#messages .assistant-booking-list .appointment-card').first();
    await assistantCard.waitFor();
    assert.ok(await assistantCard.locator('.appointment-avatar').isVisible());
    assert.equal(await assistantCard.evaluate(el => getComputedStyle(el).borderRadius), '18px');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});
