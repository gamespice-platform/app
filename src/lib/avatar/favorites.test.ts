import { describe, expect, it } from 'vitest'

import {
    addLook,
    MAX_SAVED_LOOKS,
    toggleCompared,
    toggleFavourite,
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
    it('stars and unstars per game', () => {
        const once = toggleFavourite({}, 3, 9)

        expect(once).toEqual({ '3': [9] })
        expect(toggleFavourite(once, 3, 9)).toEqual({ '3': [] })
        expect(toggleFavourite(once, 4, 9)).toEqual({ '3': [9], '4': [9] })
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
