import type { ComponentType } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { attachOfflineCache } from '~/lib/api/offline-cache'
import { createHashRouter, Navigate, RouterProvider, useLocation } from 'react-router-dom'

import { AuthProvider } from '~/lib/auth/provider'
import { SettingsProvider } from '~/lib/settings/provider'
import { LiveQueryProvider } from '~/lib/hooks/use-live-query'
import { LibraryProvider } from '~/lib/library/provider'
import { DownloadsProvider } from '~/lib/downloads/provider'
import Shell from '~/components/shell'
import DropImport from '~/components/drop-import'
import ErrorBoundary from '~/components/error-boundary'
import NotFound from '~/components/not-found'
import LibraryRoute from '~/routes/library'
import SettingsLayout from '~/routes/settings'

/**
 * A screen loaded the first time it is opened. The chunks are local files, so
 * the wait is a parse rather than a download, and the Library (where the app
 * opens) stays in the entry chunk.
 */
function page<K extends string = 'default'>(
    load: () => Promise<Record<NoInfer<K>, ComponentType>>,
    name = 'default' as K
) {
    return () => load().then((m) => ({ Component: m[name] }))
}

/** To the Library catalogue, keeping the query (`/apps?app=4&start=1` still starts the game). */
function ToLibrary() {
    const { search } = useLocation()

    return <Navigate to={`/library${search}`} replace />
}

/**
 * Hash routing, not browser routing.
 *
 * A Tauri build is a static bundle served from a custom protocol; a deep path
 * like `/view/mod/12` has no server to answer it, so a reload or a restored
 * window would 404. The hash keeps every route inside one document, which is
 * also what makes the same build work unchanged on all five targets.
 */
const router = createHashRouter([
    {
        path: '/',
        element: <Shell />,
        // Nothing to draw while the first screen's chunk is read from disk.
        HydrateFallback: () => null,
        children: [
            { index: true, element: <ToLibrary /> },
            // Library's own page is the catalogue: the Play page and the Apps
            // page folded into it, and their old links land there.
            { path: 'play', element: <ToLibrary /> },
            { path: 'games', element: <ToLibrary /> },
            { path: 'apps', element: <ToLibrary /> },
            { path: 'games/:slug', lazy: page(() => import('~/routes/game-hub')) },
            {
                path: 'games/:slug/avatar',
                lazy: page(() => import('~/routes/avatar-games')),
            },
            {
                path: 'avatar',
                lazy: page(() => import('~/routes/avatar-member')),
            },
            { path: 'workshop', lazy: page(() => import('~/routes/workshop')) },
            { path: 'me', lazy: page(() => import('~/routes/gamespice-account')) },
            {
                path: 'store',
                lazy: page(() => import('~/routes/store'), 'StoreDirectoryRoute'),
            },
            {
                path: 'store/:appId',
                lazy: page(() => import('~/routes/store'), 'GameStoreRoute'),
            },
            {
                path: 'stats',
                lazy: page(() => import('~/routes/stats'), 'StatsRoute'),
            },
            {
                path: 'stats/:appId',
                lazy: page(() => import('~/routes/stats'), 'GameStatsRoute'),
            },
            { path: 'discover', lazy: page(() => import('~/routes/discover')) },
            { path: 'apps/:id', lazy: page(() => import('~/routes/game')) },
            { path: 'friends', lazy: page(() => import('~/routes/friends')) },
            {
                path: 'messages',
                lazy: page(() => import('~/routes/messages')),
            },
            {
                path: 'messages/:chatId',
                lazy: page(() => import('~/routes/messages')),
            },
            { path: 'party', lazy: page(() => import('~/routes/party')) },
            { path: 'party/browse', lazy: page(() => import('~/routes/party-browse')) },
            { path: 'browse/:kind', lazy: page(() => import('~/routes/browse')) },
            { path: 'view/:kind/:id', lazy: page(() => import('~/routes/view')) },
            { path: 'join', lazy: page(() => import('~/routes/join')) },
            { path: 'library', element: <LibraryRoute /> },
            { path: 'installed-mods', lazy: page(() => import('~/routes/installed-mods')) },
            { path: 'installs', lazy: page(() => import('~/routes/installs')) },
            { path: 'my-apps', element: <Navigate to="/library" replace /> },
            { path: 'sandboxes', lazy: page(() => import('~/routes/sandboxes')) },
            { path: 'sandboxes/:id', lazy: page(() => import('~/routes/sandboxes')) },
            { path: 'downloads', lazy: page(() => import('~/routes/downloads')) },
            { path: 'stores', lazy: page(() => import('~/routes/stores')) },
            { path: 'console', lazy: page(() => import('~/routes/console')) },
            { path: 'rcon', lazy: page(() => import('~/routes/rcon')) },
            { path: 'rcon/:id', lazy: page(() => import('~/routes/rcon')) },
            { path: 'account', lazy: page(() => import('~/routes/account')) },
            {
                path: 'settings',
                element: <SettingsLayout />,
                children: [
                    { index: true, lazy: page(() => import('~/routes/settings/app')) },
                    { path: 'account', lazy: page(() => import('~/routes/settings/account')) },
                    { path: 'downloads', lazy: page(() => import('~/routes/settings/downloads')) },
                    { path: 'games', element: <Navigate to="/library" replace /> },
                    { path: 'plugins', lazy: page(() => import('~/routes/settings/plugins')) },
                    { path: 'logging', lazy: page(() => import('~/routes/settings/logging')) },
                ],
            },
            { path: '*', element: <NotFound /> },
        ],
    },
])

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            /*
             * A desktop app is left open for days, and a phone suspends and
             * resumes constantly. Refetching on every focus would make both
             * feel busy for no benefit — the data here changes on the scale of
             * minutes, and every screen has a pull-to-refresh path anyway.
             */
            refetchOnWindowFocus: false,
            staleTime: 60 * 1000,
            retry: 1,
        },
    },
})

/*
 * At module scope, and deliberately not in an effect: restoring is synchronous
 * and has to have happened before the first component mounts, or the first
 * render still sees an empty cache and every screen flashes its spinner before
 * the data it already had appears.
 *
 * Never unsubscribed. The client is a singleton for the life of the process, so
 * there is no teardown to run — the returned function exists for tests.
 */
attachOfflineCache(queryClient)

/**
 * A monitor window is a second document with its own JS context. It gets a
 * lean tree: no library sync, downloads or drop handling, which belong to the
 * main window and would otherwise run twice.
 */
const monitorRouter = createHashRouter([
    {
        path: '/monitor/server/:id',
        lazy: page(() => import('~/routes/monitor')),
    },
    {
        path: '/monitor/addr',
        lazy: page(() => import('~/routes/monitor')),
    },
    { path: '*', element: <Navigate to="/" replace /> },
])

const isMonitorWindow = window.location.hash.startsWith('#/monitor')

// The main window obeys a monitor window's "open the server page" request.
if (!isMonitorWindow && '__TAURI_INTERNALS__' in window) {
    void import('@tauri-apps/api/event').then(({ listen }) =>
        listen<{ path: string }>('monitor:navigate', (e) => {
            if (
                typeof e.payload?.path === 'string' &&
                e.payload.path.startsWith('/')
            )
                void router.navigate(e.payload.path)
        })
    )
}

function MonitorApp() {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <SettingsProvider>
                        <RouterProvider router={monitorRouter} />
                    </SettingsProvider>
                </AuthProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    )
}

export default function App() {
    if (isMonitorWindow) return <MonitorApp />

    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <SettingsProvider>
                        {/* Above the router: the live registry outlives a route
                            change, so scrolling back to the browser keeps the
                            latency history it already gathered. */}
                        <LiveQueryProvider>
                            {/* Above the router too: the sync loop has to run
                                whether or not a library screen is mounted —
                                that is the whole point of a subscription made
                                in a browser reaching this device. */}
                            <LibraryProvider>
                                {/* Above the router as well: downloads keep
                                    running while somebody browses, and the
                                    queue badge has to be right on every
                                    screen rather than only on its own. */}
                                <DownloadsProvider>
                                    <RouterProvider router={router} />

                                    {/* Above the router as well, and it has to
                                        be: a file dropped during a route change
                                        must still be caught, and the overlay
                                        that says a drop will be accepted has to
                                        exist on every screen rather than on the
                                        one that remembered to draw it. */}
                                    <DropImport />
                                </DownloadsProvider>
                            </LibraryProvider>
                        </LiveQueryProvider>
                    </SettingsProvider>
                </AuthProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    )
}
