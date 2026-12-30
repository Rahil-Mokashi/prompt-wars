import { expect, test } from '@playwright/test';
import { chooseLanguage, expectNoAxeViolations, expectNoSidewaysScroll } from './helpers';

const LANGUAGES = [
  {
    name: 'हिन्दी',
    sample: 'नमूना देखें',
    first: 'अभी 112 पर कॉल करें',
    note: 'अनुवाद की जाँच अभी नहीं',
  },
  {
    name: 'मराठी',
    sample: 'नमुना पाहा',
    first: 'आत्ता 112 वर कॉल करा',
    note: 'भाषांतर अजून तपासलेले नाही',
  },
];

for (const { name, sample, first, note } of LANGUAGES) {
  test(`${name}, switch on: still escalates, marks the text unreviewed, offers English`, async ({
    page,
  }) => {
    await page.goto('/');
    await chooseLanguage(page, name);
    await page.getByRole('button', { name: sample }).click();
    await expect(page.locator('.card-now h3')).toHaveText(first);
    await expect(page.locator('.severity-critical')).toBeVisible();
    await expect(page.locator('#lang-note')).toBeHidden();
    await page.locator('.btn-quiet').click();
    const card = page.locator('.steps .card').nth(1);
    await expect(card).toContainText(note);
    await card.locator('.original summary').click();
    await expect(card.locator('.original p')).toContainText('Keep the person still and calm');
    await expectNoAxeViolations(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoSidewaysScroll(page);
  });
}
