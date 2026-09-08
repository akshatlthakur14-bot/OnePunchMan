import { expect, test } from '@playwright/test';
import { clearStorage } from './seed';

test.describe('onboarding', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('redirects a new user to onboarding and creates starter habits', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/welcome$/);
    await expect(
      page.getByRole('heading', { name: 'What are you forging?' }),
    ).toBeVisible();

    // Continue is disabled until an area is picked.
    const next = page.getByTestId('onboarding-next');
    await expect(next).toBeDisabled();
    await page.getByRole('button', { name: 'Fitness' }).click();
    await page.getByRole('button', { name: 'Mind' }).click();
    await next.click();

    await expect(
      page.getByRole('heading', { name: 'How ambitious are you?' }),
    ).toBeVisible();
    await page.getByRole('radio', { name: /Balanced/ }).click();
    await next.click();

    await expect(
      page.getByRole('heading', { name: 'Your starter habits' }),
    ).toBeVisible();
    await expect(page.getByText('5 selected')).toBeVisible();
    // Deselect one.
    await page.getByRole('button', { name: /Journal/ }).click();
    await expect(page.getByText('4 selected')).toBeVisible();
    await next.click();

    await expect(
      page.getByRole('heading', { name: 'Name your forger' }),
    ).toBeVisible();
    await page.getByTestId('onboarding-name').fill('Ava');
    await page.getByTestId('onboarding-finish').click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Ava's forge")).toBeVisible();
    await expect(page.getByTestId('level-number')).toHaveText('1');
    await expect(page.getByTestId('habit-row')).toHaveCount(4);

    // Persisted: reload keeps the user.
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('habit-row')).toHaveCount(4);
  });
});
