import { NavLink, Outlet } from 'react-router-dom'
import {
    FiDownload,
    FiFileText,
    FiPackage,
    FiSliders,
    FiUser,
} from 'react-icons/fi'

import { useSettings } from '~/lib/settings/provider'

/**
 * Settings, split the way the data is split.
 *
 * "App" and "Account" are separate top-level panes rather than sections of one
 * list, because they answer different questions and fail differently: an app
 * setting is written to disk and always succeeds; an account setting is a
 * request to the website and can be refused, be stale, or be unavailable when
 * signed out. Mixing them into one screen makes that invisible.
 */
const PANES = [
    { to: '/settings', end: true, label: 'App', icon: FiSliders },
    { to: '/settings/account', label: 'Account', icon: FiUser },
    { to: '/settings/downloads', label: 'Downloads', icon: FiDownload },
    { to: '/settings/plugins', label: 'Plugins', icon: FiPackage },
    { to: '/settings/logging', label: 'Logging', icon: FiFileText },
]

/** A side list of panes on a wide window; a scrolling pill row on a phone. */
export default function SettingsLayout() {
    const { saveError } = useSettings()

    return (
        <div className="flex h-full flex-col md:flex-row">
            <nav
                aria-label="Settings"
                className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-3 py-2 md:w-52 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r md:py-5"
            >
                <h1 className="gs-title mb-3 hidden px-3 md:block">Settings</h1>
                {PANES.map(({ icon: Icon, ...pane }) => (
                    <NavLink
                        key={pane.to}
                        to={pane.to}
                        end={pane.end}
                        className={({ isActive }) =>
                            `flex min-h-9 shrink-0 items-center gap-2.5 rounded-full px-3 text-sm transition-colors ${
                                isActive
                                    ? 'bg-accent font-semibold text-accent-foreground'
                                    : 'text-muted hover:bg-surface-hover hover:text-foreground'
                            }`
                        }
                    >
                        <Icon aria-hidden className="size-4" />
                        {pane.label}
                    </NavLink>
                ))}
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
                <div className="mx-auto flex max-w-2xl flex-col gap-6">
                    {saveError && (
                        <p
                            role="alert"
                            className="rounded-lg border border-danger p-3 text-xs text-danger"
                        >
                            Not saved. {saveError}
                        </p>
                    )}
                    <Outlet />
                </div>
            </div>
        </div>
    )
}
