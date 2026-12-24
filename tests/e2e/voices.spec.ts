import { expect, test } from '@playwright/test';
import { skipArrival } from './player';

/** Some browsers have no Spanish voice, or no speech at all. The voice files must play there. */
test('Spanish lines play with no speech engine in the browser', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Window.prototype, 'speechSynthesis');
    Reflect.deleteProperty(window, 'speechSynthesis');
    const w = window as unknown as { heard: number[] };
    w.heard = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('ended', () => w.heard.push(this.duration), { once: true });
      return play.call(this);
    };
  });
  await page.goto('/?renderer=canvas');
  expect(await page.evaluate(() => 'speechSynthesis' in window)).toBe(false);
  await page.getByRole('button', { name: 'Start' }).first().click();
  await skipArrival(page);
  await page.locator('.ticket__input').fill('Alex');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.locator('.ticket__choice-button[data-value="m"]').click();
  await page.getByRole('button', { name: 'Go to Villaluz' }).click();
  await page.locator('.dock__primary').click();

  // The first line plays by itself. The button plays it again.
  const heard = () => page.evaluate(() => (window as unknown as { heard: number[] }).heard);
  await expect.poll(async () => (await heard()).length).toBeGreaterThan(0);
  const before = (await heard()).length;
  await page.locator('.prompt [data-audio="normal"]').click();
  await expect.poll(async () => (await heard()).length).toBeGreaterThan(before);
  for (const seconds of await heard()) expect(seconds).toBeGreaterThan(0.3);
});
