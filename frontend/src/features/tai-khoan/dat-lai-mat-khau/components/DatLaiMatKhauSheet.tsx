import { useEffect, useState, type FormEvent } from 'react'
import { KeyRound } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/components/ui/sheet'
import type { BanGhiTaiKhoan } from '../../types/tai-khoan.models'

export function DatLaiMatKhauSheet({ taiKhoan, open, onOpenChange, onConfirm }: { taiKhoan: BanGhiTaiKhoan | null; open: boolean; onOpenChange: (open: boolean) => void; onConfirm: (matKhau: string) => void }) {
  const [matKhau, datMatKhau] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (open) { datMatKhau(''); setConfirmation(''); setError(''); setShow(false) } }, [open, taiKhoan])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (matKhau.length < 12) return setError('Mật khẩu cần có ít nhất 12 ký tự.')
    if (matKhau !== confirmation) return setError('Mật khẩu xác nhận chưa khớp.')
    onConfirm(matKhau)
  }
  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent className="w-[min(94vw,520px)] sm:max-w-[520px] gap-0 p-0"><SheetHeader className="border-b px-6 py-5"><SheetTitle>Đặt lại mật khẩu</SheetTitle><SheetDescription>Tài khoản: {taiKhoan?.login}</SheetDescription></SheetHeader><form onSubmit={submit} className="flex min-h-0 flex-1 flex-col"><SheetBody className="space-y-4 px-6 py-5"><div className="flex gap-3 rounded-lg border border-accent-foreground/20 bg-accent/30 p-4 text-sm"><KeyRound className="mt-0.5 size-4 shrink-0" /><p>Không yêu cầu đổi mật khẩu trong lần đăng nhập đầu tiên. Không nhập hoặc hiển thị mật khẩu hiện tại.</p></div><div className="space-y-2"><Label htmlFor="reset-password">Mật khẩu mới</Label><Input id="reset-password" type={show ? 'text' : 'password'} autoComplete="new-password" minLength={12} maxLength={128} value={matKhau} onChange={(event) => datMatKhau(event.target.value)} required /><Button type="button" variant="link" className="h-auto px-0" onClick={() => setShow((value) => !value)}>{show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</Button></div><div className="space-y-2"><Label htmlFor="reset-password-confirm">Xác nhận mật khẩu mới</Label><Input id="reset-password-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</SheetBody><SheetFooter className="flex-row justify-end border-t px-6 py-4"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button><Button type="submit">Xác nhận đặt lại</Button></SheetFooter></form></SheetContent></Sheet>
}
