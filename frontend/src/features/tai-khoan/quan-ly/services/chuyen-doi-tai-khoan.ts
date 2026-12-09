import type { TaiKhoan } from '../../api/tai-khoan.api'
import type { BanGhiTaiKhoan, TrangThaiTaiKhoan, HoSoDangVien } from '../../types/tai-khoan.models'

export function chuyenSangHoSoDangVien(hoSo: NonNullable<TaiKhoan['hoSoDangVien']>): HoSoDangVien {
  return {
    id: hoSo.ma,
    code: hoSo.maHoSoNoiBo,
    name: hoSo.hoVaTen,
    cccd: hoSo.cccd,
    coQuyenXemCccd: hoSo.coQuyenXemCccd,
    birthDate: hoSo.ngaySinh ?? null,
    chiBoHienTai: hoSo.chiBoHienTai ?? 'Chưa ghi nhận Chi bộ',
    maChiBo: hoSo.maChiBoHienTai,
    group: hoSo.toHienTai ?? null,
    status: hoSo.trangThai,
  }
}

export function chuyenSangBanGhiTaiKhoan(row: TaiKhoan): BanGhiTaiKhoan {
  return {
    id: row.maTaiKhoan,
    login: row.tenDangNhap,
    email: row.email ?? '',
    status: row.trangThai as TrangThaiTaiKhoan,
    createdAt: row.ngayTao,
    updatedAt: row.ngayCapNhat,
    lastLogin: row.dangNhapCuoiLuc,
    lockedUntil: row.khoaDen,
    canDoiMatKhau: row.doiMatKhauLanDau,
    hoSo: row.hoSoDangVien ? chuyenSangHoSoDangVien(row.hoSoDangVien) : null,
    cacPhanCong: row.phamViPhanCong.map((item) => ({
      vaiTro: item.tenVaiTro,
      scope: item.loaiPhamVi === 'TOAN_HE_THONG' ? 'Toàn hệ thống'
        : item.loaiPhamVi === 'CAY_DON_VI' ? `Cây đơn vị: ${item.tenDonViGoc ?? ''}`
          : item.loaiPhamVi === 'DON_VI_CHI_DINH' ? `Đơn vị: ${item.donViChiDinh.join(', ')}`
            : 'Cá nhân',
      expiresAt: item.ngayHieuLucDen,
      active: true,
    })),
    cacPhienDangNhap: [],
    audit: [],
    deletable: true,
  }
}
