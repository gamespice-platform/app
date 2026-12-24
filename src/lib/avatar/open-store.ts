/**
 * The Studio cannot take payment: buying an item happens in the game's store on
 * the website, opened in the system browser.
 */
import { openUrl } from '@tauri-apps/plugin-opener'

import { api } from '~/lib/api/client'
import { webUrl } from '~/lib/api/env'
import type { ApiEnvT } from '~/lib/ipc/schemas'

export async function openStore(env: ApiEnvT | null, appId: number): Promise<void> {
    // The store's own link when the API answers; its usual path otherwise.
    const path = await api
        .storeFront(appId)
        .then((f) => f.storeUrl)
        .catch(() => `/dashboard/store/app/${appId}`)

    await openUrl(webUrl(env, path)).catch(() => undefined)
}
