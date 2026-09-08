import { expect, test } from '@playwright/test';
import { seed } from './seed';

test.describe('progression', () => {
  test('streak grows when today is completed and shows at-risk otherwise', async ({
    page,
  }) => {
    await seed(page, { days: 12, todayCompleted: 'none', rate: 0.99 });
    await page.goto('/');
    const streak = page.getByTestId('hero-streak');
    await expect(streak).toContainText('at risk');
    const before = Number((await streak.textContent())?.match(/\d+/)?.[0]);
    expect(before).toBeGreaterThanOrEqual(10);

    await page
      .locator('[data-habit-name="Meditate"]')
      .getByRole('button', { name: 'Complete Meditate' })
      .click();
    await expect(streak).not.toContainText('at risk');
    await expect(streak).toContainText(String(before + 1));
  });

  test('a shield can protect a broken streak', async ({ page }) => {
    await seed(page, {
      days: 12,
      todayCompleted: 'none',
      rate: 0.99,
      missYesterday: true,
    });
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Protect your \d+-day streak/ }),
    ).toBeVisible();
    await page.getByTestId('use-shield').click();
    await expect(
      page.getByRole('heading', { name: /Protect your/ }),
    ).toBeHidden();
    const streak = page.getByTestId('hero-streak');
    const n = Number((await streak.textContent())?.match(/\d+/)?.[0]);
    expect(n).toBeGreaterThanOrEqual(10);
  });

  test('level increases when crossing an XP threshold', async ({ page }) => {
    // Level 3 starts at 250 XP; seed just below it with no completions today.
    await seed(page, { days: 2, todayCompleted: 'none', rate: 0, minXP: 245 });
    await page.goto('/');
    await expect(page.getByTestId('level-number')).toHaveText('2');
    await page
      .locator('[data-habit-name="Meditate"]')
      .getByRole('button', { name: 'Complete Meditate' })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Level 3', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByTestId('level-number')).toHaveText('3');
  });

  test('quests, boss, character and analytics render with data', async ({
    page,
  }) => {
    await seed(page, { days: 45 });
    await page.goto('/quests');
    await expect(page.getByTestId('quest-card')).toHaveCount(3);
    await expect(page.locator('#boss-title')).toBeVisible();
    await expect(page.getByText(/First Flame/)).toBeVisible();

    await page.goto('/character');
    await expect(page.getByTestId('attr-fitness')).not.toHaveText('0');
    await expect(page.getByText('Run a half marathon')).toBeVisible();
    await expect(page.getByTestId('goal-progress')).toBeVisible();

    await page.goto('/analytics');
    await expect(
      page.getByRole('img', { name: 'Completion trend line chart' }),
    ).toBeVisible();
    await expect(
      page.getByRole('grid', { name: 'Activity heatmap' }),
    ).toBeVisible();
    await expect(page.getByText('If you keep this pace…')).toBeVisible();

    await page.goto('/coach');
    await expect(page.getByTestId('insight-card').first()).toBeVisible();
  });
});
