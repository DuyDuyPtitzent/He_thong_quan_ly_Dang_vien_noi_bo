import type { ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { EmptyState } from '@/shared/components/EmptyState'

export type DataColumn<Row> = {
  id: string
  header: ReactNode
  cell: (row: Row) => ReactNode
  className?: string
}
export function DataTable<Row>({
  columns,
  rows,
  getRowId,
  emptyTitle,
  onRowClick,
  selectedRowId,
}: {
  columns: DataColumn<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  emptyTitle?: string
  onRowClick?: (row: Row) => void
  selectedRowId?: string
}) {
  if (!rows.length) return <EmptyState title={emptyTitle ?? 'Chưa có dữ liệu'} />
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.id} className={column.className}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={getRowId(row)} data-state={selectedRowId === getRowId(row) ? 'selected' : undefined} tabIndex={onRowClick ? 0 : undefined} aria-selected={onRowClick ? selectedRowId === getRowId(row) : undefined} onKeyDown={onRowClick ? event => { if(event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onRowClick(row) } } : undefined} onClick={onRowClick ? event => { if(selectedRowId === undefined || !(event.target as HTMLElement).closest('button,a,input,[role="menuitem"]')) onRowClick(row) } : undefined} className={onRowClick ? 'cursor-pointer' : undefined}>
              {columns.map((column) => (
                <TableCell key={column.id} className={column.className}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
