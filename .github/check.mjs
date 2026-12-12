import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const browser = await chromium.launch();
try {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('http://localhost:8080/');
    for (const width of [320, 375, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 860 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width));
      assert(await page.locator('#projects').isVisible());
    }
    const broken = await page.evaluate(() => Array.from(document.links)
      .filter(a => a.hash && a.origin === location.origin && !document.getElementById(a.hash.slice(1)))
      .map(a => a.href));
    assert.deepEqual(broken, []);
    for (const asset of ['assets/resume.pdf', 'assets/css/styles.css', 'assets/favicon.svg', 'assets/og-image.png']) {
      assert((await context.request.get(new URL(asset, page.url()).href)).ok(), asset);
    }
    if (javaScriptEnabled) {
      const result = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(result.violations.filter(v => ['serious', 'critical'].includes(v.impact)), []);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
