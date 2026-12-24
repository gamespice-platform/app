import { useState } from 'react'
import { type StudioAdapterT } from '@modcommunity/shared/avatar'

import {
    addLook,
    readLooks,
    toggleCompared,
    wornCount,
    writeLooks,
    type SavedLookT,
} from '~/lib/avatar/favorites'

/**
 * Looks worth keeping: stash the saved one, compare two or three, and wear one
 * again. Kept on this device; the Studio itself holds one look at a time.
 */
export default function SavedLooks({
    adapter,
    onApplied,
}: {
    adapter: Pick<StudioAdapterT, 'loadLook' | 'saveLook'>
    onApplied: (look: SavedLookT['look']) => void
}) {
    const [looks, setLooks] = useState(readLooks)
    const [compared, setCompared] = useState<number[]>([])
    const [query, setQuery] = useState('')
    const [busy, setBusy] = useState(false)
    const [note, setNote] = useState<string | null>(null)

    const hold = (next: SavedLookT[]) => {
        setLooks(next)
        writeLooks(next)
    }

    const keep = async () => {
        setBusy(true)
        const result = await adapter.loadLook()

        setBusy(false)

        if (!result.ok) return setNote(result.message)
        if (!result.data) return setNote('Save a look in the Studio first.')

        setNote(null)
        hold(addLook(looks, result.data))
    }

    const wear = async (saved: SavedLookT) => {
        setBusy(true)
        const result = await adapter.saveLook(saved.look)

        setBusy(false)

        if (!result.ok) return setNote(result.message)

        setNote(`Wearing ${saved.name}. Undo brings back what you had.`)
        onApplied(result.data)
    }

    const needle = query.trim().toLowerCase()
    const shown = looks.filter((l) => l.name.toLowerCase().includes(needle))
    const picked = looks.filter((l) => compared.includes(l.id))

    return (
        <section
            aria-label="Saved looks"
            className="gs-panel mb-4 flex flex-col gap-3 p-4"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="gs-eyebrow">Saved looks</h2>
                    <p className="text-xs text-muted">
                        Keeps the look you last saved in the Studio, on this device.
                    </p>
                </div>
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => void keep()}
                    className="rounded-lg bg-accent px-3 py-1.5 text-xs text-accent-foreground disabled:opacity-60"
                >
                    Keep my saved look
                </button>
            </div>

            {note && (
                <p role="status" className="text-xs text-muted">
                    {note}
                </p>
            )}

            {looks.length > 6 && (
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search saved looks"
                    placeholder="Search by name"
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-accent"
                />
            )}

            {picked.length > 1 && (
                <div
                    role="group"
                    aria-label="Comparison"
                    className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2"
                >
                    {picked.map((l) => (
                        <div
                            key={l.id}
                            className="gs-card flex flex-col gap-1.5 p-3 text-xs"
                        >
                            <p className="font-semibold">{l.name}</p>
                            <p className="text-muted">Base: {l.look.baseKey}</p>
                            {Object.entries(l.look.parts).map(([slot, key]) => (
                                <p key={slot} className="truncate text-muted">
                                    {slot}: {key}
                                </p>
                            ))}
                            <p className="text-muted">
                                Extras:{' '}
                                {[
                                    ...l.look.accessories,
                                    ...(l.look.clothing ?? []),
                                    ...(l.look.makeup ?? []),
                                ].join(', ') || 'none'}
                            </p>
                            <Swatches colours={l.look.colours} />
                        </div>
                    ))}
                </div>
            )}

            {shown.length > 0 && (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2">
                    {shown.map((l) => (
                        <li key={l.id} className="gs-card flex flex-col gap-2 p-3">
                            <input
                                value={l.name}
                                onChange={(e) =>
                                    hold(
                                        looks.map((x) =>
                                            x.id === l.id
                                                ? { ...x, name: e.target.value }
                                                : x
                                        )
                                    )
                                }
                                aria-label="Look name"
                                className="bg-transparent text-sm font-semibold outline-none focus:text-accent"
                            />
                            <Swatches colours={l.look.colours} />
                            <p className="text-[11px] text-muted">
                                {l.look.baseKey} · {wornCount(l.look)} items
                            </p>
                            <label className="flex items-center gap-1.5 text-[11px] text-muted">
                                <input
                                    type="checkbox"
                                    checked={compared.includes(l.id)}
                                    onChange={() =>
                                        setCompared((c) => toggleCompared(c, l.id))
                                    }
                                />
                                Compare
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void wear(l)}
                                    className="rounded-lg bg-accent px-2 py-1 text-xs text-accent-foreground disabled:opacity-60"
                                >
                                    Wear
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        hold(looks.filter((x) => x.id !== l.id))
                                    }
                                    className="rounded-lg border border-border px-2 py-1 text-xs text-muted hover:text-danger"
                                >
                                    Forget
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

function Swatches({ colours }: { colours: Record<string, string> }) {
    return (
        <div className="flex flex-wrap gap-1">
            {Object.entries(colours).map(([key, hex]) => (
                <span
                    key={key}
                    role="img"
                    aria-label={`${key} ${hex}`}
                    title={`${key} ${hex}`}
                    className="size-4 rounded-full border border-border"
                    style={{ backgroundColor: hex }}
                />
            ))}
        </div>
    )
}
