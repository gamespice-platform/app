/**
 * The avatar Studio's way to the API in the app (docs/avatar.md): the shared
 * adapter asks for `/api/avatar/v1/...` paths, and each one is answered by the
 * matching IPC command. No path reaches Rust; only the app id read from it.
 */
import type { StudioTransportT } from '@modcommunity/shared/avatar'

import { statusOf } from '~/lib/avatar/studio-data'
import { messageOf } from '~/lib/ipc'
import { ipc } from '~/lib/ipc/commands'

async function answer(run: () => ReturnType<StudioTransportT['get']>) {
    try {
        return await run()
    } catch (err) {
        return { ok: false as const, status: statusOf(err), message: messageOf(err) }
    }
}

export function parseStudioPath(path: string) {
    const url = new URL(path, 'http://studio.invalid')
    const app = Number(url.searchParams.get('app'))
    const what = url.pathname.replace('/api/avatar/v1/', '')

    if ((what !== 'library' && what !== 'me') || !Number.isSafeInteger(app) || app <= 0)
        return null

    return { what, app }
}

export const STUDIO_TRANSPORT: StudioTransportT = {
    get: (path) =>
        answer(async () => {
            const at = parseStudioPath(path)

            if (!at) return { ok: false, status: 404, message: 'Not found.' }

            if (at.what === 'me')
                return { ok: true, data: (await ipc.avatarMe(at.app)) ?? {} }

            const library = await ipc.avatarLibrary(at.app)

            return library
                ? { ok: true, data: library }
                : { ok: false, status: 404, message: 'Avatars are off for this game.' }
        }),
    put: (_path, body) =>
        answer(async () => ({ ok: true, data: await ipc.avatarMePut(body) })),
}
