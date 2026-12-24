import { useMemo, useRef, useState } from 'react'
import {
    AvatarStudio,
    AvatarStudioHost,
    CreateApiStudioAdapter,
    type LookV2T,
    type StudioHostT,
} from '@modcommunity/shared/avatar'

import { EmptyState, LoadError } from '~/components/states'
import { appLabel } from '~/lib/api/labels'
import { useApiEnv } from '~/lib/api/env'
import { openStore } from '~/lib/avatar/open-store'
import { writeStudio } from '~/lib/avatar/studio-data'
import { STUDIO_TRANSPORT } from '~/lib/avatar/studio-transport'
import { canonicalSlug } from '~/lib/gamespice/games'
import { usePlatformGames } from '~/lib/gamespice/use-game'
import { messageOf } from '~/lib/ipc'
import { ipc } from '~/lib/ipc/commands'
import { SkeletonRows } from '~/components/skeleton'
import SavedLooks from '~/components/saved-looks'
import { useStudioShelf } from '~/lib/avatar/use-shelf'

/**
 * The shared avatar Studio (the website's `/account/avatar`): a 3D stage with
 * picture cards for bodies, parts, emotes and colours, scoped per game.
 */
export function LookStudio() {
    const games = usePlatformGames()

    if (games.isPending) return <SkeletonRows count={5} />
    if (games.error)
        return (
            <LoadError
                title="The game list did not load"
                detail={messageOf(games.error)}
                onRetry={() => void games.refetch()}
                retrying={games.isFetching}
            />
        )

    const list = games.data.map((g) => ({
        slug: canonicalSlug(g.url ?? String(g.id)),
        name: appLabel(g),
        appId: String(g.id),
    }))

    if (!list[0])
        return (
            <EmptyState title="No games yet">
                The Studio needs a GameSpice game to dress up for.
            </EmptyState>
        )

    return <Studio games={list} defaultAppId={list[0].appId} />
}

function Studio({
    games,
    defaultAppId,
}: {
    games: { slug: string; name: string; appId: string }[]
    defaultAppId: string
}) {
    // The game whose look is on the stage: its app id scopes model downloads.
    const appId = useRef(Number(defaultAppId))

    const [adapter] = useState(() => {
        const api = CreateApiStudioAdapter({
            transport: STUDIO_TRANSPORT,
            defaultAppId,
            games,
        })

        return {
            ...api,
            library: (slug: string | null) => {
                appId.current = Number(
                    games.find((g) => g.slug === slug)?.appId ?? defaultAppId
                )

                return api.library(slug)
            },
        }
    })

    const host = useMemo<Partial<StudioHostT> & Pick<StudioHostT, 'write'>>(
        () => ({
            write: writeStudio,
            asset: (url: string) => url,
            // A base body lives in the default library, a game's part in its own.
            loadModel: (url: string) =>
                ipc
                    .avatarAsset(url, appId.current, true)
                    .catch(() =>
                        ipc.avatarAsset(url, Number(defaultAppId), true)
                    ),
            track: () => undefined,
            linkRel: 'noopener noreferrer',
        }),
        [defaultAppId]
    )

    // A worn saved look is handed to the Studio as an edit, so it never drops
    // what is unsaved on the stage.
    const [worn, setWorn] = useState<LookV2T | null>(null)
    const env = useApiEnv()
    const store = useMemo(
        () => ({
            label: (item: { price?: number | null }) =>
                item.price ? 'Buy on the website' : 'Get on the website',
            open: () => void openStore(env, appId.current),
        }),
        [env]
    )
    const shelf = useStudioShelf('studio')

    return (
        <>
            <SavedLooks adapter={adapter} onApplied={setWorn} />
            <AvatarStudioHost host={host}>
                <AvatarStudio
                    adapter={adapter}
                    shelf={shelf}
                    worn={worn}
                    store={store}
                />
            </AvatarStudioHost>
        </>
    )
}
