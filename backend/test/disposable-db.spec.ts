import { afterEach, describe, expect, it } from 'vitest'
import { moCoSoDuLieuKiemThu } from './disposable-db'

const original = { run: process.env.KIEM_THU_RUN_ID, connection: process.env.KET_NOI_CO_SO_DU_LIEU }
afterEach(() => {
  for (const [key, value] of [['KIEM_THU_RUN_ID', original.run], ['KET_NOI_CO_SO_DU_LIEU', original.connection]]) {
    if (value === undefined) delete process.env[key!]
    else process.env[key!] = value
  }
})

describe('Disposable DB identity trước khi kết nối', () => {
  it('từ chối thiếu run identity', async () => {
    delete process.env.KIEM_THU_RUN_ID
    await expect(moCoSoDuLieuKiemThu()).rejects.toThrow('Thiếu danh tính')
  })
  it('từ chối host, database, role và tham số ngoài lượt chạy', async () => {
    const run = 'a'.repeat(32)
    const name = 'kiem_thu_' + run
    process.env.KIEM_THU_RUN_ID = run
    for (const url of [
      'postgresql://ptit_dev:secret@127.0.0.1:55432/quan_ly_dang_vien_dev',
      `postgresql://${name}:secret@remote:5432/${name}`,
      `postgresql://ptit_dev:secret@127.0.0.1:5432/${name}`,
      `postgresql://${name}:secret@127.0.0.1:5432/${name}?options=-csearch_path=public`,
    ]) {
      process.env.KET_NOI_CO_SO_DU_LIEU = url
      await expect(moCoSoDuLieuKiemThu()).rejects.toThrow('Từ chối kết nối')
    }
  })
})
