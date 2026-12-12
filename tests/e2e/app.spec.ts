import { test, expect } from '@playwright/test'

test('dashboard loads', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'Your workspace.' }),
  ).toBeVisible()
})

test('recorder navigation works', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', {
    name: 'Recorder',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', { name: 'Create a recording.' }),
  ).toBeVisible()
})

test('library navigation works', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', {
    name: 'My recordings',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', { name: 'My recordings' }),
  ).toBeVisible()
})

test('theme persists after refresh', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', {
    name: 'Toggle color theme',
  }).click()

  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    'light',
  )

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    'light',
  )
})

test('PWA settings are available', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', {
    name: 'Settings',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', { name: 'Install Recly' }),
  ).toBeVisible()

  await expect(
    page.getByRole('heading', { name: 'Browser compatibility' }),
  ).toBeVisible()
})

test('web app manifest is available', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest')

  expect(response.ok()).toBeTruthy()

  const manifest = await response.json()

  expect(manifest.short_name).toBe('Recly')
  expect(manifest.display).toBe('standalone')
})
