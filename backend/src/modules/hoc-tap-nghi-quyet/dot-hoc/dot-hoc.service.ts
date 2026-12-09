import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { tongHopBuoiHoc } from './tong-hop-buoi-hoc'
import { Prisma } from '../../../infrastructure/database/generated/prisma/client'
import { DichVuPrisma } from '../../../infrastructure/database/prisma.service'
import { PhanQuyenService } from '../../phan-quyen'
import type { TaiKhoanDaXacThuc } from '../../xac-thuc'
import { DanhMucNghiepVuService } from '../../cau-hinh-he-thong'
import type { DanhSachBuoiHocDto, DanhSachHocTapDto, DanhSachThamGiaDto, SuaBuoiHocDto, SuaDotHocDto, SuaPhanCongNhiemVuDto, TaoBuoiHocDto, TaoDotHocDto, TaoPhanCongNhiemVuDto } from './dot-hoc.dto'

const Q = {
  dotXem: 'HOC_TAP_NGHI_QUYET_DOT_XEM', dotTao: 'HOC_TAP_NGHI_QUYET_DOT_TAO', dotSua: 'HOC_TAP_NGHI_QUYET_DOT_SUA', dotKetThuc: 'HOC_TAP_NGHI_QUYET_DOT_KET_THUC', dotKichHoat: 'HOC_TAP_NGHI_QUYET_DOT_KICH_HOAT',
  buoiXem: 'HOC_TAP_NGHI_QUYET_BUOI_XEM', buoiTao: 'HOC_TAP_NGHI_QUYET_BUOI_TAO', buoiSua: 'HOC_TAP_NGHI_QUYET_BUOI_SUA', buoiQuanLy: 'HOC_TAP_NGHI_QUYET_BUOI_QUAN_LY',
  danhSachXem: 'HOC_TAP_NGHI_QUYET_DANH_SACH_XEM', diemDanhXem: 'HOC_TAP_NGHI_QUYET_DIEM_DANH_XEM', tepTaiXuong: 'HOC_TAP_TEP_TAI_XUONG',
  danhSachQuanLy: 'HOC_TAP_NGHI_QUYET_DANH_SACH_QUAN_LY', ngoaiLeBoSung: 'HOC_TAP_NGHI_QUYET_NGOAI_LE_BO_SUNG', phanCongQuanLy: 'HOC_TAP_NGHI_QUYET_PHAN_CONG_QUAN_LY',
} as const
const ketThuc = new Set(['DA_KET_THUC', 'DA_HUY'])

@Injectable()
export class HocTapNghiQuyetService {
  constructor(@Inject(DichVuPrisma) private readonly prisma: DichVuPrisma, @Inject(PhanQuyenService) private readonly phanQuyen: PhanQuyenService, @Inject(DanhMucNghiepVuService) private readonly danhMuc: DanhMucNghiepVuService) {}

  private async allowed(actor: TaiKhoanDaXacThuc, quyen: string) { return this.phanQuyen.layDonViTrongPhamVi(actor.maTaiKhoan, quyen, actor.maPhien) }
  private phanTrang(query: { trang?: number | string; gioiHan?: number | string }) {
    const trang = Number(query.trang ?? 1)
    const gioiHan = Number(query.gioiHan ?? 10)
    if (!Number.isSafeInteger(trang) || trang < 1 || !Number.isSafeInteger(gioiHan) || gioiHan < 10 || gioiHan > 100 || !Number.isSafeInteger((trang - 1) * gioiHan)) {
      throw new BadRequestException({ maLoi: 'PHAN_TRANG_KHONG_HOP_LE', thongBao: 'Trang phải là số nguyên dương và số dòng mỗi trang phải từ 10 đến 100.' })
    }
    return { trang, gioiHan }
  }
  private async requireSet(actor: TaiKhoanDaXacThuc, quyen: string, ids: string[]) {
    const access = await this.allowed(actor, quyen)
    if (!access.coQuyen || (!access.toanHeThong && ids.some((id) => !access.maDonVi.includes(id)))) throw new ForbiddenException({ maLoi: 'KHONG_DU_PHAM_VI', thongBao: 'Bạn không có quyền trong toàn bộ phạm vi tổ chức được yêu cầu.' })
  }
  private async requireResource(actor: TaiKhoanDaXacThuc, quyen: string, ids: string[]) { await this.requireSet(actor, quyen, ids) }
  private danhSachPhamVi(ids: string[]) { const values = [...new Set(ids)]; if (!values.length || values.length !== ids.length) throw new BadRequestException({ maLoi: 'PHAM_VI_KHONG_HOP_LE', thongBao: 'Phạm vi phải có ít nhất một đơn vị và không được trùng.' }); return values }
  private validateTimes(start: string | Date, end: string | Date, field = 'THOI_GIAN_KHONG_HOP_LE') {
    const a = new Date(start).getTime(), b = new Date(end).getTime()
    if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) throw new BadRequestException({ maLoi: field, thongBao: 'Thời điểm bắt đầu phải trước thời điểm kết thúc.' })
    for (const value of [start, end]) if (typeof value === 'string' && !/(Z|[+-]\d{2}:\d{2})$/i.test(value)) throw new BadRequestException({ maLoi: 'THIEU_MUI_GIO', thongBao: 'Thời gian phải kèm múi giờ ISO-8601.' })
  }
  private donViWhere(access: { coQuyen: boolean; toanHeThong: boolean; maDonVi: string[] }) { return access.toanHeThong ? {} : { phamVi: { some: { maDonVi: { in: access.maDonVi } } } } }
  private async getDot(id: string) { const row = await this.prisma.dotHocNghiQuyet.findUnique({ where: { ma: id }, include: { phamVi: { select: { maDonVi: true } }, namHoc: true, donViToChuc: { include: { tenDonVi: { where: { ngayHieuLucDen: null }, take: 1, orderBy: { ngayHieuLucTu: 'desc' } } } }, nguoiPhuTrach: { select: { ma: true, tenDangNhap: true } } } }); if (!row) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_DOT', thongBao: 'Không tìm thấy đợt học.' }); return row }
  private async getBuoi(id: string) { const row = await this.prisma.buoiHocNghiQuyet.findUnique({ where: { ma: id }, include: { phamVi: { select: { maDonVi: true } }, giaTriHinhThuc: { select: { maGiaTri: true, tenHienThi: true, trangThai: true } }, cauHinhDiemDanh: true, dotHoc: { include: { phamVi: { select: { maDonVi: true } } } }, nguoiPhuTrach: { select: { ma: true, tenDangNhap: true } }, nguoiXacNhanDanhSach: { select: { ma: true, tenDangNhap: true } } } }); if (!row) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_BUOI', thongBao: 'Không tìm thấy buổi học.' }); return row }

  private async layBuoiDanhSach(id: string) {
    const row = await this.prisma.buoiHocNghiQuyet.findUnique({ where: { ma: id }, select: { ma: true, trangThai: true, phamVi: { select: { maDonVi: true } }, phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true, maNguoiXacNhanDanhSach: true, xacNhanDanhSachLuc: true } })
    if (!row) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_BUOI', thongBao: 'Không tìm thấy buổi học.' })
    return row
  }

  private async yeuCauPhamViBuoi(actor: TaiKhoanDaXacThuc, quyen: string, buoi: { phamVi: { maDonVi: string }[] }, themDonVi: string[] = []) {
    if (!buoi.phamVi.length) throw new ConflictException({ maLoi: 'BUOI_CHUA_CO_PHAM_VI', thongBao: 'Buổi học chưa có phạm vi tổ chức để thực hiện nghiệp vụ danh sách/phân công.' })
    await this.requireSet(actor, quyen, [...new Set([...buoi.phamVi.map(unit => unit.maDonVi), ...themDonVi])])
  }

  private async khoaBuoi(tx: Prisma.TransactionClient, id: string) {
    await tx.$queryRaw`SELECT ma_buoi FROM buoi_hoc_nghi_quyet WHERE ma_buoi = ${id}::uuid FOR UPDATE`
  }
  private async khoaDotVaKiemTraLichBuoi(tx: Prisma.TransactionClient, maDot: string, batDau: string, ketThucLuc: string, kiemTraTrangThai = false) {
    await tx.$queryRaw`SELECT ma_dot FROM dot_hoc_nghi_quyet WHERE ma_dot = ${maDot}::uuid FOR UPDATE`
    const dot = await tx.dotHocNghiQuyet.findUnique({ where: { ma: maDot }, select: { ngayBatDau: true, ngayKetThuc: true, trangThai: true } })
    if (!dot) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_DOT', thongBao: 'Không tìm thấy đợt học.' })
    if (kiemTraTrangThai && ketThuc.has(dot.trangThai)) throw new ConflictException({ maLoi: 'DOT_KHONG_CHO_PHEP_TAO_BUOI', thongBao: 'Không tạo buổi trong đợt đã kết thúc hoặc đã hủy.' })
    if (new Date(batDau).getTime() < dot.ngayBatDau.getTime() || new Date(ketThucLuc).getTime() > dot.ngayKetThuc.getTime()) throw new BadRequestException({ maLoi: 'BUOI_NGOAI_THOI_GIAN_DOT', thongBao: 'Thời gian buổi học phải nằm trong thời gian đợt học.' })
  }

  private kiemTraBuoiChoPhepDanhSach(trangThai: string) {
    if (ketThuc.has(trangThai)) throw new ConflictException({ maLoi: 'BUOI_KHONG_CHO_PHEP_SUA_DANH_SACH', thongBao: 'Buổi đã kết thúc hoặc hủy, không thể thay đổi danh sách dự kiến.' })
  }

  private trangThaiXacNhan(row: { phienBanDanhSach: number; phienBanDanhSachDaXacNhan: number | null }) {
    if (row.phienBanDanhSachDaXacNhan === null) return 'CHUA_XAC_NHAN'
    return row.phienBanDanhSach === row.phienBanDanhSachDaXacNhan ? 'DA_XAC_NHAN' : 'DA_THAY_DOI_SAU_XAC_NHAN'
  }

  private anhSnapshot(row: { maChiBoSnapshot: string; tenChiBoSnapshot: string; maToSnapshot: string | null; tenToSnapshot: string | null }) {
    return { maChiBoSnapshot: row.maChiBoSnapshot, tenChiBoSnapshot: row.tenChiBoSnapshot, maToSnapshot: row.maToSnapshot, tenToSnapshot: row.tenToSnapshot }
  }

  private async laySinhHoatHieuLuc(tx: Prisma.TransactionClient, maHoSo: string, now: Date) {
    const rows = await tx.lichSuDonViDangVien.findMany({
      where: { maHoSo, ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] },
      orderBy: { ngayHieuLucTu: 'desc' }, take: 2,
      include: {
        hoSoDangVien: { select: { ma: true, maHoSoNoiBo: true, hoVaTen: true, trangThai: true, trangThaiDangVien: true } },
        chiBo: { select: { ma: true, trangThai: true, tenDonVi: { where: { ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] }, orderBy: { ngayHieuLucTu: 'desc' }, take: 1, select: { ten: true } } } },
        to: { select: { ma: true, trangThai: true, tenDonVi: { where: { ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] }, orderBy: { ngayHieuLucTu: 'desc' }, take: 1, select: { ten: true } } } },
      },
    })
    if (rows.length > 1) throw new ConflictException({ maLoi: 'SINH_HOAT_HIEN_TAI_KHONG_XAC_DINH', thongBao: 'Hồ sơ có nhiều bản ghi sinh hoạt hiệu lực; cần xử lý dữ liệu tổ chức trước.' })
    const row = rows[0]
    if (!row || row.hoSoDangVien.trangThai !== 'DANG_HOAT_DONG' || !['DU_BI', 'CHINH_THUC'].includes(row.hoSoDangVien.trangThaiDangVien ?? '') || row.chiBo.trangThai !== 'DANG_HOAT_DONG' || (row.to && row.to.trangThai !== 'DANG_HOAT_DONG') || !row.chiBo.tenDonVi[0]?.ten || (row.to && !row.to.tenDonVi[0]?.ten)) return null
    return { maHoSo: row.maHoSo, maHoSoNoiBo: row.hoSoDangVien.maHoSoNoiBo, hoVaTen: row.hoSoDangVien.hoVaTen, maChiBoSnapshot: row.maChiBo, tenChiBoSnapshot: row.chiBo.tenDonVi[0].ten, maToSnapshot: row.maTo, tenToSnapshot: row.to?.tenDonVi[0]?.ten ?? null }
  }

  private async ghiLichSuDanhSach(tx: Prisma.TransactionClient, input: { buoiId: string; maHoSo: string; action: 'THEM' | 'LOAI' | 'KHOI_PHUC'; before: string | null; after: string; snapshotBefore?: Prisma.InputJsonValue; snapshotAfter?: Prisma.InputJsonValue; actorId: string; correlationId: string }) {
    return tx.lichSuDanhSachThamGia.create({ data: { maBuoi: input.buoiId, maHoSo: input.maHoSo, hanhDong: input.action, trangThaiTruoc: input.before as never, trangThaiSau: input.after as never, snapshotTruoc: input.snapshotBefore, snapshotSau: input.snapshotAfter, maNguoiThucHien: input.actorId, maTuongQuan: input.correlationId } })
  }

  private phanLoaiXungDot(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException({ maLoi: 'DANH_SACH_HOAC_PHAN_CONG_TRUNG', thongBao: 'Bản ghi đã tồn tại hoặc vừa được thay đổi bởi yêu cầu đồng thời.' })
    throw error
  }

  async danhSachDot(actor: TaiKhoanDaXacThuc, query: DanhSachHocTapDto) {
    const access = await this.allowed(actor, Q.dotXem)
    if (!access.coQuyen) throw new ForbiddenException()
    if (query.maDonViToChuc && !access.toanHeThong && !access.maDonVi.includes(query.maDonViToChuc)) throw new ForbiddenException({ maLoi: 'DON_VI_TO_CHUC_NGOAI_PHAM_VI', thongBao: 'Đơn vị tổ chức lọc nằm ngoài Scope của Assignment đang hoạt động.' })
    const pagination = this.phanTrang(query)
    const where: Prisma.DotHocNghiQuyetWhereInput = { ...this.donViWhere(access), ...(query.maDonViToChuc ? { maDonViToChuc: query.maDonViToChuc } : {}), ...(query.trangThai ? { trangThai: query.trangThai as never } : {}), ...(query.maNamHoc ? { maNamHoc: query.maNamHoc } : {}), ...(query.tuKhoa ? { OR: [{ ten: { contains: query.tuKhoa, mode: 'insensitive' } }, { maDot: { contains: query.tuKhoa, mode: 'insensitive' } }] } : {}) }
    const [data, total] = await this.prisma.$transaction([this.prisma.dotHocNghiQuyet.findMany({ where, include: { namHoc: true, phamVi: { select: { maDonVi: true } } }, orderBy: { [query.sapXep ?? 'batDauLuc']: query.thuTu ?? 'desc' }, skip: (pagination.trang - 1) * pagination.gioiHan, take: pagination.gioiHan }), this.prisma.dotHocNghiQuyet.count({ where })])
    const phamViSql = access.toanHeThong ? Prisma.sql`` : Prisma.sql`AND EXISTS (SELECT 1 FROM pham_vi_buoi_hoc_nghi_quyet p WHERE p.ma_buoi=b.ma_buoi AND p.ma_don_vi IN (${access.maDonVi.length ? Prisma.join(access.maDonVi) : Prisma.sql`NULL`}))`
    const rosterSql = access.toanHeThong ? Prisma.sql`` : Prisma.sql`AND r.ma_chi_bo_snapshot IN (${access.maDonVi.length ? Prisma.join(access.maDonVi) : Prisma.sql`NULL`})`
    const cacSoLieu = data.length ? await this.prisma.$queryRaw<Array<{ maDot: string; soBuoi: number; hoanThanh: number; coMat: number; duKien: number }>>`
      SELECT b.ma_dot AS "maDot", COUNT(DISTINCT b.ma_buoi)::int AS "soBuoi",
        COUNT(DISTINCT b.ma_buoi) FILTER (WHERE b.trang_thai='DA_KET_THUC')::int AS "hoanThanh",
        COUNT(k.ma_ket_qua) FILTER (WHERE k.trang_thai='CO_MAT')::int AS "coMat", COUNT(r.ma_ho_so)::int AS "duKien"
      FROM buoi_hoc_nghi_quyet b
      LEFT JOIN danh_sach_tham_gia_buoi_hoc r ON r.ma_buoi=b.ma_buoi AND r.trang_thai='TRONG_DANH_SACH' ${rosterSql}
      LEFT JOIN ket_qua_diem_danh k ON k.ma_buoi=r.ma_buoi AND k.ma_ho_so=r.ma_ho_so
      WHERE b.ma_dot IN (${Prisma.join(data.map(row => row.ma))}) AND b.trang_thai<>'DA_HUY' ${phamViSql}
      GROUP BY b.ma_dot
    ` : []
    const theoMa = new Map(cacSoLieu.map(row => [row.maDot, row]))
    const duLieu = data.map(row => ({ ...row, tongHop: theoMa.get(row.ma) ?? { soBuoi: 0, hoanThanh: 0, coMat: 0, duKien: 0 }, phamVi: access.toanHeThong ? row.phamVi : row.phamVi.filter(unit => access.maDonVi.includes(unit.maDonVi)) }))
    const { trangThai: _trangThai, ...boLocTong } = where
    const [theoTrangThai, tongBuoi] = await Promise.all([
      this.prisma.dotHocNghiQuyet.groupBy({ by: ['trangThai'], where: boLocTong, _count: true }),
      this.prisma.buoiHocNghiQuyet.count({ where: { dotHoc: boLocTong, trangThai: { not: 'DA_HUY' }, ...this.donViWhere(access) } }),
    ])
    return { duLieu, phanTrang: { ...pagination, tongSo: total }, tongHop: { soBuoi: tongBuoi, theoTrangThai: Object.fromEntries(theoTrangThai.map(row => [row.trangThai, row._count])), phamVi: access.toanHeThong ? 'TOAN_HE_THONG' : 'TRONG_SCOPE' } }
  }
  async danhSachTatCaBuoi(actor: TaiKhoanDaXacThuc, query: DanhSachBuoiHocDto) {
    const access = await this.allowed(actor, Q.buoiXem)
    if (!access.coQuyen) throw new ForbiddenException()
    if (query.maDonVi && !access.toanHeThong && !access.maDonVi.includes(query.maDonVi)) throw new ForbiddenException()
    const phamViDotHoc = await this.allowed(actor, Q.dotXem)
    const pagination = this.phanTrang(query)
    const where: Prisma.BuoiHocNghiQuyetWhereInput = {
      ...this.donViWhere(access),
      ...(query.maDonVi ? { phamVi: { some: { maDonVi: query.maDonVi } } } : {}),
      ...(query.hinhThucDiemDanh === 'QR' ? { cauHinhDiemDanh: { choPhepQr: true } } : query.hinhThucDiemDanh === 'BIEU_MAU' ? { cauHinhDiemDanh: { choPhepBieuMau: true } } : {}),
      ...(query.maDot ? { maDot: query.maDot } : {}),
      ...(query.trangThai ? { trangThai: query.trangThai as never } : {}),
      ...(query.hinhThuc ? { hinhThuc: { contains: query.hinhThuc, mode: 'insensitive' } } : {}),
      ...(query.tuLuc || query.denLuc ? { batDauLuc: { ...(query.tuLuc ? { gte: new Date(query.tuLuc) } : {}), ...(query.denLuc ? { lte: new Date(query.denLuc) } : {}) } } : {}),
      ...(query.tuKhoa ? { OR: [{ ten: { contains: query.tuKhoa, mode: 'insensitive' } }, { maBuoi: { contains: query.tuKhoa, mode: 'insensitive' } }] } : {}),
    }
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.buoiHocNghiQuyet.findMany({ where, include: { nguoiPhuTrach: { select: { tenDangNhap: true } }, cauHinhDiemDanh: true, phamVi: { select: { maDonVi: true } }, giaTriHinhThuc: { select: { tenHienThi: true } }, dotHoc: { select: { ma: true, maDot: true, ten: true, maNamHoc: true, namHoc: { select: { tenNamHoc: true } }, phamVi: { select: { maDonVi: true } } } } }, orderBy: { [query.sapXep === 'ten' ? 'ten' : query.sapXep === 'trangThai' ? 'trangThai' : 'batDauLuc']: query.thuTu ?? 'desc' }, skip: (pagination.trang - 1) * pagination.gioiHan, take: pagination.gioiHan }),
      this.prisma.buoiHocNghiQuyet.count({ where }),
    ])
    const soLieu = await tongHopBuoiHoc(this.prisma, access, query, rows.map(row => row.ma))
    const visibleRows = rows.map(row => {
      const { phamVi: _phamViDotHoc, ...dotHoc } = row.dotHoc
      const coTheXemDotHoc = phamViDotHoc.coQuyen && (phamViDotHoc.toanHeThong || _phamViDotHoc.some(unit => phamViDotHoc.maDonVi.includes(unit.maDonVi)))
      return {
        ...row,
        tongHop: soLieu.cacBuoi.find(item => item.ma === row.ma),
        phamVi: access.toanHeThong ? row.phamVi : row.phamVi.filter(unit => access.maDonVi.includes(unit.maDonVi)),
        dotHoc: coTheXemDotHoc ? dotHoc : { ma: dotHoc.ma },
      }
    })
    return { duLieu: visibleRows, phanTrang: { ...pagination, tongSo: total }, tongHop: soLieu.tongHop }
  }
  private async tepChoPhepXem(actor: TaiKhoanDaXacThuc, units: string[], owner: { maDot?: string; maBuoi?: string }) {
    const access = await this.allowed(actor, Q.tepTaiXuong)
    if (!access.coQuyen || (!access.toanHeThong && units.some(unit => !access.maDonVi.includes(unit)))) return []
    return this.prisma.tepDinhKemHocTap.findMany({ where: { ...owner, trangThai: 'DANG_SU_DUNG' }, select: { ma: true, tenTepGoc: true, kieuNoiDung: true, kichThuoc: true, ngayTao: true }, orderBy: { ngayTao: 'desc' } })
  }

  async chiTietDot(actor: TaiKhoanDaXacThuc, id: string) {
    const row = await this.getDot(id)
    await this.requireResource(actor, Q.dotXem, row.phamVi.map(x => x.maDonVi))
    const tepDinhKem = await this.tepChoPhepXem(actor, row.phamVi.map(x => x.maDonVi), { maDot: id })
    return { ...row, tepDinhKem }
  }

  async taoDot(actor: TaiKhoanDaXacThuc, dto: TaoDotHocDto, ip?: string | null) {
    const intent = dto.yDinh ?? 'LUU_BAN_NHAP'
    const units = this.danhSachPhamVi(dto.phamViDonVi); if (!units.includes(dto.maDonViToChuc)) throw new BadRequestException({ maLoi: 'DON_VI_TO_CHUC_NGOAI_PHAM_VI', thongBao: 'Đơn vị tổ chức phải thuộc phạm vi đợt.' })
    await this.requireSet(actor, Q.dotTao, units); this.validateTimes(dto.ngayBatDau, dto.ngayKetThuc)
    if (intent === 'XAC_NHAN_TAO') await this.requireSet(actor, Q.dotKichHoat, units)
    const [namHoc, org, responsible, validUnits] = await Promise.all([
      this.prisma.namHoc.findUnique({ where: { ma: dto.maNamHoc } }),
      this.prisma.donViToChuc.findUnique({ where: { ma: dto.maDonViToChuc }, select: { ma: true, trangThai: true } }),
      dto.maNguoiPhuTrach ? this.prisma.taiKhoanNguoiDung.findFirst({ where: { ma: dto.maNguoiPhuTrach, trangThai: 'DANG_HOAT_DONG' }, select: { ma: true } }) : Promise.resolve(true),
      this.prisma.donViToChuc.count({ where: { ma: { in: units }, trangThai: 'DANG_HOAT_DONG' } }),
    ])
    if (!namHoc) throw new BadRequestException({ maLoi: 'NAM_HOC_KHONG_TON_TAI', thongBao: 'Năm học không tồn tại.' })
    if (intent === 'XAC_NHAN_TAO' && namHoc.trangThai !== 'DANG_HOAT_DONG') throw new BadRequestException({ maLoi: 'NAM_HOC_KHONG_HOAT_DONG', thongBao: 'Chỉ xác nhận tạo đợt trong năm học đang hoạt động.' })
    if (!org || org.trangThai !== 'DANG_HOAT_DONG' || validUnits !== units.length) throw new BadRequestException({ maLoi: 'DON_VI_KHONG_HOP_LE', thongBao: 'Đơn vị không tồn tại hoặc không hoạt động.' })
    if (!responsible) throw new BadRequestException({ maLoi: 'NGUOI_PHU_TRACH_KHONG_HOP_LE', thongBao: 'Tài khoản phụ trách không tồn tại hoặc không hoạt động.' })
    const id = randomUUID(); const maDot = `ND-${id.slice(0, 8).toUpperCase()}`
    try { return await this.prisma.$transaction(async tx => {
      const now = new Date()
      if (intent === 'XAC_NHAN_TAO' && new Date(dto.ngayKetThuc).getTime() <= now.getTime()) throw new BadRequestException({ maLoi: 'DOT_DA_QUA_THOI_GIAN', thongBao: 'Ngày kết thúc đã qua; hãy điều chỉnh lịch trước khi xác nhận tạo đợt.' })
      const initialStatus = intent === 'LUU_BAN_NHAP' ? 'NHAP' : new Date(dto.ngayBatDau).getTime() > now.getTime() ? 'SAP_DIEN_RA' : 'DANG_DIEN_RA'
      const row = await tx.dotHocNghiQuyet.create({ data: { ma: id, maDot, ten: dto.ten, moTa: dto.moTa, maNamHoc: dto.maNamHoc, maDonViToChuc: dto.maDonViToChuc, maNguoiPhuTrach: dto.maNguoiPhuTrach, ngayBatDau: new Date(dto.ngayBatDau), ngayKetThuc: new Date(dto.ngayKetThuc), trangThai: initialStatus, maNguoiTao: actor.maTaiKhoan, phamVi: { create: units.map(maDonVi => ({ maDonVi, maNguoiThem: actor.maTaiKhoan })) } }, include: { phamVi: true, namHoc: true } })
      await this.audit(tx, actor, 'HOC_TAP_DOT_TAO', 'DOT_HOC_NGHI_QUYET', id, null, row, ip)
      if (intent === 'XAC_NHAN_TAO') await this.audit(tx, actor, 'HOC_TAP_DOT_KICH_HOAT', 'DOT_HOC_NGHI_QUYET', id, { trangThai: 'NHAP' }, { trangThai: initialStatus, kichHoatLuc: now, kichHoatCungLucTao: true }, ip)
      return row
    }) } catch (e) { this.dbConflict(e) }
  }

  async kichHoatDot(actor: TaiKhoanDaXacThuc, id: string, ip?: string | null) {
    const before = await this.getDot(id)
    await this.requireResource(actor, Q.dotKichHoat, before.phamVi.map(x => x.maDonVi))
    const now = new Date()
    if (before.ngayKetThuc.getTime() <= now.getTime()) throw new ConflictException({ maLoi: 'DOT_DA_QUA_THOI_GIAN', thongBao: 'Ngày kết thúc đã qua; hãy điều chỉnh lịch trước khi kích hoạt đợt.' })
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT ma_dot FROM dot_hoc_nghi_quyet WHERE ma_dot = ${id}::uuid FOR UPDATE`
      const current = await tx.dotHocNghiQuyet.findUnique({ where: { ma: id }, include: { phamVi: { select: { maDonVi: true } } } })
      if (!current) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_DOT', thongBao: 'Không tìm thấy đợt học.' })
      await this.requireResource(actor, Q.dotKichHoat, current.phamVi.map(x => x.maDonVi))
      if (current.trangThai !== 'NHAP') throw new ConflictException({ maLoi: 'DOT_KHONG_CON_BAN_NHAP', thongBao: 'Chỉ có thể kích hoạt đợt đang ở trạng thái Bản nháp.' })
      const activatedAt = new Date()
      if (current.ngayKetThuc.getTime() <= activatedAt.getTime()) throw new ConflictException({ maLoi: 'DOT_DA_QUA_THOI_GIAN', thongBao: 'Ngày kết thúc đã qua; hãy điều chỉnh lịch trước khi kích hoạt đợt.' })
      const [namHoc, organizer, responsible, activeUnits] = await Promise.all([
        tx.namHoc.findUnique({ where: { ma: current.maNamHoc }, select: { ma: true, trangThai: true } }),
        tx.donViToChuc.findUnique({ where: { ma: current.maDonViToChuc }, select: { ma: true, trangThai: true } }),
        current.maNguoiPhuTrach ? tx.taiKhoanNguoiDung.findFirst({ where: { ma: current.maNguoiPhuTrach, trangThai: 'DANG_HOAT_DONG' }, select: { ma: true } }) : Promise.resolve(true),
        tx.donViToChuc.count({ where: { ma: { in: current.phamVi.map(x => x.maDonVi) }, trangThai: 'DANG_HOAT_DONG' } }),
      ])
      if (!namHoc || namHoc.trangThai !== 'DANG_HOAT_DONG' || !organizer || organizer.trangThai !== 'DANG_HOAT_DONG' || !responsible || activeUnits !== current.phamVi.length || !current.phamVi.some(x => x.maDonVi === current.maDonViToChuc)) throw new ConflictException({ maLoi: 'DU_LIEU_DOT_KHONG_HOP_LE', thongBao: 'Dữ liệu năm học, đơn vị, phạm vi hoặc người phụ trách không còn hợp lệ; hãy chỉnh sửa trước khi kích hoạt.' })
      const nextStatus = current.ngayBatDau.getTime() > activatedAt.getTime() ? 'SAP_DIEN_RA' : 'DANG_DIEN_RA'
      const updated = await tx.dotHocNghiQuyet.update({ where: { ma: id }, data: { trangThai: nextStatus, maNguoiCapNhat: actor.maTaiKhoan } })
      await this.audit(tx, actor, 'HOC_TAP_DOT_KICH_HOAT', 'DOT_HOC_NGHI_QUYET', id, { trangThai: current.trangThai }, { trangThai: updated.trangThai, kichHoatLuc: activatedAt }, ip)
      return updated
    })
  }

  async suaDot(actor: TaiKhoanDaXacThuc, id: string, dto: SuaDotHocDto, ip?: string | null) {
    const before = await this.getDot(id); await this.requireResource(actor, Q.dotSua, before.phamVi.map(x => x.maDonVi))
    if (ketThuc.has(before.trangThai)) throw new ConflictException({ maLoi: 'TRANG_THAI_KHONG_CHO_PHEP', thongBao: 'Không thể sửa đợt đã kết thúc hoặc đã hủy.' })
    const units = dto.phamViDonVi === undefined ? before.phamVi.map(x => x.maDonVi) : this.danhSachPhamVi(dto.phamViDonVi)
    if (dto.phamViDonVi && (await this.prisma.buoiHocNghiQuyet.count({ where: { maDot: id } }) || await this.prisma.tepDinhKemHocTap.count({ where: { maDot: id } }))) throw new ConflictException({ maLoi: 'PHAM_VI_DOT_DA_PHAT_SINH_DU_LIEU', thongBao: 'Không thể đổi phạm vi đợt sau khi đã phát sinh buổi học hoặc tệp đính kèm.' })
    const orgId = dto.maDonViToChuc ?? before.maDonViToChuc
    if (!units.includes(orgId)) throw new BadRequestException({ maLoi: 'DON_VI_TO_CHUC_NGOAI_PHAM_VI', thongBao: 'Đơn vị tổ chức phải thuộc phạm vi đợt.' })
    await this.requireSet(actor, Q.dotSua, [...new Set([...before.phamVi.map(x => x.maDonVi), ...units])])
    const start = dto.ngayBatDau ?? before.ngayBatDau.toISOString(), end = dto.ngayKetThuc ?? before.ngayKetThuc.toISOString(); this.validateTimes(start, end)
    if (dto.maNamHoc && !await this.prisma.namHoc.findUnique({ where: { ma: dto.maNamHoc }, select: { ma: true } })) throw new BadRequestException({ maLoi: 'NAM_HOC_KHONG_TON_TAI', thongBao: 'Năm học không tồn tại.' })
    if (dto.maNguoiPhuTrach && !await this.prisma.taiKhoanNguoiDung.findFirst({ where: { ma: dto.maNguoiPhuTrach, trangThai: 'DANG_HOAT_DONG' }, select: { ma: true } })) throw new BadRequestException({ maLoi: 'NGUOI_PHU_TRACH_KHONG_HOP_LE', thongBao: 'Tài khoản phụ trách không tồn tại hoặc không hoạt động.' })
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT ma_dot FROM dot_hoc_nghi_quyet WHERE ma_dot = ${id}::uuid FOR UPDATE`
      if (dto.ngayBatDau || dto.ngayKetThuc) {
        const hienTai = await tx.dotHocNghiQuyet.findUnique({ where: { ma: id }, select: { ngayCapNhat: true } })
        if (!hienTai || hienTai.ngayCapNhat.getTime() !== before.ngayCapNhat.getTime()) throw new ConflictException({ maLoi: 'DOT_VUA_THAY_DOI', thongBao: 'Đợt học vừa thay đổi. Vui lòng tải lại trước khi lưu.' })
        if (await tx.buoiHocNghiQuyet.count({ where: { maDot: id, OR: [{ batDauLuc: { lt: new Date(start) } }, { ketThucLuc: { gt: new Date(end) } }] } })) throw new BadRequestException({ maLoi: 'THOI_GIAN_DOT_VI_PHAM_BUOI_CON', thongBao: 'Thời gian đợt học phải bao trọn các buổi học đã có.' })
      }
      if (dto.phamViDonVi && (await tx.buoiHocNghiQuyet.count({ where: { maDot: id } }) || await tx.tepDinhKemHocTap.count({ where: { maDot: id } }))) throw new ConflictException({ maLoi: 'PHAM_VI_DOT_DA_PHAT_SINH_DU_LIEU', thongBao: 'Không thể đổi phạm vi đợt sau khi đã phát sinh buổi học hoặc tệp đính kèm.' })
      const row = await tx.dotHocNghiQuyet.update({ where: { ma: id }, data: { ten: dto.ten, moTa: dto.moTa, maNamHoc: dto.maNamHoc, maDonViToChuc: dto.maDonViToChuc, maNguoiPhuTrach: dto.maNguoiPhuTrach, ngayBatDau: dto.ngayBatDau ? new Date(dto.ngayBatDau) : undefined, ngayKetThuc: dto.ngayKetThuc ? new Date(dto.ngayKetThuc) : undefined, maNguoiCapNhat: actor.maTaiKhoan, ...(dto.phamViDonVi ? { phamVi: { deleteMany: {}, create: units.map(maDonVi => ({ maDonVi, maNguoiThem: actor.maTaiKhoan })) } } : {}) }, include: { phamVi: true, namHoc: true } })
      await this.audit(tx, actor, 'HOC_TAP_DOT_SUA', 'DOT_HOC_NGHI_QUYET', id, before, row, ip); return row
    })
  }
  async chuyenDot(actor: TaiKhoanDaXacThuc, id: string, status: 'DA_KET_THUC' | 'DA_HUY', ip?: string | null) {
    const before = await this.getDot(id); await this.requireResource(actor, Q.dotKetThuc, before.phamVi.map(x => x.maDonVi))
    if (ketThuc.has(before.trangThai)) throw new ConflictException({ maLoi: 'TRANG_THAI_KHONG_CHO_PHEP', thongBao: 'Đợt đã kết thúc hoặc đã hủy.' })
    if (status === 'DA_KET_THUC' && before.trangThai !== 'DANG_DIEN_RA') throw new ConflictException({ maLoi: 'CHUYEN_TRANG_THAI_DOT_KHONG_HOP_LE', thongBao: 'Chỉ kết thúc đợt đang diễn ra.' })
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT ma_dot FROM dot_hoc_nghi_quyet WHERE ma_dot = ${id}::uuid FOR UPDATE`
      const current = await tx.dotHocNghiQuyet.findUnique({ where: { ma: id }, select: { trangThai: true, phamVi: { select: { maDonVi: true } } } })
      if (!current || ketThuc.has(current.trangThai)) throw new ConflictException({ maLoi: 'TRANG_THAI_KHONG_CHO_PHEP', thongBao: 'Đợt đã kết thúc hoặc đã hủy.' })
      await this.requireResource(actor, Q.dotKetThuc, current.phamVi.map(x => x.maDonVi))
      if (status === 'DA_KET_THUC' && current.trangThai !== 'DANG_DIEN_RA') throw new ConflictException({ maLoi: 'CHUYEN_TRANG_THAI_DOT_KHONG_HOP_LE', thongBao: 'Chỉ kết thúc đợt đang diễn ra.' })
      const cacBuoiHoc = await tx.buoiHocNghiQuyet.findMany({ where: { maDot: id }, select: { ma: true, trangThai: true } })
      if (status === 'DA_KET_THUC' && cacBuoiHoc.some(x => !ketThuc.has(x.trangThai))) throw new ConflictException({ maLoi: 'BUOI_CHUA_KET_THUC', thongBao: 'Chỉ kết thúc đợt khi mọi buổi đã kết thúc hoặc đã hủy.' })
      if (status === 'DA_HUY' && cacBuoiHoc.length) throw new ConflictException({ maLoi: 'DOT_DA_CO_BUOI', thongBao: 'Không thể hủy đợt đã có buổi học; chưa có quy tắc hủy dây chuyền được duyệt.' })
      const row = await tx.dotHocNghiQuyet.update({ where: { ma: id }, data: { trangThai: status, maNguoiCapNhat: actor.maTaiKhoan } })
      await this.audit(tx, actor, `HOC_TAP_DOT_${status === 'DA_HUY' ? 'HUY' : 'KET_THUC'}`, 'DOT_HOC_NGHI_QUYET', id, current, row, ip)
      return row
    })
  }

  async danhSachBuoi(actor: TaiKhoanDaXacThuc, dotId: string, query: DanhSachHocTapDto) {
    const dot = await this.getDot(dotId)
    const parentAccess = await this.allowed(actor, Q.dotXem)
    if (!parentAccess.coQuyen || (!parentAccess.toanHeThong && !dot.phamVi.some(x => parentAccess.maDonVi.includes(x.maDonVi)))) throw new NotFoundException()
    const access = await this.allowed(actor, Q.buoiXem)
    const pagination = this.phanTrang(query)
    const where: Prisma.BuoiHocNghiQuyetWhereInput = { maDot: dotId, ...(access.toanHeThong ? {} : { phamVi: { some: { maDonVi: { in: access.maDonVi } } } }), ...(query.trangThai ? { trangThai: query.trangThai as never } : {}), ...(query.tuKhoa ? { OR: [{ ten: { contains: query.tuKhoa, mode: 'insensitive' } }, { maBuoi: { contains: query.tuKhoa, mode: 'insensitive' } }] } : {}) }
    const [duLieu, tongSo] = await this.prisma.$transaction([this.prisma.buoiHocNghiQuyet.findMany({ where, include: { phamVi: { select: { maDonVi: true } }, cauHinhDiemDanh: true }, orderBy: { [query.sapXep === 'ten' ? 'ten' : 'batDauLuc']: query.thuTu ?? 'asc' }, skip: (pagination.trang - 1) * pagination.gioiHan, take: pagination.gioiHan }), this.prisma.buoiHocNghiQuyet.count({ where })])
    const visibleRows = duLieu.map(row => ({ ...row, phamVi: access.toanHeThong ? row.phamVi : row.phamVi.filter(unit => access.maDonVi.includes(unit.maDonVi)) }))
    return { duLieu: visibleRows, phanTrang: { ...pagination, tongSo } }
  }
  async chiTietBuoi(actor: TaiKhoanDaXacThuc, id: string) {
    const row = await this.getBuoi(id)
    const access = await this.allowed(actor, Q.buoiXem)
    if (!access.coQuyen) throw new ForbiddenException()
    const visibleScope = access.toanHeThong ? row.phamVi : row.phamVi.filter(unit => access.maDonVi.includes(unit.maDonVi))
    if (!visibleScope.length) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_BUOI', thongBao: 'Không tìm thấy buổi học.' })
    const phamViDotHoc = await this.allowed(actor, Q.dotXem)
    const coTheXemDotHoc = phamViDotHoc.coQuyen && (phamViDotHoc.toanHeThong || row.dotHoc.phamVi.some(unit => phamViDotHoc.maDonVi.includes(unit.maDonVi)))
    const units = [...new Set([...row.dotHoc.phamVi.map(x => x.maDonVi), ...row.phamVi.map(x => x.maDonVi)])]
    const tepDinhKem = await this.tepChoPhepXem(actor, units, { maBuoi: id })
    return {
      ...row,
      phamVi: visibleScope,
      dotHoc: coTheXemDotHoc ? { ma: row.dotHoc.ma, maDot: row.dotHoc.maDot, ten: row.dotHoc.ten, ngayBatDau: row.dotHoc.ngayBatDau, ngayKetThuc: row.dotHoc.ngayKetThuc } : { ma: row.dotHoc.ma },
      tepDinhKem,
      danhSachDuKien: { trangThai: this.trangThaiXacNhan(row), phienBan: row.phienBanDanhSach, phienBanDaXacNhan: row.phienBanDanhSachDaXacNhan, maNguoiXacNhan: row.maNguoiXacNhanDanhSach, xacNhanLuc: row.xacNhanDanhSachLuc, nguoiXacNhan: row.nguoiXacNhanDanhSach },
    }
  }

  async danhSachThamGia(actor: TaiKhoanDaXacThuc, buoiId: string, query: DanhSachThamGiaDto) {
    const access = await this.allowed(actor, Q.danhSachXem)
    if (!access.coQuyen) throw new ForbiddenException()
    const pagination = this.phanTrang(query)
    const buoi = await this.layBuoiDanhSach(buoiId)
    if ((query.maChiBo && !access.toanHeThong && !access.maDonVi.includes(query.maChiBo)) || (query.maTo && !access.toanHeThong && !access.maDonVi.includes(query.maTo))) throw new ForbiddenException({ maLoi: 'KHONG_DU_PHAM_VI', thongBao: 'Đơn vị lọc không thuộc phạm vi được cấp.' })
    const and: Prisma.DanhSachThamGiaBuoiHocWhereInput[] = []
    if (!access.toanHeThong) and.push({ OR: [{ maChiBoSnapshot: { in: access.maDonVi } }, { maToSnapshot: { in: access.maDonVi } }] })
    if (query.maChiBo) and.push({ maChiBoSnapshot: query.maChiBo })
    if (query.maTo) and.push({ maToSnapshot: query.maTo })
    if (query.tuKhoa) and.push({ hoSo: { is: { OR: [{ hoVaTen: { contains: query.tuKhoa, mode: 'insensitive' } }, { maHoSoNoiBo: { contains: query.tuKhoa, mode: 'insensitive' } }] } } })
    const where: Prisma.DanhSachThamGiaBuoiHocWhereInput = { maBuoi: buoiId, ...(query.trangThai ? { trangThai: query.trangThai as never } : {}), ...(and.length ? { AND: and } : {}) }
    const sort = query.sapXep ?? 'themLuc'
    const direction: Prisma.SortOrder = query.thuTu === 'desc' ? 'desc' : 'asc'
    const orderBy: Prisma.DanhSachThamGiaBuoiHocOrderByWithRelationInput = sort === 'maHoSoNoiBo' ? { hoSo: { maHoSoNoiBo: direction } } : sort === 'hoVaTen' ? { hoSo: { hoVaTen: direction } } : { [sort]: direction }
    const { trang: page, gioiHan: size } = pagination
    const [duLieu, tongSo] = await this.prisma.$transaction([
      this.prisma.danhSachThamGiaBuoiHoc.findMany({ where, orderBy: [orderBy, { ma: 'asc' }], skip: (page - 1) * size, take: size, select: { ma: true, maHoSo: true, trangThai: true, maChiBoSnapshot: true, tenChiBoSnapshot: true, maToSnapshot: true, tenToSnapshot: true, themLuc: true, loaiLuc: true, khoiPhucLuc: true, hoSo: { select: { maHoSoNoiBo: true, hoVaTen: true } } } }),
      this.prisma.danhSachThamGiaBuoiHoc.count({ where }),
    ])
    const resultAccess = await this.allowed(actor, Q.diemDanhXem)
    const visibleResultIds = resultAccess.coQuyen ? duLieu.filter(row => resultAccess.toanHeThong || resultAccess.maDonVi.includes(row.maChiBoSnapshot)).map(row => row.maHoSo) : []
    const resultRows = visibleResultIds.length ? await this.prisma.ketQuaDiemDanh.findMany({ where: { maBuoi: buoiId, maHoSo: { in: visibleResultIds } }, select: { maHoSo: true, trangThai: true, version: true } }) : []
    const ketQuaTheoHoSo = new Map(resultRows.map(row => [row.maHoSo, row]))
    return { duLieu: duLieu.map(row => {
      const canViewResult = resultAccess.coQuyen && (resultAccess.toanHeThong || resultAccess.maDonVi.includes(row.maChiBoSnapshot))
      const result = ketQuaTheoHoSo.get(row.maHoSo)
      return { ma: row.ma, maHoSo: row.maHoSo, maHoSoNoiBo: row.hoSo.maHoSoNoiBo, hoVaTen: row.hoSo.hoVaTen, maChiBoSnapshot: row.maChiBoSnapshot, tenChiBoSnapshot: row.tenChiBoSnapshot, maToSnapshot: row.maToSnapshot, tenToSnapshot: row.tenToSnapshot, trangThai: row.trangThai, themLuc: row.themLuc, loaiLuc: row.loaiLuc, khoiPhucLuc: row.khoiPhucLuc, ...(canViewResult ? { ketQua: result?.trangThai ?? 'CHUA_DIEM_DANH', ketQuaVersion: result?.version ?? null } : {}) }
    }), phanTrang: { trang: page, gioiHan: size, tongSo, tongTrang: Math.ceil(tongSo / size) }, danhSachDuKien: { trangThai: this.trangThaiXacNhan(buoi), phienBan: buoi.phienBanDanhSach, phienBanDaXacNhan: buoi.phienBanDanhSachDaXacNhan, maNguoiXacNhan: buoi.maNguoiXacNhanDanhSach, xacNhanLuc: buoi.xacNhanDanhSachLuc } }
  }

  async khoiTaoDanhSach(actor: TaiKhoanDaXacThuc, buoiId: string, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.yeuCauPhamViBuoi(actor, Q.danhSachQuanLy, buoi)
    const scopeIds = buoi.phamVi.map(unit => unit.maDonVi)
    const correlationId = randomUUID()
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const locked = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: buoiId }, select: { trangThai: true, phamVi: { select: { maDonVi: true } }, phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true } })
      if (!locked) throw new NotFoundException()
      this.kiemTraBuoiChoPhepDanhSach(locked.trangThai)
      await this.yeuCauPhamViBuoi(actor, Q.danhSachQuanLy, locked)
      if (locked.phamVi.some(row => !scopeIds.includes(row.maDonVi)) || scopeIds.some(id => !locked.phamVi.some(row => row.maDonVi === id))) throw new ConflictException({ maLoi: 'PHAM_VI_BUOI_DA_THAY_DOI', thongBao: 'Phạm vi buổi đã thay đổi; hãy tải lại và lập danh sách lại.' })
      const now = new Date()
      const cacDongSinhHoat = await tx.lichSuDonViDangVien.findMany({
        where: { AND: [
          { ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] },
          { OR: [{ maChiBo: { in: scopeIds } }, { maTo: { in: scopeIds } }] },
          { hoSoDangVien: { is: { trangThai: 'DANG_HOAT_DONG', trangThaiDangVien: { in: ['DU_BI', 'CHINH_THUC'] } } } },
        ] },
        orderBy: [{ maHoSo: 'asc' }, { ngayHieuLucTu: 'desc' }],
        include: {
          hoSoDangVien: { select: { ma: true, maHoSoNoiBo: true, hoVaTen: true } },
          chiBo: { select: { ma: true, trangThai: true, tenDonVi: { where: { ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] }, orderBy: { ngayHieuLucTu: 'desc' }, take: 1, select: { ten: true } } } },
          to: { select: { ma: true, trangThai: true, tenDonVi: { where: { ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] }, orderBy: { ngayHieuLucTu: 'desc' }, take: 1, select: { ten: true } } } },
        },
      })
      const candidateIds = [...new Set(cacDongSinhHoat.map(row => row.maHoSo))]
      if (candidateIds.length) {
        const cacSinhHoatDangHieuLuc = await tx.lichSuDonViDangVien.findMany({ where: { maHoSo: { in: candidateIds }, ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] }, select: { maHoSo: true } })
        const counts = new Map<string, number>()
        for (const row of cacSinhHoatDangHieuLuc) counts.set(row.maHoSo, (counts.get(row.maHoSo) ?? 0) + 1)
        if ([...counts.values()].some(count => count > 1)) throw new ConflictException({ maLoi: 'SINH_HOAT_HIEN_TAI_KHONG_XAC_DINH', thongBao: 'Có hồ sơ có nhiều bản ghi sinh hoạt hiệu lực; không thể lập roster an toàn.' })
      }
      const ungVienTheoHoSo = new Map<string, typeof cacDongSinhHoat[number]>()
      for (const row of cacDongSinhHoat) {
        if (ungVienTheoHoSo.has(row.maHoSo)) throw new ConflictException({ maLoi: 'SINH_HOAT_HIEN_TAI_KHONG_XAC_DINH', thongBao: 'Có hồ sơ có nhiều bản ghi sinh hoạt hiệu lực; không thể lập roster an toàn.' })
        if (row.chiBo.trangThai !== 'DANG_HOAT_DONG' || (row.to && row.to.trangThai !== 'DANG_HOAT_DONG')) continue
        if (!row.chiBo.tenDonVi[0]?.ten || (row.to && !row.to.tenDonVi[0]?.ten)) throw new ConflictException({ maLoi: 'THIEU_TEN_DON_VI_HIEU_LUC', thongBao: 'Không tìm thấy tên đơn vị hiệu lực để lưu snapshot.' })
        ungVienTheoHoSo.set(row.maHoSo, row)
      }
      const candidates = [...ungVienTheoHoSo.values()]
      if (!candidates.length) return { soThemMoi: 0, phienBanDanhSach: locked.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(locked), idempotent: true }
      const maHoSos = candidates.map(row => row.maHoSo)
      const existing = await tx.danhSachThamGiaBuoiHoc.findMany({ where: { maBuoi: buoiId, maHoSo: { in: maHoSos } }, select: { maHoSo: true } })
      const existingIds = new Set(existing.map(row => row.maHoSo))
      const missing = candidates.filter(row => !existingIds.has(row.maHoSo))
      if (!missing.length) return { soThemMoi: 0, phienBanDanhSach: locked.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(locked), idempotent: true }
      const ids = missing.map(() => randomUUID())
      await tx.danhSachThamGiaBuoiHoc.createMany({ data: missing.map((row, index) => ({ ma: ids[index], maBuoi: buoiId, maHoSo: row.maHoSo, trangThai: 'TRONG_DANH_SACH', maChiBoSnapshot: row.maChiBo, tenChiBoSnapshot: row.chiBo.tenDonVi[0]!.ten, maToSnapshot: row.maTo, tenToSnapshot: row.to?.tenDonVi[0]?.ten ?? null, maNguoiThem: actor.maTaiKhoan })) , skipDuplicates: true })
      const inserted = await tx.danhSachThamGiaBuoiHoc.findMany({ where: { ma: { in: ids } }, select: { ma: true, maHoSo: true, maChiBoSnapshot: true, tenChiBoSnapshot: true, maToSnapshot: true, tenToSnapshot: true } })
      for (const row of inserted) {
        await this.ghiLichSuDanhSach(tx, { buoiId, maHoSo: row.maHoSo, action: 'THEM', before: null, after: 'TRONG_DANH_SACH', snapshotAfter: this.anhSnapshot(row), actorId: actor.maTaiKhoan, correlationId })
      }
      const newCount = inserted.length
      const updated = newCount ? await tx.buoiHocNghiQuyet.update({ where: { ma: buoiId }, data: { phienBanDanhSach: { increment: 1 } }, select: { phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true } }) : locked
      await this.audit(tx, actor, 'HOC_TAP_DANH_SACH_KHOI_TAO', 'BUOI_HOC_NGHI_QUYET', buoiId, { phienBanDanhSach: locked.phienBanDanhSach }, { soThemMoi: newCount, phienBanDanhSach: updated.phienBanDanhSach }, ip)
      return { soThemMoi: newCount, phienBanDanhSach: updated.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(updated), idempotent: newCount === 0 }
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async boSungNgoaiLe(actor: TaiKhoanDaXacThuc, buoiId: string, maHoSo: string, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.yeuCauPhamViBuoi(actor, Q.ngoaiLeBoSung, buoi)
    const now = new Date()
    const sinhHoat = await this.laySinhHoatHieuLuc(this.prisma as unknown as Prisma.TransactionClient, maHoSo, now)
    if (!sinhHoat) throw new BadRequestException({ maLoi: 'HO_SO_KHONG_DU_DIEU_KIEN', thongBao: 'Hồ sơ không tồn tại hoặc không đủ điều kiện tham gia.' })
    await this.yeuCauPhamViBuoi(actor, Q.ngoaiLeBoSung, buoi, [sinhHoat.maChiBoSnapshot, ...(sinhHoat.maToSnapshot ? [sinhHoat.maToSnapshot] : [])])
    const correlationId = randomUUID()
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const locked = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: buoiId }, select: { trangThai: true, phamVi: { select: { maDonVi: true } }, phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true } })
      if (!locked) throw new NotFoundException()
      this.kiemTraBuoiChoPhepDanhSach(locked.trangThai)
      await this.yeuCauPhamViBuoi(actor, Q.ngoaiLeBoSung, locked, [sinhHoat.maChiBoSnapshot, ...(sinhHoat.maToSnapshot ? [sinhHoat.maToSnapshot] : [])])
      if (locked.phamVi.some(row => !buoi.phamVi.some(unit => unit.maDonVi === row.maDonVi)) || buoi.phamVi.some(unit => !locked.phamVi.some(row => row.maDonVi === unit.maDonVi))) throw new ConflictException({ maLoi: 'PHAM_VI_BUOI_DA_THAY_DOI', thongBao: 'Phạm vi buổi đã thay đổi; hãy tải lại trước khi bổ sung ngoại lệ.' })
      const sinhHoatHienTai = await this.laySinhHoatHieuLuc(tx, maHoSo, new Date())
      if (!sinhHoatHienTai || sinhHoatHienTai.maChiBoSnapshot !== sinhHoat.maChiBoSnapshot || sinhHoatHienTai.maToSnapshot !== sinhHoat.maToSnapshot) throw new ConflictException({ maLoi: 'SINH_HOAT_DA_THAY_DOI', thongBao: 'Đơn vị sinh hoạt của hồ sơ đã thay đổi; hãy xác minh lại phạm vi.' })
      const existing = await tx.danhSachThamGiaBuoiHoc.findUnique({ where: { maBuoi_maHoSo: { maBuoi: buoiId, maHoSo } } })
      if (existing) throw new ConflictException({ maLoi: existing.trangThai === 'DA_LOAI' ? 'HO_SO_DA_BI_LOAI' : 'HO_SO_DA_CO_TRONG_DANH_SACH', thongBao: existing.trangThai === 'DA_LOAI' ? 'Hồ sơ đã bị loại; hãy dùng API khôi phục.' : 'Hồ sơ đã có trong danh sách dự kiến.' })
      const row = await tx.danhSachThamGiaBuoiHoc.create({ data: { maBuoi: buoiId, maHoSo, trangThai: 'TRONG_DANH_SACH', maChiBoSnapshot: sinhHoatHienTai.maChiBoSnapshot, tenChiBoSnapshot: sinhHoatHienTai.tenChiBoSnapshot, maToSnapshot: sinhHoatHienTai.maToSnapshot, tenToSnapshot: sinhHoatHienTai.tenToSnapshot, maNguoiThem: actor.maTaiKhoan } })
      await this.ghiLichSuDanhSach(tx, { buoiId, maHoSo, action: 'THEM', before: null, after: 'TRONG_DANH_SACH', snapshotAfter: this.anhSnapshot(row), actorId: actor.maTaiKhoan, correlationId })
      const version = await tx.buoiHocNghiQuyet.update({ where: { ma: buoiId }, data: { phienBanDanhSach: { increment: 1 } }, select: { phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true } })
      await this.audit(tx, actor, 'HOC_TAP_DANH_SACH_NGOAI_LE_BO_SUNG', 'DANH_SACH_THAM_GIA_BUOI_HOC', row.ma, null, { maBuoi: buoiId, ...this.anhSnapshot(row), phienBanDanhSach: version.phienBanDanhSach }, ip)
      return { ...row, phienBanDanhSach: version.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(version) }
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async loaiKhoiDanhSach(actor: TaiKhoanDaXacThuc, buoiId: string, maHoSo: string, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.requireSet(actor, Q.danhSachQuanLy, buoi.phamVi.map(unit => unit.maDonVi))
    const prior = await this.prisma.danhSachThamGiaBuoiHoc.findUnique({ where: { maBuoi_maHoSo: { maBuoi: buoiId, maHoSo } }, select: { maChiBoSnapshot: true, maToSnapshot: true } })
    if (!prior) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_DANH_SACH', thongBao: 'Không tìm thấy hồ sơ trong danh sách buổi học.' })
    await this.requireSet(actor, Q.danhSachQuanLy, [...buoi.phamVi.map(unit => unit.maDonVi), prior.maChiBoSnapshot, ...(prior.maToSnapshot ? [prior.maToSnapshot] : [])])
    const correlationId = randomUUID()
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const lockedBuoi = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: buoiId }, select: { trangThai: true, phamVi: { select: { maDonVi: true } } } })
      if (!lockedBuoi) throw new NotFoundException()
      this.kiemTraBuoiChoPhepDanhSach(lockedBuoi.trangThai)
      await this.yeuCauPhamViBuoi(actor, Q.danhSachQuanLy, lockedBuoi, [prior.maChiBoSnapshot, ...(prior.maToSnapshot ? [prior.maToSnapshot] : [])])
      const current = await tx.danhSachThamGiaBuoiHoc.findUnique({ where: { maBuoi_maHoSo: { maBuoi: buoiId, maHoSo } } })
      if (!current) throw new NotFoundException()
      if (current.trangThai === 'DA_LOAI') throw new ConflictException({ maLoi: 'HO_SO_DA_BI_LOAI', thongBao: 'Hồ sơ đã bị loại khỏi danh sách.' })
      const pending = await tx.yeuCauDiemDanh.count({ where: { maBuoi: buoiId, maHoSo, trangThai: { in: ['CHO_XAC_MINH', 'CHO_PHE_DUYET'] } } })
      if (pending) throw new ConflictException({ maLoi: 'YE_U_CAU_DIEM_DANH_DANG_CHO', thongBao: 'Cần xử lý yêu cầu điểm danh đang chờ trước khi loại hồ sơ.' })
      const result = await tx.ketQuaDiemDanh.findUnique({ where: { maBuoi_maHoSo: { maBuoi: buoiId, maHoSo } }, select: { ma: true, trangThai: true, version: true } })
      const before = this.anhSnapshot(current)
      const row = await tx.danhSachThamGiaBuoiHoc.update({ where: { ma: current.ma }, data: { trangThai: 'DA_LOAI', maNguoiLoai: actor.maTaiKhoan, loaiLuc: new Date() } })
      const snapshotBefore = { ...before, ketQuaLichSu: result }
      await this.ghiLichSuDanhSach(tx, { buoiId, maHoSo, action: 'LOAI', before: 'TRONG_DANH_SACH', after: 'DA_LOAI', snapshotBefore, snapshotAfter: this.anhSnapshot(row), actorId: actor.maTaiKhoan, correlationId })
      const version = await tx.buoiHocNghiQuyet.update({ where: { ma: buoiId }, data: { phienBanDanhSach: { increment: 1 } }, select: { phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true } })
      await this.audit(tx, actor, 'HOC_TAP_DANH_SACH_LOAI', 'DANH_SACH_THAM_GIA_BUOI_HOC', row.ma, { trangThai: current.trangThai, ...before }, { trangThai: row.trangThai, ...before, ketQuaLichSu: result, phienBanDanhSach: version.phienBanDanhSach }, ip)
      return { ...row, phienBanDanhSach: version.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(version) }
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async khoiPhucDanhSach(actor: TaiKhoanDaXacThuc, buoiId: string, maHoSo: string, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.requireSet(actor, Q.danhSachQuanLy, buoi.phamVi.map(unit => unit.maDonVi))
    const prior = await this.prisma.danhSachThamGiaBuoiHoc.findUnique({ where: { maBuoi_maHoSo: { maBuoi: buoiId, maHoSo } }, select: { maChiBoSnapshot: true, maToSnapshot: true } })
    if (!prior) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_DANH_SACH', thongBao: 'Không tìm thấy hồ sơ trong danh sách buổi học.' })
    await this.requireSet(actor, Q.danhSachQuanLy, [...buoi.phamVi.map(unit => unit.maDonVi), prior.maChiBoSnapshot, ...(prior.maToSnapshot ? [prior.maToSnapshot] : [])])
    const correlationId = randomUUID()
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const lockedBuoi = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: buoiId }, select: { trangThai: true, phamVi: { select: { maDonVi: true } } } })
      if (!lockedBuoi) throw new NotFoundException()
      this.kiemTraBuoiChoPhepDanhSach(lockedBuoi.trangThai)
      await this.yeuCauPhamViBuoi(actor, Q.danhSachQuanLy, lockedBuoi, [prior.maChiBoSnapshot, ...(prior.maToSnapshot ? [prior.maToSnapshot] : [])])
      const current = await tx.danhSachThamGiaBuoiHoc.findUnique({ where: { maBuoi_maHoSo: { maBuoi: buoiId, maHoSo } } })
      if (!current) throw new NotFoundException()
      if (current.trangThai === 'TRONG_DANH_SACH') throw new ConflictException({ maLoi: 'HO_SO_CHUA_BI_LOAI', thongBao: 'Hồ sơ hiện vẫn đang trong danh sách.' })
      if (!await this.laySinhHoatHieuLuc(tx, maHoSo, new Date())) throw new ConflictException({ maLoi: 'HO_SO_KHONG_DU_DIEU_KIEN', thongBao: 'Hồ sơ không còn đáp ứng điều kiện khôi phục danh sách.' })
      const pending = await tx.yeuCauDiemDanh.count({ where: { maBuoi: buoiId, maHoSo, trangThai: { in: ['CHO_XAC_MINH', 'CHO_PHE_DUYET'] } } })
      if (pending) throw new ConflictException({ maLoi: 'YE_U_CAU_DIEM_DANH_DANG_CHO', thongBao: 'Cần xử lý yêu cầu điểm danh đang chờ trước khi khôi phục hồ sơ.' })
      const before = this.anhSnapshot(current)
      const row = await tx.danhSachThamGiaBuoiHoc.update({ where: { ma: current.ma }, data: { trangThai: 'TRONG_DANH_SACH', maNguoiKhoiPhuc: actor.maTaiKhoan, khoiPhucLuc: new Date() } })
      await this.ghiLichSuDanhSach(tx, { buoiId, maHoSo, action: 'KHOI_PHUC', before: 'DA_LOAI', after: 'TRONG_DANH_SACH', snapshotBefore: before, snapshotAfter: this.anhSnapshot(row), actorId: actor.maTaiKhoan, correlationId })
      const version = await tx.buoiHocNghiQuyet.update({ where: { ma: buoiId }, data: { phienBanDanhSach: { increment: 1 } }, select: { phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true } })
      await this.audit(tx, actor, 'HOC_TAP_DANH_SACH_KHOI_PHUC', 'DANH_SACH_THAM_GIA_BUOI_HOC', row.ma, { trangThai: current.trangThai, ...before }, { trangThai: row.trangThai, ...before, phienBanDanhSach: version.phienBanDanhSach }, ip)
      return { ...row, phienBanDanhSach: version.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(version) }
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async xacNhanDanhSach(actor: TaiKhoanDaXacThuc, buoiId: string, phienBanYeuCau: number, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.requireSet(actor, Q.danhSachQuanLy, buoi.phamVi.map(unit => unit.maDonVi))
    const active = await this.prisma.danhSachThamGiaBuoiHoc.findMany({ where: { maBuoi: buoiId, trangThai: 'TRONG_DANH_SACH' }, select: { maChiBoSnapshot: true, maToSnapshot: true } })
    await this.requireSet(actor, Q.danhSachQuanLy, [...buoi.phamVi.map(unit => unit.maDonVi), ...active.flatMap(row => [row.maChiBoSnapshot, ...(row.maToSnapshot ? [row.maToSnapshot] : [])])])
    const correlationId = randomUUID()
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const current = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: buoiId }, select: { trangThai: true, phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true, maNguoiXacNhanDanhSach: true, xacNhanDanhSachLuc: true } })
      if (!current) throw new NotFoundException()
      this.kiemTraBuoiChoPhepDanhSach(current.trangThai)
      const activeInsideLock = await tx.danhSachThamGiaBuoiHoc.findMany({ where: { maBuoi: buoiId, trangThai: 'TRONG_DANH_SACH' }, select: { maChiBoSnapshot: true, maToSnapshot: true } })
      await this.requireSet(actor, Q.danhSachQuanLy, [...buoi.phamVi.map(unit => unit.maDonVi), ...activeInsideLock.flatMap(row => [row.maChiBoSnapshot, ...(row.maToSnapshot ? [row.maToSnapshot] : [])])])
      if (current.phienBanDanhSach !== phienBanYeuCau) throw new ConflictException({ maLoi: 'PHIEN_BAN_DANH_SACH_DA_THAY_DOI', thongBao: 'Danh sách đã thay đổi; hãy tải lại trước khi xác nhận.' })
      if (current.phienBanDanhSachDaXacNhan === current.phienBanDanhSach) return { phienBanDanhSach: current.phienBanDanhSach, trangThaiXacNhan: 'DA_XAC_NHAN', maNguoiXacNhan: current.maNguoiXacNhanDanhSach, xacNhanLuc: current.xacNhanDanhSachLuc, idempotent: true }
      const row = await tx.buoiHocNghiQuyet.update({ where: { ma: buoiId }, data: { phienBanDanhSachDaXacNhan: current.phienBanDanhSach, maNguoiXacNhanDanhSach: actor.maTaiKhoan, xacNhanDanhSachLuc: new Date() }, select: { phienBanDanhSach: true, phienBanDanhSachDaXacNhan: true, maNguoiXacNhanDanhSach: true, xacNhanDanhSachLuc: true } })
      await this.audit(tx, actor, 'HOC_TAP_DANH_SACH_XAC_NHAN_DU_KIEN', 'BUOI_HOC_NGHI_QUYET', buoiId, { phienBanDanhSach: current.phienBanDanhSach, phienBanDanhSachDaXacNhan: current.phienBanDanhSachDaXacNhan }, row, ip)
      return { phienBanDanhSach: row.phienBanDanhSach, trangThaiXacNhan: this.trangThaiXacNhan(row), maNguoiXacNhan: row.maNguoiXacNhanDanhSach, xacNhanLuc: row.xacNhanDanhSachLuc, idempotent: false, maTuongQuan: correlationId }
    })
  }

  async lichSuDanhSach(actor: TaiKhoanDaXacThuc, buoiId: string, query: DanhSachHocTapDto) {
    const access = await this.allowed(actor, Q.danhSachQuanLy)
    if (!access.coQuyen) throw new ForbiddenException()
    const pagination = this.phanTrang(query)
    if (!await this.prisma.buoiHocNghiQuyet.findUnique({ where: { ma: buoiId }, select: { ma: true } })) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_BUOI', thongBao: 'Không tìm thấy buổi học.' })
    const scopeIds = access.toanHeThong ? (await this.prisma.donViToChuc.findMany({ select: { ma: true } })).map(unit => unit.ma) : access.maDonVi
    const { trang: page, gioiHan: size } = pagination
    const conditions = Prisma.sql`(
      h.snapshot_truoc->>'maChiBoSnapshot' = ANY(${scopeIds}::text[])
      OR h.snapshot_truoc->>'maToSnapshot' = ANY(${scopeIds}::text[])
      OR h.snapshot_sau->>'maChiBoSnapshot' = ANY(${scopeIds}::text[])
      OR h.snapshot_sau->>'maToSnapshot' = ANY(${scopeIds}::text[])
    )`
    const [duLieu, tongSo] = await this.prisma.$transaction([
      this.prisma.$queryRaw<Array<Record<string, unknown>>>(Prisma.sql`SELECT h.ma_lich_su_danh_sach AS "ma", h.ma_ho_so AS "maHoSo", p.ma_ho_so_noi_bo AS "maHoSoNoiBo", p.ho_va_ten AS "hoVaTen", h.hanh_dong AS "hanhDong", h.trang_thai_truoc AS "trangThaiTruoc", h.trang_thai_sau AS "trangThaiSau", h.snapshot_truoc AS "snapshotTruoc", h.snapshot_sau AS "snapshotSau", h.ma_nguoi_thuc_hien AS "maNguoiThucHien", a.ten_dang_nhap AS "tenNguoiThucHien", h.thoi_diem AS "thoiDiem", h.ma_tuong_quan AS "maTuongQuan" FROM lich_su_danh_sach_tham_gia h JOIN ho_so_dang_vien p ON p.ma_ho_so = h.ma_ho_so JOIN tai_khoan_nguoi_dung a ON a.ma_tai_khoan = h.ma_nguoi_thuc_hien WHERE h.ma_buoi = ${buoiId}::uuid AND ${conditions} ORDER BY h.thoi_diem DESC, h.ma_lich_su_danh_sach ASC LIMIT ${size} OFFSET ${(page - 1) * size}`),
      this.prisma.$queryRaw<Array<{ tongSo: bigint }>>(Prisma.sql`SELECT COUNT(*)::bigint AS "tongSo" FROM lich_su_danh_sach_tham_gia h WHERE h.ma_buoi = ${buoiId}::uuid AND ${conditions}`),
    ])
    const total = Number(tongSo[0]?.tongSo ?? 0)
    return { duLieu, phanTrang: { trang: page, gioiHan: size, tongSo: total, tongTrang: Math.ceil(total / size) } }
  }

  private async layTaiKhoanPhanCong(tx: Prisma.TransactionClient, maTaiKhoan: string) {
    const taiKhoan = await tx.taiKhoanNguoiDung.findFirst({ where: { ma: maTaiKhoan, trangThai: 'DANG_HOAT_DONG' }, select: { ma: true, tenDangNhap: true, trangThai: true, hoSoDangVien: { select: { ma: true, maHoSoNoiBo: true, hoVaTen: true } } } })
    if (!taiKhoan) throw new BadRequestException({ maLoi: 'TAI_KHOAN_KHONG_HOP_LE', thongBao: 'Tài khoản không tồn tại hoặc không hoạt động.' })
    return taiKhoan
  }

  async danhSachPhanCong(actor: TaiKhoanDaXacThuc, buoiId: string) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    await this.yeuCauPhamViBuoi(actor, Q.phanCongQuanLy, buoi)
    const now = new Date()
    const include = {
      taiKhoan: { select: {
        ma: true, tenDangNhap: true, trangThai: true,
        hoSoDangVien: { select: {
          ma: true, maHoSoNoiBo: true, hoVaTen: true,
          lichSuDonVi: { where: { ngayHieuLucTu: { lte: now }, OR: [{ ngayHieuLucDen: null }, { ngayHieuLucDen: { gt: now } }] }, take: 1, select: { maChiBo: true, maTo: true } },
        } },
      } },
    } satisfies Prisma.PhanCongNhiemVuBuoiHocInclude
    const rows = await this.prisma.phanCongNhiemVuBuoiHoc.findMany({
      where: { maBuoi: buoiId }, orderBy: [{ nhiemVu: 'asc' }, { hieuLucTu: 'asc' }],
      include,
    })
    const allowed = await this.allowed(actor, Q.phanCongQuanLy)
    const cacMaChiBoDuocXem = [...new Set(rows.flatMap(row => {
      const sinhHoat = row.taiKhoan.hoSoDangVien?.lichSuDonVi[0]
      const maChiBo = sinhHoat?.maChiBo
      return maChiBo && (allowed.toanHeThong || allowed.maDonVi.includes(maChiBo) || Boolean(sinhHoat?.maTo && allowed.maDonVi.includes(sinhHoat.maTo))) ? [maChiBo] : []
    }))]
    const cacTenChiBo = cacMaChiBoDuocXem.length ? await this.prisma.donViToChuc.findMany({ where: { ma: { in: cacMaChiBoDuocXem } }, select: { ma: true, tenDonVi: { where: { ngayHieuLucDen: null }, take: 1, select: { ten: true } } } }) : []
    const tenTheoChiBo = new Map(cacTenChiBo.map(chiBo => [chiBo.ma, chiBo.tenDonVi[0]?.ten ?? null]))
    return rows.map(row => {
      const sinhHoat = row.taiKhoan.hoSoDangVien?.lichSuDonVi[0]
      const maChiBo = sinhHoat?.maChiBo
      const chiBoVisible = allowed.toanHeThong || Boolean((maChiBo && allowed.maDonVi.includes(maChiBo)) || (sinhHoat?.maTo && allowed.maDonVi.includes(sinhHoat.maTo)))
      return { ma: row.ma, maBuoi: row.maBuoi, maTaiKhoan: row.maTaiKhoan, tenDangNhap: row.taiKhoan.tenDangNhap, trangThaiTaiKhoan: row.taiKhoan.trangThai, maHoSo: chiBoVisible ? row.taiKhoan.hoSoDangVien?.ma ?? null : null, maHoSoNoiBo: chiBoVisible ? row.taiKhoan.hoSoDangVien?.maHoSoNoiBo ?? null : null, hoVaTen: chiBoVisible ? row.taiKhoan.hoSoDangVien?.hoVaTen ?? null : null, tenChiBo: chiBoVisible && maChiBo ? tenTheoChiBo.get(maChiBo) ?? null : null, nhiemVu: row.nhiemVu, maNguoiGiao: row.maNguoiGiao, hieuLucTu: row.hieuLucTu, hieuLucDen: row.hieuLucDen, dangHieuLuc: row.hieuLucTu <= now && (!row.hieuLucDen || row.hieuLucDen > now), ngayTao: row.ngayTao }
    })
  }

  private kiemTraKhoangHieuLucPhanCong(start: Date, end: Date | null) {
    if (!Number.isFinite(start.getTime()) || (end && !Number.isFinite(end.getTime())) || (end && start > end)) throw new BadRequestException({ maLoi: 'HIEU_LUC_PHAN_CONG_KHONG_HOP_LE', thongBao: 'Khoảng hiệu lực phân công không hợp lệ.' })
  }

  private kiemTraChuoiNgayPhanCong(value: string | undefined | null) {
    if (value !== undefined && value !== null && !/(Z|[+-]\d{2}:\d{2})$/i.test(value)) throw new BadRequestException({ maLoi: 'THIEU_MUI_GIO', thongBao: 'Thời hạn phân công phải kèm múi giờ ISO-8601.' })
  }

  private khoangPhanCongChongLan(aStart: Date, aEnd: Date | null, bStart: Date, bEnd: Date | null) {
    return (!aEnd || bStart <= aEnd) && (!bEnd || aStart <= bEnd)
  }

  async taoPhanCong(actor: TaiKhoanDaXacThuc, buoiId: string, dto: TaoPhanCongNhiemVuDto, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.yeuCauPhamViBuoi(actor, Q.phanCongQuanLy, buoi)
    this.kiemTraChuoiNgayPhanCong(dto.hieuLucTu)
    this.kiemTraChuoiNgayPhanCong(dto.hieuLucDen)
    const start = dto.hieuLucTu ? new Date(dto.hieuLucTu) : new Date()
    const end = dto.hieuLucDen ? new Date(dto.hieuLucDen) : null
    this.kiemTraKhoangHieuLucPhanCong(start, end)
    if (end && end <= new Date()) throw new BadRequestException({ maLoi: 'PHAN_CONG_DA_HET_HIEU_LUC', thongBao: 'Thời điểm kết thúc phân công phải ở tương lai.' })
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const taiKhoan = await this.layTaiKhoanPhanCong(tx, dto.maTaiKhoan)
      const existing = await tx.phanCongNhiemVuBuoiHoc.findMany({ where: { maBuoi: buoiId, maTaiKhoan: dto.maTaiKhoan, nhiemVu: dto.nhiemVu as never }, select: { ma: true, hieuLucTu: true, hieuLucDen: true } })
      if (existing.some(row => this.khoangPhanCongChongLan(start, end, row.hieuLucTu, row.hieuLucDen))) throw new ConflictException({ maLoi: 'PHAN_CONG_DANG_HIEU_LUC_DA_TON_TAI', thongBao: 'Tài khoản đã có phân công trùng hiệu lực cho nhiệm vụ này.' })
      const row = await tx.phanCongNhiemVuBuoiHoc.create({ data: { maBuoi: buoiId, maTaiKhoan: taiKhoan.ma, nhiemVu: dto.nhiemVu as never, maNguoiGiao: actor.maTaiKhoan, hieuLucTu: start, hieuLucDen: end } })
      await this.audit(tx, actor, 'HOC_TAP_PHAN_CONG_TAO', 'PHAN_CONG_NHIEM_VU_BUOI_HOC', row.ma, null, { maBuoi: buoiId, maTaiKhoan: row.maTaiKhoan, nhiemVu: row.nhiemVu, hieuLucTu: row.hieuLucTu, hieuLucDen: row.hieuLucDen }, ip)
      return { ...row, taiKhoan: { ma: taiKhoan.ma, tenDangNhap: taiKhoan.tenDangNhap, trangThai: taiKhoan.trangThai } }
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async suaPhanCong(actor: TaiKhoanDaXacThuc, buoiId: string, maPhanCong: string, dto: SuaPhanCongNhiemVuDto, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.yeuCauPhamViBuoi(actor, Q.phanCongQuanLy, buoi)
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const before = await tx.phanCongNhiemVuBuoiHoc.findFirst({ where: { ma: maPhanCong, maBuoi: buoiId } })
      if (!before) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_PHAN_CONG', thongBao: 'Không tìm thấy phân công trong buổi học.' })
      if (before.hieuLucDen && before.hieuLucDen <= new Date()) throw new ConflictException({ maLoi: 'PHAN_CONG_DA_HET_HIEU_LUC', thongBao: 'Không thể sửa phân công đã hết hiệu lực hoặc đã thu hồi.' })
      const taiKhoan = dto.maTaiKhoan ? await this.layTaiKhoanPhanCong(tx, dto.maTaiKhoan) : null
      if (!dto.maTaiKhoan) await this.layTaiKhoanPhanCong(tx, before.maTaiKhoan)
      const maTaiKhoan = taiKhoan?.ma ?? before.maTaiKhoan
      const nhiemVu = (dto.nhiemVu ?? before.nhiemVu) as never
      this.kiemTraChuoiNgayPhanCong(dto.hieuLucTu)
      this.kiemTraChuoiNgayPhanCong(dto.hieuLucDen)
      const start = dto.hieuLucTu ? new Date(dto.hieuLucTu) : before.hieuLucTu
      const end = Object.hasOwn(dto, 'hieuLucDen') ? (dto.hieuLucDen ? new Date(dto.hieuLucDen) : null) : before.hieuLucDen
      this.kiemTraKhoangHieuLucPhanCong(start, end)
      const cacPhanCongKhac = await tx.phanCongNhiemVuBuoiHoc.findMany({ where: { maBuoi: buoiId, maTaiKhoan, nhiemVu, ma: { not: maPhanCong } }, select: { ma: true, hieuLucTu: true, hieuLucDen: true } })
      if (cacPhanCongKhac.some(row => this.khoangPhanCongChongLan(start, end, row.hieuLucTu, row.hieuLucDen))) throw new ConflictException({ maLoi: 'PHAN_CONG_DANG_HIEU_LUC_DA_TON_TAI', thongBao: 'Tài khoản đã có phân công trùng hiệu lực cho nhiệm vụ này.' })
      const row = await tx.phanCongNhiemVuBuoiHoc.update({ where: { ma: maPhanCong }, data: { maTaiKhoan, nhiemVu, hieuLucTu: start, hieuLucDen: end } })
      await this.audit(tx, actor, 'HOC_TAP_PHAN_CONG_SUA', 'PHAN_CONG_NHIEM_VU_BUOI_HOC', row.ma, { maTaiKhoan: before.maTaiKhoan, nhiemVu: before.nhiemVu, hieuLucTu: before.hieuLucTu, hieuLucDen: before.hieuLucDen }, { maTaiKhoan: row.maTaiKhoan, nhiemVu: row.nhiemVu, hieuLucTu: row.hieuLucTu, hieuLucDen: row.hieuLucDen }, ip)
      return { ...row, taiKhoan: taiKhoan }
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async thuHoiPhanCong(actor: TaiKhoanDaXacThuc, buoiId: string, maPhanCong: string, ip?: string | null) {
    const buoi = await this.layBuoiDanhSach(buoiId)
    this.kiemTraBuoiChoPhepDanhSach(buoi.trangThai)
    await this.yeuCauPhamViBuoi(actor, Q.phanCongQuanLy, buoi)
    return this.prisma.$transaction(async tx => {
      await this.khoaBuoi(tx, buoiId)
      const before = await tx.phanCongNhiemVuBuoiHoc.findFirst({ where: { ma: maPhanCong, maBuoi: buoiId } })
      if (!before) throw new NotFoundException({ maLoi: 'KHONG_TIM_THAY_PHAN_CONG', thongBao: 'Không tìm thấy phân công trong buổi học.' })
      const now = new Date()
      if (before.hieuLucDen && before.hieuLucDen <= now) throw new ConflictException({ maLoi: 'PHAN_CONG_DA_HET_HIEU_LUC', thongBao: 'Phân công đã hết hiệu lực hoặc đã bị thu hồi.' })
      const end = before.hieuLucTu > now ? before.hieuLucTu : now
      const row = await tx.phanCongNhiemVuBuoiHoc.update({ where: { ma: maPhanCong }, data: { hieuLucDen: end } })
      await this.audit(tx, actor, 'HOC_TAP_PHAN_CONG_THU_HOI', 'PHAN_CONG_NHIEM_VU_BUOI_HOC', row.ma, { maTaiKhoan: before.maTaiKhoan, nhiemVu: before.nhiemVu, hieuLucTu: before.hieuLucTu, hieuLucDen: before.hieuLucDen }, { maTaiKhoan: row.maTaiKhoan, nhiemVu: row.nhiemVu, hieuLucTu: row.hieuLucTu, hieuLucDen: row.hieuLucDen, thuHoiLuc: now }, ip)
      return row
    }).catch(error => this.phanLoaiXungDot(error))
  }

  async taoBuoi(actor: TaiKhoanDaXacThuc, dotId: string, dto: TaoBuoiHocDto, ip?: string | null) {
    if (typeof dto.hinhThuc !== 'string' || !dto.hinhThuc.trim()) throw new BadRequestException({ maLoi: 'THIEU_HINH_THUC_BUOI_HOC', thongBao: 'Hình thức buổi học là bắt buộc.' })
    const dot = await this.getDot(dotId)
    if (ketThuc.has(dot.trangThai)) throw new ConflictException({ maLoi: 'DOT_KHONG_CHO_PHEP_TAO_BUOI', thongBao: 'Không tạo buổi trong đợt đã kết thúc hoặc đã hủy.' })
    const units = this.danhSachPhamVi(dto.phamViDonVi); if (units.some(x => !dot.phamVi.some(y => y.maDonVi === x))) throw new BadRequestException({ maLoi: 'PHAM_VI_BUOI_VUOT_DOT', thongBao: 'Phạm vi buổi phải là tập con phạm vi đợt.' })
    await this.requireSet(actor, Q.buoiTao, units); this.validateTimes(dto.batDauLuc, dto.ketThucLuc); this.validateTimes(dto.moTheoKeHoachLuc, dto.dongTheoKeHoachLuc)
    if (new Date(dto.moTheoKeHoachLuc) < new Date(dto.batDauLuc) || new Date(dto.dongTheoKeHoachLuc) > new Date(dto.ketThucLuc)) throw new BadRequestException({ maLoi: 'CUA_SO_NGOAI_THOI_GIAN_BUOI', thongBao: 'Thời gian điểm danh dự kiến phải nằm trong thời gian buổi học.' })
    const [validUnits, responsible] = await Promise.all([this.prisma.donViToChuc.count({ where: { ma: { in: units }, trangThai: 'DANG_HOAT_DONG' } }), dto.maNguoiPhuTrach ? this.prisma.taiKhoanNguoiDung.findFirst({ where: { ma: dto.maNguoiPhuTrach, trangThai: 'DANG_HOAT_DONG' }, select: { ma: true } }) : Promise.resolve(true)])
    if (validUnits !== units.length) throw new BadRequestException({ maLoi: 'DON_VI_KHONG_HOP_LE', thongBao: 'Đơn vị không tồn tại hoặc không hoạt động.' })
    if (!responsible) throw new BadRequestException({ maLoi: 'NGUOI_PHU_TRACH_KHONG_HOP_LE', thongBao: 'Tài khoản phụ trách không tồn tại hoặc không hoạt động.' })
    const id = randomUUID(); const maBuoi = `BUOI-${id.slice(0, 8).toUpperCase()}`
    const data = { ma: id, maDot: dotId, maBuoi, ten: dto.ten, hinhThuc: dto.hinhThuc, noiDung: dto.noiDung, diaDiem: dto.diaDiem, batDauLuc: new Date(dto.batDauLuc), ketThucLuc: new Date(dto.ketThucLuc), maNguoiPhuTrach: dto.maNguoiPhuTrach, yeuCauPheDuyet: dto.yeuCauPheDuyet ?? false, maNguoiTao: actor.maTaiKhoan, phamVi: { create: units.map(maDonVi => ({ maDonVi, maNguoiThem: actor.maTaiKhoan })) }, cauHinhDiemDanh: { create: { choPhepTrucTuyen: dto.choPhepTrucTuyen ?? true, choPhepQr: dto.choPhepQr ?? true, choPhepBieuMau: dto.choPhepBieuMau ?? true, choPhepKhongDangNhap: dto.choPhepKhongDangNhap ?? true, chuKyQrGiay: dto.chuKyQrGiay ?? 15, moTheoKeHoachLuc: new Date(dto.moTheoKeHoachLuc), dongTheoKeHoachLuc: new Date(dto.dongTheoKeHoachLuc) } } }
    return this.prisma.$transaction(async tx => { await this.khoaDotVaKiemTraLichBuoi(tx, dotId, dto.batDauLuc, dto.ketThucLuc, true); const category = await this.danhMuc.kiemTraHinhThucBuoiHoc(tx, dto.hinhThuc); const row = await tx.buoiHocNghiQuyet.create({ data: { ...data, maGiaTriHinhThuc: category.ma }, include: { phamVi: true, giaTriHinhThuc: true, cauHinhDiemDanh: true } }); await this.audit(tx, actor, 'HOC_TAP_BUOI_TAO', 'BUOI_HOC_NGHI_QUYET', id, null, row, ip); return row })
  }

  async suaBuoi(actor: TaiKhoanDaXacThuc, id: string, dto: SuaBuoiHocDto, ip?: string | null) {
    const before = await this.getBuoi(id); await this.requireResource(actor, Q.buoiSua, before.phamVi.map(x => x.maDonVi)); await this.requireResource(actor, Q.dotXem, before.dotHoc.phamVi.map(x => x.maDonVi))
    if (ketThuc.has(before.trangThai)) throw new ConflictException({ maLoi: 'TRANG_THAI_KHONG_CHO_PHEP', thongBao: 'Không thể sửa buổi đã kết thúc hoặc đã hủy.' })
    const units = dto.phamViDonVi === undefined ? before.phamVi.map(x => x.maDonVi) : this.danhSachPhamVi(dto.phamViDonVi)
    if (dto.phamViDonVi && (await this.prisma.danhSachThamGiaBuoiHoc.count({ where: { maBuoi: id } }) || await this.prisma.cuaSoDiemDanhTrucTuyen.count({ where: { maBuoi: id } }) || await this.prisma.yeuCauDiemDanh.count({ where: { maBuoi: id } }) || await this.prisma.phanCongNhiemVuBuoiHoc.count({ where: { maBuoi: id } }) || await this.prisma.tepDinhKemHocTap.count({ where: { maBuoi: id } }))) throw new ConflictException({ maLoi: 'PHAM_VI_BUOI_DA_PHAT_SINH_DU_LIEU', thongBao: 'Không thể đổi phạm vi buổi sau khi đã phát sinh danh sách, phân công, dữ liệu điểm danh hoặc tệp đính kèm.' })
    if (units.some(x => !before.dotHoc.phamVi.some(y => y.maDonVi === x))) throw new BadRequestException({ maLoi: 'PHAM_VI_BUOI_VUOT_DOT', thongBao: 'Phạm vi buổi phải là tập con phạm vi đợt.' })
    await this.requireSet(actor, Q.buoiSua, [...new Set([...before.phamVi.map(x => x.maDonVi), ...units])])
    const start = dto.batDauLuc ?? before.batDauLuc.toISOString(), end = dto.ketThucLuc ?? before.ketThucLuc.toISOString(); this.validateTimes(start, end)
    const cfg = before.cauHinhDiemDanh
    const plannedStart = dto.moTheoKeHoachLuc ?? cfg?.moTheoKeHoachLuc.toISOString(); const plannedEnd = dto.dongTheoKeHoachLuc ?? cfg?.dongTheoKeHoachLuc.toISOString()
    if (plannedStart && plannedEnd) { this.validateTimes(plannedStart, plannedEnd); if (new Date(plannedStart) < new Date(start) || new Date(plannedEnd) > new Date(end)) throw new BadRequestException({ maLoi: 'CUA_SO_NGOAI_THOI_GIAN_BUOI', thongBao: 'Thời gian điểm danh dự kiến phải nằm trong thời gian buổi học.' }) }
    if (dto.yeuCauPheDuyet !== undefined && dto.yeuCauPheDuyet !== before.yeuCauPheDuyet && await this.prisma.yeuCauDiemDanh.count({ where: { maBuoi: id } })) throw new ConflictException({ maLoi: 'CAU_HINH_DUYET_DA_KHOA', thongBao: 'Không thể đổi yêu cầu phê duyệt sau khi buổi đã nhận yêu cầu điểm danh.' })
    const changedConfig = ['choPhepTrucTuyen','choPhepQr','choPhepBieuMau','choPhepKhongDangNhap','chuKyQrGiay','moTheoKeHoachLuc','dongTheoKeHoachLuc'].some(k => Object.hasOwn(dto, k))
    if (changedConfig && !cfg && (!plannedStart || !plannedEnd)) throw new BadRequestException({ maLoi: 'THIEU_CAU_HINH_CUA_SO', thongBao: 'Cần cung cấp giờ mở và đóng dự kiến khi tạo cấu hình điểm danh.' })
    const configData = cfg || changedConfig ? { choPhepTrucTuyen: dto.choPhepTrucTuyen ?? cfg?.choPhepTrucTuyen ?? true, choPhepQr: dto.choPhepQr ?? cfg?.choPhepQr ?? true, choPhepBieuMau: dto.choPhepBieuMau ?? cfg?.choPhepBieuMau ?? true, choPhepKhongDangNhap: dto.choPhepKhongDangNhap ?? cfg?.choPhepKhongDangNhap ?? true, chuKyQrGiay: dto.chuKyQrGiay ?? cfg?.chuKyQrGiay ?? 15, moTheoKeHoachLuc: plannedStart ? new Date(plannedStart) : undefined, dongTheoKeHoachLuc: plannedEnd ? new Date(plannedEnd) : undefined } : undefined
    return this.prisma.$transaction(async tx => {
      await this.khoaDotVaKiemTraLichBuoi(tx, before.maDot, start, end)
      await this.khoaBuoi(tx, id)
      const locked = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: id }, select: { ngayCapNhat: true, trangThai: true, phamVi: { select: { maDonVi: true } } } })
      if (!locked) throw new NotFoundException()
      if (ketThuc.has(locked.trangThai)) throw new ConflictException({ maLoi: 'TRANG_THAI_KHONG_CHO_PHEP', thongBao: 'Không thể sửa buổi đã kết thúc hoặc đã hủy.' })
      if (locked.ngayCapNhat.getTime() !== before.ngayCapNhat.getTime()) throw new ConflictException({ maLoi: 'BUOI_VUA_THAY_DOI', thongBao: 'Buổi học vừa thay đổi. Vui lòng tải lại trước khi lưu.' })
      const lockedScope = locked.phamVi.map(row => row.maDonVi)
      if (lockedScope.length !== before.phamVi.length || lockedScope.some(unit => !before.phamVi.some(prior => prior.maDonVi === unit))) throw new ConflictException({ maLoi: 'PHAM_VI_BUOI_DA_THAY_DOI', thongBao: 'Phạm vi buổi vừa được thay đổi; hãy tải lại trước khi cập nhật.' })
      if (dto.phamViDonVi && (await tx.danhSachThamGiaBuoiHoc.count({ where: { maBuoi: id } }) || await tx.cuaSoDiemDanhTrucTuyen.count({ where: { maBuoi: id } }) || await tx.yeuCauDiemDanh.count({ where: { maBuoi: id } }) || await tx.phanCongNhiemVuBuoiHoc.count({ where: { maBuoi: id } }) || await tx.tepDinhKemHocTap.count({ where: { maBuoi: id } }))) throw new ConflictException({ maLoi: 'PHAM_VI_BUOI_DA_PHAT_SINH_DU_LIEU', thongBao: 'Không thể đổi phạm vi buổi sau khi đã phát sinh danh sách, phân công, dữ liệu điểm danh hoặc tệp đính kèm.' })
      await this.requireSet(actor, Q.buoiSua, [...new Set([...lockedScope, ...units])])
      if (dto.hinhThuc !== undefined && (typeof dto.hinhThuc !== 'string' || !dto.hinhThuc.trim())) throw new BadRequestException({ maLoi: 'THIEU_HINH_THUC_BUOI_HOC', thongBao: 'Mã hình thức buổi học không hợp lệ.' })
      const category = dto.hinhThuc !== undefined ? await this.danhMuc.kiemTraHinhThucBuoiHoc(tx, dto.hinhThuc) : undefined
      const row = await tx.buoiHocNghiQuyet.update({ where: { ma: id }, data: { ten: dto.ten, hinhThuc: dto.hinhThuc, maGiaTriHinhThuc: category?.ma, noiDung: dto.noiDung, diaDiem: dto.diaDiem, batDauLuc: dto.batDauLuc ? new Date(dto.batDauLuc) : undefined, ketThucLuc: dto.ketThucLuc ? new Date(dto.ketThucLuc) : undefined, maNguoiPhuTrach: dto.maNguoiPhuTrach, yeuCauPheDuyet: dto.yeuCauPheDuyet, maNguoiCapNhat: actor.maTaiKhoan, ...(dto.phamViDonVi ? { phamVi: { deleteMany: {}, create: units.map(maDonVi => ({ maDonVi, maNguoiThem: actor.maTaiKhoan })) } } : {}), ...(configData ? { cauHinhDiemDanh: { upsert: { create: configData as never, update: configData as never } } } : {}) }, include: { phamVi: true, giaTriHinhThuc: true, cauHinhDiemDanh: true } })
      await this.audit(tx, actor, 'HOC_TAP_BUOI_SUA', 'BUOI_HOC_NGHI_QUYET', id, before, row, ip); return row
    })
  }
  async chuyenBuoi(actor: TaiKhoanDaXacThuc, id: string, status: string, ip?: string | null) {
    const before = await this.getBuoi(id); await this.requireResource(actor, Q.buoiQuanLy, before.phamVi.map(x => x.maDonVi))
    const next: Record<string, string[]> = { NHAP: ['DA_LEN_LICH', 'DA_HUY'], DA_LEN_LICH: ['DANG_DIEN_RA', 'DA_HUY'], DANG_DIEN_RA: ['DA_KET_THUC', 'DA_HUY'], DA_KET_THUC: [], DA_HUY: [] }
    if (!next[before.trangThai]?.includes(status)) throw new ConflictException({ maLoi: 'CHUYEN_TRANG_THAI_KHONG_HOP_LE', thongBao: 'Không thể chuyển buổi sang trạng thái yêu cầu.' })
    return this.prisma.$transaction(async tx => { await this.khoaBuoi(tx, id); const current = await tx.buoiHocNghiQuyet.findUnique({ where: { ma: id }, select: { trangThai: true } }); if (!current || !next[current.trangThai]?.includes(status)) throw new ConflictException({ maLoi: 'CHUYEN_TRANG_THAI_KHONG_HOP_LE', thongBao: 'Trạng thái buổi vừa thay đổi; hãy tải lại trước khi thực hiện.' }); const row = await tx.buoiHocNghiQuyet.update({ where: { ma: id }, data: { trangThai: status as never, maNguoiCapNhat: actor.maTaiKhoan } }); if (status === 'DA_KET_THUC' || status === 'DA_HUY') { const cuaSoDangMo = await tx.cuaSoDiemDanhTrucTuyen.findFirst({ where: { maBuoi: id, moLucThucTe: { not: null }, dongLucThucTe: null } }); if (cuaSoDangMo) { const closedAt = new Date(); const cuaSoDaDong = await tx.cuaSoDiemDanhTrucTuyen.update({ where: { ma: cuaSoDangMo.ma }, data: { dongLucThucTe: closedAt, maNguoiDong: actor.maTaiKhoan, phienBanLienKetBieuMau: { increment: 1 } } }); await this.audit(tx, actor, 'HOC_TAP_CUA_SO_DONG', 'CUA_SO_DIEM_DANH_TRUC_TUYEN', cuaSoDangMo.ma, { moLucThucTe: cuaSoDangMo.moLucThucTe, dongLucThucTe: null }, { moLucThucTe: cuaSoDaDong.moLucThucTe, dongLucThucTe: closedAt, lyDo: status, linkFormVoHieu: true }, ip) } } await this.audit(tx, actor, 'HOC_TAP_BUOI_CHUYEN_TRANG_THAI', 'BUOI_HOC_NGHI_QUYET', id, before, row, ip); return row })
  }
  private audit(tx: Prisma.TransactionClient, actor: TaiKhoanDaXacThuc, action: string, type: string, id: string, before: unknown, after: unknown, ip?: string | null) { return tx.nhatKyKiemToan.create({ data: { maNguoiThucHien: actor.maTaiKhoan, hanhDong: action, loaiDoiTuong: type, maDoiTuong: id, ketQua: 'THANH_CONG', duLieuTruoc: before as Prisma.InputJsonValue, duLieuSau: after as Prisma.InputJsonValue, maTuongQuan: randomUUID(), diaChiIp: ip ?? undefined } }) }
  private dbConflict(error: unknown): never { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException({ maLoi: 'DU_LIEU_TRUNG', thongBao: 'Mã nghiệp vụ đã tồn tại.' }); throw error }
}
