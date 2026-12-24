import { useState } from 'react'
import { FiStar } from 'react-icons/fi'
import {
    AbsoluteUrl,
    AppAvatarBody,
    type AvatarLibraryT,
    type LibraryAvatarT,
} from '@modcommunity/shared/avatar'

import { EmptyState } from '~/components/states'
import { writeStudio } from '~/lib/avatar/studio-data'
import {
    MAX_COMPARED,
    readFavourites,
    toggleCompared,
    toggleFavourite,
    writeFavourites,
} from '~/lib/avatar/favorites'

/**
 * A game's avatars as picture cards with search, stars and a side-by-side
 * comparison, above the shared editor (which has neither of the last two).
 */
export default function AvatarShelf({
    appId,
    library,
    wornId,
    base,
    onApplied,
}: {
    /** The site's origin: preview paths from TMC may be relative. */
    base: string
    appId: number
    library: AvatarLibraryT
    wornId: number | null
    onApplied: () => void
}) {
    const [favourites, setFavourites] = useState(readFavourites)
    const [query, setQuery] = useState('')
    const [onlyStarred, setOnlyStarred] = useState(false)
    const [compared, setCompared] = useState<number[]>([])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [open, setOpen] = useState(
        () => (readFavourites()[String(appId)]?.length ?? 0) > 0
    )

    const starred = favourites[String(appId)] ?? []
    const off = new Set(library.groups.filter((g) => !g.enabled).map((g) => g.id))
    const avatars = library.avatars.filter((a) => !a.groupId || !off.has(a.groupId))

    if (avatars.length === 0) return null

    const needle = query.trim().toLowerCase()
    const shown = avatars
        .filter((a) => !onlyStarred || starred.includes(a.id))
        .filter((a) =>
            `${a.name} ${a.kind} ${a.rig}`.toLowerCase().includes(needle)
        )
        .sort(
            (a, b) =>
                Number(starred.includes(b.id)) - Number(starred.includes(a.id))
        )
    const picked = avatars.filter((a) => compared.includes(a.id))

    const star = (id: number) => {
        const next = toggleFavourite(favourites, appId, id)

        setFavourites(next)
        writeFavourites(next)
    }

    const wear = async (avatarId: number) => {
        setBusy(true)
        setError(null)

        const result = await writeStudio(
            'app-avatar',
            AppAvatarBody(appId, { avatarId })
        )

        setBusy(false)

        if (result.ok) onApplied()
        else setError(result.message)
    }

    const wearButton = (a: LibraryAvatarT) => (
        <button
            type="button"
            disabled={busy || a.id === wornId}
            onClick={() => void wear(a.id)}
            className="rounded-lg bg-accent px-2 py-1 text-xs text-accent-foreground disabled:opacity-60"
        >
            {a.id === wornId ? 'Wearing' : 'Wear'}
        </button>
    )

    return (
        <section
            aria-label="Avatar shelf"
            className="gs-panel mb-4 flex flex-col gap-3 p-4"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="gs-eyebrow">Shelf</h2>
                    <p className="text-xs text-muted">
                        Star avatars and compare up to {MAX_COMPARED} side by side.
                    </p>
                </div>
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpen((o) => !o)}
                    className="rounded-lg border border-border px-3 py-1 text-xs hover:bg-surface-hover"
                >
                    {open ? 'Hide' : `Show ${avatars.length}`}
                </button>
            </div>

            {open && (
                <>
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            aria-label="Search avatars"
                            placeholder="Search by name, kind or rig"
                            className="min-w-48 flex-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-accent"
                        />
                        <button
                            type="button"
                            aria-pressed={onlyStarred}
                            onClick={() => setOnlyStarred((v) => !v)}
                            className={`flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs ${
                                onlyStarred
                                    ? 'bg-accent text-accent-foreground'
                                    : 'text-muted'
                            }`}
                        >
                            <FiStar className="size-3" />
                            Starred {starred.length}
                        </button>
                    </div>

                    {error && (
                        <p role="alert" className="text-xs text-danger">
                            {error}
                        </p>
                    )}

                    {picked.length > 0 && (
                        <div
                            aria-label="Comparison"
                            role="group"
                            className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2"
                        >
                            {picked.map((a) => (
                                <div
                                    key={a.id}
                                    className="gs-card flex flex-col gap-2 p-3 text-xs"
                                >
                                    <Preview
                                        base={base}
                                        avatar={a}
                                        className="h-40"
                                    />
                                    <p className="truncate font-semibold">
                                        {a.name}
                                    </p>
                                    <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-muted">
                                        <dt>Kind</dt>
                                        <dd>{a.kind}</dd>
                                        <dt>Rig</dt>
                                        <dd>{a.rig}</dd>
                                        <dt>Version</dt>
                                        <dd>{a.version}</dd>
                                        <dt>Licence</dt>
                                        <dd>{a.licence ?? 'Not stated'}</dd>
                                        <dt>Credit</dt>
                                        <dd>{a.credit ?? 'Not stated'}</dd>
                                    </dl>
                                    {wearButton(a)}
                                </div>
                            ))}
                        </div>
                    )}

                    {shown.length === 0 ? (
                        <EmptyState title="No avatars match">
                            Clear the search or turn off Starred.
                        </EmptyState>
                    ) : (
                        <ul className="grid max-h-80 grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2 overflow-y-auto">
                            {shown.map((a) => (
                                <li
                                    key={a.id}
                                    className={`gs-card flex flex-col gap-1.5 p-2 ${
                                        a.id === wornId ? 'border-accent' : ''
                                    }`}
                                >
                                    <Preview
                                        base={base}
                                        avatar={a}
                                        className="h-24"
                                    />
                                    <div className="flex items-center justify-between gap-1">
                                        <p className="truncate text-xs font-medium">
                                            {a.name}
                                        </p>
                                        <button
                                            type="button"
                                            aria-pressed={starred.includes(a.id)}
                                            aria-label={`Star ${a.name}`}
                                            onClick={() => star(a.id)}
                                            className={
                                                starred.includes(a.id)
                                                    ? 'text-accent'
                                                    : 'text-muted'
                                            }
                                        >
                                            <FiStar className="size-3.5" />
                                        </button>
                                    </div>
                                    <label className="flex items-center gap-1.5 text-[11px] text-muted">
                                        <input
                                            type="checkbox"
                                            checked={compared.includes(a.id)}
                                            onChange={() =>
                                                setCompared((c) =>
                                                    toggleCompared(c, a.id)
                                                )
                                            }
                                        />
                                        Compare
                                    </label>
                                    {wearButton(a)}
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </section>
    )
}

function Preview({
    avatar,
    base,
    className,
}: {
    avatar: LibraryAvatarT
    base: string
    className: string
}) {
    const src = avatar.previewUrl ? AbsoluteUrl(avatar.previewUrl, base) : null

    return src ? (
        <img
            src={src}
            alt=""
            loading="lazy"
            className={`w-full rounded-lg bg-surface-secondary object-contain ${className}`}
        />
    ) : (
        <div
            aria-hidden
            className={`flex w-full items-center justify-center rounded-lg bg-surface-secondary text-2xl font-bold text-muted ${className}`}
        >
            {avatar.name.slice(0, 1).toUpperCase()}
        </div>
    )
}
