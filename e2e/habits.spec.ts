import { expect, test } from '@playwright/test';
import { seed } from './seed';

test.describe('habits', () => {
  test('creates a habit from Today and it appears due', async ({ page }) => {
    await seed(page, { days: 10, todayCompleted: 'none' });
    await page.goto('/today');
    await page.getByTestId('new-habit').click();
    await expect(page.getByRole('dialog', { name: 'New habit' })).toBeVisible();

    await page.getByTestId('habit-name').fill('Cold shower');
    await page.getByRole('radio', { name: 'Hard' }).click();
    await page.getByRole('radio', { name: 'Morning' }).click();
    await page.getByTestId('habit-save').click();

    await expect(page.getByRole('dialog')).toBeHidden();
    const row = page.locator('[data-habit-name="Cold shower"]');
    await expect(row).toBeVisible();
    await expect(row).toContainText('+40 XP');
    await expect(row).toContainText('Hard');
  });

  test('validates required fields', async ({ page }) => {
    await seed(page, { days: 3 });
    await page.goto('/today?new=1');
    await expect(page.getByRole('dialog', { name: 'New habit' })).toBeVisible();
    await page.getByTestId('habit-save').click();
    await expect(page.getByRole('alert')).toHaveText('Give your habit a name.');
    await page.getByTestId('habit-name').fill('Pages');
    await page.getByRole('radio', { name: 'Quantity' }).click();
    await page.getByTestId('habit-save').click();
    await expect(page.getByRole('alert')).toHaveText('Set a target amount.');
  });

  test('completing a habit awards XP, updates the score and can be undone', async ({
    page,
  }) => {
    await seed(page, { days: 20, todayCompleted: 'none' });
    await page.goto('/today');

    const row = page.locator('[data-habit-name="Meditate"]');
    await expect(row).toHaveAttribute('data-completed', 'false');
    await row.getByRole('button', { name: 'Complete Meditate' }).click();
    await expect(row).toHaveAttribute('data-completed', 'true');
    await expect(
      row.getByRole('button', { name: 'Undo Meditate' }),
    ).toBeVisible();

    // Score and header streak reflect the completion.
    await page.goto('/');
    const score = page.getByTestId('daily-score');
    await expect(score).not.toHaveText('—');
    const before = Number(await score.textContent());
    expect(before).toBeGreaterThan(0);

    // Undo from Home.
    await page
      .locator('[data-habit-name="Meditate"]')
      .getByRole('button', { name: 'Undo Meditate' })
      .click();
    await expect(page.locator('[data-habit-name="Meditate"]')).toHaveAttribute(
      'data-completed',
      'false',
    );
    await expect(score).not.toHaveText(String(before));
  });

  test('focus mode completes a duration habit', async ({ page }) => {
    await seed(page, { days: 5, todayCompleted: 'none' });
    await page.goto('/focus/h_read');
    await expect(page.getByRole('heading', { name: 'Read' })).toBeVisible();
    await expect(page.getByText('30:00')).toBeVisible();
    await page.getByTestId('focus-complete').click();
    await expect(page).toHaveURL(/\/today$/);
    await expect(page.locator('[data-habit-name="Read"]')).toHaveAttribute(
      'data-completed',
      'true',
    );
  });
});
