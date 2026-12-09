import { describe, it, expect, vi } from 'vitest'
import { Prisma } from '../src/infrastructure/database/generated/prisma/client'
import { tongHopBuoiHoc } from '../src/modules/hoc-tap-nghi-quyet/dot-hoc/tong-hop-buoi-hoc'
describe('Tong hop buoi hoc scoped SQL',()=>{
 it('scopes session, roster and requests independently and limits returned rows to page IDs',async()=>{
  let sql:Prisma.Sql|undefined
  const prisma={$queryRaw:vi.fn(async(strings:TemplateStringsArray,...values:unknown[])=>{sql=Prisma.sql(strings,...values);return [{tongHop:{tongSo:2,dangMo:1,choDuyet:2,duKien:5,coMat:3,daDiemDanh:4},cacBuoi:[{ma:'page-id',duKien:5,coMat:3,daDiemDanh:4,choDuyet:2,dangMo:1}]}]})}
  const result=await tongHopBuoiHoc(prisma as never,{toanHeThong:false,maDonVi:['allowed']},{maDonVi:'allowed',maDot:'campaign',tuKhoa:'nghị quyết',hinhThucDiemDanh:'QR'} as never,['page-id'])
  expect(result.tongHop.duKien).toBe(5)
  expect(sql!.text).toContain('r.ma_chi_bo_snapshot IN')
  expect(sql!.text).toContain('y.ma_don_vi_doi_chieu IN')
  expect(sql!.text).toContain('pham_vi_buoi_hoc_nghi_quyet')
  expect(sql!.text).toContain('FILTER(WHERE ma IN')
  expect(sql!.values).toContain('page-id')
  expect(sql!.text).toContain("k.trang_thai='CO_MAT'")
  expect(sql!.text).toContain("'CHO_XAC_MINH','CHO_PHE_DUYET'")
  expect(sql!.text).not.toContain('ho_va_ten')
 })
 it('keeps empty organizational scope restrictive and surfaces query failures',async()=>{
  let sql:Prisma.Sql|undefined
  const prisma={$queryRaw:vi.fn(async(strings:TemplateStringsArray,...values:unknown[])=>{sql=Prisma.sql(strings,...values);return []})}
  await expect(tongHopBuoiHoc(prisma as never,{toanHeThong:false,maDonVi:[]},{} as never,[])).rejects.toThrow()
  expect(sql!.text).toContain('IN (NULL)')
 })
})
