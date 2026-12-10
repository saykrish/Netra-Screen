import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import {
  createBlurryPng,
  createDarkPng,
  createGoodConjunctivaPng,
} from './helpers/pngFixtures';

test.describe('NetraScreen Healthcare Dashboard E2E', () => {
  test('dashboard, registration, quality rejection, AI scan animation, ONNX results, history, referrals, settings, 360px EN+HI, and offline reload', async ({
    page,
    context,
  }, testInfo) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedRequests: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('requestfailed', (req) => {
      failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`);
    });

    const goodFile = testInfo.outputPath('good.png');
    const blurryFile = testInfo.outputPath('blurry.png');
    const darkFile = testInfo.outputPath('dark.png');
    writeFileSync(goodFile, createGoodConjunctivaPng());
    writeFileSync(blurryFile, createBlurryPng());
    writeFileSync(darkFile, createDarkPng());

    const sampleEyePath = resolve(
      '../data/sample_images/1997_normal_conjunctiva_fig2.jpg',
    );
    const uploadCandidate = existsSync(sampleEyePath) ? sampleEyePath : goodFile;

    // 1. Mobile Dashboard (360 x 800) + offline cache readiness
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');

    await expect(page.getByText('Anemia Screening Dashboard')).toBeVisible();
    await expect(page.getByText('Total Screened')).toBeVisible();
    await expect(page.getByText('High-Risk Cases')).toBeVisible();

    const mobileMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      bodyFontSize: parseFloat(getComputedStyle(document.body).fontSize),
    }));
    expect(mobileMetrics.scrollWidth).toBeLessThanOrEqual(mobileMetrics.innerWidth);
    expect(mobileMetrics.bodyFontSize).toBeGreaterThanOrEqual(16);

    const startBtn = page.getByRole('button', { name: 'Start Screening' });
    const startBox = await startBtn.boundingBox();
    expect(startBox).not.toBeNull();
    expect(startBox!.height).toBeGreaterThanOrEqual(48);

    // Wait for SW precache in Settings before offline test
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('main').getByText('Offline ready')).toBeVisible({ timeout: 25_000 });
    await page.getByRole('link', { name: 'Dashboard' }).click();

    // 2. Patient Registration + age warning
    await startBtn.click();
    await expect(page).toHaveURL(/\/details$/);
    await page.getByLabel('Patient Name or ID *').fill('Test Asha 01');
    await page.getByLabel(/^Age \*/).fill('7');
    await page.getByRole('button', { name: 'Years' }).click();
    await expect(
      page.getByText('Outside model age range (6–59 months)'),
    ).toBeVisible();
    await page.getByLabel('Village / Ward (optional)').fill('Rampur');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Open Camera' }).click();

    // 3. AI Screening: tab bar hidden, quality rejections, scanning animation
    await expect(page).toHaveURL(/\/capture$/);
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toHaveCount(0);

    const fileInput = page.locator('input[type="file"]');

    await fileInput.setInputFiles(blurryFile);
    await expect(page.getByText(/Photo is blurry/i)).toBeVisible();
    await expect(page.getByText(/फ़ोटो धुँधली है/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Analyze Photo' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Retake Photo' }).click();

    await fileInput.setInputFiles(darkFile);
    await expect(page.getByText(/Photo is too dark/i)).toBeVisible();
    await expect(page.getByText(/फ़ोटो बहुत अंधेरी है/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Analyze Photo' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Retake Photo' }).click();

    await fileInput.setInputFiles(uploadCandidate);
    await expect(page.getByText('Photo quality looks clear.')).toBeVisible();
    await page.getByRole('button', { name: 'Analyze Photo' }).click();

    // 4. Results screen: ONNX similarity matches, disclaimer, save
    await expect(page).toHaveURL(/\/result$/);
    await expect(page.getByText('Estimated result • not a diagnosis')).toBeVisible();
    await expect(page.getByText('Model score')).toBeVisible();
    await expect(
      page.getByText(/preliminary screening tool — estimated result only, not a medical diagnosis/i),
    ).toBeVisible();
    await expect(page.getByText('Closest database matches')).toBeVisible();
    if (existsSync(sampleEyePath)) {
      await expect(page.getByText('1997_normal_conjunctiva_fig2.jpg')).toBeVisible();
    }
    await page.getByRole('button', { name: 'Save Record' }).click();
    await expect(page.getByRole('button', { name: 'Record Saved' })).toBeVisible();

    // 5. Referrals & History & Desktop Sidebar check (1280 x 800)
    await page.getByRole('link', { name: 'Referrals' }).click();
    await expect(page).toHaveURL(/\/referrals$/);
    await expect(page.getByText('Test Asha 01')).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByRole('navigation', { name: 'Sidebar navigation' })).toBeVisible();
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(desktopOverflow).toBe(true);

    // 6. Offline mode at 360px in Hindi across History, Settings, Registration, Result
    await page.setViewportSize({ width: 360, height: 800 });
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('banner').getByText('Offline', { exact: true })).toBeVisible();
    await expect(page.getByText('Test Asha 01')).toBeVisible();

    await page.getByRole('button', { name: 'Switch to Hindi' }).click();
    const hindiOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(hindiOverflow).toBe(true);

    await page.getByRole('link', { name: 'इतिहास' }).click();
    await expect(page).toHaveURL(/\/history$/);
    await expect(page.getByText('Test Asha 01')).toBeVisible();

    await page.getByRole('link', { name: 'सेटिंग्स' }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByText('सभी फ़ोटो और रिकॉर्ड इसी डिवाइस पर सुरक्षित रहते हैं।')).toBeVisible();

    await page.getByRole('link', { name: 'जाँच' }).click();
    await expect(page).toHaveURL(/\/details$/);
    await page.getByLabel('नाम या आईडी *').fill('ऑफ़लाइन जाँच 02');
    await page.getByLabel(/^उम्र \*/).fill('24');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'कैमरा खोलें' }).click();

    await page.locator('input[type="file"]').setInputFiles(uploadCandidate);
    await page.getByRole('button', { name: 'फ़ोटो जाँचें' }).click();
    await expect(page).toHaveURL(/\/result$/);
    await expect(page.getByText('अनुमानित परिणाम • निदान नहीं')).toBeVisible();
    await page.getByRole('button', { name: 'रिकॉर्ड सहेजें' }).click();
    await page.getByRole('link', { name: 'डैशबोर्ड' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText('ऑफ़लाइन जाँच 02')).toBeVisible();

    await context.setOffline(false);

    expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
    expect(failedRequests, `Failed network requests: ${failedRequests.join('; ')}`).toEqual([]);
  });
});
