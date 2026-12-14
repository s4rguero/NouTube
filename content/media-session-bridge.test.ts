import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

// Una Media Session como la del navegador: sus propiedades viven en el prototipo.
class FakeMediaSession {
    private _metadata: unknown = null
    private _playbackState = 'none'
    registered = new Map<string, unknown>()
    get metadata() {
        return this._metadata
    }
    set metadata(value) {
        this._metadata = value
    }
    get playbackState() {
        return this._playbackState
    }
    set playbackState(value) {
        this._playbackState = value
    }
    setActionHandler(action: string, handler: unknown) {
        this.registered.set(action, handler)
    }
    setPositionState() {}
}

const calls: { notify: unknown[][]; progress: unknown[][] } = { notify: [], progress: [] }
const globals = globalThis as any
const saved = { window: globals.window, document: globals.document }
let session: any
let bridge: typeof import('./media-session-bridge')

beforeAll(async () => {
    session = new FakeMediaSession()
    Object.defineProperty(navigator, 'mediaSession', { value: session, configurable: true })
    globals.document = { location: { hostname: 'musari.sarguero.com', href: 'https://musari.sarguero.com/' } }
    globals.window = globalThis
    globals.NouTubeI = {
        notify: (...args: unknown[]) => calls.notify.push(args),
        notifyProgress: (...args: unknown[]) => calls.progress.push(args),
    }
    bridge = await import('./media-session-bridge')
    bridge.installMediaSessionBridge()
})

afterAll(() => {
    delete (navigator as any).mediaSession
    globals.window = saved.window
    globals.document = saved.document
    delete globals.NouTubeI
})

describe('media session bridge', () => {
    test('solo actúa fuera de YouTube', () => {
        expect(bridge.isMediaSessionBridgeHost('musari.sarguero.com')).toBe(true)
        expect(bridge.isMediaSessionBridgeHost('m.youtube.com')).toBe(false)
        expect(bridge.isMediaSessionBridgeHost('music.youtube.com')).toBe(false)
        expect(bridge.isMediaSessionBridgeHost('youtu.be')).toBe(false)
    })

    test('reenvía metadatos, estado y duración a la notificación', () => {
        session.metadata = {
            title: 'Canción',
            artist: 'Artista',
            artwork: [
                { src: '/small.jpg', sizes: '96x96' },
                { src: '/big.jpg', sizes: '512x512' },
            ],
        }
        expect(calls.notify.at(-1)).toEqual(['Canción', 'Artista', 0, 'https://musari.sarguero.com/big.jpg'])
        // La página sigue viendo su propio valor.
        expect(session.metadata.title).toBe('Canción')

        session.playbackState = 'playing'
        expect(calls.progress.at(-1)).toEqual([true, 0])

        session.setPositionState({ duration: 180, position: 42, playbackRate: 1 })
        expect(calls.notify.at(-1)).toEqual(['Canción', 'Artista', 180, 'https://musari.sarguero.com/big.jpg'])

        session.playbackState = 'paused'
        expect(calls.progress.at(-1)).toEqual([false, 42])
    })

    test('los botones de la notificación usan los controles de la página', () => {
        const pressed: unknown[] = []
        for (const action of ['play', 'pause', 'nexttrack', 'previoustrack', 'seekto']) {
            session.setActionHandler(action, (details: unknown) => pressed.push(details))
        }
        // También llegan al navegador.
        expect(session.registered.has('nexttrack')).toBe(true)

        bridge.mediaSessionControls.play()
        bridge.mediaSessionControls.next()
        bridge.mediaSessionControls.prev()
        bridge.mediaSessionControls.seekBy(30)
        expect(pressed.slice(0, 3)).toEqual([{ action: 'play' }, { action: 'nexttrack' }, { action: 'previoustrack' }])
        // La posición avanza unos milisegundos entre setPositionState y la pausa.
        const seek = pressed[3] as { action: string; seekTime: number }
        expect(seek.action).toBe('seekto')
        expect(seek.seekTime).toBeCloseTo(72, 1)

        // Sin manejador no hay nada que hacer, y no debe fallar.
        session.setActionHandler('pause', null)
        expect(bridge.mediaSessionControls.pause()).toBe(false)
    })
})
