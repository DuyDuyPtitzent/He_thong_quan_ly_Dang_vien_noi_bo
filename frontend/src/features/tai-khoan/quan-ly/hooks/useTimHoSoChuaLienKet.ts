import { useEffect, useState } from 'react'
import { taiKhoanApi } from '../../api/tai-khoan.api'
import type { BanGhiTaiKhoan, HoSoDangVien } from '../../types/tai-khoan.models'

export function useTimHoSoChoBieuMau(open: boolean, search: string) {
  const [cacHoSoTimDuoc, datCacHoSoTimDuoc] = useState<HoSoDangVien[]>([])
  useEffect(() => {
    let current = true
    if (!open || search.trim().length < 2) {
      datCacHoSoTimDuoc([])
      return
    }
    const timer = window.setTimeout(() => {
      void taiKhoanApi
        .timHoSo(search.trim())
        .then((rows) => {
          if (current)
            datCacHoSoTimDuoc(
              rows.map((row) => ({
                id: row.ma,
                code: row.maHoSoNoiBo,
                name: row.hoVaTen,
                cccd: null,
                birthDate: null,
                chiBoHienTai: row.chiBoHienTai ?? 'Chưa ghi nhận Chi bộ',
                group: null,
                status: 'Chưa liên kết',
              })),
            )
        })
        .catch(() => {
          if (current) datCacHoSoTimDuoc([])
        })
    }, 250)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [open, search])
  return cacHoSoTimDuoc
}

export function useTimHoSoLienKet(
  open: boolean,
  search: string,
  taiKhoan: Pick<BanGhiTaiKhoan, 'hoSo'> | null,
) {
  const [cacHoSoTimDuoc, datCacHoSoTimDuoc] = useState<HoSoDangVien[]>([])
  useEffect(() => {
    let current = true
    if (!open || search.trim().length < 2) {
      datCacHoSoTimDuoc([])
      return
    }
    const timer = window.setTimeout(() => {
      void taiKhoanApi
        .timHoSo(search.trim())
        .then((rows) => {
          if (!current) return
          const found = rows.map((row) => ({
            id: row.ma,
            code: row.maHoSoNoiBo,
            name: row.hoVaTen,
            cccd: null,
            birthDate: null,
            chiBoHienTai: row.chiBoHienTai ?? 'Chưa ghi nhận Chi bộ',
            group: null,
            status: 'Chưa liên kết',
          }))
          datCacHoSoTimDuoc(
            taiKhoan?.hoSo &&
              `${taiKhoan.hoSo.code} ${taiKhoan.hoSo.name}`
                .toLocaleLowerCase('vi-VN')
                .includes(search.toLocaleLowerCase('vi-VN'))
              ? [taiKhoan.hoSo, ...found]
              : found,
          )
        })
        .catch(() => {
          if (current) datCacHoSoTimDuoc([])
        })
    }, 250)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [taiKhoan, open, search])
  return cacHoSoTimDuoc
}
