import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import './LoginPage.css'

export function AuthShell({ title, description, children }: {
  title: string
  description: string
  children: ReactNode
}) {
  return <div className="app-surface practice-shell auth-shell flex min-h-screen items-center justify-center p-4 sm:p-6">
    <div className="w-full max-w-[420px]">
      <Link to="/" aria-label="Habla home" className="mb-5 block w-fit font-heading text-4xl leading-none font-bold">habla</Link>
      <div className="dash-panel auth-card">
        <h1 className="mb-2 text-[clamp(30px,6vw,40px)] leading-none">{title}</h1>
        <p className="mb-6 text-sm leading-relaxed text-(--dash-muted)">{description}</p>
        {children}
      </div>
    </div>
  </div>
}

export function AuthInput(props: ComponentProps<typeof Input>) {
  return <Input {...props} className={cn(
    'auth-input h-auto rounded-xl bg-(--dash-cloud) px-3.5 py-[11px] text-base',
    props.className,
  )} />
}

export function AuthSubmit({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  return <Button type="submit" disabled={disabled} className="dash-featured-action mt-1 h-auto min-h-11 w-full whitespace-normal">
    {children}
  </Button>
}

export function AuthNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? 'alert' : 'status'} className={cn(
    'mb-4 rounded-[10px] border px-3.5 py-2.5 text-[13px]',
    error ? 'border-[#efc5bc] bg-[#fff0eb] text-[#8d2c1e]' : 'border-[#bee0d0] bg-[#e4f3ec] text-[#245745]',
  )}>{children}</p>
}
