import { expect, test, type Page } from '@playwright/test'

async function picker(page: Page, label: string) {
  const panel = page.getByRole('complementary', { name: '点子详情' })
  await panel.getByRole('button', { name: label, exact: true }).click()
  return page.getByRole('dialog')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/#view=list&idea=dialogue')
})

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
})

test('分叉与证据多选会保留前次选择，搜索框回车不提交表单', async ({ page }) => {
  for (const label of ['分叉方案', '补充证据']) {
    const modal = await picker(page, label)
    const field = modal.getByRole('searchbox')
    const boxes = modal.getByRole('checkbox')
    expect(await boxes.count()).toBeLessThanOrEqual(80)
    await expect(boxes.first()).toBeChecked()
    await field.fill('最后一公里取餐')
    await field.press('Enter')
    await field.fill('xqzvjkhr')
    await expect(modal.getByText('没有其他匹配项')).toBeVisible()
    await expect(modal.getByRole('checkbox', { name: /公共协商/ })).toBeChecked()
    await expect(modal.getByRole('checkbox', { name: /最后一公里取餐/ })).toBeChecked()
    const targets = await modal
      .locator('form')
      .evaluate((form: HTMLFormElement) => new FormData(form).getAll('targets'))
    expect(targets).toEqual(['dialogue', 'route-access'])
    await field.fill('')
    await field.press('ArrowDown')
    await expect(boxes.nth(2)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(boxes.nth(3)).toBeFocused()
    await modal.getByRole('button', { name: '取消' }).click()
  }
})

test('目标和路径端点可搜索，清除条件或重绘后保留已选值', async ({ page }) => {
  const modal = await picker(page, '关联点子')
  const target = modal.getByLabel('目标点子')
  expect(await target.locator('option').count()).toBeLessThanOrEqual(80)
  await expect(target.locator('option[value="dialogue"]')).toHaveCount(0)
  await modal.getByRole('searchbox').fill('望远镜')
  await target.selectOption('pt-telescope')
  await modal.getByRole('searchbox').fill('xqzvjkhr')
  await expect(target).toHaveValue('pt-telescope')
  await modal.getByRole('button', { name: '取消' }).click()

  await picker(page, '找路径')
  await modal.getByLabel('查找出发点').fill('xqzvjkhr')
  await expect(modal.getByLabel('起点')).toHaveValue('dialogue')
  await modal.getByLabel('查找出发点').fill('全球创意协作')
  await modal.getByLabel('查找出发点').press('Enter')
  await modal.getByLabel('查找到达点').fill('相似创意检索')
  await modal.getByLabel('查找到达点').press('Enter')
  await expect(modal.getByLabel('起点')).toHaveValue('collab')
  await expect(modal.getByLabel('终点')).toHaveValue('search')
  await expect(modal.getByText(/途经 1 条关系/)).toBeVisible()
  for (const id of ['start', 'end']) {
    expect(await modal.locator('#' + id + ' option').count()).toBeLessThanOrEqual(80)
  }
  await modal.getByLabel('查找到达点').fill('pt-telescope')
  await modal.getByLabel('查找到达点').press('Enter')
  await expect(modal.getByLabel('终点')).toHaveValue('pt-telescope')
  await expect(modal.getByLabel('起点')).toHaveValue('collab')
})

test('窄屏从目录深处选择节点，并限制到十二个来源', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const modal = await picker(page, '分叉方案')
  const field = modal.getByRole('searchbox')
  const boxes = modal.getByRole('checkbox')
  await expect(modal.locator('[value="pt-telescope"]')).toHaveCount(0)
  await field.fill('pt-telescope')
  await modal.locator('input[value="pt-telescope"]').check()
  await field.fill('')
  await expect(modal.locator('input[value="pt-telescope"]')).toBeChecked()
  for (let i = 2; i < 12; i++) await boxes.nth(i).check()
  await expect(boxes.nth(12)).toBeDisabled()
  await boxes.nth(1).uncheck()
  await expect(boxes.nth(12)).toBeEnabled()
  expect(await modal.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  expect(await boxes.count()).toBeLessThanOrEqual(80)
})
