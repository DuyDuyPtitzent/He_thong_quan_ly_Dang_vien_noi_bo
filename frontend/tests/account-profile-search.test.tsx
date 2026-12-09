import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useTimHoSoChoBieuMau, useTimHoSoLienKet } from '@/features/tai-khoan/quan-ly/hooks/useTimHoSoChuaLienKet'
import type { HoSoChuaLienKet } from '@/features/tai-khoan/types/tai-khoan.models'

const api = vi.hoisted(() => ({ timHoSo: vi.fn() }))
vi.mock('@/features/tai-khoan/api/tai-khoan.api', () => ({ taiKhoanApi: api }))

afterEach(() => { cleanup(); vi.useRealTimers(); vi.resetAllMocks() })

describe('Tìm hồ sơ theo chức năng tài khoản', () => {
  it('debounce và bỏ phản hồi đến muộn khi đổi từ khóa', async () => {
    vi.useFakeTimers()
    let resolve!: (rows: HoSoChuaLienKet[]) => void
    api.timHoSo.mockReturnValue(new Promise<HoSoChuaLienKet[]>(done => { resolve = done }))
    const hook = renderHook(({ search }) => useTimHoSoChoBieuMau(true, search), {
      initialProps: { search: 'an' },
    })
    act(() => { vi.advanceTimersByTime(249) })
    expect(api.timHoSo).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(api.timHoSo).toHaveBeenCalledExactlyOnceWith('an')
    hook.rerender({ search: '' })
    await act(async () => { resolve([{ ma: 'stale', maHoSoNoiBo: 'HS-A', hoVaTen: 'A', chiBoHienTai: null, maChiBoHienTai: null }]) })
    expect(hook.result.current).toEqual([])
  })

  it('giữ hồ sơ đang liên kết trong lựa chọn nếu khớp từ khóa', async () => {
    vi.useFakeTimers()
    api.timHoSo.mockResolvedValue([{ ma: 'new', maHoSoNoiBo: 'HS-B', hoVaTen: 'B', chiBoHienTai: null }])
    const profile = { id: 'existing', code: 'HS-A', name: 'A', cccd: null, birthDate: null, chiBoHienTai: 'Chi bộ', group: null, status: 'Liên kết' }
    const account = { hoSo: profile }
    const hook = renderHook(() => useTimHoSoLienKet(true, 'HS', account))
    await act(async () => { vi.advanceTimersByTime(250) })
    expect(hook.result.current.map(row => row.id)).toEqual(['existing', 'new'])
  })
})
