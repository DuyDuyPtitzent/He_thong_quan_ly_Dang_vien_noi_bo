import { test, expect } from '@playwright/test'

test('đăng nhập, xem danh mục theo quyền được cấp và đăng xuất', async ({ page, baseURL }) => {
  const user = process.env.E2E_LOGIN
  const password = process.env.E2E_PASSWORD
  if (!process.env.KIEM_THU_RUN_ID || !user || !password || !baseURL) throw new Error('Chạy E2E bằng runner PostgreSQL disposable.')
  await page.goto('/dang-nhap')
  await page.locator('#ten-dang-nhap').fill(user)
  await page.locator('#mat-khau').fill(password)
  await page.locator('button[type="submit"]').click()
  await expect(page).not.toHaveURL(/dang-nhap/)
  await page.goto('/nam-hoc')
  await expect(page.getByRole('heading', { name: 'Quản lý năm học' })).toBeVisible()
  expect((await page.request.get('/api/v1/nam-hoc')).status()).toBe(200)
  const headers = { Origin: baseURL }
  // A valid payload distinguishes the permission check from validation failure.
  const creation = await page.request.post('/api/v1/nam-hoc', { headers, data: {
    maNamHoc: 'E2E', tenNamHoc: 'Kiểm thử', ngayBatDau: '2030-01-01', ngayKetThuc: '2030-12-31', trangThai: 'DANG_HOAT_DONG',
  } })
  expect(creation.status()).toBe(403)
  expect((await page.request.post('/api/v1/xac-thuc/dang-xuat', { headers })).status()).toBe(200)
  expect((await page.request.get('/api/v1/nam-hoc')).status()).toBe(401)
  await page.reload()
  await expect(page).toHaveURL(/dang-nhap/)
})
