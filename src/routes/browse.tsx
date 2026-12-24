import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
    FiFilter,
    FiGrid,
    FiList,
    FiRefreshCw,
    FiSearch,
    FiStar,
    FiX,
} from 'react-icons/fi'

import { api } from '~/lib/api/client'
import {
    BrowseSortVals,
    ContentKindSchema,
    type BrowseSortT,
    type ContentKindT,
    type ContentSummaryT,
    type CommunityAgeT,
} from '~/lib/api/contract'
import { useAuth } from '~/lib/auth/provider'
import { useIsWide } from '~/lib/hooks/use-breakpoint'
import { useLiveQuery } from '~/lib/hooks/use-live-query'
import { useSettings } from '~/lib/settings/provider'
import {
    flag as readFlag,
    idList as readIdList,
    num as readNum,
} from '~/lib/api/query-params'
import {
    filterFavorites,
    refreshStoredFavorites,
    useFavorites,
} from '~/lib/favorites'
import { activeChips, removeChip } from '~/lib/api/browse-chips'
import { appLabel } from '~/lib/api/labels'
import BrowseFilters from '~/components/browse-filters'
import Select from '~/components/select'
import ContentCard from '~/components/content-card'
import ServerTable from '~/components/server-table'
import { scrollParent, useListWindow } from '~/lib/hooks/use-list-window'
import {
    dedupeById,
    PAGE_MARGIN,
    pageMadeProgress,
    shouldFetchNext,
} from '~/lib/paging'
import { EmptyState } from '~/components/states'


/**
 * The browser, for every content kind.
 *
 * Infinite scroll rather than the website's numbered pages: a page selector is
 * a mouse affordance, and the app is as often a phone. Cursor paging (which the
 * API only offers) is also the only variant that does not duplicate rows at the
 * boundary while people are publishing.
 */

const KIND_LABELS: Record<ContentKindT, string> = {
    mod: 'Mods',
    asset: 'Assets',
    server: 'Servers',
    serverMap: 'Maps',
    article: 'Articles',
    community: 'Communities',
    collection: 'Collections',
    user: 'Members',
}

/** The count line's noun when there is exactly one: "1 mod", not "1 mods". */
const KIND_ONE: Record<ContentKindT, string> = {
    mod: 'mod',
    asset: 'asset',
    server: 'server',
    serverMap: 'map',
    article: 'article',
    community: 'community',
    collection: 'collection',
    user: 'member',
}

/** Which kinds each tab offers as sub-filters. */
const KIND_GROUPS: Record<string, ContentKindT[]> = {
    mod: ['mod'],
    asset: ['asset'],
    server: ['server', 'serverMap'],
    community: ['community', 'article', 'collection', 'user'],
}

const SORT_LABELS: Record<BrowseSortT, string> = {
    createdAt: 'Newest',
    lastEdit: 'Recently updated',
    name: 'Name',
    views: 'Most viewed',
    downloads: 'Most downloaded',
    rating: 'Highest rated',
    reviews: 'Most reviewed',
    favorites: 'Most favourited',

    curUsers: 'Most players',
    maxUsers: 'Most slots',
    avgUsers: 'Busiest on average',
    bots: 'Most bots',
    map: 'Map name',
    lastOnline: 'Recently online',
    lastScanned: 'Recently scanned',

    // The contract keeps this as a deprecated alias of `curUsers` so shipped
    // builds do not 400. Never offered in the dropdown.
    players: 'Most players',
}

/** Sorts the API can actually order this kind by. */
const SERVER_ONLY: BrowseSortT[] = [
    'curUsers',
    'maxUsers',
    'avgUsers',
    'bots',
    'map',
    'lastOnline',
    'lastScanned',
]

/**
 * The value the sort dropdown should show for a given wire value.
 *
 * `players` and `curUsers` are the same ordering under two spellings, and the
 * server default sends the older one so it works against any deployed server.
 * Without this the dropdown could not find `players` among its options and fell
 * back to displaying the first one — so the browser said "Newest" while it was
 * very obviously sorted by player count.
 */
function displaySort(sort: BrowseSortT): BrowseSortT {
    return sort === 'players' ? 'curUsers' : sort
}

function sortsFor(kind: ContentKindT): BrowseSortT[] {
    return BrowseSortVals.filter((sort) => {
        // The deprecated alias is honoured on the wire, never offered.
        if (sort === 'players') return false

        if (SERVER_ONLY.includes(sort)) return kind === 'server'
        if (sort === 'downloads') return kind === 'mod' || kind === 'asset'

        // `Collection` has no ratings relation, so the API falls this back to
        // "newest" — offering it would be a control that silently does nothing.
        if (sort === 'rating') return kind !== 'collection'

        return true
    })
}

/** The tab's kinds, or just the one when the URL names no tab. */
function groupFor(param: string | undefined, kind: ContentKindT) {
    return KIND_GROUPS[param ?? ''] ?? [kind]
}

export default function BrowseRoute() {
    const params = useParams<{ kind: string }>()
    const [search, setSearch] = useSearchParams()
    const wide = useIsWide()
    const { app } = useSettings()
    const { status } = useAuth()

    const kind = useMemo(
        () => ContentKindSchema.catch('mod').parse(params.kind),
        [params.kind]
    )
    const group = groupFor(params.kind, kind)

    const [query, setQuery] = useState(search.get('q') ?? '')
    const [showFilters, setShowFilters] = useState(false)

    /*
     * The search box follows the URL when something OTHER than typing changes
     * it: switching tab (a plain link that drops `?q=`), the back button, a
     * deep link. Typing writes the box and the URL together, so this effect is
     * a no-op for it; without it the box kept showing text that no longer
     * filtered anything.
     */
    const urlQuery = search.get('q') ?? ''

    const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery)

    if (seenUrlQuery !== urlQuery) {
        setSeenUrlQuery(urlQuery)
        setQuery(urlQuery)
    }

    /*
     * Per-kind defaults, copied from the website's own
     * (`lib/user/settings/default.ts`).
     *
     * A server browser sorted by "newest" is the single worst default this app
     * had: the catalogue holds 2.6 million servers, most freshly imported and
     * never once seen online, so the first screen was a wall of dead rows all
     * reading `TO`. The website sorts by `curUsers` desc and pins
     * `onlineOnly` — "the busiest servers I can actually join" — and that is
     * what a server browser is FOR.
     *
     * `onlineOnly` is a default, not a pin: the Server group can turn it off.
     *
     * THE DEFAULT DELIBERATELY SENDS `players`, NOT `curUsers`.
     *
     * They are the same ordering — the contract keeps `players` as a deprecated
     * alias and maps both to `Server.curUsers`. The difference is that a server
     * older than this build has never heard of `curUsers` and rejects the whole
     * query, which blanks the browser on the app's most important screen. The
     * alias is understood by every deployed version, so the DEFAULT view keeps
     * working across a deploy window in either direction. The newer sorts are
     * opt-in clicks, where a failure is traceable to the click that caused it.
     */
    const defaultSort: BrowseSortT = kind === 'server' ? 'players' : 'createdAt'

    // A hand-edited or stale `?sort=` the API would 400 on falls back to the
    // default rather than blanking the browser.
    const rawSort = search.get('sort')
    const sort: BrowseSortT = (BrowseSortVals as readonly string[]).includes(
        rawSort ?? ''
    )
        ? (rawSort as BrowseSortT)
        : defaultSort
    // No `dir` means the column's natural direction: names and maps A to Z,
    // every number most-first.
    const rawDir = search.get('dir')
    const sortDir: 'asc' | 'desc' =
        rawDir === 'asc' || rawDir === 'desc'
            ? rawDir
            : sort === 'name' || sort === 'map'
              ? 'asc'
              : 'desc'
    const byPing = kind === 'server' && search.get('ping') === '1'

    /*
     * The URL is the single source of truth for every filter.
     *
     * Not component state: a filtered browse has to survive a reload, a deep
     * link and the back button, and the app's router is a HashRouter over a
     * static bundle — there is nowhere else durable to put it. The readers
     * below are the only place the URL's string encoding is decoded.
     */
    const param = useCallback((key: string) => search.get(key), [search])

    const flag = useCallback((key: string) => readFlag(search, key), [search])

    const num = useCallback((key: string) => readNum(search, key), [search])

    const idList = useCallback((key: string) => readIdList(search, key), [search])

    /*
     * Servers default to the TABLE, everything else to the grid.
     *
     * A server is a row of comparable numbers — ping, players, map — and the
     * question the browser answers about it is "which of these should I join?",
     * which is a comparison. A mod's card answers "what is this?", which is a
     * picture and a sentence. `?view=` overrides either way, so the choice
     * survives a reload and can be shared.
     */
    const canTable = kind === 'server'
    const favOnly = kind === 'server' && search.get('fav') === '1'
    const favorites = useFavorites()
    const auth = useAuth()
    const favCount = Object.keys(favorites).length
    const view: 'grid' | 'table' =
        canTable && search.get('view') !== 'grid' ? 'table' : 'grid'

    // `version` advances when a batch of measurements lands; the accessor
    // itself is stable, so it is the version the sort below keys on.
    const { get: liveResult, version: liveVersion } = useLiveQuery()

    const latencyOf = useCallback(
        (item: ContentSummaryT): number | null =>
            liveResult(`${item.kind}:${item.id}`)?.outcome.result?.rttMs ?? null,
        [liveResult]
    )

    /*
     * Debounced, because every keystroke would otherwise be a query with its
     * own cursor chain. 300ms is the usual sweet spot: fast enough to feel
     * live, slow enough that a typed word is one request.
     */
    const [debounced, setDebounced] = useState(query)

    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(query), 300)

        return () => window.clearTimeout(timer)
    }, [query])

    const isServer = kind === 'server'

    /*
     * The URL, decoded into the contract's shape.
     *
     * Server-only filters are sent as `undefined` for every other kind rather
     * than dropped from the object: the API ignores what a kind cannot express,
     * but leaving a stale `hideEmpty` in the query key would split the cache
     * between two listings that are actually identical.
     */
    const filters = useMemo(
        () => ({
            kind,
            search: debounced || undefined,
            apps: idList('app'),
            categories: idList('cats'),
            tags: idList('tags'),
            tagsOr: flag('tagsOr'),
            environment:
                kind === 'mod' || kind === 'asset'
                    ? ((param('env') as 'SERVER' | 'CLIENT' | null) ?? undefined)
                    : undefined,

            sort,
            sortDir,

            // NSFW is an APP setting, not a browse filter — it is a standing
            // preference about this install, not something to re-pick per
            // search. See the settings split in docs/settings-and-logging.md.
            nsfw: app?.showNsfw ?? false,
            archived: flag('archived'),
            mine: flag('mine'),

            // Default ON for servers, matching the website. `online=0` in the
            // URL is how the checkbox turns it off, so the default and the
            // explicit choice stay distinguishable.
            onlineOnly: isServer ? search.get('online') !== '0' : undefined,
            wasOnline: isServer ? flag('wasOnline') : undefined,
            password: isServer ? flag('password') : undefined,
            secure: isServer ? flag('secure') : undefined,
            isOfficial: isServer ? flag('official') : undefined,
            os: isServer
                ? ((param('os') as 'WINDOWS' | 'LINUX' | 'MAC' | null) ?? undefined)
                : undefined,
            mapName: isServer ? (param('map') ?? undefined) : undefined,
            countries: isServer ? idList('countries') : undefined,
            adultAges: isServer
                ? (param('ages')
                      ?.split(',')
                      .filter((v): v is CommunityAgeT =>
                          ['NONE', 'ADULT_18', 'ADULT_21', 'ADULT_25'].includes(v)
                      ) ?? undefined)
                : undefined,
            hideEmpty: isServer ? flag('empty') : undefined,
            hideFull: isServer ? flag('full') : undefined,
            minUsers: isServer ? num('minUsers') : undefined,
            maxUsers: isServer ? num('maxUsers') : undefined,
            minSlots: isServer ? num('minSlots') : undefined,
            maxSlots: isServer ? num('maxSlots') : undefined,

            limit: 30,
        }),
        [
            kind,
            isServer,
            debounced,
            sort,
            sortDir,
            search,
            app?.showNsfw,
            param,
            flag,
            num,
            idList,
        ]
    )

    /** Filters currently narrowing the listing, for the panel's Clear button. */
    const activeCount = useMemo(() => {
        const keys = [
            'app',
            'cats',
            'tags',
            'tagsOr',
            'env',
            'archived',
            'mine',
            'online',
            'wasOnline',
            'password',
            'secure',
            'official',
            'ages',
            'os',
            'map',
            'countries',
            'empty',
            'full',
            'minUsers',
            'maxUsers',
            'minSlots',
            'maxSlots',
        ]

        return keys.filter((k) => {
            const v = search.get(k)

            return v !== null && v !== ''
        }).length
    }, [search])

    const listing = useInfiniteQuery({
        enabled: !favOnly,
        queryKey: ['browse', filters],
        initialPageParam: null as string | null,
        queryFn: ({ pageParam }) =>
            api.browse({ ...filters, cursor: pageParam ?? undefined }),
        getNextPageParam: (last) => last.nextCursor,
        staleTime: 60 * 1000,
    })

    /*
     * Signed out, favourites are a local snapshot, so opening the view
     * re-reads each from the item endpoint and writes the fresh row back (a
     * failed read leaves the old snapshot). Signed in, the account set is
     * loaded fresh by `useFavoritesSync`, so there is nothing to refresh.
     */
    const favIds = Object.keys(favorites).slice(0, 100).join(',')

    useQuery({
        enabled: favOnly && favIds !== '' && auth.status !== 'signedIn',
        queryKey: ['favorites-refresh', favIds],
        staleTime: 60 * 1000,
        queryFn: async () => {
            const settled = await Promise.allSettled(
                favIds.split(',').map((id) => api.content('server', id))
            )

            refreshStoredFavorites(
                settled.flatMap((r) =>
                    r.status === 'fulfilled' ? [r.value.summary] : []
                )
            )

            return true
        },
    })

    // Counts follow the list's own online switch, so a number never promises
    // rows the list hides.
    const onlineOnly = search.get('online') !== '0' && !favOnly

    const facets = useQuery({
        queryKey: ['facets', kind, onlineOnly],
        queryFn: () => api.facets(kind, onlineOnly),
        staleTime: 10 * 60 * 1000,
    })

    const setParam = useCallback(
        (key: string, value: string | null) => {
            const next = new URLSearchParams(search)

            if (value === null) next.delete(key)
            else next.set(key, value)

            setSearch(next, { replace: true })
        },
        [search, setSearch]
    )

    /**
     * Drop every filter, keeping the things that are not filters.
     *
     * The search text, the sort, the grid/table choice and the ping ordering
     * all survive: they describe how the user is LOOKING at the list, not which
     * rows it contains, and clearing them would undo work nobody asked to undo.
     */
    const clearFilters = useCallback(() => {
        const next = new URLSearchParams()

        for (const key of ['q', 'sort', 'view', 'ping', 'fav']) {
            const value = search.get(key)

            if (value !== null) next.set(key, value)
        }

        setSearch(next, { replace: true })
    }, [search, setSearch])

    /*
     * Paging on real scrolling only.
     *
     * This used to fetch whenever the sentinel was within 1500px, from an
     * effect that depended on the whole `listing` object (a new object every
     * render). Every re-render (live latency ticks, a refetch, each page
     * landing) re-ran the check, and a page shorter than the margin kept the
     * sentinel "near", so pages chained with nobody scrolling and thousands of
     * rows piled up. Now: the effect is keyed on nothing that changes per
     * render, a fetch needs a user scroll/wheel/touch/key/resize event since the last
     * one, checks run at most once per frame, and a page that adds no new rows
     * ends paging instead of retrying (see `shouldFetchNext`).
     */
    const sentinel = useRef<HTMLDivElement>(null)
    const [pageError, setPageError] = useState(false)
    const paging = useRef({
        hasNext: false,
        fetching: false,
        error: false,
        rows: 0,
        stalledAt: -1,
    })

    const rawRows =
        listing.data?.pages.reduce((n, pg) => n + pg.items.length, 0) ?? 0
    const hasNext = !!listing.hasNextPage
    const fetching = listing.isFetchingNextPage

    useEffect(() => {
        paging.current.hasNext = hasNext
        paging.current.fetching = fetching
        paging.current.error = pageError
        paging.current.rows = rawRows
    }, [hasNext, fetching, pageError, rawRows])

    const fetchNextPage = listing.fetchNextPage
    const filterKey = JSON.stringify(filters)

    // A different query (or a refresh that replaces the list) starts paging afresh.
    const resetScroll = useRef<() => void>(() => {})

    useEffect(() => {
        paging.current.stalledAt = -1
        resetScroll.current()
    }, [filterKey])

    useEffect(() => {
        const node = sentinel.current

        if (!node) return

        const root = scrollParent(node)
        const target: HTMLElement | Window = root ?? window
        let userScrolled = false
        let frame = 0

        const check = () => {
            frame = 0

            const p = paging.current
            const edge = root
                ? root.getBoundingClientRect().bottom
                : window.innerHeight
            const rows = p.rows

            if (
                !shouldFetchNext({
                    hasNextPage: p.hasNext,
                    isFetchingNextPage: p.fetching,
                    pageError: p.error,
                    distanceToEnd: node.getBoundingClientRect().top - edge,
                    margin: PAGE_MARGIN,
                    userScrolled,
                    stalled: p.stalledAt === rows,
                })
            ) {
                return
            }

            // One fetch per user gesture; the next needs another scroll.
            userScrolled = false
            p.fetching = true
            fetchNextPage().then(
                (r) => {
                    setPageError(r.isError)

                    const after =
                        r.data?.pages.reduce((n, pg) => n + pg.items.length, 0) ??
                        rows

                    // Deduped growth is what counts; an empty/repeating page ends paging.
                    if (!pageMadeProgress(rows, after)) p.stalledAt = p.rows
                },
                () => setPageError(true)
            )
        }

        const onUser = () => {
            userScrolled = true

            if (!frame) frame = requestAnimationFrame(check)
        }
        const top = () => (root ? root.scrollTop : window.scrollY)
        let lastTop = top()

        // A scroll event only counts when the position moved DOWN. Filtering
        // shrinks the list and the browser clamps the position, which fires a
        // scroll event nobody caused; that must not page.
        const onScroll = () => {
            const now = top()
            const down = now > lastTop

            lastTop = now

            if (down) onUser()
        }
        const onWheel = (e: Event) => {
            if ((e as WheelEvent).deltaY > 0) onUser()
        }
        const handlers: [string, EventListener][] = [
            ['scroll', onScroll],
            ['wheel', onWheel],
            ['touchmove', onUser],
            ['keydown', onUser],
        ]

        for (const [e, h] of handlers)
            target.addEventListener(e, h, { passive: true })

        // A different query starts at the top, so it cannot inherit a position
        // deep in the previous list.
        const reset = () => {
            userScrolled = false
            lastTop = top()
        }

        resetScroll.current = () => {
            if (root) root.scrollTop = 0
            else window.scrollTo(0, 0)

            reset()
        }

        // Resizing (window or the list's own box) can leave the end of the list
        // on screen with nothing to scroll; that counts as a gesture, but the
        // fetch still needs the end within PAGE_MARGIN, so a resize mid-list
        // loads nothing.
        window.addEventListener('resize', onUser, { passive: true })

        // The observer reports once on observe(); that first call is not a resize.
        let roReady = false
        const ro =
            root && typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(() => {
                      if (roReady) onUser()

                      roReady = true
                  })
                : undefined

        if (root) ro?.observe(root)

        return () => {
            for (const [e, h] of handlers) target.removeEventListener(e, h)

            resetScroll.current = () => {}
            window.removeEventListener('resize', onUser)
            ro?.disconnect()

            if (frame) cancelAnimationFrame(frame)
        }
    }, [fetchNextPage])

    const favRows = useMemo(
        () =>
            favOnly
                ? filterFavorites(Object.values(favorites).reverse(), {
                      search: debounced || undefined,
                      appId: idList('app')?.[0],
                      onlineOnly: search.get('online') === '1',
                      hideEmpty: flag('empty'),
                      hideFull: flag('full'),
                      isOfficial: flag('official'),
                  })
                : [],
        [favOnly, favorites, debounced, idList, flag, search]
    )
    const sortedFavs = useMemo(() => {
        if (!favOnly) return favRows

        const key = (i: ContentSummaryT): number | string => {
            const sv = i.server

            switch (sort) {
                case 'name':
                    return i.name.toLowerCase()
                case 'map':
                    return (sv?.map ?? '').toLowerCase()
                case 'avgUsers':
                    return sv?.avgUsers ?? 0
                case 'maxUsers':
                    return sv?.maxUsers ?? 0
                case 'curUsers':
                case 'players':
                    return sv?.curUsers ?? 0
                default:
                    // Newest-first is the stored order (already reversed).
                    return 0
            }
        }
        const sign = sortDir === 'asc' ? 1 : -1

        // A stable sort, so equal keys keep the newest-favourited-first order.
        return [...favRows].sort((a, b) => {
            const l = key(a)
            const r = key(b)

            if (l === r) return 0

            return (l < r ? -1 : 1) * sign
        })
    }, [favOnly, favRows, sort, sortDir])
    // Pages can overlap while servers come and go; one row per server id.
    const fetched = useMemo(
        () =>
            favOnly
                ? sortedFavs
                : dedupeById(
                      listing.data?.pages.flatMap((page) => page.items) ?? [],
                      (row) => `${row.kind}-${row.id}`
                  ),
        [favOnly, sortedFavs, listing.data]
    )
    const total = favOnly ? favRows.length : (listing.data?.pages[0]?.total ?? null)

    /*
     * "Sort by ping" is CLIENT-side and only it could be.
     *
     * Latency is a fact about this device's route to a server, so the API has
     * no way to order by it — a Sydney player and a Frankfurt one want opposite
     * orderings of the same list. It therefore reorders what has already been
     * fetched and measured, exactly like an in-game server browser, and rows
     * with no measurement yet sink to the bottom rather than being hidden.
     */
    const items = useMemo(() => {
        if (!byPing) return fetched

        return [...fetched].sort((a, b) => {
            const left = latencyOf(a)
            const right = latencyOf(b)

            if (left === right) return 0
            if (left == null) return 1
            if (right == null) return -1

            return left - right
        })
        // `fetched` is a fresh array each render; its CONTENT is what matters,
        // and that changes only when a page loads or a measurement lands.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [byPing, fetched.length, listing.dataUpdatedAt, liveVersion, latencyOf])

    // Render only the rows near the viewport; spacers keep the scroll height.
    const listBox = useRef<HTMLDivElement>(null)
    const [cols, setCols] = useState(1)

    const hasItems = items.length > 0

    useEffect(() => {
        const grid = listBox.current?.firstElementChild

        if (view === 'table' || !(grid instanceof HTMLElement)) {
            setCols(1)

            return
        }

        const measure = () =>
            setCols(
                Math.max(
                    1,
                    getComputedStyle(grid)
                        .gridTemplateColumns.split(' ')
                        .filter(Boolean).length
                )
            )
        const ro = new ResizeObserver(measure)

        ro.observe(grid)
        measure()

        return () => ro.disconnect()
    }, [view, hasItems])

    const win = useListWindow(listBox, items.length, {
        estimate: view === 'table' ? 60 : 220,
        perRow: view === 'table' ? 1 : cols,
        gap: view === 'table' ? 0 : 12,
        rowSelector:
            view === 'table'
                ? 'tbody > tr:not([data-spacer])'
                : ':scope > div > :not([data-spacer])',
    })
    const shown = useMemo(
        () => items.slice(win.start, win.end),
        [items, win.start, win.end]
    )

    const chips = useMemo(
        () =>
            activeChips(
                search,
                {
                    apps: new Map(
                        (facets.data?.apps ?? []).map((a) => [
                            String(a.id),
                            appLabel(a),
                        ])
                    ),
                    countries: new Map(
                        (facets.data?.countries ?? []).map((c) => [
                            String(c.id),
                            c.name,
                        ])
                    ),
                },
                { favorites: favOnly }
            ),
        [search, facets.data, favOnly]
    )

    const online = items.reduce((n, item) => n + (item.server?.curUsers ?? 0), 0)

    const filterPanel = (
        <div className="flex flex-col gap-3 text-sm">
            <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Sort
                </span>
                <Select
                    label="Sort"
                    fullWidth
                    value={displaySort(sort)}
                    onChange={(next) => {
                        const params = new URLSearchParams(search)

                        params.set('sort', next)
                        params.delete('dir')
                        setSearch(params, { replace: true })
                    }}
                    options={sortsFor(kind).map((value) => ({
                        value,
                        label: SORT_LABELS[value],
                    }))}
                />
            </div>

            {/* Sort by ping sits with Sort, not with the filters: it reorders
                what is already on screen rather than changing what the API
                returns, and it is the only control here that never refetches. */}
            {isServer && (
                <label className="flex flex-col gap-1">
                    <span className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={byPing}
                            onChange={(e) =>
                                setParam('ping', e.target.checked ? '1' : null)
                            }
                        />
                        Sort by ping
                    </span>
                    <span className="pl-6 text-xs text-muted">
                        Orders the servers already measured on this device.
                    </span>
                </label>
            )}

            <BrowseFilters
                kind={kind}
                get={param}
                set={setParam}
                facets={facets.data}
                signedIn={status === 'signedIn'}
                favorites={favOnly}
                activeCount={activeCount}
                onClear={clearFilters}
            />
        </div>
    )

    return (
        <div className="flex h-full flex-col">
            <header className="flex flex-col gap-3 border-b border-border bg-surface px-4 py-3">
                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                    <div>
                        <p className="gs-eyebrow">Browse</p>
                        <h1 className="gs-title">{KIND_LABELS[kind]}</h1>
                    </div>
                    <p className="text-xs tabular-nums text-muted">
                        {total !== null &&
                            `${total.toLocaleString()} ${
                                total === 1 ? KIND_ONE[kind] : KIND_LABELS[kind].toLowerCase()
                            }`}
                        {isServer &&
                            online > 0 &&
                            ` · ${online.toLocaleString()} playing on the ones loaded`}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                        <FiSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                        <input
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value)
                                setParam('q', e.target.value || null)
                            }}
                            type="search"
                            aria-label={`Search ${KIND_LABELS[kind].toLowerCase()}`}
                            placeholder={`Search ${KIND_LABELS[kind].toLowerCase()}…`}
                            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-8 text-sm outline-none transition-colors focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/30 [&::-webkit-search-cancel-button]:hidden"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => {
                                    setQuery('')
                                    setParam('q', null)
                                }}
                                aria-label="Clear search"
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded text-muted transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                            >
                                <FiX className="size-4" />
                            </button>
                        )}
                    </div>

                    {canTable && (
                        <div className="flex shrink-0 overflow-hidden rounded-lg border border-border">
                            {(
                                [
                                    ['table', FiList, 'Table'],
                                    ['grid', FiGrid, 'Cards'],
                                ] as const
                            ).map(([value, Icon, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setParam('view', value)}
                                    aria-label={label}
                                    aria-pressed={view === value}
                                    title={label}
                                    className={`p-2 transition-colors ${
                                        view === value
                                            ? 'bg-accent text-accent-foreground'
                                            : 'text-muted hover:bg-surface-hover'
                                    }`}
                                >
                                    <Icon className="size-4" />
                                </button>
                            ))}
                        </div>
                    )}

                    {!wide && (
                        <button
                            type="button"
                            onClick={() => setShowFilters((open) => !open)}
                            aria-label="Filters"
                            aria-expanded={showFilters}
                            className={`relative rounded-lg border border-border p-2 transition-colors hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                                showFilters
                                    ? 'bg-surface-hover text-foreground'
                                    : 'text-muted'
                            }`}
                        >
                            <FiFilter className="size-4" />
                        </button>
                    )}
                </div>

                {group.length > 1 && (
                    <div className="flex gap-1 overflow-x-auto">
                        {group.map((value) => (
                            <Link
                                key={value}
                                to={`/browse/${value}`}
                                className={`shrink-0 rounded-full px-3 py-1 text-xs transition-colors ${
                                    value === kind
                                        ? 'bg-accent text-accent-foreground'
                                        : 'bg-surface-secondary text-muted'
                                }`}
                            >
                                {KIND_LABELS[value]}
                            </Link>
                        ))}
                    </div>
                )}

                {isServer && (
                    <div
                        role="tablist"
                        aria-label="Server list"
                        className="flex w-fit overflow-hidden rounded-lg border border-border text-xs"
                    >
                        {(
                            [
                                ['all', 'All servers'],
                                ['fav', 'Favourites'],
                            ] as const
                        ).map(([value, label]) => {
                            const selected = (value === 'fav') === favOnly

                            return (
                                <button
                                    key={value}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() =>
                                        setParam(
                                            'fav',
                                            value === 'fav' ? '1' : null
                                        )
                                    }
                                    className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                                        selected
                                            ? 'bg-accent text-accent-foreground'
                                            : 'text-muted hover:bg-surface-hover'
                                    }`}
                                >
                                    {value === 'fav' && (
                                        <FiStar className="size-3" />
                                    )}
                                    {label}
                                    {value === 'fav' && favCount > 0 && (
                                        <span className="tabular-nums opacity-80">
                                            {favCount}
                                        </span>
                                    )}
                                </button>
                            )
                        })}
                    </div>
                )}

                {isServer && chips.length > 0 && (
                    <ul
                        className="flex flex-wrap items-center gap-1.5"
                        aria-label="Active filters"
                    >
                        {chips.map((chip) => (
                            <li key={chip.keys.join('|')}>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSearch(removeChip(search, chip), {
                                            replace: true,
                                        })
                                    }
                                    aria-label={`Remove filter ${chip.label}`}
                                    className="flex items-center gap-1 rounded-full bg-surface-secondary px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                                >
                                    {chip.label}
                                    <FiX className="size-3 text-muted" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                {!wide && showFilters && filterPanel}
            </header>

            <div className="flex min-h-0 flex-1">
                {wide && (
                    <aside className="w-64 shrink-0 overflow-y-auto border-r border-border bg-surface/60 p-4">
                        <p className="gs-eyebrow mb-3">
                            Filters{activeCount > 0 ? ` · ${activeCount} on` : ''}
                        </p>
                        {filterPanel}
                    </aside>
                )}

                <div className="min-w-0 flex-1 overflow-y-auto p-4">
                    {listing.isError && !favOnly && (
                        <div
                            role="alert"
                            className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/60 bg-danger/5 p-4 text-sm text-danger"
                        >
                            <span className="min-w-0 break-words">
                                Couldn&apos;t load the list: {listing.error.message}
                            </span>
                            <button
                                type="button"
                                onClick={() => void listing.refetch()}
                                disabled={listing.isFetching}
                                className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1 text-xs text-foreground transition-colors hover:bg-surface-hover disabled:opacity-60"
                            >
                                <FiRefreshCw
                                    className={`size-3 ${listing.isFetching ? 'animate-spin' : ''}`}
                                />
                                Retry
                            </button>
                        </div>
                    )}

                    <div ref={listBox}>
                        {!favOnly && listing.isPending ? (
                            view === 'table' ? (
                                <SkeletonTable />
                            ) : (
                                <SkeletonGrid />
                            )
                        ) : items.length === 0 &&
                          listing.isError &&
                          !favOnly ? null : items.length === 0 ? (
                            favOnly && favCount === 0 ? (
                                <EmptyState
                                    title="No favourites yet"
                                    action={
                                        <button
                                            type="button"
                                            onClick={() => setParam('fav', null)}
                                            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground hover:opacity-90"
                                        >
                                            Browse servers
                                        </button>
                                    }
                                >
                                    Star a server in the list to keep it here.
                                </EmptyState>
                            ) : (
                                <EmptyState
                                    title="Nothing matched"
                                    action={
                                        (activeCount > 0 || query) && (
                                            <button
                                                type="button"
                                                onClick={clearFilters}
                                                className="rounded-lg border border-border px-3 py-1.5 text-xs text-foreground hover:bg-surface-hover"
                                            >
                                                Clear filters
                                            </button>
                                        )
                                    }
                                >
                                    Try a shorter search or fewer filters.
                                </EmptyState>
                            )
                        ) : view === 'table' ? (
                            <ServerTable
                                items={shown}
                                padTop={win.before}
                                padBottom={win.after}
                                sort={sort}
                                sortDir={sortDir}
                                onSort={(key, dir) => {
                                    const next = new URLSearchParams(search)

                                    next.set('sort', key)
                                    next.set('dir', dir)

                                    setSearch(next, { replace: true })
                                }}
                            />
                        ) : (
                            <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                                {win.before > 0 && (
                                    <div
                                        aria-hidden
                                        data-spacer
                                        className="col-span-full"
                                        style={{ height: win.before - 12 }}
                                    />
                                )}
                                {shown.map((item) => (
                                    <ContentCard
                                        key={`${item.kind}-${item.id}`}
                                        item={item}
                                    />
                                ))}
                                {win.after > 0 && (
                                    <div
                                        aria-hidden
                                        data-spacer
                                        className="col-span-full"
                                        style={{ height: win.after - 12 }}
                                    />
                                )}
                            </div>
                        )}
                    </div>

                    <div ref={sentinel} className="h-8" />

                    {listing.isFetchingNextPage && (
                        <p className="py-4 text-center text-xs text-muted">
                            Loading more…
                        </p>
                    )}

                    {pageError && listing.hasNextPage && (
                        <div className="flex justify-center py-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setPageError(false)
                                    void listing.fetchNextPage()
                                }}
                                className="rounded-md border border-border px-3 py-1 text-xs hover:bg-surface-hover"
                            >
                                Couldn&apos;t load more — retry
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

/** Placeholder rows with the real table's rhythm, so nothing jumps on load. */
function SkeletonTable() {
    return (
        <div
            className="overflow-clip rounded-2xl border border-border bg-surface"
            aria-busy="true"
            aria-label="Loading servers"
        >
            <div className="h-9 border-b border-border bg-surface-secondary" />
            {Array.from({ length: 12 }, (_, i) => (
                <div
                    key={i}
                    className="flex h-14 animate-pulse items-center gap-3 border-b border-border px-3 last:border-0"
                >
                    <div className="size-4 rounded bg-surface-secondary" />
                    <div className="h-3 w-10 rounded bg-surface-secondary" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div
                            className="h-3 rounded bg-surface-secondary"
                            style={{ width: `${45 + ((i * 17) % 35)}%` }}
                        />
                        <div className="h-2.5 w-24 rounded bg-surface-secondary" />
                    </div>
                    <div className="hidden h-3 w-16 rounded bg-surface-secondary md:block" />
                    <div className="h-3 w-12 rounded bg-surface-secondary" />
                    <div className="h-7 w-16 rounded-md bg-surface-secondary" />
                </div>
            ))}
        </div>
    )
}

function SkeletonGrid() {
    return (
        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
                <div
                    key={i}
                    className="h-56 animate-pulse rounded-xl border border-border bg-surface-secondary"
                />
            ))}
        </div>
    )
}
