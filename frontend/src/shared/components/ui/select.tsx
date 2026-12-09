'use client'

import * as React from 'react'
import { cn } from 'cn'
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react'
import { Select as SelectPrimitive } from 'radix-ui'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from './command'

type LuaChon = { value: string; label: React.ReactNode; text: string; disabled?: boolean }
const NguCanhTimKiem = React.createContext<{
  value: string; options: LuaChon[]; select: (value: string) => void; disabled?: boolean; loading?: boolean; onLoadMore?: () => void
} | null>(null)
function vanBan(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(vanBan).join(' ')
  return React.isValidElement<{ children?: React.ReactNode }>(node) ? vanBan(node.props.children) : ''
}
function layLuaChon(node: React.ReactNode): LuaChon[] {
  return React.Children.toArray(node).flatMap(child => {
    if (!React.isValidElement<{ children?: React.ReactNode; value?: string; disabled?: boolean }>(child)) return []
    if (child.type === SelectItem && child.props.value !== undefined) return [{ value: child.props.value, label: child.props.children, text: vanBan(child.props.children), disabled: child.props.disabled }]
    return layLuaChon(child.props.children)
  })
}
function chuanHoa(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase() }

function Select({ searchable = false, loading = false, onLoadMore, ...props }: React.ComponentProps<typeof SelectPrimitive.Root> & { searchable?: boolean; loading?: boolean; onLoadMore?: () => void }) {
  const [open, setOpen] = React.useState(false)
  const [internal, setInternal] = React.useState(props.defaultValue ?? '')
  if (searchable) return <NguCanhTimKiem.Provider value={{ value: props.value ?? internal, options: layLuaChon(props.children), disabled: props.disabled, loading, onLoadMore, select: value => { setInternal(value); props.onValueChange?.(value); setOpen(false) } }}>
    <Popover open={open} onOpenChange={setOpen}>{props.children}</Popover>
    {props.name && <input type="hidden" name={props.name} value={props.value ?? internal} disabled={props.disabled} />}
  </NguCanhTimKiem.Provider>
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  const context = React.useContext(NguCanhTimKiem)
  if (context) return <span className="min-w-0 flex-1 truncate text-left">{context.options.find(option => option.value === context.value)?.label ?? props.placeholder}</span>
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

function SelectTrigger({
  className,
  size = 'default',
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: 'sm' | 'default'
}) {
  const context = React.useContext(NguCanhTimKiem)
  if (context) return <PopoverTrigger asChild><button type="button" role="combobox" disabled={context.disabled || props.disabled} id={props.id} aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']} aria-invalid={props['aria-invalid']} onBlur={props.onBlur} className={cn('flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50', className)}>{children}<ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" /></button></PopoverTrigger>
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  position = 'item-aligned',
  align = 'center',
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const context = React.useContext(NguCanhTimKiem)
  if (context) return <PopoverContent align="start" className={cn('z-[70] w-[var(--radix-popover-trigger-width)] min-w-56 max-w-[calc(100vw-2rem)] p-0', className)}>
    <Command filter={(value, search) => chuanHoa(value).includes(chuanHoa(search)) ? 1 : 0}>
      <CommandInput placeholder="Tìm theo tên hoặc mã…" aria-label="Tìm lựa chọn" />
      <CommandList className="max-h-72 overscroll-contain" aria-busy={context.loading}><CommandEmpty>{context.loading ? 'Đang tải lựa chọn…' : 'Không tìm thấy lựa chọn phù hợp.'}</CommandEmpty>
        {context.options.map(option => <CommandItem key={option.value} value={option.text + ' ' + option.value} disabled={option.disabled} onSelect={() => context.select(option.value)}><CheckIcon className={cn('size-4 shrink-0', context.value !== option.value && 'invisible')} /><span className="whitespace-pre-wrap break-words">{option.label}{context.options.filter(item => item.text === option.text).length > 1 && <span className="ml-2 text-xs text-muted-foreground">({option.value})</span>}</span></CommandItem>)}
      </CommandList>
    </Command>
    {context.onLoadMore && <button type="button" className="w-full border-t p-2 text-sm text-primary disabled:opacity-50" disabled={context.loading} onClick={context.onLoadMore}>{context.loading ? 'Đang tải…' : 'Tải thêm lựa chọn'}</button>}
  </PopoverContent>
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          'relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          position === 'popper' &&
            'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
          className,
        )}
        position={position}
        align={align}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            'p-1',
            position === 'popper' &&
              'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1',
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn('px-2 py-1.5 text-xs text-muted-foreground', className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      {...props}
    >
      <span
        data-slot="select-item-indicator"
        className="absolute right-2 flex size-3.5 items-center justify-center"
      >
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('pointer-events-none -mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
