import { useState } from 'react'
import { Skeleton } from '~/components/skeleton'
import { Link, useParams } from 'react-router-dom'
import { FiArrowLeft } from 'react-icons/fi'

import { messageOf } from '~/lib/ipc'
import { compact } from '~/lib/api/play'
import {
    canonicalSlug,
    gameHeadingStyle,
    gameLook,
    isPlatformSlug,
} from '~/lib/gamespice/games'
import { useGameBySlug } from '~/lib/gamespice/use-game'
import GameServers from '~/components/game-servers'
import PlayDialog, { type PlayTargetT } from '~/components/play-dialog'
import { BTN_GHOST, BTN_PRIMARY } from '~/components/play-center'
import { LoadError } from '~/components/states'
import { StatStrip } from '~/components/page'

/**
 * **Game hub** — one GameSpice game: its art and face, play, solo, its live
 * servers (the Play center, narrowed to this game) and the avatar entry point.
 * The avatar editor itself belongs to `/games/:slug/avatar`.
 */
export default function GameHubRoute() {
    const { slug: raw } = useParams()
    const slug = raw ? canonicalSlug(raw) : undefined
    const game = useGameBySlug(slug)
    const [target, setTarget] = useState<PlayTargetT | null>(null)

    if (!slug || !isPlatformSlug(slug))
        return (
            <div className="flex flex-col gap-3 p-4">
                <p className="text-sm text-muted">That is not a GameSpice game.</p>
                <Link to="/library" className={BTN_GHOST}>
                    All games
                </Link>
            </div>
        )

    const row = game.data
    const look = gameLook(slug)
    const art = row?.bannerUrl ?? row?.iconUrl

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-3 sm:p-4">
            <Link
                to="/library?tab=gamespice"
                className="flex w-fit items-center gap-1 rounded-full border border-border px-3 py-1 text-xs text-muted hover:border-accent hover:text-foreground"
            >
                <FiArrowLeft className="size-3" /> GameSpice games
            </Link>

            {game.isError && (
                <LoadError
                    title="This game could not be loaded."
                    detail={messageOf(game.error)}
                    onRetry={() => void game.refetch()}
                    retrying={game.isFetching}
                />
            )}
            {game.isPending && <Skeleton className="h-24 w-full" />}
            {game.isSuccess && !row && (
                <p className="text-sm text-muted">
                    This game is not listed on this site right now.
                </p>
            )}

            {row && (
                <>
                    <div className="gs-panel relative overflow-hidden">
                        <div
                            aria-hidden
                            className="h-1"
                            style={{ background: look.accent }}
                        />
                        <div className="relative min-h-52 sm:min-h-72">
                            {art && (
                                <img
                                    src={art}
                                    alt=""
                                    aria-hidden
                                    className="absolute inset-0 size-full object-cover"
                                />
                            )}
                            <div
                                aria-hidden
                                className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-transparent"
                            />
                            <div className="relative flex min-h-52 flex-col justify-end gap-2 p-5 sm:min-h-72">
                                <h1
                                    className="text-3xl font-extrabold sm:text-4xl"
                                    style={gameHeadingStyle(look)}
                                >
                                    {row.name}
                                </h1>
                                {row.description && (
                                    <p className="max-w-2xl text-sm text-muted">
                                        {row.description}
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-2 pt-1">
                                    <button
                                        type="button"
                                        className={BTN_PRIMARY}
                                        onClick={() =>
                                            setTarget({
                                                appId: row.id,
                                                fallback: {
                                                    name: row.name,
                                                    icon: row.iconUrl,
                                                    slug,
                                                },
                                            })
                                        }
                                    >
                                        Play
                                    </button>
                                    <Link
                                        to={`/browse/server?apps=${row.id}`}
                                        className={BTN_GHOST}
                                    >
                                        Servers and lobbies
                                    </Link>
                                    <Link
                                        to={`/games/${slug}/avatar`}
                                        className={BTN_GHOST}
                                    >
                                        Avatar
                                    </Link>
                                    <Link to={`/apps/${row.id}`} className={BTN_GHOST}>
                                        Mods and packs
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>

                    <StatStrip
                        label="Game figures"
                        stats={[
                            { label: 'Playing', value: compact(row.playerCnt) },
                            { label: 'Servers', value: compact(row.serverCnt) },
                            { label: 'Solo play', value: row.solo ? 'Yes' : 'No' },
                        ]}
                    />

                    <GameServers appIds={[row.id]} />
                </>
            )}

            {target && (
                <PlayDialog target={target} onClose={() => setTarget(null)} />
            )}
        </div>
    )
}
