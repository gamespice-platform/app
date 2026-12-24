import SectionCards from '~/components/section-cards'
import { DISCOVER } from '~/lib/nav'

/**
 * **Discover** — the landing page for everything the site holds.
 *
 * Section cards only, with no live items per card. Each section's own browse
 * screen already has the filters, paging and offline cache; a second, cut-down
 * copy of those queries here would be five more requests on the screen people
 * open most, to preview what one click shows properly.
 */
export default function DiscoverRoute() {
    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 md:p-6">
            <header>
                <h1 className="gs-title">Discover</h1>
                <p className="text-sm text-muted">
                    Browse what GameSpice hosts.
                </p>
            </header>

            <SectionCards node={DISCOVER} />
        </div>
    )
}
