import { describe, expect, it } from 'vitest'

import { webUrl } from './env'

describe('webUrl', () => {
    it('keeps a path from the API on the site', () => {
        for (const path of ['/store/a', 'store/a', '@evil.example/x', '.evil.example']) {
            expect(new URL(webUrl(null, path)).host).toBe('moddingcommunity.com')
        }
    })
})
