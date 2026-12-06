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
  return <div className="app-surface relative flex min-h-screen items-center justify-center overflow-hidden p-6">
    <div className="auth-orb" aria-hidden="true" />
    <div className="auth-orb-sm1" aria-hidden="true" />
    <div className="auth-orb-sm2" aria-hidden="true" />
    <div className="auth-inner relative z-1 w-full max-w-[400px]">
      <div className="mb-8 text-center">
        <Link to="/" className="auth-logo-link text-[36px] font-bold tracking-[-1.5px] no-underline">habla</Link>
        <p className="mt-1.5 text-[14px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_52%,transparent)]">Practice Spanish with AI</p>
      </div>
      <div className="auth-card rounded-[22px] border border-primary/12 bg-white/[.78] px-8 pt-9 pb-8 backdrop-blur-[24px]">
        <h1 className="mb-1.5 font-sans text-[22px] font-bold tracking-[-.4px] text-(--atlas-ink-soft)">{title}</h1>
        <p className="mb-7 text-[14px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">{description}</p>
        <div className="mb-6 h-px bg-linear-to-r from-transparent via-primary/12 to-transparent" aria-hidden="true" />
        {children}
      </div>
    </div>
  </div>
}

export function AuthInput(props: ComponentProps<typeof Input>) {
  return <Input {...props} className={cn(
    'h-auto rounded-xl border-[1.5px] border-primary/18 bg-white/85 px-3.5 py-[11px] text-[15px] text-foreground',
    'placeholder:text-[color-mix(in_srgb,var(--atlas-ink-soft)_32%,transparent)] md:text-[15px]',
    'focus-visible:border-(--atlas-petrol-light) focus-visible:ring-(--atlas-petrol-light)/14 aria-invalid:border-primary/18 aria-invalid:ring-0 aria-invalid:focus-visible:border-(--atlas-petrol-light) aria-invalid:focus-visible:ring-3 aria-invalid:focus-visible:ring-(--atlas-petrol-light)/14',
    props.className,
  )} />
}

export function AuthSubmit({ children, disabled }: { children: ReactNode; disabled: boolean }) {
  return <Button type="submit" disabled={disabled} className="auth-submit mt-1 h-auto w-full rounded-full border-0 px-7 py-[13px] text-[16px] font-semibold whitespace-normal text-white disabled:pointer-events-auto disabled:cursor-not-allowed disabled:opacity-60">
    {children}
  </Button>
}

export function AuthNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? 'alert' : 'status'} className={cn(
    'mb-4 rounded-[10px] border px-3.5 py-2.5 text-[13px]',
    error ? 'border-[#e53e3e]/18 bg-[#e53e3e]/7 text-[#e53e3e]' : 'border-[#166534]/18 bg-[#166534]/7 text-[#166534]',
  )}>{children}</p>
}
