import { test, expect } from '@playwright/test'
import { boughs, treeRadius } from '../src/boughs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
})

test('世界树路线可打开里程碑，关闭详情后仍可沿原路线浏览', async ({ page }) => {
  await page.goto('/#view=tree')
  await expect(page.getByRole('heading', { name: '文明世界树' })).toBeVisible()
  await expect(page.locator('.tree-stage canvas')).toBeVisible()
  const stories = page.locator('.tree-stories')
  await stories.getByRole('button', { name: /从玻璃到万维网/ }).click()
  await expect(page).toHaveURL(/trail=web/)
  const telescope = stories.locator('[data-id="ht-the-telescope"]')
  await telescope.click()
  const detail = page.getByRole('complementary')
  await expect(detail.getByRole('heading', { name: '望远镜' })).toBeVisible()
  await expect(detail.locator('.topline')).toContainText('1608年')
  await expect(detail.getByRole('button', { name: '分叉方案' })).toBeEnabled()
  await expect(detail.getByRole('button', { name: '补充证据' })).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(detail).toBeHidden()
  await expect(page).toHaveURL(/trail=web/)
  await expect(telescope).toBeVisible()
})

test('年表和世界树互切保留年代与学科', async ({ page }) => {
  await page.goto('/#view=timeline&era=early&domain=knowledge')
  const rows = page.locator('.history-lines .result')
  const first = await rows.first().getAttribute('data-id')
  await page.getByRole('button', { name: '世界树', exact: true }).click()
  await expect(page).toHaveURL(/view=tree/)
  await expect(page.locator('[data-era="early"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/era=early/)
  await expect(page).toHaveURL(/domain=knowledge/)
  await page.getByRole('button', { name: '年表', exact: true }).click()
  await expect(page).toHaveURL(/view=timeline/)
  await expect(page.getByLabel('年代', { exact: true })).toHaveValue('early')
  await expect(page).toHaveURL(/domain=knowledge/)
  await expect(rows.first()).toHaveAttribute('data-id', first!)
})

test('世界树深链接按选定来源显示年份', async ({ page }) => {
  await page.goto('/#view=tree&feed=ht&q=显微镜&idea=pt-microscope')
  await expect(page.locator('.detail .topline')).toContainText('1665年')
})

test('手机可直接在树上选择学科，工作区不横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#view=tree')
  await expect(page.locator('.tree-stage canvas')).toBeInViewport()
  const overflow = await page.locator('.tree .workspace').evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  await page.locator('.tree-stage [data-domain="space"]').click()
  await expect(page).toHaveURL(/domain=space/)
  await page.getByRole('button', { name: '清除筛选' }).click()
  await page.getByRole('button', { name: /从玻璃到万维网/ }).click()
  await expect(page.locator('.tree-stories p')).toBeInViewport()
  await expect(page.locator('.tree-stories p')).toHaveText('2,038 年 · 4 个学科')
})

test('从年代与学科筛选中点亮前置技术，缩放后仍能点选跨界节点', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#view=tree&era=modern&domain=space&idea=ht-the-telescope')
  const canvas = page.locator('.tree-stage canvas')
  await expect(page.locator('.tree-context > button[data-id="ht-eyeglasses"]')).toBeVisible()
  await page.getByRole('button', { name: '放大', exact: true }).click()
  await expect(page.getByLabel('重置缩放')).toHaveText('120%')
  const { w, h } = await canvas.evaluate((c) => ({ w: c.clientWidth, h: c.clientHeight }))
  const node = {
    id: 'ht-eyeglasses',
    year: 1286,
    domain: 'engineering',
    kind: 'milestone',
    title: '眼镜',
    tags: [],
    summary: '',
    question: '',
    test: '',
  } as const
  const p = boughs([{ ...node, tags: [] }], new Map()).leaves.get(node.id)!
  const r = treeRadius(w, h) * 1.2
  await canvas.click({ position: { x: w / 2 + p.x * r, y: h / 2 + p.y * r } })
  await expect(page.locator('.detail h2')).toHaveText('眼镜')
  await expect(page.locator('.tree-context > button[data-id="ht-the-telescope"]')).toContainText('322 年')
  await expect(page).not.toHaveURL(/domain=|era=/)
  await page.goBack()
  await expect(page.locator('.detail h2')).toHaveText('望远镜')
  await expect(page).toHaveURL(/domain=space/)
})

test('离线世界树支持跨学科路线与年表中同一条目的定位', async ({ page, context }) => {
  const file = resolve('dist/index.html')
  test.skip(!existsSync(file), '先运行 npm run build')
  await context.setOffline(true)
  await page.goto(pathToFileURL(file).href + '#view=tree&trail=web')
  await page.locator('.tree-steps [data-id="ht-the-internet"]').click()
  await expect(page.locator('.tree-context')).toContainText('万维网')
  await page.getByRole('button', { name: '年表', exact: true }).click()
  await expect(page.locator('.history-lines [data-id="ht-the-internet"]')).toBeInViewport()
})

test('窄屏学科名称不重叠、不越过画布边界', async ({ page }) => {
  await page.goto('/#view=tree')
  for (const width of [320, 375, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: width === 320 ? 667 : 816 })
    await expect
      .poll(async () =>
        page.locator('.tree-stage').evaluate((s) => {
          const rect = s.getBoundingClientRect()
          const buttons = [...s.querySelectorAll('[data-branch]')].map((b) => b.getBoundingClientRect())
          return buttons.filter(
            (b, i) =>
              b.left < rect.left ||
              b.top < rect.top ||
              b.right > rect.right ||
              b.bottom > rect.bottom ||
              buttons
                .slice(i + 1)
                .some((c) => c.left < b.right && c.right > b.left && c.top < b.bottom && c.bottom > b.top),
          ).length
        }),
      )
      .toBe(0)
  }
})
