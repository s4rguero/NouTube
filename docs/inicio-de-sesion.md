# Iniciar sesión en YouTube con cookies

Google bloquea casi siempre el inicio de sesión dentro de NoTube con el mensaje *«No puedes acceder. Es posible que no sean seguros este navegador o la app»*. Lo hace a propósito con todas las apps que muestran páginas web dentro de un WebView, y no es un fallo de NoTube.

La solución es iniciar sesión en el navegador del ordenador, copiar las cookies de esa sesión e **inyectarlas** en NoTube. Esta guía describe el método que funciona, **sin instalar extensiones**.

> **Seguridad:** las cookies equivalen a tu sesión de Google. Quien las tenga puede entrar en tu cuenta sin contraseña ni verificación en dos pasos. No las envíes por WhatsApp, Telegram, correo ni la nube, y borra los archivos al terminar. Si te preocupa, usa una cuenta de Google secundaria.

## Requisitos

- Un navegador basado en Chromium (Chrome, Brave, Edge) en el ordenador. Safari y Firefox también sirven (ver [otros navegadores](#otros-navegadores)).
- `adb` (incluido en el Android SDK: `~/Library/Android/sdk/platform-tools/adb`) y el móvil con la depuración USB o inalámbrica activada.

## 1. Copiar las cookies en el ordenador

Google **renueva las cookies de sesión** (`__Secure-1PSIDTS`, `__Secure-3PSIDTS`, `SIDCC`…) mientras haya una pestaña de YouTube abierta. Se nota en DevTools por las peticiones a `RotateCookiesPage`. Si copias las cookies con YouTube abierto, quedan caducadas enseguida: NoTube dirá *Cookie injected*, pero YouTube no te reconocerá. Por eso se copian desde la pestaña de `robots.txt`, que no las renueva, y la ventana se cierra justo después.

1. Cierra todas las ventanas privadas o de incógnito.
2. Abre una **ventana privada nueva** (`Cmd + Shift + N`) e **inicia sesión en youtube.com**.
3. En esa misma ventana, abre **otra pestaña** y entra en **`https://www.youtube.com/robots.txt`**.
4. **Cierra la pestaña de YouTube.** Debe quedar abierta solo la de `robots.txt`.
5. Abre DevTools (`Cmd + Option + I`), ve a la pestaña **Network** y recarga (`Cmd + R`).
6. Haz clic en la petición **`robots.txt`**, baja a **Request headers**, haz clic derecho en **`cookie`** y elige **Copy value**.
   - Si *Status Code* dice **«from service worker»** y aparece *«Provisional headers are shown»*, no se ven las cookies. Ve a **Application → Service workers**, marca **«Bypass for network»** y recarga.
7. **Cierra la ventana privada inmediatamente**, sin cerrar sesión y sin volver a abrir YouTube en ella. Cerrar sesión invalidaría las cookies.
8. Guarda el valor copiado en un archivo:

   ```shell
   pbpaste > /tmp/cuki.txt
   ```

### Comprobar que están todas

Este comando muestra **solo los nombres** de las cookies, sin sus valores:

```shell
tr ';' '\n' < /tmp/cuki.txt | cut -d= -f1 | sed 's/^ *//' | sort
```

Deben aparecer al menos estas: `APISID`, `HSID`, `LOGIN_INFO`, `SAPISID`, `SID`, `SSID`, `__Secure-1PSID` y `__Secure-3PSID`. Lo normal es que salgan también `SIDCC`, `__Secure-1PSIDTS`, `__Secure-3PSIDTS`, `VISITOR_INFO1_LIVE`, `YSC`, `PREF`… El orden da igual.

## 2. Pasar el archivo al móvil

```shell
ADB=~/Library/Android/sdk/platform-tools/adb

# Ver los dispositivos conectados
$ADB devices -l

# Con un solo dispositivo
$ADB push /tmp/cuki.txt /sdcard/Download/cuki.txt

# Con varios dispositivos: indica el número de serie (primera columna de "adb devices")
$ADB -s 192.168.1.21:5555 push /tmp/cuki.txt /sdcard/Download/cuki.txt
```

Atajos cuando hay varios dispositivos: `adb -d` usa el único conectado por USB y `adb -e` el único emulador. También puedes fijar uno para toda la sesión de la terminal con `export ANDROID_SERIAL=<número de serie>`.

## 3. Inyectar las cookies en NoTube

1. Abre NoTube y ve a **Configuración → Herramientas**.
2. Pulsa **«Borrar datos de la vista web»** y confirma.
   - Es necesario porque NoTube escribe las cookies con JavaScript (`document.cookie`), y JavaScript **no puede sobrescribir** las que Google marcó como `HttpOnly` en intentos anteriores. Si no las borras, las nuevas se ignoran sin dar ningún error.
3. Pulsa **«Inyectar cookie si no pudiste iniciar sesión desde la vista web»**.
4. Pulsa **«Importar»** y elige `cuki.txt` en Descargas. También puedes pegar el texto directamente.
5. Pulsa **«Guardar»**. Aparecerá el aviso *Cookie injected* y la página se recargará.
6. Comprueba que en la pestaña **«Tú»** aparece tu **foto de perfil**. YouTube Music comparte el dominio, así que también tendrá la sesión iniciada.

## 4. Borrar los archivos

```shell
$ADB shell rm /sdcard/Download/cuki.txt      # añade -s <serie> si hay varios dispositivos
rm /tmp/cuki.txt
```

Copia cualquier otra cosa para que el valor no se quede en el portapapeles del Mac.

## Mientras uses la sesión en NoTube

- **No abras YouTube con esa cuenta en el navegador del ordenador.** Google renovaría allí las cookies y lo más probable es que NoTube pierda la sesión.
- Si pierdes la sesión pasados unos días, repite todo el proceso.
- Para cerrar esa sesión desde fuera, por ejemplo si crees que el archivo se ha filtrado, ve a **myaccount.google.com → Seguridad → Tus dispositivos**. Aparece como el navegador del ordenador.

## Problemas y soluciones

| Síntoma | Causa | Solución |
|---|---|---|
| En DevTools no aparece la línea `cookie` y se ve *«Provisional headers are shown»* | La petición la respondió el service worker de YouTube | **Application → Service workers → «Bypass for network»** y recarga |
| El valor solo contiene cookies `__Secure-3P…` | Se copió de una petición de terceros (otro dominio) | Copia el encabezado de una petición a `www.youtube.com`, como `robots.txt` |
| `adb: error: failed to read all of 'cuki.txt': Operation not permitted` | macOS no deja a la terminal leer el Escritorio, Documentos o Descargas | Guarda el archivo en `/tmp`, o da permiso a la terminal en **Ajustes del Sistema → Privacidad y seguridad → Archivos y carpetas** (o **Acceso total al disco**) y reinicia la terminal |
| `adb: error: more than one device/emulator` | Hay varios dispositivos conectados | Usa `adb -s <serie>`, `adb -d`, `adb -e` o `ANDROID_SERIAL` |
| Aparece *«Invalid cookie»* | El texto está vacío o no tiene un formato válido | Vuelve a copiar el valor y comprueba los nombres |
| Aparece *Cookie injected* pero «Tú» no muestra tu foto | Google renovó las cookies (YouTube siguió abierto al copiarlas) o quedaron cookies antiguas en la app | Repite el proceso desde una ventana privada nueva, con `robots.txt`, y **borra los datos de la vista web** antes de inyectar |
| Funciona y días después se pierde la sesión | Google renovó o invalidó la sesión | Repite el proceso |

## Otros navegadores

- **Safari:** activa *Ajustes → Avanzado → «Mostrar funciones para desarrolladores web»*. Después usa *Desarrollo → Mostrar inspector web → Red* (*Network*); los pasos son los mismos.
- **Firefox:** `Cmd + Option + E` abre la pestaña *Red*. Selecciona `robots.txt` y en *Encabezados de la petición* copia el valor de `Cookie`.
- **Brave:** si faltan cookies, desactiva los *Shields* (el icono del león) para youtube.com.

## Alternativa con extensión

Si prefieres no usar DevTools, la extensión **«Get cookies.txt LOCALLY»** para Chrome exporta un archivo `cookies.txt` en formato Netscape. Fíjate en que acabe en **LOCALLY**: la antigua «Get cookies.txt» se retiró en 2023 porque robaba cookies. Sigue los mismos pasos de esta guía (ventana privada y `robots.txt`) y usa el botón **Export**, que exporta solo el sitio actual.

## Cómo lo hace NoTube internamente

Lo implementa `components/modal/CookieModal.tsx`:

- **Formatos aceptados:** archivo `cookies.txt` de Netscape (líneas separadas por tabuladores; usa las columnas de nombre y valor) o texto `nombre=valor; nombre2=valor2` (el valor del encabezado `Cookie`).
- **Cómo las escribe:** en Android las añade con `document.cookie` sobre el dominio `.youtube.com`, con `max-age` de un año. Las que empiezan por `__Secure-` llevan el atributo `secure`, y las `__Host-` se escriben sin dominio, como exige su prefijo.
- **Sin comprobación:** el aviso *Cookie injected* solo confirma que el script se ejecutó, no que YouTube aceptara la sesión. La comprobación real es ver tu foto de perfil en «Tú».
