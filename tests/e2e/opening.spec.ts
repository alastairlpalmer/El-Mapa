import { expect, test } from '@playwright/test';

const FILM = '/?renderer=canvas&opening=on';

test('the opening film plays, and goes to the front door by itself', async ({ page }) => {
  test.slow(); // With no GPU, the globe is slow.
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(FILM);
  const film = page.getByTestId('opening');
  await expect(film).toHaveAttribute('data-ready', 'true');
  await expect(film).toContainText('Rosa is lost inside a magic map');
  await expect(film).toContainText('Every Spanish word', { timeout: 40_000 });
  await expect(film).toHaveCount(0, { timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'Start' }).last()).toBeFocused();
  expect(errors).toEqual([]);
});

test('"Skip" and Escape go to the game at once', async ({ page }) => {
  const film = page.getByTestId('opening');
  const actions = [
    () => page.getByRole('button', { name: 'Skip' }).click(),
    () => page.keyboard.press('Escape'),
  ];
  for (const action of actions) {
    await page.goto(FILM);
    await expect(film).toHaveAttribute('data-ready', 'true');
    await action();
    await expect(film).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Start' }).last()).toBeVisible();
  }
});

test('with reduced motion there is one still picture, and it waits for the player', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(FILM);
  const film = page.getByTestId('opening');
  await expect(film).toHaveAttribute('data-still', 'true');
  await expect(film).toContainText('Learn Spanish to find her');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(film).toHaveCount(0);
});

test('with no picture of the world, the game opens without the film', async ({ page }) => {
  await page.route('**/art/opening/world.webp', (route) => route.abort());
  await page.goto(FILM);
  await expect(page.getByRole('button', { name: 'Start' }).last()).toBeVisible();
  await expect(page.getByTestId('opening')).toHaveCount(0);
});

test('a touch turns the sound on when the browser waits for one, and the film goes on', async ({
  page,
}) => {
  // A browser that plays no sound before a touch.
  await page.addInitScript(() => {
    let touched = false;
    window.addEventListener('pointerdown', () => (touched = true), true);
    const { resume } = AudioContext.prototype;
    Object.defineProperty(AudioContext.prototype, 'state', {
      get: () => (touched ? 'running' : 'suspended'),
    });
    AudioContext.prototype.resume = function () {
      return touched ? resume.call(this) : Promise.reject(new Error('no touch'));
    };
  });
  await page.goto(FILM);
  const film = page.getByTestId('opening');
  const button = page.getByRole('button', { name: 'Sound on' });
  await expect(button).toBeVisible();
  await film.click({ position: { x: 20, y: 20 } });
  await expect(button).toHaveCount(0);
  await expect(film).toHaveAttribute('data-stage', 'film');
  // Now a touch goes to the game.
  await page.waitForTimeout(700);
  await film.click({ position: { x: 20, y: 20 } });
  await expect(film).toHaveCount(0);
});
