import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Slot } from 'radix-ui'

const metadataBadgeStyle = 'rounded-md border border-transparent font-medium focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden px-2 py-0.5 text-xs whitespace-nowrap transition-[color,box-shadow] [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: `${metadataBadgeStyle} bg-primary text-primary-foreground [a&]:hover:bg-primary/90`,
        secondary: `${metadataBadgeStyle} bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90`,
        success: 'status-badge rounded-sm font-semibold bg-success-container text-badge-success',
        info: 'status-badge rounded-sm font-semibold bg-info-container text-badge-info',
        warning: 'status-badge rounded-sm font-semibold bg-warning-container text-badge-warning',
        danger: 'status-badge rounded-sm font-semibold bg-danger-container text-badge-danger',
        neutral: 'status-badge rounded-sm font-semibold bg-neutral-container text-badge-neutral',
        inactive: 'status-badge rounded-sm font-semibold bg-inactive-container text-badge-inactive',
        destructive: 'status-badge rounded-sm font-semibold bg-danger-container text-badge-danger',
        outline:
          `${metadataBadgeStyle} border-transparent text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground`,
        ghost: `${metadataBadgeStyle} [a&]:hover:bg-accent [a&]:hover:text-accent-foreground`,
        link: `${metadataBadgeStyle} text-primary underline-offset-4 [a&]:hover:underline`,
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span'

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
