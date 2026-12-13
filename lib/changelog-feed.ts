// Versión personal (NoTube): no se consulta el feed de versiones de GitHub del
// proyecto original. Se devuelve un feed vacío, así la pantalla de changelog
// muestra el estado "sin entradas" y no se hace ninguna petición de red.
const EMPTY_RELEASE_FEED = '<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"></feed>'

export async function fetchReleaseFeed() {
    return EMPTY_RELEASE_FEED
}
