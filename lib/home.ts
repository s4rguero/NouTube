/**
 * Los sitios entre los que se puede alternar desde la barra: YouTube,
 * YouTube Music y los sitios propios (Musari y Estante de lectura).
 */
export type Home = 'yt' | 'yt-music' | 'musari' | 'estante'

export const YT_MUSIC_HOST = 'music.youtube.com'

interface OwnSite {
    host: string
    // Prefijo de ruta cuando el sitio comparte host con otros servicios.
    path: string
}

/** Sitios propios: se abren dentro de la app y sus urls no se tratan como de YouTube. */
const OWN_SITES = {
    musari: { host: 'musari.sarguero.com', path: '/' },
    estante: { host: 'api.sarguero.com', path: '/estante' },
} as const satisfies Record<string, OwnSite>

type OwnHome = keyof typeof OWN_SITES

/** Hosts que el WebView abre dentro de la app (ver VIEW_HOSTS en NouTubeView.kt). */
export const OWN_SITE_HOSTS: readonly string[] = [...new Set(Object.values(OWN_SITES).map((site) => site.host))]

// Orden en el que el botón de cambio recorre los sitios.
export const HOME_ORDER: Home[] = ['yt', 'yt-music', 'musari', 'estante']

export const HOME_LABELS: Record<Home, string> = {
    yt: 'YouTube',
    'yt-music': 'YouTube Music',
    musari: 'Musari',
    estante: 'Estante',
}

export const HOME_ICONS = {
    yt: 'video-library',
    'yt-music': 'library-music',
    musari: 'queue-music',
    estante: 'menu-book',
} as const satisfies Record<Home, string>

export const HOME_SYSTEM_IMAGES: Record<Home, string> = {
    yt: 'play.rectangle.stack',
    'yt-music': 'music.note.house',
    musari: 'music.note.list',
    estante: 'books.vertical',
}

export function isHome(value: unknown): value is Home {
    return HOME_ORDER.includes(value as Home)
}

function matchesPath(pathname: string, prefix: string) {
    return prefix === '/' || pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function getOwnHome(url: URL): OwnHome | undefined {
    return (Object.keys(OWN_SITES) as OwnHome[]).find((home) => {
        const site = OWN_SITES[home]
        return url.host === site.host && matchesPath(url.pathname, site.path)
    })
}

export function getHomeFromUrl(url: string): Home {
    try {
        const parsed = new URL(url)
        if (parsed.host === YT_MUSIC_HOST) {
            return 'yt-music'
        }
        return getOwnHome(parsed) ?? 'yt'
    } catch {
        return 'yt'
    }
}

/** Si la url pertenece a uno de los sitios propios (no es de YouTube). */
export function isOwnSiteUrl(url: string) {
    try {
        return getOwnHome(new URL(url)) !== undefined
    } catch {
        return false
    }
}

/** La página de inicio de cada sitio; la web de escritorio usa www en lugar de m. */
export function getHomeUrl(home: Home, web = false) {
    switch (home) {
        case 'yt-music':
            return `https://${YT_MUSIC_HOST}/`
        case 'musari':
        case 'estante': {
            const site = OWN_SITES[home]
            return `https://${site.host}${site.path}`
        }
        default:
            return web ? 'https://www.youtube.com/' : 'https://m.youtube.com/'
    }
}

export function getNextHome(current: Home): Home {
    return HOME_ORDER[(HOME_ORDER.indexOf(current) + 1) % HOME_ORDER.length]
}
