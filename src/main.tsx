import React from 'react'
import ReactDOM from 'react-dom/client'

import './styles/app.css'

/*
 * Context-menu and refresh shortcuts are browser affordances, and in a shipped
 * app they read as bugs — a right-click offering "View page source" over a mod
 * listing, or F5 wiping the user's scroll position and in-flight install. Both
 * stay on in dev, where they are how the app is debugged.
 */
if (!import.meta.env.DEV) {
    document.addEventListener('contextmenu', (e) => e.preventDefault())

    document.addEventListener('keydown', (e) => {
        const blocked =
            e.key === 'F5' ||
            (e.key === 'F7' && !e.ctrlKey) ||
            ((e.ctrlKey || e.metaKey) &&
                ['r', 'p', 'f', 'g', 'u'].includes(e.key.toLowerCase()))

        if (blocked) e.preventDefault()
    })
}

const root = document.getElementById('root')

if (!root) throw new Error('#root is missing from index.html')

// A notification card and the tray menu are this same bundle in small windows
// of their own; the Rust side marks them with `__GS_TOAST__` / `__GS_TRAY__`.
// They get none of the app around them, so the app is not loaded for them.
async function content() {
    const tray = window.__GS_TRAY__

    if (tray) {
        const { default: TrayMenu } = await import('./components/tray-menu')

        return <TrayMenu data={tray} />
    }

    const toast = window.__GS_TOAST__

    if (toast) {
        const { default: NotificationToast } = await import(
            './components/notification-toast'
        )

        return <NotificationToast data={toast} />
    }

    const { default: App } = await import('./App')

    return <App />
}

void content().then((node) =>
    ReactDOM.createRoot(root).render(
        <React.StrictMode>{node}</React.StrictMode>
    )
)
