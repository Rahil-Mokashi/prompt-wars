import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('sample runs through the pipeline, renders action cards and has no axe violations', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try a sample' }).click();

  await expect(page.getByRole('heading', { name: 'What to do now' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Call 112 now' })).toBeVisible();
  await expect(page.locator('.card').first()).toBeVisible();
  await expect(page.getByText('Checked against built-in guidance')).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('typing a danger phrase shows stored guidance without calling the pipeline', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel(/Describe the situation/).fill('papa saans nahi le raha');
  await expect(page.getByText('You mentioned: not breathing')).toBeVisible();
  await page.getByLabel(/Describe the situation/).fill('hello');
  await expect(page.getByText('You mentioned')).toBeHidden();
});

test('stored guidance stays on screen when the AI call fails', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(/Describe the situation/).fill('saap ne kaat liya [mock-fail]');
  await page.getByRole('button', { name: 'Analyse' }).click();
  await expect(page.getByRole('alert')).toContainText('call 112 now');
  await expect(page.getByRole('heading', { name: 'Snakebite' })).toBeVisible();
  await expect(page.getByText('You mentioned: a snakebite')).toBeVisible();
});
