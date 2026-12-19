import { chromium } from 'playwright';
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { scenes, duration } from './narration.mjs';

export const size = {width:1280,height:720};
const studio = readFileSync(new URL('./studio.html',import.meta.url),'utf8');

export async function capture(dir, preview = false) {
  const server = await createServer({mode:'e2e',server:{host:'127.0.0.1',port:4187,strictPort:true,hmr:false}});
  const alias = server.config.resolve.alias.find(a => a.find === '@forge/bridge');
  assert(alias?.replacement.endsWith('/tests/e2e/bridgeMock.ts') ||
    alias?.replacement.endsWith('\\tests\\e2e\\bridgeMock.ts'), 'Missing synthetic bridge');
  const base = 'http://127.0.0.1:4187';
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({channel:process.env.VIDEO_BROWSER || 'chrome'});
    const context = await browser.newContext({viewport:size,serviceWorkers:'block',
      recordVideo:preview ? undefined : {dir,size}});
    const errors = [];
    await context.route('**/*',route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) {
        console.warn('Blocked non-local request:',url.hostname);
        return route.abort();
      }
      if (url.pathname === '/studio') return route.fulfill({contentType:'text/html',body:studio});
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e => errors.push(e.message));
    await page.goto(base+'/studio');
    assert.equal(await page.locator('#label').textContent(),'Synthetic demonstration (local mode)');
    await page.locator('iframe').evaluate(el => { el.src = '/'; });
    const app = page.frameLocator('iframe');
    const button = name => app.getByRole('button',{name,exact:typeof name === 'string'});
    const label = name => app.getByLabel(name);
    const tab = name => app.getByRole('tab',{name});
    const find = css => app.locator(css).first();
    await app.getByText('Project DEMO',{exact:true}).waitFor();
    await page.evaluate(() => document.getElementById('progress').animate(
      [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:270000,fill:'forwards'}));
    const start = performance.now();
    async function at(t) {
      if (!preview) {
        const wait = t*1000 - (performance.now()-start);
        assert(wait > -1800,'Capture behind schedule at '+t);
        await sleep(Math.max(0,wait));
      }
      const scene = scenes.find(s => s.start === t);
      if (scene) {
        console.log(t,scene.title);
        await page.locator('#scene').evaluate((el,text) => {el.textContent = text;},scene.title);
      }
    }
    async function focus(target,zoom=1) {
      await page.locator('#pointer').evaluate(el => {el.style.opacity='0';});
      const x = await target.evaluate(el => {
        el.scrollIntoView({block:'center',inline:'nearest'});
        const r = el.getBoundingClientRect();
        return r.x+r.width/2;
      });
      await page.locator('iframe').evaluate((el,[x,z]) => {
        const dx = Math.min(0,Math.max(1280-1280*z,640-x*z));
        el.style.transform='translate('+dx+'px,'+(273-273*z)+'px) scale('+z+')';
      },[x,zoom]);
      await sleep(620);
    }
    async function mark(target) {
      const r = await target.boundingBox();
      assert(r && r.y>=66 && r.y+r.height<=612,'Target out of shot: '+target);
      await page.locator('#pointer').evaluate((el,r) => Object.assign(el.style,{
        left:r.x-6+'px',top:r.y-72+'px',width:r.width+12+'px',height:r.height+12+'px',opacity:'1'
      }),r);
    }
    async function click(target) {
      await mark(target);
      if (!preview) await sleep(550);
      await target.click();
      await page.locator('#pointer').evaluate(el => {el.style.opacity='0';});
    }
    async function photo(name) {
      if (preview) {
        await sleep(300);
        await page.screenshot({path:join(dir,name+'.png')});
      }
    }
    await at(0);
    await at(20);
    await page.locator('#card').evaluate(el => {el.style.opacity='0';});
    const jql = label('Optional project-scoped JQL');
    await at(25); await focus(jql);
    await mark(jql);
    await at(29); await jql.pressSequentially('assignee is not EMPTY',{delay:preview?0:95});
    await at(34); await click(button('Import / refresh project'));
    await app.getByText(/Imported 10 authorized issues/).waitFor();
    await at(37); await focus(find('[aria-label="Snapshot source and coverage"]'));
    await photo('import');
    await at(45); await focus(find('svg'));
    await photo('graph');
    for (const [t,key] of [[49,'A'],[51,'B'],[54,'F'],[59,'G'],[62,'H'],[65,'F']]) {
      await at(t); await mark(find('#graph-node-'+key));
    }
    await at(70); await focus(find('.wizard-panel'));
    const name = label('Scenario name');
    await mark(name); await name.fill('Golden owner outage');
    await at(73); await mark(label('Disruption owner'));
    assert.equal(await label('Disruption owner').inputValue(),'alpha');
    await at(76); await mark(label('Duration in working days'));
    await at(81); await mark(app.getByRole('combobox',{name:'Analysis mode'})); await photo('form');
    await at(88); await click(button('Validate and preview'));
    await at(90); await focus(find('#risk-title'),1.12);
    await at(95); const save = button('Save scenario and run simulation');
    await focus(save,1.2);
    await at(99); await click(save);
    await app.getByText('80%',{exact:true}).waitFor();
    await at(100); await focus(find('.results-panel > .metrics-row'),1.48);
    await photo('metrics');
    await at(109); const filter = label('Impact filter');
    await focus(filter); await filter.selectOption('direct'); await mark(filter);
    await at(113); await filter.selectOption('all');
    const search = label('Search issues');
    await at(115); await mark(search); await search.fill('DEMO-H');
    const h = button(/Select DEMO-H/);
    await at(118); await focus(h); await click(h); await search.fill('');
    await at(121); await focus(find('.issue-detail')); await photo('path');
    await at(125); await mark(find('.path-evidence'));
    await at(135); const builder = find('.recovery-builder');
    await focus(builder,1.16);
    await at(137); await click(button(/Use recommendation:/));
    await at(140); const c = app.getByRole('checkbox',{name:/DEMO-C/});
    await mark(c); await c.uncheck();
    await at(145); await mark(find('.recovery-choices'));
    for (const [t,key] of [[149,'A'],[152,'B']]) {
      await at(t); const owner = label('Recovery resource for DEMO-'+key);
      await mark(owner); await owner.selectOption('beta');
    }
    await photo('recovery');
    await at(156); await focus(builder,1.1);
    await at(164); const compare = button('Save recovery and comparison');
    await mark(compare);
    await at(169); await click(compare);
    await app.getByText('70 pp',{exact:true}).waitFor();
    await at(170); const result = find('.comparison-card');
    await focus(result,1.46); await photo('comparison');
    await at(178); await mark(result.locator('.metrics-row'));
    await at(186); await mark(app.getByText('70 pp',{exact:true}));
    await at(192); await focus(result,1.22);
    await at(199); await focus(tab(/Runs/),1.45);
    await at(205); await click(tab(/Runs/));
    await at(208); const download = page.waitForEvent('download');
    await click(button('Export report'));
    assert.match((await download).suggestedFilename(),/\.csv$/);
    await at(212); await click(tab(/Scenarios/));
    await at(214); await click(button('Reopen scenario').first());
    await at(216); await focus(find('#review-title'),1.1);
    await at(220); await focus(tab(/Comparisons/),1.4);
    await click(tab(/Comparisons/));
    await at(223); await click(button('Open comparison'));
    await app.getByText('Recovery comparison opened from saved history.').waitFor();
    await at(226); await focus(result,1.36);
    await at(236); await focus(result,1.12);
    const calls = await page.evaluate(() => JSON.parse(sessionStorage.mockCalls));
    assert.equal(calls.length,24);
    assert.deepEqual(errors,[]);
    console.log('Local mock bridge:',calls.length,'calls');
    await at(245);
    await page.evaluate(() => {
      document.querySelector('h1').innerHTML='Can we cover<br>A and B?';
      document.querySelector('small').textContent='CHAOS ENGINE  /  MUXTEAM';
      document.querySelector('p').innerHTML='Synthetic results<br>Live Jira unverified';
      document.getElementById('card').style.opacity='1';
    });
    await at(duration+1);
    const recording = page.video();
    await context.close();
    if (recording) return recording.path();
  } finally {
    await browser?.close();
    await server.close();
  }
}
