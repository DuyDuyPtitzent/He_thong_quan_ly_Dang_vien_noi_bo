import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shared/components/ui/select'
import { OrganizationUnitMultiPicker } from '@/shared/components/OrganizationUnitPicker'
beforeEach(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }); Element.prototype.scrollIntoView = vi.fn() })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
describe('Searchable controls', () => {
 it('searches Vietnamese without accents and preserves distinct IDs', async () => {
  const change=vi.fn(); const user=userEvent.setup()
  render(<Select searchable value="second" onValueChange={change}><SelectTrigger aria-label="Đơn vị"><SelectValue placeholder="Chọn" /></SelectTrigger><SelectContent><SelectItem value="first">Đảng ủy Học viện</SelectItem><SelectItem value="second">Đảng ủy Học viện</SelectItem><SelectItem value="disabled" disabled>Đơn vị tạm ngừng</SelectItem></SelectContent></Select>)
  await user.click(screen.getByRole('combobox'))
  await user.type(screen.getByPlaceholderText('Tìm theo tên hoặc mã…'), 'hoc vien')
  expect(screen.getAllByRole('option')).toHaveLength(2)
  await user.click(screen.getAllByRole('option')[0])
  expect(change).toHaveBeenCalledWith('first')
 })
 it('keeps multi selection open and clears all IDs', async () => {
  const change=vi.fn();const user=userEvent.setup()
  render(<OrganizationUnitMultiPicker label="Phạm vi" value={['one']} options={[{value:'one',label:'Đảng ủy'},{value:'two',label:'Chi bộ'}]} onValueChange={change} />)
  await user.click(screen.getByRole('combobox'))
  await user.click(screen.getByRole('option',{name:'Chi bộ'}))
  expect(change).toHaveBeenCalledWith(['one','two'])
  expect(screen.getByPlaceholderText('Nhập tên đơn vị để tìm kiếm...')).toBeVisible()
  await user.click(screen.getByRole('option',{name:'Bỏ chọn tất cả đơn vị'}))
  expect(change).toHaveBeenLastCalledWith([])
 })
})
