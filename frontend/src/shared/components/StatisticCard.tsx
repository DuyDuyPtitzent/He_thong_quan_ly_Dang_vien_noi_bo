import type { ReactNode } from 'react'
import { Card, CardContent } from '@/shared/components/ui/card'

type StatisticCardProps = {
  label: string
  value: number | string
  icon?: ReactNode
  description?: string
  equalHeight?: boolean
  compact?: boolean
  typography?: 'default' | 'compact' | 'body'
  tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'inactive'
}

/** Typography can be selected independently of compact spacing; existing defaults stay unchanged. */
export function StatisticCard({ label, value, icon, description, equalHeight = false, compact = false, typography = compact ? 'compact' : 'default', tone }: StatisticCardProps) {
  const toneClass = tone ? { success: 'bg-success-container text-success', info: 'bg-info-container text-info', warning: 'bg-warning-container text-warning', danger: 'bg-danger-container text-danger', neutral: 'bg-neutral-container text-neutral', inactive: 'bg-inactive-container text-inactive' }[tone] : 'bg-muted text-primary'
  const toneText = tone ? { success: 'text-success', info: 'text-info', warning: 'text-warning', danger: 'text-danger', neutral: 'text-neutral', inactive: 'text-inactive' }[tone] : ''
  const compactTypography = typography === 'compact'
  return (
    <Card className={`gap-0 py-0 ${equalHeight ? 'h-full self-stretch' : 'h-fit self-start'}`}>
      <CardContent className={`flex justify-between gap-2 ${compact ? 'p-3' : 'p-4'} ${equalHeight ? 'items-start' : 'items-center'}`}>
        <div className="min-w-0">
          <p className={`${compactTypography ? 'text-[10px]' : 'text-sm'} text-muted-foreground`}>{label}</p>
          <p className={`mt-1 ${compactTypography ? 'text-xs leading-tight' : typography === 'body' ? 'text-sm' : 'text-2xl'} font-semibold tabular-nums break-words ${toneText}`}>{value}</p>
          {description && <p className={`${compactTypography ? 'mt-1 text-[9px] leading-tight' : 'mt-1 text-xs'} text-muted-foreground`}>{description}</p>}
        </div>
        {icon && <div className={`shrink-0 rounded-md ${toneClass} ${compact ? 'p-1.5' : 'p-2'}`}>{icon}</div>}
      </CardContent>
    </Card>
  )
}
