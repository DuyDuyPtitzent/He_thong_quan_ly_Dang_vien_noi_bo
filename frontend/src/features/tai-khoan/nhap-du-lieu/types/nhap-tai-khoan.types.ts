export type CheDoNhapTaiKhoan = 'LIEN_KET_HO_SO' | 'DOC_LAP'
export type LoiNhapTaiKhoan = { row: number; field: string; message: string }
export type DongNhapTaiKhoan = { dong: number; tenDangNhap: string; email: string | null; trangThai: string; lienKetHoSo: boolean; hopLe: boolean; daTonTai: boolean; trangThaiTonTai: 'DA_TON_TAI' | 'CHUA_TON_TAI' | 'CHUA_KIEM_TRA'; trangThaiKiemTra: 'HOP_LE' | 'CO_LOI' | 'CHUA_KIEM_TRA_DUOC'; loi: LoiNhapTaiKhoan[] }
export type XemTruocNhapTaiKhoan = { maPhienNhap: string | null; hetHanSauGiay: number; tongSo: number; hopLe: number; coLoi: number; soDaTonTai: number; soDongChuaKiemTra?: number; soTaiKhoanLienKet: number; soTaiKhoanDocLap: number; loi: LoiNhapTaiKhoan[]; loiTep?: { field: string; message: string }[]; duLieu: DongNhapTaiKhoan[] }
export type KetQuaNhapTaiKhoan = { tongSo: number; soTaiKhoanLienKet: number; soTaiKhoanDocLap: number; duLieu: DongNhapTaiKhoan[] }

