import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiCornerDownLeft, FiSearch } from 'react-icons/fi'

import { JUMP_TARGETS, matchTargets } from '~/lib/jump'
import { useDialog } from './use-dialog'

/** Ctrl+K: type the name of a screen, press Enter. */
export default function QuickJump({ onClose }: { onClose: () => void }) {
    const ref = useDialog<HTMLDivElement>(onClose)
    const navigate = useNavigate()
    const [query, setQuery] = useState('')
    const [at, setAt] = useState(0)
    const found = matchTargets(JUMP_TARGETS, query)

    const go = (to: string) => {
        onClose()
        void navigate(to)
    }

    return (
        <div
            className="fixed inset-0 z-50 flex justify-center bg-black/60 p-4 pt-[12vh]"
            onClick={onClose}
        >
            <div
                ref={ref}
                role="dialog"
                aria-modal="true"
                aria-label="Jump to a screen"
                tabIndex={-1}
                onClick={(e) => e.stopPropagation()}
                className="gs-panel gs-fade flex h-fit max-h-[70vh] w-full max-w-lg flex-col overflow-hidden shadow-2xl"
            >
                <label className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <FiSearch className="size-4 shrink-0 text-muted" aria-hidden />
                    <input
                        autoFocus
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value)
                            setAt(0)
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                e.preventDefault()
                                const step = e.key === 'ArrowDown' ? 1 : -1
                                setAt((i) => (i + step + found.length) % Math.max(found.length, 1))
                            } else if (e.key === 'Enter' && found[at]) go(found[at].to)
                        }}
                        placeholder="Jump to a screen"
                        aria-label="Jump to a screen"
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                </label>

                <ul className="min-h-0 overflow-y-auto p-2">
                    {found.map((t, i) => (
                        <li key={t.id}>
                            <button
                                type="button"
                                onClick={() => go(t.to)}
                                onMouseMove={() => setAt(i)}
                                ref={i === at ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${i === at ? 'bg-accent/15' : ''}`}
                            >
                                <t.icon className="size-4 shrink-0 text-accent" aria-hidden />
                                <span className="text-sm">{t.label}</span>
                                <span className="min-w-0 flex-1 truncate text-xs text-muted">
                                    {t.description}
                                </span>
                                {i === at && <FiCornerDownLeft className="size-3.5 text-muted" aria-hidden />}
                            </button>
                        </li>
                    ))}
                    {found.length === 0 && (
                        <li className="px-3 py-4 text-center text-sm text-muted">No screen by that name.</li>
                    )}
                </ul>
            </div>
        </div>
    )
}
