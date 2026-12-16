/** Run only against the named local test fixture. No production URLs or credentials. */
import test from 'node:test';import assert from 'node:assert/strict';
const base=process.env.WORKSPACE_E2E_URL;
test('workspace browser regression: shell, focus, responsive, editing, persistence and contextual booking',{skip:!base},async()=>{
 const url=new URL(base);assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
 const {chromium}=await import(process.env.WORKSPACE_PLAYWRIGHT_MODULE||'playwright-core');
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/acceso');await page.getByLabel('Correo electrónico',{exact:true}).fill(process.env.WORKSPACE_TEST_EMAIL);await page.getByLabel('Contraseña',{exact:true}).fill('orbital-local-test-password');await page.getByRole('button',{name:'Entrar a mi espacio'}).click();
 await page.locator('#bento-grid[aria-busy="false"]').waitFor({state:'attached'});await page.getByRole('tab',{name:'Hoy',exact:true}).click();assert.match(await page.locator('body').getAttribute('data-company'),/pruebas/i);
 await page.getByRole('button',{name:'Personalizar inicio'}).click();
 const before=await page.locator('#bento-grid article').first().getAttribute('data-widget');
 await page.locator('[data-widget=appointments]').dragTo(page.locator('[data-widget=upcoming]'));
 assert.notEqual(await page.locator('#bento-grid article').first().getAttribute('data-widget'),before);
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 for(const [width,height] of [[1440,1000],[768,1024],[390,844]]){
 await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.getByRole('button',{name:'Menú',exact:true}).click();await page.getByRole('dialog').filter({has:page.locator('#menu-title')}).waitFor();await page.keyboard.press('Escape');await page.locator('#main-menu').waitFor({state:'hidden'});assert.equal(await page.locator('#main-menu').isVisible(),false);
 }
 await page.getByRole('tab',{name:'Asistente',exact:true}).click();await page.locator('#composer-input').fill('Borrador de prueba');await page.getByRole('tab',{name:'Hoy',exact:true}).click();await page.getByRole('tab',{name:'Asistente',exact:true}).click();assert.equal(await page.locator('#composer-input').inputValue(),'Borrador de prueba');
 await page.getByRole('tab',{name:'Hoy',exact:true}).click();await page.getByRole('button',{name:'Personalizar inicio'}).click();await page.getByLabel('Tamaño de Reservas de hoy',{exact:true}).selectOption('compact');await page.getByRole('button',{name:'Guardar cambios'}).click();await page.locator('#editor-toolbar').waitFor({state:'hidden'});await page.reload();await page.locator('#bento-grid[aria-busy="false"]').waitFor();assert.equal(await page.locator('[data-widget=appointments]').getAttribute('data-size'),'compact');
 await page.getByRole('button',{name:'Nueva reserva',exact:true}).click();
 await page.locator('#availability-form select[name=serviceId]').selectOption({label:'Consulta de prueba'});
 const bookingDay=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
 await page.locator(`#availability-form [data-availability-day="${bookingDay}"]`).click();
 await page.waitForFunction(day=>document.querySelector('#availability-result [data-slot]')?.dataset.slot.startsWith(day),bookingDay);
 await page.locator('#availability-result [data-slot]').first().click();
 const customer='TEST Playwright '+Date.now();await page.getByLabel('Nombre del cliente',{exact:true}).fill(customer);await page.getByLabel('Correo del cliente',{exact:true}).fill('playwright@example.test');
 await page.getByRole('button',{name:'Revisar reserva',exact:true}).click();await page.getByRole('button',{name:'Confirmar reserva',exact:true}).click();await page.getByRole('heading',{name:'Reserva creada',exact:true}).waitFor();
 await page.getByRole('link',{name:'Ver en Agenda',exact:true}).click();await page.locator('.agenda-person-name').getByText(customer,{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
