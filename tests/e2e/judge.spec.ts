import { expect,test } from '@playwright/test';

test('judge transport uses Jira HTTP boundary and the real engine, retains only open-view history',async({page})=>{
  await page.goto('/');
  await expect(page.getByText('Project DEMO',{exact:true})).toBeVisible();
  await expect(page.getByText(/session-only history/)).toBeVisible();
  await page.getByRole('button',{name:'Import / refresh project'}).click();
  await expect(page.getByText(/Imported 10 authorized issues/)).toBeVisible();
  await page.getByLabel('Scenario name').fill('Golden judge scenario');
  await page.getByRole('button',{name:'Validate and preview'}).click();
  await expect(page.getByText(/Preview ready/)).toBeVisible();
  await page.getByRole('button',{name:'Save scenario and run simulation'}).click();
  await expect(page.getByText('80%',{exact:true})).toBeVisible();
  await expect(page.getByText(/Saved run completed with 8 unique impacted issues/)).toBeVisible();
  await page.getByRole('button',{name:/Use recommendation:/}).click();
  await page.getByRole('checkbox',{name:/DEMO-C/}).uncheck();
  await page.getByRole('button',{name:'Save recovery and comparison'}).click();
  await expect(page.getByText('70 pp')).toBeVisible();
  await page.getByRole('tab',{name:'Runs (1)'}).click();
  const download=page.waitForEvent('download'); await page.getByRole('button',{name:'Export report'}).click();
  expect((await download).suggestedFilename()).toMatch(/chaos-engine-.*\.csv/);
  const calls=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('judgeApiCalls')??'[]') as string[]);
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.every(c=>c==='GET /rest/api/3/project/DEMO'||c==='POST /rest/api/3/search/jql')).toBeTruthy();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Import a project snapshot to begin'})).toBeVisible();
  await expect(page.getByLabel('Snapshot history')).toContainText('No snapshots saved');
});

test('revoked Jira issue access denies history and removes the previously visible graph',async({page})=>{
  await page.goto('/'); await page.getByRole('button',{name:'Import / refresh project'}).click();
  await expect(page.getByRole('heading',{name:'Dependency graph'})).toBeVisible();
  await page.evaluate(()=>sessionStorage.setItem('judgeDeny','1'));
  await page.getByRole('button',{name:'Refresh history'}).click();
  await expect(page.getByRole('alert')).toContainText('Permission denied');
  await expect(page.getByRole('heading',{name:'Dependency graph'})).not.toBeVisible();
  await expect(page.getByRole('heading',{name:'Import a project snapshot to begin'})).toBeVisible();
});
