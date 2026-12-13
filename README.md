# <img src="assets/images/icon.png" align="top" height="44"> NoTube

Versión personal de [NouTube](https://github.com/nonbili/NouTube) para Android: YouTube y YouTube Music en una sola app, sin anuncios y con reproducción en segundo plano.

> Esta es una compilación para uso propio. No se distribuye ni se publica en ninguna tienda.
> Todo el mérito de la app es del proyecto original **NouTube** de [Nonbili](https://github.com/nonbili).

<p align="center">
  <img src="assets/images/icon.png" width="160" alt="Icono de NoTube: botón de play rojo con auriculares azul oscuro">
</p>

## Diferencias con NouTube

| | NouTube (original) | NoTube (esta versión) |
|---|---|---|
| Nombre de la app | NouTube | **NoTube** |
| ID del paquete | `jp.nonbili.noutube` | **`com.sarguero.notube`** |
| Icono | Nutria con botón de play | **Botón de play rojo con auriculares azul oscuro** |
| Feed de versiones (Ajustes → Changelog) | Se descarga de GitHub | **Desactivado**: no se hace ninguna petición |
| Variante recomendada | `full` (GitHub) / `foss` (F-Droid) | **`foss`** |
| Firma | Clave de Nonbili | Keystore local de quien compila |

Al tener otro ID de paquete, NoTube puede estar instalada a la vez que NouTube. Son apps independientes y no comparten datos: para pasar marcadores o ajustes, usa Exportar en una e Importar en la otra.

Siguen apareciendo como «NouTube» la cuenta y la suscripción **NouTube Sync**, porque son un servicio del proyecto original, y el enlace a GitHub en *Ajustes → Acerca de*.

## Icono

El icono es el botón de play rojo con unos auriculares azul oscuro puestos. No tiene fondo y ocupa el máximo tamaño posible. Los auriculares llevan un contorno oscuro para que se distingan tanto en tema claro como en oscuro.

| Archivo | Uso |
|---|---|
| `assets/images/icon.png` | Icono clásico (launchers antiguos) |
| `assets/images/adaptive-icon.png` | Primer plano del icono adaptativo; cabe en la máscara circular sin recortes |
| `assets/images/monochrome-icon.png` | Silueta para los iconos temáticos de Android 13+ |
| `assets/images/splash-icon.png` | Logo de la pantalla de carga |
| `modules/nou-tube-view/android/src/main/res/drawable/icon.xml` | Icono de la notificación de reproducción (vectorial) |

El fondo del icono adaptativo es transparente (`backgroundColor: '#00000000'` en `app.config.ts`).

Los PNG se generan con [`scripts/generate-icons.swift`](scripts/generate-icons.swift) (requiere macOS):

```shell
# Regenera los iconos en assets/images y deja vistas previas en /tmp/notube-preview
swift scripts/generate-icons.swift assets/images /tmp/notube-preview
```

Los colores, tamaños y la geometría están al principio del script. Después de regenerarlos hay que volver a hacer `expo prebuild` (ver [compilación](CONTRIBUTING.md)).

## Funcionalidades

Son las de NouTube:

- Sin anuncios
- Reproducción en segundo plano
- Biblioteca de vídeos y música sin iniciar sesión
- Historial de reproducción sin iniciar sesión
- Descarga de vídeos (yt-dlp)
- Lector de feeds RSS de canales de YouTube
- Ocultar Shorts
- Chat en directo
- Reproducir el audio original
- Personalización con CSS

## Cómo funciona

- Muestra https://m.youtube.com y https://music.youtube.com dentro de un WebView de Android.
- Inyecta código para bloquear los anuncios.
- Intercepta los controles de reproducción para poder reproducir en segundo plano.

## Iniciar sesión en Google

Google suele bloquear el inicio de sesión dentro de WebViews («Es posible que este navegador o esta app no sean seguros»). Es lo esperado y no es un fallo de la app. Hay dos alternativas:

1. **Usarla sin cuenta.** La biblioteca y el historial se guardan en el propio móvil.
2. **Inyectar las cookies** de una sesión iniciada en el navegador del ordenador, sin instalar nada:
   1. Inicia sesión en youtube.com desde una ventana privada, abre `https://www.youtube.com/robots.txt` en otra pestaña y cierra la de YouTube.
   2. En DevTools → Network, copia el valor del encabezado `cookie` de la petición `robots.txt` y cierra la ventana privada.
   3. Pasa el archivo al móvil con `adb push`.
   4. En NoTube, ve a *Configuración → Herramientas*: primero **«Borrar datos de la vista web»** y después **«Inyectar cookie…» → Importar → Guardar**.

   Los pasos detallados, los motivos y la solución a los problemas habituales están en la **[guía de inicio de sesión](docs/inicio-de-sesion.md)**.

## Compilación

Consulta la [guía de compilación](CONTRIBUTING.md).

## Licencia

[AGPL-3.0](LICENSE), igual que el proyecto original. NoTube es una modificación de [NouTube](https://github.com/nonbili/NouTube) (© Nonbili Inc.).
