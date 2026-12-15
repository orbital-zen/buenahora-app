import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const base=process.env.WORKSPACE_E2E_URL;
test('public booking on mobile and desktop with intercepted requests', {skip:!base},async()=>{
  assert.equal(new URL(base).hostname,'127.0.0.1');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    let confirmed=0,width;
    await page.route('**/api/reservas/publicas*',async route=>{
      const body=route.request().postDataJSON();
      if(!body)return route.fulfill({json:{
        today:'2026-12-12',timezone:'America/Santiago',currency:'CLP',
        presentation:{name:'Alex Reyes',palette:'menta',portrait:'onda',pronouns:'elle',bio:'Psicoterapia para personas adultas',approach:'Sistémico',specialties:width===320?'Duelo <b>y vínculos</b>':'Ansiedad, duelo y terapia afirmativa LGBTQ+'},
        business:{name:'Espacio Almendra',description:'Psicología y bienestar',address:'Providencia, Santiago',privacyText:'Datos de prueba.',cancellationHours:24},
        services:[{name:'Consulta inicial',id:1,durationMinutes:50,price:35000,professionalIds:[1],locationIds:[]}],
        professionals:[{id:1,name:'Alex Reyes'}],locations:[]
      }});
      if(body.action==='availability')return route.fulfill({json:{timezone:'America/Santiago',slots:body.day==='2026-12-13'?
        ['10:00','11:00','12:00','15:00'].map(time=>({start:body.day+'T'+time+':00-03:00',time})):[]}});
      assert.equal(body.action,'create');
      assert.equal(body.startAt,'2026-12-13T11:00:00-03:00');
      confirmed++;
      return route.fulfill({json:{booking:{status:'confirmed',serviceName:'Consulta inicial',startAt:body.startAt},managePath:'/reservar/fixture#gestion=example'}});
    });
    for(width of [1280,390,320]){
      await page.setViewportSize({width,height:900});
      await page.goto(base+'/reservar/fixture');
      await page.getByRole('button',{name:'Elegir una hora ↓'}).click();
      await page.locator('#quick-days button').nth(1).click();
      assert.equal(await page.locator('#public-practice b').count(),0);
      if(width===320)assert.match(await page.locator('#public-practice').textContent(),/Duelo <b>/);
      const search=page.getByRole('button',{name:'Buscar horarios'});
      await search.click();
      await page.locator('[data-public-slot]').first().waitFor();
      if(process.env.UX_CAPTURE) await page.screenshot({path:'/tmp/reserva'+width+'.png',fullPage:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      await page.locator('#quick-days button').first().click();
      assert.equal(await page.locator('[data-public-slot]').count(),0);
      await search.click();
      await page.locator('#public-join-waitlist').waitFor();
      await page.locator('#quick-days button').nth(1).click();
      await search.click();
      await page.getByRole('button',{name:'10:00'}).click();
      await page.locator('#change-selection').click();
      await page.getByRole('button',{name:'11:00'}).click();
      await page.getByLabel('Nombre',{exact:true}).fill('Test');
      await page.getByLabel('Correo electrónico').fill('test@example.test');
      await page.locator('[name=privacyAccepted]').check();
      await page.locator('#public-confirm').click();
      await page.locator('#public-review').waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      await page.locator('#public-confirm').click();
      await page.getByText('Reserva confirmada').waitFor();
    }
    assert.equal(confirmed,3);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});
