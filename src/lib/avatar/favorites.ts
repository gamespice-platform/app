import { z } from 'zod'

/**
 * Favourite avatars and saved looks, kept on this device only (docs/avatar.md).
 * The stored text is read through zod: a damaged entry reads as empty.
 */

/** Written by the app's old shelf (avatar ids by app); read once to carry over. */
export const AVATAR_FAVOURITES_KEY = 'tmc.avatar.favourites'
export const AVATAR_SHELF_KEY = 'tmc.avatar.shelf'
export const SAVED_LOOKS_KEY = 'tmc.avatar.looks'
export const MAX_SAVED_LOOKS = 24
export const MAX_COMPARED = 3

const FavouritesSchema = z.record(z.string(), z.array(z.number().int()))

const ShelfSchema = z.record(z.string(), z.array(z.string()))

const LookSchema = z.object({
    baseKey: z.string(),
    parts: z.record(z.string(), z.string()),
    accessories: z.array(z.string()),
    clothing: z.array(z.string()).optional(),
    makeup: z.array(z.string()).optional(),
    colours: z.record(z.string(), z.string()),
    animSet: z.string().nullable(),
    emotes: z.array(z.string()),
    extra: z.record(z.string(), z.string().nullable()).optional(),
})

const SavedLookSchema = z.object({
    id: z.number().int(),
    name: z.string(),
    look: LookSchema,
})

export type StoredLookT = z.infer<typeof LookSchema>
export type SavedLookT = z.infer<typeof SavedLookSchema>

function read<T>(key: string, schema: z.ZodType<T>, empty: T): T {
    try {
        const parsed = schema.safeParse(
            JSON.parse(localStorage.getItem(key) ?? 'null')
        )

        return parsed.success ? parsed.data : empty
    } catch {
        return empty
    }
}

function write(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value))
    } catch {
        // Storage full or blocked: the choice lasts until the screen closes.
    }
}

/**
 * The shared editors' favourite keys for one scope: `app:<id>` for a game's
 * editor (`a:<avatar id>`, `w:<wearable id>`), `studio` for the Studio.
 */
export function readShelf(scope: string): string[] {
    const held = read(AVATAR_SHELF_KEY, ShelfSchema, {})[scope]

    if (held) return held
    if (!scope.startsWith('app:')) return []

    const old = read(AVATAR_FAVOURITES_KEY, FavouritesSchema, {})

    return (old[scope.slice(4)] ?? []).map((id) => `a:${id}`)
}

export function writeShelf(scope: string, keys: string[]) {
    write(AVATAR_SHELF_KEY, {
        ...read(AVATAR_SHELF_KEY, ShelfSchema, {}),
        [scope]: keys,
    })
}

/** Stars or unstars one key. Never mutates. */
export function toggleKey(held: string[], key: string): string[] {
    return held.includes(key) ? held.filter((k) => k !== key) : [...held, key]
}

export const readLooks = () => read(SAVED_LOOKS_KEY, z.array(SavedLookSchema), [])
export const writeLooks = (looks: SavedLookT[]) => write(SAVED_LOOKS_KEY, looks)

/** Picks a look for comparison; past the limit the oldest pick makes room. */
export function toggleCompared(
    picked: number[],
    id: number,
    max: number = MAX_COMPARED
): number[] {
    return picked.includes(id)
        ? picked.filter((p) => p !== id)
        : [...picked, id].slice(-max)
}

/** Adds a look at the front, numbered after the highest held; the oldest falls off. */
export function addLook(looks: SavedLookT[], look: StoredLookT): SavedLookT[] {
    const id = looks.reduce((n, l) => Math.max(n, l.id), 0) + 1

    return [{ id, name: `Look ${id}`, look }, ...looks].slice(0, MAX_SAVED_LOOKS)
}

/** How many things a look wears, parts and layers together. */
export function wornCount(look: StoredLookT): number {
    return (
        Object.keys(look.parts).length +
        look.accessories.length +
        (look.clothing?.length ?? 0) +
        (look.makeup?.length ?? 0)
    )
}
