import { describe, expect, it } from 'bun:test'
import { getHomeFromUrl, getHomeUrl, getNextHome, isHome, isOwnSiteUrl, OWN_SITE_HOSTS } from './home'
import { normalizeUrl } from './url'
import { isSupportedUrl } from './supported-url'

describe('home', () => {
    it('detecta el sitio a partir de la url', () => {
        expect(getHomeFromUrl('https://m.youtube.com/watch?v=abc')).toBe('yt')
        expect(getHomeFromUrl('https://music.youtube.com/')).toBe('yt-music')
        expect(getHomeFromUrl('https://musari.sarguero.com/album/1')).toBe('musari')
        expect(getHomeFromUrl('https://estante.sarguero.com/')).toBe('estante')
        expect(getHomeFromUrl('https://estante.sarguero.com/login')).toBe('estante')
        expect(getHomeFromUrl('https://estante.sarguero.com/reader')).toBe('estante')
        expect(getHomeFromUrl('no es una url')).toBe('yt')
    })

    it('otros subdominios de sarguero.com no son sitios propios', () => {
        expect(getHomeFromUrl('https://api.sarguero.com/estante')).toBe('yt')
        expect(isOwnSiteUrl('https://api.sarguero.com/estante')).toBe(false)
        expect(isOwnSiteUrl('https://sarguero.com/')).toBe(false)
    })

    it('recorre los cuatro sitios en orden', () => {
        expect(getNextHome('yt')).toBe('yt-music')
        expect(getNextHome('yt-music')).toBe('musari')
        expect(getNextHome('musari')).toBe('estante')
        expect(getNextHome('estante')).toBe('yt')
    })

    it('devuelve la página de inicio de cada sitio', () => {
        expect(getHomeUrl('yt')).toBe('https://m.youtube.com/')
        expect(getHomeUrl('yt', true)).toBe('https://www.youtube.com/')
        expect(getHomeUrl('musari')).toBe('https://musari.sarguero.com/')
        expect(getHomeUrl('estante')).toBe('https://estante.sarguero.com/')
    })

    it('expone los hosts propios para el WebView nativo', () => {
        expect(OWN_SITE_HOSTS).toEqual(['musari.sarguero.com', 'estante.sarguero.com'])
    })

    it('valida valores persistidos', () => {
        expect(isHome('musari')).toBe(true)
        expect(isHome('estante')).toBe(true)
        expect(isHome('otro')).toBe(false)
    })

    it('no convierte las urls de los sitios propios en urls de YouTube', () => {
        expect(normalizeUrl('https://musari.sarguero.com/album/1')).toBe('https://musari.sarguero.com/album/1')
        expect(normalizeUrl('https://estante.sarguero.com/reader')).toBe(
            'https://estante.sarguero.com/reader',
        )
        expect(isSupportedUrl('https://musari.sarguero.com/')).toBe(true)
        expect(isSupportedUrl('https://estante.sarguero.com/login')).toBe(true)
        expect(isSupportedUrl('https://api.sarguero.com/estante')).toBe(false)
    })
})
