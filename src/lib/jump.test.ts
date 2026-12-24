import { describe, expect, it } from 'vitest'

import { JUMP_TARGETS, matchTargets } from './jump'

describe('matchTargets', () => {
    it('lists every screen for an empty query', () => {
        expect(matchTargets(JUMP_TARGETS, '  ')).toEqual(JUMP_TARGETS)
    })

    it('puts label matches before description matches', () => {
        expect(matchTargets(JUMP_TARGETS, 'sandbox')[0]?.id).toBe('sandboxes')
    })

    it('never offers a group that has no screen of its own', () => {
        expect(JUMP_TARGETS.some((t) => t.id === 'more')).toBe(false)
    })
})
