import { expect, test } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] } })

test('첫 방문 선택 저장과 메뉴에서 다시 보기', async ({ page }) => {
  await page.goto('/menu')
  const welcome = page.getByRole('dialog', { name: '튜토리얼을 보시겠어요?' })
  await expect(welcome).toBeVisible()
  await welcome.getByRole('button', { name: '다시 보지 않기' }).click()
  await page.reload()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const replay = page.getByRole('button', { name: '튜토리얼 다시 보기' })
  await replay.click()
  await expect(page.getByRole('dialog', { name: '국내와 미국 시장을 오가세요' })).toBeVisible()
  await expect(page.locator('.market-tabs button').filter({ hasText: '미국주식' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(replay).toBeFocused()
  await expect(page).toHaveURL(/\/menu$/)
})

const targets = [
  '.market-tabs', '.finder-stocks > article', '.topic-assessment .disease-evidence > p:nth-child(2)',
  '.comparison-card-grid > article', '.performance-share-visual', '.health-peers .comparison-card', '#question',
]

test('실제 화면의 단계별 강조와 완료 후 방문 페이지 복귀', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 660 })
  await page.goto('/search?q=농심')
  const origin = page.url()
  const dialog = page.getByRole('dialog')
  const submitted: string[] = []
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().endsWith('/ai/discover')) submitted.push(request.url())
  })
  await dialog.getByRole('button', { name: '튜토리얼 보기' }).click()
  for (const [index, selector] of targets.entries()) {
    await expect(dialog.getByText(`${index + 1} / ${targets.length}`)).toBeVisible()
    const target = page.locator(selector).first()
    await expect(target).toBeVisible()
    const ring = dialog.locator('.tour-ring')
    await expect.poll(async () => {
      const [anchor, frame, speech] = await Promise.all([target.boundingBox(), ring.boundingBox(), dialog.locator('.tour-coach').boundingBox()])
      return !!(anchor && frame && speech && Math.abs(anchor.x - frame.x - 5) < 2
        && Math.abs(anchor.y - frame.y - 5) < 2 && Math.abs(anchor.width + 10 - frame.width) < 2
        && frame.y + frame.height <= speech.y && frame.y > 0)
    }).toBe(true)
    await expect.poll(() => dialog.locator('.tour-character').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await expect(ring).toHaveCSS('animation-name', 'none', { pseudo: 'after' })
    if (index === targets.length - 1) {
      await expect(target).toHaveAttribute('placeholder', '나트륨이 낮은 라면을 찾고 싶어요.')
      await expect(target).toHaveValue('')
    }
    if (index === 1) {
      await dialog.getByRole('button', { name: '이전' }).click()
      await expect(dialog.getByText('1 / 7')).toBeVisible()
      await dialog.getByRole('button', { name: '다음' }).click()
    }
    await dialog.getByRole('button', { name: index === targets.length - 1 ? '완료' : '다음' }).click()
  }
  await expect(dialog).toHaveCount(0)
  expect(submitted).toHaveLength(0)
  await expect(page).toHaveURL(origin)
  await expect(page.getByRole('textbox', { name: '기업·상품 검색' })).toHaveValue('농심')
  await page.reload()
  await expect(page.getByRole('heading', { name: '통합 검색' })).toBeVisible()
  await expect(dialog).toHaveCount(0)
})
