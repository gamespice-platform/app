import { describe, expect, it } from 'vitest'

import { LIBRARY, RAIL, isOwn, type NavNode } from './nav'

describe('isOwn', () => {
    it('matches the node and its sub-paths only on a segment boundary', () => {
        expect(isOwn(LIBRARY, '/library')).toBe(true)
        expect(isOwn(LIBRARY, '/library/x')).toBe(true)
        expect(isOwn(LIBRARY, '/installs/4')).toBe(true)
        expect(isOwn(LIBRARY, '/installsfoo')).toBe(false)
        expect(isOwn(LIBRARY, '/libraryx')).toBe(false)
    })

    it('marks one of Party and Find a party, never both', () => {
        const all = (nodes: NavNode[]): NavNode[] =>
            nodes.flatMap((n) => [n, ...all(n.items ?? [])])
        const own = (path: string) =>
            all(RAIL)
                .filter((n) => isOwn(n, path))
                .map((n) => n.id)

        expect(own('/party')).toEqual(['party'])
        expect(own('/party/browse')).toEqual(['party-browse'])
    })
})
