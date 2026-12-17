/** Open optional HUD drawers using the same summary clicks as the player. */
export async function revealDetailsFor(target) {
  await target.waitFor({ state: 'attached' });
  for (let depth = 0; depth < 12; depth++) {
    const closed = target.locator('xpath=ancestor::details[not(@open)]');
    if (await closed.count() === 0) return;
    // A nested summary is hidden until its outer drawer opens. Choose the
    // visible ancestor summary instead of depending on XPath axis ordering.
    let opened = false;
    for (const summary of await closed.locator(':scope > summary').all()) {
      if (!await summary.isVisible()) continue;
      await summary.click();
      opened = true;
      break;
    }
    if (!opened) throw new Error('No visible summary can open the requested HUD control');
  }
  throw new Error('Too many nested HUD drawers');
}

export async function clickUiAction(page, name) {
  const selector = `[data-action="${name}"]`;
  const visible = page.locator(`${selector}:visible`);
  // Some creature shortcuts also have an intentionally hidden legacy copy.
  const target = await visible.count() ? visible.first() : page.locator(selector).first();
  await revealDetailsFor(target);
  await target.click();
  // Campaign drivers may send movement, open the editor or export immediately
  // after a milestone. Use the same skip control as a player in that case.
  if (['gate', 'continue-era', 'found-tribe', 'tribe-next', 'machine-next', 'city-found', 'space-launch'].includes(name)) {
    await skipPassage(page);
  }
}

export async function skipPassage(page) {
  const skip = page.locator('[data-action="skip-passage"]');
  if (await skip.count()) {
    await skip.click();
    await page.locator('#ui[data-mode="game"]').waitFor({ state: 'attached' });
  }
}
