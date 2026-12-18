import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const require=createRequire(root+'/package.json');
const {createServer}=await import(pathToFileURL(require.resolve('vite')));
const {chromium}=require('playwright-core');
const server=await createServer({configFile:false,root,appType:'custom',server:{host:'127.0.0.1',port:0}});
server.middlewares.use((req,res,next)=>{
  if(req.url!=='/')return next();
  res.setHeader('Content-Type','text/html');
  res.end('<section data-panel="cash-flow"><button id="cash-flow-new">Nuevo</button><button id="cash-flow-refresh">Actualizar</button><p id="cash-flow-message" hidden></p><div id="cash-flow-content"></div></section><script type="module">import {installCashFlow} from "/modules/cash-flow/client.ts";installCashFlow({modal:()=>{},close:()=>{},notify:()=>{}});</script>');
});
await server.listen();
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>console.log('PAGE ERROR',error.message));
  const requests=[];
  let release;
  const paused=new Promise(resolve=>{release=resolve;});
  let failNext=false;
  const summary=params=>({from:'2026-01-01',to:'2026-12-19',months:Number(params.get('months')),currency:'CLP',timezone:'America/Santiago',monthly:[{month:'2026-12',incomeMinor:100,expenseMinor:40}],expenseCategories:[],incomeCategories:[],entries:[],pagination:{page:1,totalPages:1,totalEntries:0,filter:params.get('kind')}});
  await page.route('**/api/saas/cash-flow?*',async route=>{
    const params=new URL(route.request().url()).searchParams;
    requests.push(Object.fromEntries(params));
    if(params.get('months')==='12'&&params.get('kind')==='all')await paused;
    if(failNext){failNext=false;await route.fulfill({status:503,json:{error:'Error de prueba'}});return;}
    await route.fulfill({json:summary(params)}).catch(()=>{});
  });
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port);
  await page.locator('#cash-flow-period').waitFor();
  await Promise.all([
    page.waitForRequest(request=>request.url().includes('months=12')),
    page.locator('#cash-flow-period').selectOption('12'),
  ]);
  await page.locator('[data-cash-flow-filter="expense"]').click();
  await page.locator('[data-cash-flow-filter="expense"][aria-pressed="true"]').waitFor();
  assert.deepEqual(requests.at(-1),{months:'12',page:'1',kind:'expense'});
  release();
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#cash-flow-period').inputValue(),'12');
  assert.equal(await page.locator('[data-cash-flow-filter="expense"]').getAttribute('aria-pressed'),'true');
  failNext=true;
  await page.locator('[data-cash-flow-filter="income"]').click();
  await page.getByText('Error de prueba',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-cash-flow-filter="expense"]').getAttribute('aria-pressed'),'true');
  await page.locator('#cash-flow-refresh').click();
  await page.locator('#cash-flow-content:not([aria-busy])').waitFor();
  assert.deepEqual(requests.at(-1),{months:'12',page:'1',kind:'expense'});
  console.log('PASS rapid period/filter changes preserve the latest selection, ignore stale responses and recover after errors');
} finally {await browser.close();await server.close();}
