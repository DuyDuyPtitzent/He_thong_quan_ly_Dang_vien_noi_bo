import { describe, expect, it } from 'vitest'
import { BadRequestException } from '@nestjs/common'
import { chuanHoaThayDoiHoSo } from '../src/modules/ho-so-dang-vien/chuan-hoa-yeu-cau-cap-nhat'

describe('Chuẩn hóa đề nghị cập nhật hồ sơ', () => {
  it('giữ date-only và chuẩn hóa nullable theo allowlist', () => {
    expect(chuanHoaThayDoiHoSo({
      hoVaTen: '  Nguyễn Văn A  ',
      'thongTinCaNhan.ngaySinh': '2000-02-29',
      'thongTinCaNhan.emailLienHe': null,
    }, ['hoVaTen', 'thongTinCaNhan.ngaySinh', 'thongTinCaNhan.emailLienHe'])).toEqual({
      hoVaTen: 'Nguyễn Văn A',
      'thongTinCaNhan.ngaySinh': '2000-02-29',
      'thongTinCaNhan.emailLienHe': null,
    })
  })

  it('từ chối trường chưa mở, ngày không có thực và field lạ trong địa chỉ', () => {
    const tuChoi = (input: Record<string, unknown>, allowed: string[], message: string) => {
      let error: unknown
      try { chuanHoaThayDoiHoSo(input, allowed) } catch (caught) { error = caught }
      expect(error).toBeInstanceOf(BadRequestException)
      expect((error as BadRequestException).getStatus()).toBe(400)
      expect((error as BadRequestException).getResponse()).toMatchObject({
        maLoi: 'DU_LIEU_KHONG_HOP_LE', thongBao: expect.stringContaining(message),
      })
    }
    tuChoi({ hoVaTen: 'A' }, [], 'không được mở')
    tuChoi({
      'thongTinCaNhan.ngaySinh': '2001-02-29',
    }, ['thongTinCaNhan.ngaySinh'], 'Ngày tháng')
    tuChoi({
      'diaChi.QUE_QUAN': { maQuyen: 'khong-hop-le' },
    }, ['diaChi.QUE_QUAN'], 'trường không được phép')
  })
})
