import assert from 'node:assert/strict';

export async function checkShell(page, base, capture) {
  const shellPositions = new Map();
  for (const path of ['/app/configuracion', '/app/agendamiento/servicios', '/app', '/app/agendamiento', '/app/agendamiento/reservas-publicas', '/app/asistente']) {
    await page.goto(base + path);
    await page.locator('#main-menu-trigger').waitFor();
    assert.equal(new URL(page.url()).pathname, path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1025, 390, 768, 320, 1440]) {
      await page.setViewportSize({width, height:919});
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const result = await page.evaluate(() => {
        const offsets = Array.from(document.querySelectorAll('.workspace-tabs button'), button => {
          const range = document.createRange();
          range.selectNodeContents(button);
          const text = range.getBoundingClientRect(), box = button.getBoundingClientRect();
          return Math.abs(text.x + text.width/2 - box.x - box.width/2);
        });
        const tabs = document.querySelector('.workspace-tabs').getBoundingClientRect();
        const header = document.querySelector('.workspace-header').getBoundingClientRect();
        return {offsets, shell:[header.x,header.y,header.width,header.height,tabs.x,tabs.y,tabs.width,tabs.height], background:getComputedStyle(document.body).backgroundColor,
          tabsBelowHeader:tabs.top >= header.bottom, overflow:document.documentElement.scrollWidth-innerWidth};
      });
      if (shellPositions.has(width)) assert.deepEqual(result.shell, shellPositions.get(width), path+' consistent shell '+width);
      else shellPositions.set(width,result.shell);
      assert.equal(result.background, 'rgb(255, 255, 255)', path);
      assert.ok(result.tabsBelowHeader, path+' tabs below header '+width);
      assert.equal(result.offsets.length,2);
      assert.ok(result.offsets.every(x=>x<1), JSON.stringify({path,width,result}));
      if(result.overflow) console.log(path,width,await page.evaluate(()=>Array.from(document.querySelectorAll("body *")).filter(el=>el.getBoundingClientRect().right>innerWidth).slice(0,8).map(el=>el.tagName+"."+el.className)));
      assert.equal(result.overflow,0,path+' overflow '+width);
      if (path !== '/app/configuracion') continue;
      await page.locator('#notifications-trigger').click();
      await page.locator('#notifications-panel').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#notifications-panel').waitFor({state:'hidden'});
      await page.locator('#main-menu-trigger').click();
      const row = page.locator('#main-menu .menu-unavailable');
      await row.waitFor();
      assert.ok(await row.isDisabled());
      const [icon,label,badge] = await Promise.all(['svg','span','small'].map(tag=>row.locator(tag).boundingBox()));
      if (capture) await capture(page,width);
      assert.ok(icon.x+icon.width < label.x && label.x+label.width < badge.x, 'Spacing '+width);
      assert.ok(Math.abs(label.y+label.height/2-badge.y-badge.height/2)<2,'Alignment '+width);
      assert.ok(await page.locator('#main-menu').evaluate(el=>el.scrollWidth<=el.clientWidth));
      await page.keyboard.press('Escape');
      await page.locator('#main-menu').waitFor({state:'hidden'});
      assert.ok(await page.locator('#main-menu-trigger').evaluate(el=>document.activeElement===el));
    }
    if(path==='/app/configuracion'){
      const title=await page.title();
      await page.locator('#tab-today').press('ArrowRight');
      await page.locator('#pane-assistant').waitFor();
      await page.goBack();
      await page.locator('#pane-management').waitFor();
      assert.equal(await page.title(), title);
      assert.equal(await page.locator('#tab-today').getAttribute('aria-selected'),'true');
      await page.locator('#tab-today').click();
    }
    console.log('OK',path);
  }
}
