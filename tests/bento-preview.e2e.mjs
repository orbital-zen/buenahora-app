/** Only local TEST accounts. Reads real test records; never inserts production data. */
import test from 'node:test';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';
const base=process.env.WORKSPACE_E2E_URL;
test('Bento shows people, bounded real availability, compact suggestions and responsive layout',{skip:!base},async()=>{
 assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
 const {chromium}=await import('playwright-core');const browser=await chromium.launch({channel:'chrome',headless:true});
 try { const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/acceso');await page.getByLabel('Correo electrónico',{exact:true}).fill(process.env.WORKSPACE_TEST_EMAIL);await page.getByLabel('Contraseña',{exact:true}).fill('orbital-local-test-password');await page.getByRole('button',{name:'Entrar a mi espacio'}).click();await page.locator('#bento-grid[aria-busy=false]').waitFor({state:'attached'});
 const upcoming=page.locator('[data-widget=upcoming]');assert.ok(await upcoming.locator('.reservation-count strong').isVisible());assert.ok(await upcoming.locator('.appointment-name').count()>0);assert.ok(await upcoming.locator('.appointment-date').count()>0);
 const today=page.locator('[data-widget=appointments]');if(process.env.BENTO_EXPECT_TODAY==='1')assert.ok(await today.locator('.appointment-name').count()>0);
 const insight=page.locator('[data-widget=insight]');assert.equal(await insight.locator('.widget-top, svg, p').count(),0);assert.equal(await insight.getByRole('heading').count(),1);
 const availability=page.locator('[data-widget=availability]');assert.ok(await availability.locator('.availability-preview').isVisible());assert.ok(await availability.locator('[data-slot]').count()<=2);assert.match(await availability.innerText(),/Consulta de prueba/);
 await mkdir('docs/evidence',{recursive:true});
 for(const [width,height,name] of [[1440,1000,'desktop'],[768,1024,'tablet'],[390,844,'mobile']]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'docs/evidence/bento-preview-'+name+'.png',fullPage:true});}
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
