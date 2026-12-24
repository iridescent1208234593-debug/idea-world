import { expect, test, type Page } from '@playwright/test'

const detail = (page: Page) => page.getByRole('complementary', { name: '点子详情' })

async function search(page: Page, title: string) {
  const input = page.getByLabel('搜索图谱')
  await input.fill(title)
  await expect(page.locator('.matches').getByRole('button').first()).toContainText(title)
  await input.press('Enter')
  await expect(detail(page).getByRole('heading', { name: title, exact: true })).toBeVisible()
}

async function importFile(page: Page, file: string) {
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: '导入', exact: true }).click()
  await (await chooser).setFiles(file)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '进入图谱' }).click()
})

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
})

test('搜索、分叉、共享失败证据、重载、预览与跨浏览器交换', async ({ page, browser }, testInfo) => {
  const fork = '补交议题卡'
  const report = '议题卡回收失败'
  const modal = page.getByRole('dialog')
  const panel = detail(page)
  await search(page, '公共协商')
  await panel.getByRole('button', { name: '分叉方案' }).click()
  await expect(modal.getByRole('checkbox', { name: /公共协商/ })).toBeChecked()
  await modal.getByLabel('点子名称').fill(fork)
  await modal.getByLabel('构想').fill('让不能到场的人在会后递交意见')
  await modal.getByLabel('最小验证步骤').fill('统计会议结束后两天收到的卡片')
  await modal.getByLabel('署名').fill('测试志愿者')
  await modal.getByRole('button', { name: '保存到本地' }).click()
  await expect(panel.getByRole('heading', { name: fork })).toBeVisible()

  await panel.getByRole('button', { name: '补充证据' }).click()
  await expect(modal.getByRole('checkbox', { name: new RegExp(fork) })).toBeChecked()
  await modal.getByRole('checkbox', { name: /公共协商/ }).check()
  await modal.getByLabel('资料或实验名称').fill(report)
  await modal.getByLabel('来源链接').fill('https://example.org/field-log')
  await modal.getByLabel('证据类型').selectOption('failure')
  await modal.getByLabel('结果与局限').fill('回收箱提前关闭，无法统计实际参与率。')
  await modal.getByRole('button', { name: '保存到本地' }).click()
  await expect(panel.getByRole('link', { name: report })).toBeVisible()
  await panel.getByRole('button', { name: '公共协商', exact: true }).click()
  await panel.getByRole('button', { name: /^证据/ }).click()
  await expect(panel.getByRole('link', { name: report })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: /我的贡献/ }).click()
  await expect(page.getByText(/测试志愿者/)).toBeVisible()
  const external: string[] = []
  await page.route('https://**/*', (route) => {
    external.push(route.request().url())
    return route.abort()
  })
  await page.getByRole('button', { name: '预览提案' }).first().click()
  const markdown = await modal.getByRole('textbox').inputValue()
  for (const text of [fork, '公共协商', report, '失败记录']) expect(markdown).toContain(text)
  const target = new URL((await modal.getByRole('link', { name: /GitHub/ }).getAttribute('href'))!)
  expect(target.searchParams.get('body')).toBe(markdown)
  await modal.getByRole('button', { name: '关闭弹窗' }).click()
  expect(external).toEqual([])
  await page.unroute('https://**/*')

  const file = testInfo.outputPath('history.json')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 JSON' }).click()
  await (await download).saveAs(file)
  const recipient = await browser.newPage()
  try {
    await recipient.goto('/')
    await recipient.getByRole('button', { name: /我的贡献/ }).click()
    await expect(recipient.getByText('还没有本地贡献')).toBeVisible()
    await importFile(recipient, file)
    await recipient.getByRole('button', { name: '确认导入' }).click()
    await expect(recipient.getByText(report)).toBeVisible()
    await importFile(recipient, file)
    await expect(recipient.getByRole('status')).toContainText('没有新记录')
    await recipient.getByRole('button', { name: '撤销最后一条记录' }).click()
    await recipient.getByRole('button', { name: '确认撤销' }).click()
    await expect(recipient.getByRole('article').getByText(report)).toHaveCount(0)
    await expect(recipient.getByText(fork)).toBeVisible()
    expect(await recipient.pageErrors()).toEqual([])
  } finally {
    await recipient.close()
  }
})

test('修订点子、添加跨领域关系并重新计算路径', async ({ page }) => {
  await search(page, '公共协商')
  const panel = detail(page)
  const modal = page.getByRole('dialog')
  await panel.getByRole('button', { name: '修订' }).click()
  await modal.getByLabel('点子名称').fill('居民公共协商')
  await modal.getByLabel('修订理由').fill('明确参与群体')
  await modal.getByRole('button', { name: '保存到本地' }).click()
  await expect(panel.getByRole('heading', { name: '居民公共协商' })).toBeVisible()
  await panel.getByRole('button', { name: '关联点子' }).click()
  await modal.getByLabel('目标点子').selectOption('biodiversity')
  await modal.getByLabel('关联理由').fill('居民参与选择生态保护区')
  await modal.getByRole('button', { name: '保存到本地' }).click()
  await panel.getByRole('button', { name: /居民参与选择生态保护区/ }).click()
  await panel.getByRole('button', { name: '找路径' }).click()
  await modal.getByLabel('终点').selectOption('dialogue')
  await expect(modal.getByText(/途经 1 条关系/)).toBeVisible()
  await expect(modal.getByRole('button', { name: '居民公共协商' })).toBeVisible()
})

test('调节光伏实验参数，保存后可从关联的储能点子追溯', async ({ page }) => {
  await page.getByRole('button', { name: '清洁能源普及', exact: true }).click()
  const panel = detail(page)
  const modal = page.getByRole('dialog')
  await panel.getByRole('button', { name: /光伏移峰实验/ }).click()
  await modal.getByRole('slider', { name: /移到中午/ }).press('Home')
  await modal.getByRole('slider', { name: /电池容量/ }).press('End')
  await modal.getByText('模拟规则与逐小时明细').click()
  await expect(modal.getByRole('row')).toHaveCount(25)
  await modal.getByRole('button', { name: '保存实验记录' }).click()
  await expect(panel.getByText(/暂无定论/)).toBeVisible()
  const measurement = panel.locator('section').filter({ hasText: 'solar-day-v1' })
  await measurement.getByRole('button', { name: '社区共享储能', exact: true }).click()
  await panel.getByRole('button', { name: /^证据/ }).click()
  await expect(panel.getByRole('link', { name: /移峰 0 度 · 储能 24 度/ })).toBeVisible()
  await expect(panel.getByText(/solar-day-v1/)).toBeVisible()
  await page.getByRole('button', { name: '项目与资料' }).click()
  await page.getByRole('button', { name: '实验与证据' }).click()
  await expect(page.getByRole('link', { name: /移峰 0 度 · 储能 24 度/ })).toBeVisible()
})

test.describe('窄屏触控', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('从时间线筛选里程碑并进入分叉编辑器', async ({ page }) => {
    await page.getByRole('button', { name: '文明时间线' }).tap()
    await page.getByRole('button', { name: '年表', exact: true }).tap()
    await page.getByRole('combobox', { name: '领域' }).selectOption('knowledge')
    await page.getByLabel('数据来源').selectOption('native')
    await page.getByLabel('年代', { exact: true }).selectOption('second')
    await expect(page.getByText('1989年', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: /万维网提案/ }).tap()
    await detail(page).getByRole('button', { name: '分叉方案' }).tap()
    const modal = page.getByRole('dialog')
    await expect(modal.getByRole('checkbox', { name: /万维网提案/ })).toBeChecked()
    const overflow = await modal.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await modal.getByLabel('点子名称').fill('社区超文本档案')
    await modal.getByLabel('构想').fill('用双向链接保存口述史')
    await modal.getByLabel('最小验证步骤').fill('从一条口述记录找到街道历史照片')
    await modal.getByRole('button', { name: '保存到本地' }).tap()
    await expect(detail(page).getByRole('heading', { name: '社区超文本档案' })).toBeInViewport()
  })
})
