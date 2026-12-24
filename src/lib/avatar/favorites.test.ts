import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
    addLook,
    MAX_SAVED_LOOKS,
    toggleCompared,
    AVATAR_FAVOURITES_KEY,
    readShelf,
    toggleKey,
    writeShelf,
    wornCount,
    type SavedLookT,
    type StoredLookT,
} from './favorites'

const look: StoredLookT = {
    baseKey: 'a',
    parts: { hair: 'h' },
    accessories: ['x', 'y'],
    colours: {},
    animSet: null,
    emotes: ['wave'],
}

describe('avatar favourites', () => {
    beforeEach(() => {
        const held = new Map<string, string>()

        vi.stubGlobal('localStorage', {
            getItem: (k: string) => held.get(k) ?? null,
            setItem: (k: string, v: string) => void held.set(k, v),
        })
    })

    it('stars and unstars a key', () => {
        expect(toggleKey([], 'a:9')).toEqual(['a:9'])
        expect(toggleKey(['a:9'], 'a:9')).toEqual([])
    })

    it('keeps one list per scope', () => {
        writeShelf('app:3', ['a:9'])
        writeShelf('studio', ['base:x'])

        expect(readShelf('app:3')).toEqual(['a:9'])
        expect(readShelf('studio')).toEqual(['base:x'])
        expect(readShelf('app:4')).toEqual([])
    })

    it('carries the old shelf stars over until the game has its own list', () => {
        localStorage.setItem(AVATAR_FAVOURITES_KEY, '{"3":[9,11]}')

        expect(readShelf('app:3')).toEqual(['a:9', 'a:11'])
        writeShelf('app:3', [])
        expect(readShelf('app:3')).toEqual([])
    })

    it('keeps the newest picks when comparing', () => {
        expect(toggleCompared([1, 2, 3], 4)).toEqual([2, 3, 4])
        expect(toggleCompared([1, 2], 1)).toEqual([2])
    })

    it('numbers saved looks and caps the shelf', () => {
        let held: SavedLookT[] = []

        for (let i = 0; i <= MAX_SAVED_LOOKS; i++) held = addLook(held, look)

        expect(held).toHaveLength(MAX_SAVED_LOOKS)
        expect(held[0]?.id).toBe(MAX_SAVED_LOOKS + 1)
    })

    it('counts what a look wears, not its emotes', () => {
        expect(wornCount(look)).toBe(3)
    })
})
