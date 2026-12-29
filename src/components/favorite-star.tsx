import { FiStar } from 'react-icons/fi'

import type { ContentSummaryT } from '~/lib/api/contract'
import { useFavorites } from '~/lib/favorites'
import { toggleFavoriteItem } from '~/lib/favorites-sync'

/**
 * The favourite toggle for a server row or card.
 *
 * Optimistic by construction: the star flips in the same frame as the click
 * (local store signed out, account set signed in; see `lib/favorites`). Stops
 * propagation because it sits inside clickable rows and links.
 */
export default function FavoriteStar({
    item,
    className = '',
    variant = 'icon',
}: {
    item: ContentSummaryT
    className?: string
    /** `button` matches the Monitor/Join row actions: outlined, with a label. */
    variant?: 'icon' | 'button'
}) {
    const favorites = useFavorites()
    const on = String(item.id) in favorites
    const label = on
        ? `Remove ${item.name} from favourites`
        : `Add ${item.name} to favourites`

    const style =
        variant === 'button'
            ? `inline-flex items-center gap-1.5 rounded-md border bg-surface px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  on
                      ? 'border-warning text-warning'
                      : 'border-border hover:border-accent hover:text-accent'
              }`
            : `rounded-md p-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                  on ? 'text-warning' : 'text-muted hover:text-foreground'
              }`

    return (
        <button
            type="button"
            aria-pressed={on}
            aria-label={label}
            title={on ? 'Favourited' : 'Favourite'}
            onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                void toggleFavoriteItem(item)
            }}
            className={`${style} ${className}`}
        >
            <FiStar
                className={`${variant === 'button' ? 'size-3.5' : 'size-4'} ${
                    on ? 'fill-current' : ''
                }`}
            />
            {variant === 'button' && <span>{on ? 'Favourited' : 'Favourite'}</span>}
        </button>
    )
}
