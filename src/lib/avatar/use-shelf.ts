import { useState } from 'react'
import type { StudioShelfT } from '@modcommunity/shared/avatar'

import { readShelf, toggleKey, writeShelf } from '~/lib/avatar/favorites'

/** The shared editors' `shelf` prop, with favourites kept on this device. */
export function useStudioShelf(scope: string): StudioShelfT {
    const [held, setHeld] = useState(() => ({ scope, keys: readShelf(scope) }))
    // Another game in the same mounted screen: read its own list.
    const keys = held.scope === scope ? held.keys : readShelf(scope)

    return {
        favourites: keys,
        onToggleFavourite: (key) => {
            const next = toggleKey(keys, key)

            writeShelf(scope, next)
            setHeld({ scope, keys: next })
        },
    }
}
