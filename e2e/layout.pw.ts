import { test, expect, type Page } from '@playwright/test'

async function inspect(page: Page, name: string) {
  await expect(page.locator('header')).toBeInViewport()
  const overflow = await page.locator('header').evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  if (process.env.ATLAS_SCREENSHOTS) {
    await page.screenshot({
      path: '.playwright/' + name + '.jpg',
      type: 'jpeg',
      quality: 92,
      animations: 'disabled',
      fullPage: true,
    })
  }
}

for (const [width, height] of [
  [1440, 900],
  [1280, 720],
  [390, 844],
  [320, 667],
]) {
  test('首页、图谱、实验与资料库 / ' + width + ' × ' + height, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '点子世界' })).toBeInViewport()
    await expect(page.getByRole('button', { name: '进入图谱' })).toBeInViewport()
    await inspect(page, '01-home-' + width)
    await page.getByRole('button', { name: '进入图谱' }).click()
    await expect(page.locator('.anchor')).toHaveCount(84)
    await page.mouse.move(1, 1)
    await inspect(page, '02-map-' + width)
    const q = page.getByLabel('搜索图谱')
    await q.fill('光伏供需错配')
    await q.press('Enter')
    await expect(page.getByRole('button', { name: '分叉方案' })).toBeInViewport()
    await inspect(page, '03-idea-' + width)
    await page.getByRole('button', { name: /光伏移峰实验/ }).click()
    await expect(page.getByRole('button', { name: '保存实验记录' })).toBeInViewport({ ratio: 0.95 })
    await inspect(page, '04-lab-' + width)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '点子库', exact: true }).click()
    await expect(page.locator('.db-row')).toHaveCount(50)
    await inspect(page, '05-database-' + width)
    expect(await page.pageErrors()).toEqual([])
  })
}
