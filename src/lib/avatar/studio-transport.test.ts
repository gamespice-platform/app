import { describe, expect, it } from 'vitest'

import { parseStudioPath } from './studio-transport'

describe('parseStudioPath', () => {
    it('reads the two routes the adapter asks for', () => {
        expect(parseStudioPath('/api/avatar/v1/library?app=7')).toEqual({
            what: 'library',
            app: 7,
        })
        expect(parseStudioPath('/api/avatar/v1/me?app=12')).toEqual({
            what: 'me',
            app: 12,
        })
    })

    it('refuses anything else', () => {
        expect(parseStudioPath('/api/avatar/v1/manifest?app=7')).toBeNull()
        expect(parseStudioPath('/api/avatar/v1/me?app=abc')).toBeNull()
        expect(parseStudioPath('/api/avatar/v1/me')).toBeNull()
    })
})
