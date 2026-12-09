import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Badge } from '@/shared/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { statusVariant, requestStatusVariant } from '@/features/ho-so-dang-vien/cap-nhat-ho-so/services/hien-thi-cap-nhat-ho-so'

const css = readFileSync('src/app/styles/globals.css', 'utf8')
const tones = ['success', 'info', 'warning', 'danger', 'neutral', 'inactive'] as const
function luminance(hex: string) {
  return [0, 2, 4].reduce((sum, index, channel) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255
    return sum + (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][channel]
  }, 0)
}
afterEach(cleanup)
describe('Semantic Status Colors V1.0', () => {
  for (const selector of [':root', '.dark']) {
    for (const tone of tones) {
      it(`${selector} ${tone} maintains AA text contrast`, () => {
        const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0]
        const color = (name: string) => {
          const match = block.match(new RegExp(`--${name}: #([0-9a-f]{6});`, 'i'))
          expect(match, `missing ${name}`).not.toBeNull()
          return luminance(match![1])
        }
        const [low, high] = [color(tone), color(`${tone}-container`)].sort((a, b) => a - b)
        expect((high + 0.05) / (low + 0.05)).toBeGreaterThanOrEqual(4.5)
        expect(block).toContain(`--${tone}-border:`)
      })
    }
  }
  for (const selector of [':root', '.dark']) {
    for (const tone of tones) {
      it(`${selector} badge ${tone} maintains AA with its unchanged background`, () => {
        const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0]
        const read = (name: string) => luminance(block.match(new RegExp(`--${name}: #([0-9a-f]{6});`, 'i'))![1])
        const [low, high] = [read(`badge-${tone}`), read(`${tone}-container`)].sort((a, b) => a - b)
        expect((high + 0.05) / (low + 0.05)).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
  it('keeps brand colors separate from result colors', () => {
    expect(css).toContain('--brand-red: #C62828;')
    expect(css).toContain('--background: #FFFFFF;')
    expect(requestStatusVariant).toEqual({ CHO_DUYET: 'warning', DA_DUYET: 'success', DA_TU_CHOI: 'danger', DA_HUY: 'inactive' })
    expect(statusVariant).toEqual({ BAN_NHAP: 'neutral', DANG_MO: 'info', CHUA_BAT_DAU: 'warning', DA_KET_THUC: 'success' })
  })
  it('preserves visible labels and alert descriptions across semantic variants', () => {
    render(<>{tones.map(tone => <div key={tone}><Badge variant={tone}>{tone} badge</Badge><Alert variant={tone}><AlertTitle>{tone} title</AlertTitle><AlertDescription>{tone} explanation</AlertDescription></Alert></div>)}</>)
    expect(screen.getAllByRole('alert')).toHaveLength(6)
    for (const tone of tones) {
      expect(screen.getByText(`${tone} badge`)).toHaveAttribute('data-variant', tone)
      expect(screen.getByText(`${tone} badge`)).toHaveClass('status-badge', 'font-semibold', 'rounded-sm')
      expect(screen.getByText(`${tone} badge`)).not.toHaveClass('border', 'font-medium', 'rounded-full')
      expect(screen.getByText(`${tone} explanation`)).toBeVisible()
    }
  })
  it('uses the destructive action variant without confirming on open or cancel', () => {
    const confirm = vi.fn()
    render(<ConfirmDialog trigger={<button>Open confirmation</button>} title="Delete example" description="Example only" destructive onConfirm={confirm} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open confirmation' }))
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toHaveAttribute('data-variant', 'destructive')
    expect(confirm).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }))
    expect(confirm).not.toHaveBeenCalled()
  })
})
