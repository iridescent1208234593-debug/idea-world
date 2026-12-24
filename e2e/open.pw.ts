import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
})

test('从原版问题进入开放资料和研究主题，分叉后仍能追溯数据版本', async ({ page }) => {
  await page.goto('/#view=map&idea=solar-mismatch&tab=links')
  const detail = page.getByRole('complementary')
  await detail.locator('[data-id="ht-seasonal-energy-storage"]').click()
  await expect(detail.getByRole('heading', { name: '跨季节储能' })).toBeVisible()
  await detail.locator('[data-id="oa-topic-10811"]').click()
  await expect(detail.getByRole('link', { name: /OpenAlex/ })).toHaveAttribute(
    'href',
    'https://openalex.org/T10811',
  )
  await detail.getByRole('button', { name: '分叉方案' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('input[value="oa-topic-10811"]')).toBeChecked()
  await dialog.getByLabel('点子名称').fill('季节供需资料索引')
  await dialog.getByLabel('构想').fill('整理覆盖完整四季的观察数据')
  await dialog.getByLabel('待验证问题').fill('哪些月份缺少记录')
  await dialog.getByLabel('最小验证步骤').fill('按月份汇总记录条数')
  await dialog.getByRole('button', { name: '保存到本地' }).click()
  await page.reload()
  await expect(detail.getByRole('heading', { name: '季节供需资料索引' })).toBeVisible()
  await page.getByRole('button', { name: /我的贡献/ }).click()
  await page.getByRole('button', { name: '预览提案' }).click()
  await expect(dialog.getByRole('textbox')).toHaveValue(/oa-topic-10811 @ open-2026-12/)
})

test('时间线按指定来源排序，合并条目仍保留不同年代与来源', async ({ page }) => {
  await page.goto('/#view=timeline&feed=ht&q=显微镜')
  const row = page.locator('.history-lines > div').filter({ has: page.locator('[data-id="pt-microscope"]') })
  await expect(row.locator('time')).toHaveText('1665年')
  await page.getByLabel('数据来源').selectOption('pt')
  await expect(row.locator('time')).toHaveText('1620年')
  await row.locator('.result').click()
  await expect(page.locator('.source-note').filter({ hasText: '1665' })).toContainText('Human Tech Tree')
  await expect(page.locator('.source-note').filter({ hasText: '1620' })).toContainText('Polytech Tree')
  await page.goBack()
  await expect(page.getByLabel('数据来源')).toHaveValue('pt')
})

test('大类分组、翻页、重载和返回保留查询状态', async ({ page }) => {
  await page.goto('/#view=sources&sources=feeds')
  await page.getByRole('button', { name: 'OpenAlex' }).click()
  await expect(page.getByLabel('数据来源')).toHaveValue('oa')
  await page.getByLabel('来源分类').selectOption({ label: '医学' })
  const first = await page.locator('.db-row').first().getAttribute('data-id')
  await page.getByLabel('下一页').click()
  const next = await page.locator('.db-row').first().getAttribute('data-id')
  expect(first).not.toBe(next)
  await page.reload()
  await expect(page.locator('.db-row').first()).toHaveAttribute('data-id', next!)
  await page.goBack()
  await expect(page.locator('.db-row').first()).toHaveAttribute('data-id', first!)
  await page.goto('/#view=map&idea=oa-field-17')
  await expect(page.locator('.anchor')).toHaveCount(23)
  const neighbours = await page
    .locator('.anchor:not(.current)')
    .evaluateAll((els) => els.map((el) => el.getAttribute('data-id')))
  await page.getByLabel('下一组邻居').click()
  await expect(page.locator('.anchor.current')).toHaveAttribute('data-id', 'oa-field-17')
  expect(await page.locator('.anchor:not(.current)').first().getAttribute('data-id')).not.toBeNull()
  expect(neighbours).not.toContain(
    await page.locator('.anchor:not(.current)').first().getAttribute('data-id'),
  )
})

test('离线成品能查授奖主题、查看原始理由和从属学科', async ({ page, context }) => {
  const file = resolve('dist/index.html')
  test.skip(!existsSync(file), '先运行 npm run build')
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().startsWith('http')) requests.push(r.url())
  })
  await context.setOffline(true)
  await page.goto(pathToFileURL(file).href + '#view=map')
  const q = page.getByLabel('搜索图谱')
  await q.fill('np-physics-2017')
  await q.press('Enter')
  const details = page.getByRole('complementary')
  await expect(details).toContainText('引力波')
  await expect(details).toContainText('gravitational waves')
  await details.locator('[data-id="oa-topic-10463"]').click()
  await expect(details.locator('.source-note')).toContainText('OpenAlex')
  expect(requests).toEqual([])
})
