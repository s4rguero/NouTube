import { throttle } from 'es-toolkit'

/**
 * Puente de Media Session para sitios que no son YouTube (p. ej. Musari).
 *
 * Chrome convierte la Media Session de una página (navigator.mediaSession) en
 * la notificación multimedia y los controles de la pantalla de bloqueo, pero el
 * WebView de Android la ignora. En YouTube la app lee el reproductor
 * (#movie_player) y avisa al servicio nativo por NouTubeI; un sitio ajeno no
 * tiene ese reproductor, así que aquí se escucha lo que la página declara en su
 * Media Session (metadatos, estado, posición y controles) y se reenvía al mismo
 * canal. Los botones de la notificación llegan como NouTube.play(), pause(),
 * next()... y se responden con los controles que registró la propia página.
 */

type ActionHandler = (details: Record<string, unknown>) => void

interface Artwork {
    src: string
    sizes?: string
}

interface Metadata {
    title?: string
    artist?: string
    album?: string
    artwork?: readonly Artwork[]
}

const YOUTUBE_HOST = /(^|\.)(youtube\.com|youtu\.be)$/

export function isMediaSessionBridgeHost(host = document.location.hostname) {
    return !YOUTUBE_HOST.test(host)
}

const handlers = new Map<string, ActionHandler>()
let metadata: Metadata | null = null
let playbackState = 'none'
let duration = 0
let position = 0
let rate = 1
let positionUpdatedAt = 0
let notifiedKey = ''

function currentPosition() {
    if (playbackState !== 'playing' || !positionUpdatedAt) {
        return position
    }
    const elapsed = ((Date.now() - positionUpdatedAt) / 1000) * rate
    return duration > 0 ? Math.min(position + elapsed, duration) : position + elapsed
}

// La carátula más grande que declare la página, como url absoluta.
function pickArtwork(artwork: readonly Artwork[] | undefined) {
    if (!artwork?.length) {
        return ''
    }
    const size = (item: Artwork) => Math.max(0, ...(item.sizes || '').split(/\s+/).map((s) => parseInt(s, 10) || 0))
    const best = [...artwork].sort((a, b) => size(b) - size(a))[0]
    try {
        return new URL(best.src, document.location.href).href
    } catch {
        return ''
    }
}

// La duración llega después de los metadatos (con setPositionState), así que
// se vuelve a avisar cuando cambia para que la barra de progreso sea correcta.
function pushMetadata() {
    const title = metadata?.title?.trim()
    if (!title) {
        return
    }
    const artist = metadata?.artist?.trim() || metadata?.album?.trim() || document.location.hostname
    const seconds = Math.round(duration)
    const thumbnail = pickArtwork(metadata?.artwork)
    const key = `${title}\n${artist}\n${seconds}\n${thumbnail}`
    if (key === notifiedKey) {
        return
    }
    notifiedKey = key
    window.NouTubeI?.notify(title, artist, seconds, thumbnail)
}

function pushProgress() {
    if (!notifiedKey && playbackState !== 'playing') {
        return
    }
    pushMetadata()
    window.NouTubeI?.notifyProgress(playbackState === 'playing', Math.floor(currentPosition()))
}

const pushProgressThrottled = throttle(pushProgress, 1000)

function readMetadata(value: any): Metadata | null {
    if (!value) {
        return null
    }
    return {
        title: value.title,
        artist: value.artist,
        album: value.album,
        artwork: Array.from(value.artwork || []).map((item: any) => ({ src: item.src, sizes: item.sizes })),
    }
}

// El WebView puede no exponer la Media Session. Entonces la página no
// declararía nada, así que se le da una mínima que solo guarda lo que recibe.
function ensureMediaSession() {
    if ('mediaSession' in navigator && navigator.mediaSession) {
        return navigator.mediaSession as any
    }
    const session: any = {
        metadata: null,
        playbackState: 'none',
        setActionHandler: () => {},
        setPositionState: () => {},
    }
    Object.defineProperty(navigator, 'mediaSession', { value: session, configurable: true })
    if (!('MediaMetadata' in window)) {
        ;(window as any).MediaMetadata = class MediaMetadata {
            title: string
            artist: string
            album: string
            artwork: Artwork[]
            constructor(init: Metadata = {}) {
                this.title = init.title || ''
                this.artist = init.artist || ''
                this.album = init.album || ''
                this.artwork = [...(init.artwork || [])]
            }
        }
    }
    return session
}

// Sustituye una propiedad de la sesión por una que avisa de cada cambio sin
// dejar de pasárselo a la implementación del navegador.
function watchProperty(session: any, name: 'metadata' | 'playbackState', onSet: (value: any) => void) {
    let descriptor: PropertyDescriptor | undefined
    for (let target = session; target && !descriptor; target = Object.getPrototypeOf(target)) {
        descriptor = Object.getOwnPropertyDescriptor(target, name)
    }
    let stored = session[name]
    Object.defineProperty(session, name, {
        configurable: true,
        get: () => (descriptor?.get ? descriptor.get.call(session) : stored),
        set: (value) => {
            try {
                if (descriptor?.set) {
                    descriptor.set.call(session, value)
                }
            } catch {
                // Un valor que el navegador rechaza no debe cortar el aviso.
            }
            stored = value
            onSet(value)
        },
    })
}

export function installMediaSessionBridge() {
    const session = ensureMediaSession()
    if (session.__nouBridged) {
        return
    }
    session.__nouBridged = true
    // Igual que en background-guard: mantener la referencia evita que el
    // envoltorio de navigator.mediaSession se recolecte con los parches.
    ;(window as any).__nouBridgedMediaSession = session

    const setActionHandler = session.setActionHandler?.bind(session)
    session.setActionHandler = (action: string, handler: ActionHandler | null) => {
        if (handler) {
            handlers.set(action, handler)
        } else {
            handlers.delete(action)
        }
        try {
            return setActionHandler?.(action, handler)
        } catch {
            // Acciones que el navegador no conoce (p. ej. "skipad") lanzan error.
        }
    }

    const setPositionState = session.setPositionState?.bind(session)
    session.setPositionState = (state?: { duration?: number; position?: number; playbackRate?: number }) => {
        if (state && Number.isFinite(state.duration)) {
            duration = state.duration || 0
            position = Number.isFinite(state.position) ? state.position || 0 : 0
            rate = state.playbackRate || 1
            positionUpdatedAt = Date.now()
            pushProgressThrottled()
        }
        try {
            return setPositionState?.(state)
        } catch {
            // Una posición fuera de rango no debe romper el reproductor de la página.
        }
    }

    watchProperty(session, 'metadata', (value) => {
        metadata = readMetadata(value)
        pushMetadata()
    })

    watchProperty(session, 'playbackState', (value) => {
        if (value === playbackState) {
            return
        }
        // Al pausar se fija la posición estimada para que no siga avanzando.
        position = currentPosition()
        positionUpdatedAt = Date.now()
        playbackState = String(value)
        pushProgressThrottled.cancel()
        pushProgress()
    })
}

function callAction(action: string, details: Record<string, unknown> = {}) {
    const handler = handlers.get(action)
    if (!handler) {
        return false
    }
    try {
        handler({ action, ...details })
    } catch (error) {
        console.error('NouScript media session:', action, error)
    }
    return true
}

function seekTo(seconds: number) {
    const target = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds)
    if (callAction('seekto', { seekTime: target, fastSeek: false })) {
        position = target
        positionUpdatedAt = Date.now()
        pushProgress()
    }
}

/** Los controles de NouTube que usan la notificación, los auriculares y el temporizador. */
export const mediaSessionControls = {
    play: () => callAction('play'),
    pause: () => callAction('pause'),
    next: () => callAction('nexttrack'),
    prev: () => callAction('previoustrack'),
    seekTo,
    seekBy: (delta: number) => {
        const action = delta < 0 ? 'seekbackward' : 'seekforward'
        if (!callAction(action, { seekOffset: Math.abs(delta) })) {
            seekTo(currentPosition() + delta)
        }
    },
}
