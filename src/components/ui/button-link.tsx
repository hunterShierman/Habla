import { Link, type LinkProps } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

type ButtonLinkProps = LinkProps & VariantProps<typeof buttonVariants>

/**
 * Renders a router link with the shared button appearance and variant options.
 *
 * @param to Destination route.
 * @param className Additional classes merged with the button styles.
 * @param variant Button appearance variant.
 * @param size Button size variant.
 * @param children Link content.
 * @param props Remaining React Router link props.
 * @returns A link element styled as a button.
 */
export function ButtonLink({ to, className, variant, size, children, ...props }: ButtonLinkProps) {
  return (
    <Link
      to={to}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </Link>
  )
}
