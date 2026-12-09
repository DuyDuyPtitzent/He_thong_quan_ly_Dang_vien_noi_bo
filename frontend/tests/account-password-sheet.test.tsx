import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DatLaiMatKhauSheet } from '@/features/tai-khoan/dat-lai-mat-khau/components/DatLaiMatKhauSheet'

afterEach(cleanup)
describe('DatLaiMatKhauSheet', () => {
  it('kiểm xác nhận, chỉ gửi mật khẩu hợp lệ và xóa state khi mở lại', () => {
    const onConfirm = vi.fn()
    const props = { account: null, open: true, onOpenChange: vi.fn(), onConfirm }
    const view = render(<DatLaiMatKhauSheet {...props} />)
    const password = screen.getByLabelText('Mật khẩu mới')
    const confirmation = screen.getByLabelText('Xác nhận mật khẩu mới')
    fireEvent.change(password, { target: { value: 'valid-test-password' } })
    fireEvent.change(confirmation, { target: { value: 'different-password' } })
    fireEvent.submit(password.closest('form')!)
    expect(screen.getByRole('alert')).toHaveTextContent('Mật khẩu xác nhận chưa khớp.')
    expect(onConfirm).not.toHaveBeenCalled()
    fireEvent.change(confirmation, { target: { value: 'valid-test-password' } })
    fireEvent.submit(password.closest('form')!)
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith('valid-test-password')
    view.rerender(<DatLaiMatKhauSheet {...props} open={false} />)
    view.rerender(<DatLaiMatKhauSheet {...props} />)
    expect(screen.getByLabelText('Mật khẩu mới')).toHaveValue('')
    expect(screen.getByLabelText('Xác nhận mật khẩu mới')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
