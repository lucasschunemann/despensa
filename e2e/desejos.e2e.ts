import { expect, test, type Page } from '@playwright/test'
import { open, swipe, tapCenter } from './helpers'

test.beforeEach(async ({ page }) => {
  await open(page, '&desejos=1')
})

const row = (page: Page, name: string) => page.locator('.swipe', { hasText: name })

test('apagar desejo arrastando para a esquerda', async ({ page }) => {
  await swipe(page, page.locator('.swipe-face').first(), -120)
  await tapCenter(page, page.locator('.swipe-trail').first())
  await expect(page.locator('.swipe')).toHaveCount(4)
})

test('o coração mostra quem quer e alterna', async ({ page }) => {
  const cafeteira = row(page, 'Cafeteira')
  const heart = cafeteira.locator('.want')
  await expect(heart).toHaveAttribute('aria-pressed', 'false')
  await heart.click()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
  await expect(heart.locator('.avatar')).toHaveCount(2)
})

test('editar nome, preço e nível pela folha', async ({ page }) => {
  await row(page, 'Jogo de panelas').locator('.item-name').click()
  const input = page.getByRole('textbox', { name: 'Editar desejo' })
  await input.fill('panelas de ferro 950')
  await page.getByRole('radio', { name: 'quero muito' }).click()
  await page.getByRole('button', { name: 'salvar' }).click()
  await expect(row(page, 'Panelas de ferro')).toContainText('950,00')
  await expect(row(page, 'Panelas de ferro')).toContainText('quero muito')
})

test('realizar arrastando pergunta quanto foi e lança nas contas', async ({ page }) => {
  await swipe(page, page.locator('.swipe-face').first(), 120)
  const dialog = page.getByRole('dialog', { name: /comprou/ })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'lançar nas contas' }).click()
  await expect(page.locator('.toast')).toContainText('lançado nas contas')
  await expect(page.locator('.section-head', { hasText: 'já compramos' })).toContainText('2')
})

test('o cofre diz quando cada desejo sai', async ({ page }) => {
  await expect(page.locator('.summary-note')).toContainText('a fila inteira sai')
  await expect(page.locator('.wish-when').first()).toBeVisible()
})

test('guardar mais por mês adianta a fila na hora', async ({ page }) => {
  const slider = page.getByRole('slider', { name: 'Guardar por mês' })
  await slider.fill('300000')
  // tudo cabe em um mês: sobra um título só
  await expect(page.locator('.wish-when')).toHaveCount(1)
  await slider.fill('0')
  await expect(page.locator('.wish-when')).toHaveCount(0)
  await expect(page.locator('.summary-note')).toContainText('arraste')
})

test('as capas passam com o dedo, e a do meio abre a edição', async ({ page }) => {
  const covers = page.getByRole('group', { name: 'Capas dos desejos' })
  await expect(page.locator('.cover-caption')).toContainText('Abajur de mesa')
  const box = (await covers.boundingBox())!
  const y = box.y + 80
  await page.mouse.move(box.x + 220, y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(box.x + 220 - i * 14, y)
    await page.waitForTimeout(24)
  }
  await page.waitForTimeout(120)
  await page.mouse.up()
  await expect(page.locator('.cover-caption')).toContainText('Cafeteira italiana')
  // soltar o dedo não abriu nada; tocar na capa do meio abre
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await covers.getByRole('button', { name: 'Editar Cafeteira italiana' }).click()
  await expect(page.getByRole('textbox', { name: 'Editar desejo' })).toHaveValue(/Cafeteira/)
})
