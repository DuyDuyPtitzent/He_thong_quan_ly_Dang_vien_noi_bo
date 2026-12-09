import { StatisticCard } from '@/shared/components/StatisticCard'
import { Badge } from '@/shared/components/ui/badge'
import { stateOf,statusText,statusVariant } from '../services/hien-thi-cap-nhat-ho-so'
import type { DotCapNhatHoSo } from '../types/cap-nhat-ho-so.types'

export function StatusBadge({ item }: { item: DotCapNhatHoSo }) {
  const status = item.trangThai ?? stateOf(item)
  return <Badge variant={statusVariant[status]}>{statusText[status]}</Badge>
}

export function StatButton({ label, value, icon, active, onClick, disabled = false }: { label: string; value: number | string; icon: React.ReactNode; active: boolean; onClick: () => void; disabled?: boolean }) {
  return <button type="button" aria-pressed={active} onClick={onClick} disabled={disabled} className={`group rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 [&>div]:transition-colors group-hover:[&>div]:border-primary/40 group-hover:[&>div]:bg-accent/30 ${active ? '[&>div]:border-primary/50 [&>div]:bg-accent/20' : ''}`}><StatisticCard label={label} value={value} icon={icon}/></button>
}
