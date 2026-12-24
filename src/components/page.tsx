import type { ReactNode } from 'react'

/**
 * The layout pieces every screen is built from, so that a page heading, a set
 * of figures, a view switch and a titled panel look the same everywhere.
 */

export function PageHeader({
    title,
    eyebrow,
    lede,
    actions,
    children,
}: {
    title: ReactNode
    eyebrow?: ReactNode
    lede?: ReactNode
    actions?: ReactNode
    children?: ReactNode
}) {
    return (
        <header className="gs-panel relative overflow-hidden p-4 sm:p-5">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-accent/10 blur-3xl"
            />

            <div className="relative flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                    {eyebrow && <p className="gs-eyebrow mb-1">{eyebrow}</p>}
                    <h1 className="gs-title">{title}</h1>
                    {lede && (
                        <p className="mt-1 max-w-xl text-sm text-muted">{lede}</p>
                    )}
                </div>

                {actions && (
                    <div className="flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>

            {children && <div className="relative mt-4">{children}</div>}
        </header>
    )
}

export type StatT = { label: string; value: ReactNode; hint?: string }

export function StatStrip({ stats, label }: { stats: StatT[]; label?: string }) {
    return (
        <dl
            aria-label={label}
            className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]"
        >
            {stats.map((s) => (
                <div key={s.label} className="flex flex-col bg-surface px-4 py-2.5">
                    <dt className="gs-eyebrow">{s.label}</dt>
                    <dd className="text-xl font-bold tabular-nums">{s.value}</dd>
                    {s.hint && <dd className="text-[11px] text-muted">{s.hint}</dd>}
                </div>
            ))}
        </dl>
    )
}

export function Segmented<T extends string>({
    label,
    value,
    options,
    onChange,
}: {
    label: string
    value: T
    options: readonly { value: T; label: ReactNode; badge?: number }[]
    onChange: (next: T) => void
}) {
    return (
        <div
            role="group"
            aria-label={label}
            className="flex w-fit max-w-full flex-wrap gap-1 rounded-full border border-border bg-surface p-1"
        >
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        value === o.value
                            ? 'bg-accent text-accent-foreground'
                            : 'text-muted hover:bg-surface-hover hover:text-foreground'
                    }`}
                >
                    {o.label}
                    {o.badge ? (
                        <span className="rounded-full bg-background/60 px-1.5 text-[10px] text-foreground tabular-nums">
                            {o.badge}
                        </span>
                    ) : null}
                </button>
            ))}
        </div>
    )
}

export function Panel({
    title,
    hint,
    actions,
    children,
    className = '',
}: {
    title: ReactNode
    hint?: ReactNode
    actions?: ReactNode
    children: ReactNode
    className?: string
}) {
    return (
        <section
            className={`gs-panel flex min-w-0 flex-col gap-3 p-4 ${className}`}
        >
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <h2 className="gs-eyebrow">{title}</h2>
                    {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
                </div>
                {actions}
            </div>
            {children}
        </section>
    )
}
