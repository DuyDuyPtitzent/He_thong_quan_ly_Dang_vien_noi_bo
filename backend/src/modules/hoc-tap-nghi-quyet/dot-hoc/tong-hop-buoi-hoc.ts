import { Prisma } from '../../../infrastructure/database/generated/prisma/client'
import type { DichVuPrisma } from '../../../infrastructure/database/prisma.service'
import type { DanhSachBuoiHocDto } from './dot-hoc.dto'
export type SoLieuBuoi = { ma: string; duKien: number; daDiemDanh: number; coMat: number; choDuyet: number; dangMo: number }
export async function tongHopBuoiHoc(prisma: DichVuPrisma, access: { toanHeThong: boolean; maDonVi: string[] }, query: DanhSachBuoiHocDto, ids: string[]) {
  const donVi = access.maDonVi.length ? Prisma.join(access.maDonVi) : Prisma.sql`NULL`
  const scope = access.toanHeThong ? Prisma.sql`` : Prisma.sql`AND EXISTS(SELECT 1 FROM pham_vi_buoi_hoc_nghi_quyet p WHERE p.ma_buoi=b.ma_buoi AND p.ma_don_vi IN (${donVi}))`
  const locDonViRoster = query.maDonVi ? Prisma.sql`AND r.ma_chi_bo_snapshot=${query.maDonVi}::uuid` : Prisma.sql``
  const locDonViYeuCau = query.maDonVi ? Prisma.sql`AND y.ma_don_vi_doi_chieu=${query.maDonVi}::uuid` : Prisma.sql``
  const roster = access.toanHeThong ? Prisma.sql`` : Prisma.sql`AND r.ma_chi_bo_snapshot IN (${donVi})`
  const yeuCau = access.toanHeThong ? Prisma.sql`` : Prisma.sql`AND y.ma_don_vi_doi_chieu IN (${donVi})`
  const filters = [scope]
  if(query.maDot) filters.push(Prisma.sql`AND b.ma_dot=${query.maDot}::uuid`)
  if(query.maDonVi) filters.push(Prisma.sql`AND EXISTS(SELECT 1 FROM pham_vi_buoi_hoc_nghi_quyet p WHERE p.ma_buoi=b.ma_buoi AND p.ma_don_vi=${query.maDonVi}::uuid)`)
  if(query.trangThai) filters.push(Prisma.sql`AND b.trang_thai::text=${query.trangThai}`)
  if(query.tuKhoa) filters.push(Prisma.sql`AND (b.ten ILIKE ${'%'+query.tuKhoa+'%'} OR b.ma_buoi ILIKE ${'%'+query.tuKhoa+'%'})`)
  if(query.tuLuc) filters.push(Prisma.sql`AND b.bat_dau_luc>=${new Date(query.tuLuc)}`)
  if(query.denLuc) filters.push(Prisma.sql`AND b.bat_dau_luc<=${new Date(query.denLuc)}`)
  if(query.hinhThuc) filters.push(Prisma.sql`AND b.hinh_thuc ILIKE ${'%'+query.hinhThuc+'%'}`)
  if(query.hinhThucDiemDanh==='QR') filters.push(Prisma.sql`AND EXISTS(SELECT 1 FROM cau_hinh_diem_danh_buoi_hoc c WHERE c.ma_buoi=b.ma_buoi AND c.cho_phep_qr)`)
  if(query.hinhThucDiemDanh==='BIEU_MAU') filters.push(Prisma.sql`AND EXISTS(SELECT 1 FROM cau_hinh_diem_danh_buoi_hoc c WHERE c.ma_buoi=b.ma_buoi AND c.cho_phep_bieu_mau)`)
  const [result] = await prisma.$queryRaw<Array<{ tongHop: { tongSo: number; dangMo: number; choDuyet: number; duKien: number; coMat: number; daDiemDanh: number }; cacBuoi: SoLieuBuoi[] }>>`
    WITH s AS (SELECT b.ma_buoi AS ma,
      (SELECT COUNT(*)::int FROM danh_sach_tham_gia_buoi_hoc r WHERE r.ma_buoi=b.ma_buoi AND r.trang_thai='TRONG_DANH_SACH' ${roster} ${locDonViRoster} AND b.trang_thai<>'DA_HUY') AS "duKien",
      (SELECT COUNT(*)::int FROM danh_sach_tham_gia_buoi_hoc r JOIN ket_qua_diem_danh k ON k.ma_buoi=r.ma_buoi AND k.ma_ho_so=r.ma_ho_so WHERE r.ma_buoi=b.ma_buoi AND r.trang_thai='TRONG_DANH_SACH' AND k.trang_thai IS NOT NULL ${roster} ${locDonViRoster} AND b.trang_thai<>'DA_HUY') AS "daDiemDanh",
      (SELECT COUNT(*)::int FROM danh_sach_tham_gia_buoi_hoc r JOIN ket_qua_diem_danh k ON k.ma_buoi=r.ma_buoi AND k.ma_ho_so=r.ma_ho_so WHERE r.ma_buoi=b.ma_buoi AND r.trang_thai='TRONG_DANH_SACH' AND k.trang_thai='CO_MAT' ${roster} ${locDonViRoster} AND b.trang_thai<>'DA_HUY') AS "coMat",
      (SELECT COUNT(*)::int FROM yeu_cau_diem_danh y WHERE y.ma_buoi=b.ma_buoi AND y.trang_thai IN ('CHO_XAC_MINH','CHO_PHE_DUYET') ${yeuCau} ${locDonViYeuCau} AND b.trang_thai<>'DA_HUY') AS "choDuyet",
      CASE WHEN b.trang_thai NOT IN ('DA_HUY','DA_KET_THUC') AND EXISTS(SELECT 1 FROM cua_so_diem_danh_truc_tuyen c WHERE c.ma_buoi=b.ma_buoi AND c.mo_luc_thuc_te IS NOT NULL AND c.dong_luc_thuc_te IS NULL AND c.dong_theo_ke_hoach_luc>NOW()) THEN 1 ELSE 0 END AS "dangMo"
      FROM buoi_hoc_nghi_quyet b WHERE TRUE ${Prisma.join(filters,' ')})
    SELECT jsonb_build_object('tongSo',COUNT(*),'dangMo',COALESCE(SUM("dangMo"),0),'choDuyet',COALESCE(SUM("choDuyet"),0),'duKien',COALESCE(SUM("duKien"),0),'coMat',COALESCE(SUM("coMat"),0),'daDiemDanh',COALESCE(SUM("daDiemDanh"),0)) AS "tongHop",
      COALESCE(jsonb_agg(to_jsonb(s)) FILTER(WHERE ma IN (${ids.length ? Prisma.join(ids) : Prisma.sql`NULL`})), '[]'::jsonb) AS "cacBuoi" FROM s`
  if (!result) throw new Error('Không tải được tổng hợp buổi học.')
  return result
}
