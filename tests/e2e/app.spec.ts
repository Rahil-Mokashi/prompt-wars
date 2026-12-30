import { expect, test } from '@playwright/test';
import { chooseLanguage, expectNoAxeViolations, expectNoSidewaysScroll } from './helpers';

const LANGUAGES = [
  { name: 'English', lang: 'en', sample: 'Try a sample', doNow: 'Do this now' },
  { name: 'हिन्दी', lang: 'hi', sample: 'नमूना देखें', doNow: 'अभी यह करें' },
  { name: 'मराठी', lang: 'mr', sample: 'नमुना पाहा', doNow: 'आत्ता हे करा' },
];

for (const { name, lang, sample, doNow } of LANGUAGES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${name}, ${colorScheme}: sample gives a first step in view, no axe violations`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto('/');
      await chooseLanguage(page, name);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expectNoAxeViolations(page);
      await page.getByRole('button', { name: sample }).click();

      await expect(page.getByRole('heading', { name: doNow })).toBeVisible();
      const first = page.locator('.card-now h3');
      await expect(first).toBeInViewport({ ratio: 1 });
      // The translation switch is off: safety text is English in every language.
      await expect(first).toHaveText('Call 112 now');
      await expect(page.getByText('Critical', { exact: true })).toBeVisible();
      await page.locator('.checked > summary').click();
      await page.locator('.btn-quiet').click();
      await expect(page.locator('.steps .card')).toHaveCount(3);
      await expect(page.locator('.steps .card').nth(1)).toContainText('Keep the person still');
      await expectNoAxeViolations(page);
    });
  }

  test(`${name}: no sideways scroll at 320 px or with double-size text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await chooseLanguage(page, name);
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: sample }).click();
    await page.locator('.btn-quiet').click();
    await expectNoSidewaysScroll(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addStyleTag({ content: 'html { font-size: 212.5% !important }' });
    await expectNoSidewaysScroll(page);
  });
}

test('the language choice is remembered, and is the only thing stored', async ({ page }) => {
  await page.goto('/');
  await chooseLanguage(page, 'मराठी');
  await page.getByRole('button', { name: 'नमुना पाहा' }).click();
  await expect(page.locator('.card-now')).toBeVisible();
  const stored = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  expect(stored).toEqual({ 'sankat-setu-lang': 'mr' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  await expect(page.locator('#lang-note')).toContainText('इंग्रजीत');
});

test('typing a danger phrase in Hindi shows stored guidance, then hides it', async ({ page }) => {
  await page.goto('/');
  const input = page.getByLabel('What is happening?');
  await input.fill('पापा सांस नहीं ले रहे');
  await expect(page.getByText('You mentioned: not breathing')).toBeVisible();
  await expectNoAxeViolations(page);
  await input.fill('hello');
  await expect(page.getByText('You mentioned')).toBeHidden();
});

test('stored guidance stays on screen when the AI call fails', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('What is happening?').fill('saap ne kaat liya [mock-fail]');
  await page.getByRole('button', { name: 'Get help steps' }).click();
  await expect(page.getByRole('alert')).toContainText('call 112 now');
  await expect(page.getByText('You mentioned: a snakebite')).toBeVisible();
  await expect(page.locator('.pier').nth(1)).toHaveAttribute('data-state', 'failed');
});

test('works with the keyboard only', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.getByLabel('What is happening?').focus();
  await page.keyboard.type('my hand is burnt');
  const submit = page.getByRole('button', { name: 'Get help steps' });
  for (let i = 0; i < 6 && !(await submit.evaluate((b) => b === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(submit).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#results')).toBeFocused();
  const next = page.getByRole('button', { name: 'Next step' });
  for (let i = 0; i < 8 && !(await next.evaluate((b) => b === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');
  await expect(page.locator('.card-now h3')).toBeFocused();
  await expect(page.locator('.card-now h3')).toHaveText('Burns and scalds');
});

test('records a voice note and sends it as a file', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Record your voice' }).click();
  await expect(page.getByText('Recording: 1 of 90 seconds')).toBeVisible();
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.locator('#record-audio')).toBeVisible();
  await expect(page.locator('#record-status')).toContainText('Recording added');
  await expectNoAxeViolations(page);
  // No text at all: only the recording makes this input valid.
  await page.getByRole('button', { name: 'Get help steps' }).click();
  await expect(page.locator('.card-now')).toBeVisible();
});

test('a deleted recording is not sent', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Record your voice' }).click();
  await expect(page.getByText('Recording: 1 of 90 seconds')).toBeVisible();
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await page.getByRole('button', { name: 'Delete recording' }).click();
  await expect(page.locator('#record-audio')).toBeHidden();
  await page.getByRole('button', { name: 'Get help steps' }).click();
  await expect(page.getByRole('alert')).toContainText('Add some text');
});

test('a blocked microphone shows a clear message', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Record your voice' }).click();
  await expect(page.locator('#record-status')).toContainText('The microphone is blocked');
});

test('the push rhythm starts on tap and only counts under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByLabel('What is happening?').fill('he is not breathing');
  const count = page.locator('#reflex .pacer-count');
  await expect(count).toHaveText('0');
  await page.locator('#reflex').getByRole('button', { name: 'Start the push rhythm' }).click();
  await expect(count).toHaveText('3');
  const animation = await page
    .locator('#reflex .pacer-pulse')
    .evaluate((node) => getComputedStyle(node).animationName);
  expect(animation).toBe('none');
});

test('prints only the call card', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try a sample' }).click();
  const card = page.locator('.handoff');
  await expect(card).toContainText('Dadar, Mumbai');
  await page.emulateMedia({ media: 'print' });
  await expect(card.locator('dl')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Print' })).toBeHidden();
  await expect(page.locator('.card-now')).toBeHidden();
  await expect(page.locator('#topics')).toBeHidden();
});
