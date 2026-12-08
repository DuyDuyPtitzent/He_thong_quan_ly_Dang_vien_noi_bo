import { expect, test } from '@playwright/test'
test('redirects unauthenticated visits to protected routes to sign in', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await expect(page.getByRole('region', { name: /ĐĂNG NHẬP HỆ THỐNG/i })).toBeVisible()

  await page.goto('/settings')
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await expect(page.getByRole('region', { name: /ĐĂNG NHẬP HỆ THỐNG/i })).toBeVisible()

  await page.goto('/missing-page')
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await expect(page.getByRole('region', { name: /ĐĂNG NHẬP HỆ THỐNG/i })).toBeVisible()
})
