import { describe, expect, it } from 'bun:test'
import { getHomeFromUrl, getHomeUrl, getNextHome, isHome } from './home'
import { normalizeUrl } from './url'
import { isSupportedUrl } from './supported-url'

describe('home', () => {
    it('detecta el sitio a partir de la url', () => {
        expect(getHomeFromUrl('https://m.youtube.com/watch?v=abc')).toBe('yt')
        expect(getHomeFromUrl('https://music.youtube.com/')).toBe('yt-music')
        expect(getHomeFromUrl('https://musari.sarguero.com/album/1')).toBe('musari')
        expect(getHomeFromUrl('no es una url')).toBe('yt')
    })

    it('recorre los tres sitios en orden', () => {
        expect(getNextHome('yt')).toBe('yt-music')
        expect(getNextHome('yt-music')).toBe('musari')
        expect(getNextHome('musari')).toBe('yt')
    })

    it('devuelve la página de inicio de cada sitio', () => {
        expect(getHomeUrl('yt')).toBe('https://m.youtube.com/')
        expect(getHomeUrl('yt', true)).toBe('https://www.youtube.com/')
        expect(getHomeUrl('musari')).toBe('https://musari.sarguero.com/')
    })

    it('valida valores persistidos', () => {
        expect(isHome('musari')).toBe(true)
        expect(isHome('otro')).toBe(false)
    })

    it('no convierte las urls de Musari en urls de YouTube', () => {
        expect(normalizeUrl('https://musari.sarguero.com/album/1')).toBe('https://musari.sarguero.com/album/1')
        expect(isSupportedUrl('https://musari.sarguero.com/')).toBe(true)
    })
})
