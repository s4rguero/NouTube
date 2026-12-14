/**
 * Los sitios entre los que se puede alternar desde la barra: YouTube,
 * YouTube Music y Musari (servicio de música propio).
 */
export type Home = 'yt' | 'yt-music' | 'musari'

export const YT_MUSIC_HOST = 'music.youtube.com'
export const MUSARI_HOST = 'musari.sarguero.com'

// Orden en el que el botón de cambio recorre los sitios.
export const HOME_ORDER: Home[] = ['yt', 'yt-music', 'musari']

export const HOME_LABELS: Record<Home, string> = {
    yt: 'YouTube',
    'yt-music': 'YouTube Music',
    musari: 'Musari',
}

export const HOME_ICONS = {
    yt: 'video-library',
    'yt-music': 'library-music',
    musari: 'queue-music',
} as const satisfies Record<Home, string>

export const HOME_SYSTEM_IMAGES: Record<Home, string> = {
    yt: 'play.rectangle.stack',
    'yt-music': 'music.note.house',
    musari: 'music.note.list',
}

export function isHome(value: unknown): value is Home {
    return HOME_ORDER.includes(value as Home)
}

export function getHomeFromHost(host: string): Home {
    if (host === YT_MUSIC_HOST) {
        return 'yt-music'
    }
    if (host === MUSARI_HOST) {
        return 'musari'
    }
    return 'yt'
}

export function getHomeFromUrl(url: string): Home {
    try {
        return getHomeFromHost(new URL(url).host)
    } catch {
        return 'yt'
    }
}

export function isMusariUrl(url: string) {
    return getHomeFromUrl(url) === 'musari'
}

/** La página de inicio de cada sitio; la web de escritorio usa www en lugar de m. */
export function getHomeUrl(home: Home, web = false) {
    switch (home) {
        case 'yt-music':
            return `https://${YT_MUSIC_HOST}/`
        case 'musari':
            return `https://${MUSARI_HOST}/`
        default:
            return web ? 'https://www.youtube.com/' : 'https://m.youtube.com/'
    }
}

export function getNextHome(current: Home): Home {
    return HOME_ORDER[(HOME_ORDER.indexOf(current) + 1) % HOME_ORDER.length]
}
