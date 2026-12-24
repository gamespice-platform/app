import { describe, expect, it } from 'vitest'
import { isModRole } from './roles'

describe('isModRole', () => {
    it('allows only the roles the site lets moderate', () => {
        for (const role of ['ADMIN', 'MODERATOR', 'DEVELOPER'])
            expect(isModRole(role)).toBe(true)
        for (const role of ['USER', 'STAFF', '', null, undefined])
            expect(isModRole(role)).toBe(false)
    })
})
