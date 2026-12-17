import { describe, expect, it } from 'bun:test'
import { getHomeFromUrl, getHomeUrl, getNextHome, isHome, isOwnSiteUrl, OWN_SITE_HOSTS } from './home'
import { normalizeUrl } from './url'
import { isSupportedUrl } from './supported-url'

describe('home', () => {
    it('detecta el sitio a partir de la url', () => {
        expect(getHomeFromUrl('https://m.youtube.com/watch?v=abc')).toBe('yt')
        expect(getHomeFromUrl('https://music.youtube.com/')).toBe('yt-music')
        expect(getHomeFromUrl('https://musari.sarguero.com/album/1')).toBe('musari')
        expect(getHomeFromUrl('https://api.sarguero.com/estante')).toBe('estante')
        expect(getHomeFromUrl('https://api.sarguero.com/estante/login')).toBe('estante')
        expect(getHomeFromUrl('no es una url')).toBe('yt')
    })

    it('Estante solo cubre su ruta dentro de api.sarguero.com', () => {
        expect(getHomeFromUrl('https://api.sarguero.com/otra-api')).toBe('yt')
        expect(getHomeFromUrl('https://api.sarguero.com/estantes')).toBe('yt')
        expect(isOwnSiteUrl('https://api.sarguero.com/otra-api')).toBe(false)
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
        expect(getHomeUrl('estante')).toBe('https://api.sarguero.com/estante')
    })

    it('expone los hosts propios para el WebView nativo', () => {
        expect(OWN_SITE_HOSTS).toEqual(['musari.sarguero.com', 'api.sarguero.com'])
    })

    it('valida valores persistidos', () => {
        expect(isHome('musari')).toBe(true)
        expect(isHome('estante')).toBe(true)
        expect(isHome('otro')).toBe(false)
    })

    it('no convierte las urls de los sitios propios en urls de YouTube', () => {
        expect(normalizeUrl('https://musari.sarguero.com/album/1')).toBe('https://musari.sarguero.com/album/1')
        expect(normalizeUrl('https://api.sarguero.com/estante/libro/7')).toBe('https://api.sarguero.com/estante/libro/7')
        expect(isSupportedUrl('https://musari.sarguero.com/')).toBe(true)
        expect(isSupportedUrl('https://api.sarguero.com/estante')).toBe(true)
        expect(isSupportedUrl('https://api.sarguero.com/otra-api')).toBe(false)
    })
})
