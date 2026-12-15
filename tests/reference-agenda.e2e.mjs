/** Explicit local test environment only. Uses real Payload auth/reservation handlers. */
import test from 'node:test';import assert from 'node:assert/strict';
const base=process.env.WORKSPACE_E2E_URL;
test('reference design: native agenda, personal day, filters, details, navigation and all management surfaces',{skip:!base},async()=>{
 assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname));
 const {chromium}=await import('playwright-core');const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/acceso');await page.getByLabel('Correo electrónico',{exact:true}).fill(process.env.WORKSPACE_TEST_EMAIL);await page.getByLabel('Contraseña',{exact:true}).fill('orbital-local-test-password');await page.getByRole('button',{name:'Entrar a mi espacio'}).click();
 await page.locator('#bento-grid[aria-busy=false]').waitFor({state:'attached'});await page.getByRole('tab',{name:'Hoy',exact:true}).click();
 assert.match(await page.locator('body').getAttribute('data-company'),/pruebas/i);
 await page.getByRole('link',{name:'Abrir agenda',exact:true}).first().click();await page.getByRole('heading',{name:'Agenda de atenciones',exact:true}).waitFor();
 assert.equal(await page.locator('#orbita-workspace').count(),0);assert.equal(await page.locator('#pane-today').isVisible(),false);
 await page.getByRole('button',{name:'Nueva reserva',exact:true}).click();await page.locator('#availability-form select[name=serviceId]').selectOption({label:'Consulta de prueba'});await page.locator('#availability-form select[name=professionalId]').selectOption({label:'Profesional de prueba A'});
 const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);await page.locator('#availability-form input[name=day]').fill(day);await page.getByRole('button',{name:'Buscar horarios',exact:true}).click();await page.locator('#availability-result [data-slot]').first().click();
 const name='TEST Agenda '+Date.now();await page.getByLabel('Nombre del cliente',{exact:true}).fill(name);await page.getByLabel('Correo del cliente',{exact:true}).fill('agenda-ui@example.test');await page.getByRole('button',{name:'Revisar reserva',exact:true}).click();await page.getByRole('button',{name:'Confirmar',exact:true}).click();await page.getByRole('heading',{name:'Cambio confirmado',exact:true}).waitFor();
 await page.getByRole('tab',{name:'Hoy',exact:true}).click();await page.getByRole('link',{name:'Abrir agenda',exact:true}).first().click();await page.locator('#agenda-date-picker').fill(day);await page.locator('#agenda-date-picker').dispatchEvent('change');
 await page.locator('#agenda-list').getByText(name,{exact:true}).waitFor();
 await page.locator('[data-agenda-filter=pending]').click();await page.locator('#agenda-list').getByText('No hay coincidencias.',{exact:true}).waitFor();
 await page.locator('[data-agenda-filter=confirmed]').click();await page.locator('#agenda-list').getByText(name,{exact:true}).waitFor();
 await page.locator('#agenda-search').fill('sin coincidencias');await page.locator('#agenda-list').getByText('No hay coincidencias.',{exact:true}).waitFor();await page.locator('#agenda-search').fill('');
 await page.locator('#agenda-list button[data-booking]').first().click();await page.getByRole('button',{name:'Reagendar',exact:true}).waitFor();await page.getByRole('button',{name:'Cerrar detalle',exact:true}).click();
 await page.getByRole('button',{name:'Semana',exact:true}).click();await page.locator('.agenda-week-board').waitFor();assert.equal(await page.locator('.agenda-week-day').count(),7);await page.locator('.agenda-week-board').getByText(name,{exact:true}).waitFor();
 await page.locator('#agenda-professional').selectOption({label:'Profesional de prueba B'});await page.locator('#agenda-list[aria-busy=false]').waitFor();assert.equal(await page.locator('.agenda-week-booking').count(),0);
 await page.locator('#agenda-professional').selectOption({label:'Profesional de prueba A'});await page.locator('.agenda-week-board').getByText(name,{exact:true}).waitFor();
 await page.getByRole('button',{name:'Semana siguiente',exact:true}).click();await page.locator('#agenda-list[aria-busy=false]').waitFor();assert.equal(await page.locator('.agenda-week-booking').count(),0);await page.getByRole('button',{name:'Semana anterior',exact:true}).click();await page.locator('.agenda-week-board').getByText(name,{exact:true}).waitFor();
 for(const [width,height] of [[1440,1000],[768,1024],[390,844]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.setViewportSize({width:1440,height:1000});
 for(const [route,heading] of [['/app/agendamiento/servicios','Servicios'],['/app/perfil',null],['/app/configuracion/empresa',null],['/app/empresa/equipo',null]]){
 await page.goto(base+route);await page.locator('#workspace-main:not([hidden])').waitFor();if(heading)await page.getByRole('heading',{name:heading,exact:true}).first().waitFor();
 await page.waitForFunction(()=>getComputedStyle(document.body).backgroundColor==='rgb(255, 255, 255)',null,{timeout:5000});
 const skin=await page.locator('body').evaluate(el=>({font:getComputedStyle(el).fontFamily,background:getComputedStyle(el).backgroundColor}));assert.match(skin.font,/Geist/);assert.equal(skin.background,'rgb(255, 255, 255)',route+' '+page.url());
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
