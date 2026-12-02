import { test, expect, APIRequestContext } from '@playwright/test';

function getTodayDateString(): string {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTomorrowDateString(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function resetTestState(request: APIRequestContext) {
  for (const date of [getTodayDateString(), getTomorrowDateString()]) {
    const listRes = await request.get(`/api/v1/tasks?date=${date}`);
    if (listRes.ok()) {
      const json = await listRes.json();
      for (const task of json.data ?? []) {
        await request.delete(`/api/v1/tasks/${task.id}`);
      }
    }
  }
  await request.post('/api/v1/capacity/reset-guard');
  await request.patch('/api/v1/capacity/settings', {
    data: { availableHours: 4.0, focusFactor: 0.7 },
  });
}

test.describe('Loadrim Core Guardrail E2E', () => {
  test.beforeEach(async ({ request }) => {
    await resetTestState(request);
  });

  test.afterEach(async ({ request }) => {
    await resetTestState(request);
  });

  test('exposes health check, SEO metadata, robots, sitemap, and manifest', async ({
    page,
    request,
  }) => {
    const health = await request.get('/api/v1/health');
    expect(health.status()).toBe(200);
    const healthBody = await health.json();
    expect(healthBody.status).toBe('ok');
    expect(healthBody.database).toBe('connected');

    const [robots, sitemap, manifest] = await Promise.all([
      request.get('/robots.txt'),
      request.get('/sitemap.xml'),
      request.get('/manifest.webmanifest'),
    ]);
    expect(robots.status()).toBe(200);
    expect(sitemap.status()).toBe(200);
    expect(manifest.status()).toBe(200);

    await page.goto('/');
    await expect(page).toHaveTitle(/Loadrim/);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Loadrim' })).toBeVisible();
  });

  test('blocks overload via TradeoffModal, executes 25m micro-split, and advances sprint on completion', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    const progressBar = page.getByRole('progressbar');
    await expect(progressBar.getByText('2h 48m')).toBeVisible();

    const input = page.getByLabel('Fast Ingestion (<10s)');
    await input.fill('Architecture Review');
    await page.getByRole('button', { name: '90m' }).click();
    await page.getByRole('button', { name: 'P1' }).click();

    const createRes = page.waitForResponse(
      (r) => r.url().includes('/api/v1/tasks') && !r.url().includes('/check') && r.status() === 201
    );
    await page.getByRole('button', { name: 'Add' }).click();
    await createRes;

    await expect(progressBar.getByText('1h 18m')).toBeVisible();

    // Trigger Hard Capacity Gate with another 90m task (90 + 90 = 180 > 168)
    await input.fill('Deep Refactor');
    await page.getByRole('button', { name: '90m' }).click();

    const checkRes = page.waitForResponse(
      (r) => r.url().includes('/api/v1/tasks/check') && r.status() === 200
    );
    await page.getByRole('button', { name: 'Add' }).click();
    await checkRes;

    const tradeoffDialog = page.getByRole('dialog');
    await expect(tradeoffDialog).toBeVisible();
    await expect(tradeoffDialog).toContainText('Hard Rim Breach');

    const resolveRes = page.waitForResponse(
      (r) => r.url().includes('/api/v1/tradeoff/resolve') && r.status() === 200
    );
    await tradeoffDialog.getByRole('button', { name: /Commit to 25m kickoff step today/i }).click();
    await resolveRes;

    await expect(tradeoffDialog).toBeHidden();
    // Quick-add input should clear cleanly after tradeoff resolution
    await expect(input).toHaveValue('');
    await expect(page.getByText('[Part 1 - 25m] Deep Refactor').first()).toBeVisible();
    await expect(progressBar.getByText('53m')).toBeVisible();

    // Complete Architecture Review and verify prefilled 90m + auto-advance
    await page.getByRole('button', { name: 'Mark Complete' }).click();
    const completionDialog = page.getByRole('dialog');
    await expect(completionDialog).toBeVisible();
    await expect(completionDialog.getByLabel('How long did it actually take?')).toHaveValue('90');

    const completeRes = page.waitForResponse(
      (r) => r.url().includes('/complete') && r.status() === 200
    );
    await completionDialog.getByRole('button', { name: 'Confirm & Log' }).click();
    await completeRes;

    await expect(page.getByText('Completed Today (1)')).toBeVisible();
    await expect(page.getByText('Target: 25m')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('activates -20% Burnout Guard after 3 consecutive overruns and supports Reset Guard', async ({
    page,
    request,
  }) => {
    const today = getTodayDateString();
    const tasks: Array<{ id: string; calibratedMinutes: number }> = [];
    for (let i = 1; i <= 3; i++) {
      const res = await request.post('/api/v1/tasks', {
        data: {
          title: `Overrun Probe ${i}`,
          estimatedMinutes: 15,
          category: 'coding',
          priority: 'P2',
          scheduledDate: today,
        },
      });
      expect(res.status()).toBe(201);
      const body = await res.json();
      tasks.push({ id: body.data.id, calibratedMinutes: body.data.calibratedMinutes });
    }

    // Complete each task with +20m above its calibrated estimate so overrun is deterministic
    for (const t of tasks) {
      const compRes = await request.post(`/api/v1/tasks/${t.id}/complete`, {
        data: { actualMinutes: t.calibratedMinutes + 20 },
      });
      expect(compRes.status()).toBe(200);
    }

    await page.goto('/');
    const rimRegion = page.getByRole('region', { name: 'Daily Capacity Rim Meter' });
    await expect(page.getByText('Burnout Guard Active (-20% Capacity Cap)')).toBeVisible();
    // 168m * 0.8 = 134m = 2h 14m total cap
    await expect(rimRegion.getByText('2h 14m')).toBeVisible();

    const resetRes = page.waitForResponse(
      (r) => r.url().includes('/api/v1/capacity/reset-guard') && r.status() === 200
    );
    await page.getByRole('button', { name: 'Reset Guard' }).click();
    await resetRes;

    await expect(page.getByText('Burnout Guard Active (-20% Capacity Cap)')).toBeHidden();
    await expect(rimRegion.getByText('2h 48m')).toBeVisible();
  });

  test('shows live ghost preview on RimMeter while drafting and toggles Dark/Light theme', async ({
    page,
  }) => {
    await page.goto('/');

    const input = page.getByLabel('Fast Ingestion (<10s)');
    await input.fill('Draft System Spec');
    await page.getByRole('button', { name: '90m' }).click();
    await expect(page.getByText(/Draft \(\+90m\) fits safely/i)).toBeVisible();

    await page.getByLabel('Custom minutes').fill('180');
    await expect(page.getByText(/Draft \(\+180m\) breaches rim by 12m/i)).toBeVisible();

    // Toggle to light theme and confirm data-theme updates and persists across reload
    await page.getByRole('button', { name: /Switch to light theme/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});
