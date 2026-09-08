import { test } from '@playwright/test';
import { seed, clearStorage } from './seed';

/**
 * Produces the README screenshots. Only runs when SCREENSHOTS=1:
 *   SCREENSHOTS=1 npx playwright test screenshots --project=desktop --project=mobile
 */
test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to generate');

  const routes: Array<[string, string]> = [
    ['home', '/'],
    ['today', '/today'],
    ['quests', '/quests'],
    ['analytics', '/analytics'],
    ['character', '/character'],
    ['coach', '/coach'],
    ['profile', '/profile'],
    ['focus', '/focus/h_read'],
  ];

  for (const [name, path] of routes) {
    test(name, async ({ page }, info) => {
      await seed(page, { days: 45, minXP: 15400 });
      await page.goto(path);
      await page.waitForTimeout(600);
      const suffix = info.project.name;
      await page.screenshot({
        path: `docs/screenshots/${name}-${suffix}.png`,
        fullPage: suffix === 'desktop' && name !== 'focus',
      });
    });
  }

  test('onboarding', async ({ page }, info) => {
    await clearStorage(page);
    await page.goto('/welcome');
    await page.getByRole('button', { name: 'Fitness' }).click();
    await page.getByRole('button', { name: 'Learning' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `docs/screenshots/onboarding-${info.project.name}.png`,
    });
  });
});
