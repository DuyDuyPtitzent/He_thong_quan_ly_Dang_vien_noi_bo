import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BookOpenCheck, CalendarClock } from 'lucide-react'
import { toast } from 'sonner'
import { normalizeApiError } from '@/core/api/client.ts'
import { Button } from '@/shared/components/ui/button.tsx'
import { Input } from '@/shared/components/ui/input.tsx'
import { Label } from '@/shared/components/ui/label.tsx'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select.tsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card.tsx'
import { buoiHocApi } from '../../buoi-hoc/api/buoi-hoc.api.ts'

type Access = {tenBuoi:string;tenDot:string;hetHanLuc:string;choPhepGuiBieuMau:boolean;danhSachChiBo:Array<{ma:string;ten:string}>}
export function DiemDanhCongKhaiPage(){
  const location=useLocation()
  const [token,setToken]=useState('')
  const [access,setAccess]=useState<Access|null>(null)
  const [loading,setLoading]=useState(false)
  const [submitting,setSubmitting]=useState(false)
  const [sent,setSent]=useState(false)
  const [name,setName]=useState('')
  const [unit,setUnit]=useState('')
  const [namSinh,datNamSinh]=useState('')
  const [cccd,setCccd]=useState('')
  useEffect(()=>{const hash=location.hash.slice(1);const params=new URLSearchParams(hash);const current=params.get('t')||params.get('f')||'';setToken(current);setSent(false);if(!current){setAccess(null);return}setLoading(true);void buoiHocApi.publicAccess(current).then(setAccess).catch(error=>{setAccess(null);toast.error(normalizeApiError(error).message)}).finally(()=>setLoading(false))},[location.hash])
  const submit=async()=>{if(!token||!access?.choPhepGuiBieuMau||!name.trim()||!unit||!/^\d{4}$/.test(namSinh)){toast.error('Hãy nhập họ tên, Chi bộ và năm sinh hợp lệ.');return}setSubmitting(true);try{const key=globalThis.crypto?.randomUUID?.();if(!key)throw new Error('Trình duyệt không hỗ trợ khóa gửi an toàn; hãy mở liên kết trên trình duyệt hiện đại.');await buoiHocApi.publicSubmit({token,hoVaTen:name.trim(),maChiBo:unit,namSinh:Number(namSinh),...(cccd.trim()?{cccd:cccd.trim()}:{})},key);setSent(true)}catch(error){toast.error(normalizeApiError(error).message)}finally{setSubmitting(false)}}
  return <main className="grid min-h-svh place-items-center bg-background p-4"><Card className="w-full max-w-xl"><CardHeader><CardTitle className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><BookOpenCheck/></span><span>Điểm danh buổi học nghị quyết</span></CardTitle></CardHeader><CardContent className="space-y-5">{loading?<p role="status">Đang xác minh liên kết điểm danh…</p>:!token?<p role="alert" className="text-sm text-destructive">Liên kết thiếu mã xác thực. Vui lòng quét lại mã QR hoặc mở liên kết được cung cấp.</p>:!access?<p role="alert" className="text-sm text-destructive">Liên kết không hợp lệ, đã hết hạn hoặc cửa sổ điểm danh đã đóng.</p>:<><div className="rounded-md border p-3 text-sm"><p className="font-semibold">{access.tenBuoi}</p><p className="text-muted-foreground">{access.tenDot}</p><p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><CalendarClock className="size-4"/>Hết hạn: {new Intl.DateTimeFormat('vi-VN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(access.hetHanLuc))}</p></div>{sent?<div role="status" className="rounded-md bg-info-container p-4 text-sm text-info">Yêu cầu đã được tiếp nhận. Nếu cần đối chiếu, người phụ trách sẽ xử lý theo quy trình của buổi học.</div>:!access.choPhepGuiBieuMau?<p className="text-sm text-muted-foreground">Buổi học không bật biểu mẫu công khai. Hãy dùng phương thức điểm danh khác do người phụ trách cung cấp.</p>:<div className="space-y-4"><div className="space-y-2"><Label htmlFor="attendance-name">Họ và tên</Label><Input id="attendance-name" maxLength={200} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></div><div className="space-y-2"><Label>Chi bộ</Label><Select searchable value={unit} onValueChange={setUnit}><SelectTrigger><SelectValue placeholder="Chọn Chi bộ"/></SelectTrigger><SelectContent>{access.danhSachChiBo.map(item=><SelectItem key={item.ma} value={item.ma}>{item.ten}</SelectItem>)}</SelectContent></Select></div><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="attendance-birth-year">Năm sinh</Label><Input id="attendance-birth-year" inputMode="numeric" maxLength={4} value={namSinh} onChange={e=>datNamSinh(e.target.value.replace(/\D/g,'').slice(0,4))}/></div><div className="space-y-2"><Label htmlFor="attendance-cccd">CCCD (không bắt buộc)</Label><Input id="attendance-cccd" inputMode="numeric" autoComplete="off" maxLength={12} value={cccd} onChange={e=>setCccd(e.target.value.replace(/\D/g,'').slice(0,12))}/></div></div><Button className="w-full" disabled={submitting} onClick={()=>void submit()}>{submitting?'Đang gửi…':'Gửi yêu cầu điểm danh'}</Button><p className="text-xs text-muted-foreground">Không gửi CCCD nếu chưa được người phụ trách yêu cầu. Kết quả có thể cần xác minh hoặc phê duyệt theo cấu hình buổi.</p></div>}</>}</CardContent></Card></main>
}
