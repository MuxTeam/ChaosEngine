import { expect, test, type Page } from '@playwright/test';

function mockCalls(page: Page): Promise<string[]> {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('mockCalls') ?? '[]'));
}

test.afterEach(async ({ page }) => {
  const peak = await page.evaluate(() => Number(sessionStorage.getItem('mockPeak')));
  expect(peak, 'Peak simultaneous mock resolver calls').toBe(1);
});

test('synthetic budget block stops startup without retry or polling', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?budgetBlocked');
  const alert = page.getByRole('alert');
  await expect(alert.getByRole('strong')).toHaveText('Resource budget blocked');
  await expect(alert).toContainText('Pause until the project owner verifies resource usage.');
  await page.clock.runFor(60_000);
  await expect(alert).toBeVisible();
  expect(await mockCalls(page)).toEqual(['getContext']);
});

test('mocked Jira workflow imports, analyzes, saves, recovers, reopens and exports', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Chaos Engine' })).toBeVisible();
  await page.getByLabel('Optional project-scoped JQL').fill('assignee is not EMPTY');
  await page.getByRole('button', { name: 'Import / refresh project' }).click();
  await expect(page.getByText(/Imported 10 authorized issues/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dependency graph' })).toBeVisible();
  await expect(page.getByText('DEMO-A', { exact: true }).first()).toBeVisible();
  await expect(page.locator('[aria-label="Snapshot source and coverage"]')).toContainText('Jira project DEMO');

  await page.getByLabel('Scenario name').fill('Golden owner outage');
  await page.getByRole('button', { name: 'Validate and preview' }).click();
  await expect(page.getByRole('heading', { name: 'Structural risk analysis' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recovery recommendations' })).toBeVisible();
  await page.getByRole('button', { name: 'Save scenario and run simulation' }).click();
  await expect(page.getByText('80%', { exact: true })).toBeVisible();
  await expect(page.getByText('20/100')).toBeVisible();
  await expect(page.getByText(/Saved run completed with 8 unique impacted issues/)).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Scenarios (1)' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Runs (1)' })).toBeVisible();

  const directFilter = page.getByLabel('Impact filter');
  await directFilter.selectOption('direct');
  await expect(page.getByText('3 of 10 issues')).toBeVisible();
  await directFilter.selectOption('all');
  await page.getByLabel('Search issues').fill('DEMO-H');
  await page.getByRole('button', { name: /Select DEMO-H/ }).click();
  await expect(page.getByText('DEMO-A → DEMO-D → DEMO-F → DEMO-G → DEMO-H').first()).toBeVisible();
  await page.getByLabel('Search issues').fill('');

  const tableImpact = page.getByLabel('Filter impact table by classification');
  await tableImpact.selectOption('direct');
  await expect(page.getByText('Showing 3 of 8 impacted issues.')).toBeVisible();
  await tableImpact.selectOption('all');
  await page.getByLabel('Filter impact table by priority').selectOption('Unspecified');
  await expect(page.getByText('Showing 8 of 8 impacted issues.')).toBeVisible();

  await page.getByRole('button', { name: /Use recommendation:/ }).click();
  await page.getByRole('checkbox', { name: /DEMO-C/ }).uncheck();
  await page.getByLabel('Recovery resource for DEMO-A').selectOption('beta');
  await page.getByLabel('Recovery resource for DEMO-B').selectOption('beta');
  await page.getByRole('button', { name: 'Save recovery and comparison' }).click();
  await expect(page.getByRole('heading', { name: 'Saved recovery comparison' })).toBeVisible();
  await expect(page.getByText('70 pp')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Comparisons (1)' })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('tab', { name: 'Runs (1)' }).click();
  await page.getByRole('button', { name: 'Export report' }).click();
  expect((await download).suggestedFilename()).toMatch(/chaos-engine-.*\.csv/);

  await page.getByRole('tab', { name: /Scenarios \(\d+\)/ }).click();
  await page.getByRole('button', { name: 'Reopen scenario' }).first().click();
  await expect(page.getByText(/Preview ready/)).toBeVisible();
  await page.getByRole('tab', { name: 'Comparisons (1)' }).click();
  await page.getByRole('button', { name: 'Open comparison' }).click();
  await expect(page.getByText('Recovery comparison opened from saved history.')).toBeVisible();
  const calls = await mockCalls(page);
  const history = ['listScenarios', 'listRuns', 'listComparisons'];
  const analysis = ['analyzeStructuralRisk', 'getRecoveryRecommendations'];
  expect(calls).toEqual([
    'getContext', 'listSnapshots', 'importProject', 'listSnapshots', ...history, ...analysis,
    'saveScenario', 'createRun', ...history, 'createRecoveryScenario', 'createComparison', ...history,
    'exportSavedRun', 'getScenario', ...analysis, 'getComparison',
  ]);
  console.log('Golden workflow resolver calls:', calls.length);
  expect(errors).toEqual([]);
});

test('scenario wizard supports issue delay, issue block and working calendar assumptions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Import / refresh project' }).click();
  await page.getByLabel('Disruption type').selectOption('issue-delay');
  await page.getByLabel('Disruption issue').selectOption('A');
  await page.getByLabel('Analysis mode').selectOption('conditional-timing');
  await page.getByLabel('Calendar start date').fill('2026-12-17');
  await page.getByLabel('Holidays').fill('2026-12-25');
  await page.getByRole('button', { name: 'Validate and preview' }).click();
  await expect(page.getByRole('heading', { name: 'Structural risk analysis' })).toBeVisible();
  await expect(page.getByText(/DEMO-A/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Save scenario and run simulation' }).click();
  await expect(page.getByText(/Schedule unavailable/)).toBeVisible();

  await page.getByRole('tab', { name: 'Runs (1)' }).click();
  await page.getByRole('button', { name: '1. Configure' }).click();
  await page.getByRole('button', { name: 'Reopen run' }).click();
  await expect(page.getByRole('button', { name: '3. Run and recover' })).toHaveAttribute('aria-current', 'step');
  expect((await mockCalls(page)).slice(-3)).toEqual(['getRun', 'analyzeStructuralRisk', 'getRecoveryRecommendations']);

  await page.getByRole('button', { name: '1. Configure' }).click();
  await page.getByLabel('Disruption type').selectOption('issue-blocked');
  await page.getByLabel('Disruption issue').selectOption('B');
  await page.getByRole('button', { name: 'Validate and preview' }).click();
  await expect(page.getByText(/DEMO-B/).first()).toBeVisible();
});

test('history permission denial stops the remaining reads', async ({ page }) => {
  await page.goto('/?fail=listScenarios');
  await page.getByRole('button', { name: 'Import / refresh project' }).click();
  await expect(page.getByRole('alert')).toContainText('Permission denied');
  expect(await mockCalls(page)).toEqual(['getContext', 'listSnapshots', 'importProject', 'listSnapshots', 'listScenarios']);
});

test('permission denial is shown without exposing fixture data', async ({ page }) => {
  await page.goto('/?fail=importProject');
  await page.getByRole('button', { name: 'Import / refresh project' }).click();
  await expect(page.getByRole('alert')).toContainText('Permission denied');
  await expect(page.getByRole('alert')).toContainText('Mocked permission denial');
  await expect(page.getByRole('heading', { name: 'Import a project snapshot to begin' })).toBeVisible();
});

test('mobile layout remains readable and graph navigation is keyboard accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Import / refresh project' }).click();
  const first = page.getByRole('button', { name: /Select DEMO-A/ });
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: /Select DEMO-B/ })).toHaveAttribute('aria-pressed', 'true');
  const viewport = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(viewport.scroll).toBeLessThanOrEqual(viewport.width + 2);
});
