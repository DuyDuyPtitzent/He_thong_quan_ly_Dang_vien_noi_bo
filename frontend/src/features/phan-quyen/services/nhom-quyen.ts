import type { MucQuyen } from '../types/phan-quyen.types'

export function nhomCacQuyen(items: MucQuyen[]) {
  const groups = new Map<string, { maNhom: string; tenNhom: string; cacQuyen: MucQuyen[] }>()
  for (const quyen of items) {
    const current = groups.get(quyen.maNhom) ?? {
      maNhom: quyen.maNhom,
      tenNhom: quyen.tenNhom,
      cacQuyen: [],
    }
    current.cacQuyen.push(quyen)
    groups.set(quyen.maNhom, current)
  }
  return [...groups.values()].sort((a, b) => a.tenNhom.localeCompare(b.tenNhom, 'vi'))
}
