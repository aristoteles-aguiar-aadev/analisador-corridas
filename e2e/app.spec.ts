import { expect, test } from '@playwright/test'

test('importa oferta compartilhada e mantém a URL limpa', async ({ page }) => {
  const text = encodeURIComponent('UberX\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km')
  await page.goto(`/#import=${text}`)

  await page.getByLabel('Custo por km').fill('0,75')
  await page.getByRole('button', { name: 'Salvar configurações' }).click()

  await expect(page.getByText('R$/Km')).toBeVisible()
  await expect(page).toHaveURL('/')
  await expect(page.getByText('Oferta Boa')).toBeVisible()
})

test('carrega o shell da aplicação sem rede após a primeira visita', async ({ page, context }) => {
  await page.goto('/')
  await page.getByLabel('Custo por km').fill('0,75')
  await page.getByRole('button', { name: 'Salvar configurações' }).click()
  await expect(page.getByRole('button', { name: 'Selecionar captura' })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('button', { name: 'Selecionar captura' })).toBeVisible()
})
