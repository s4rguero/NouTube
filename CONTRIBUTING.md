# Compilación de NoTube

Guía para compilar la APK de Android de NoTube a partir de este repositorio. Para saber qué es NoTube y en qué se diferencia de NouTube, consulta el [README](README.md).

## Requisitos

- **macOS** (el generador de iconos usa CoreGraphics; la compilación Android también funciona en Linux)
- **Node.js** 24
- **pnpm** 11
- **JDK 21**
- **Android SDK** con `build-tools` y la variable `ANDROID_HOME` apuntando a él
- **bun**, solo para generar el script que se inyecta en YouTube (ver paso 2)

```shell
export ANDROID_HOME=~/Library/Android/sdk
```

## pnpm en lugar de bun

El proyecto original usa bun. Para usar pnpm, el archivo `pnpm-workspace.yaml` reproduce lo que bun hace con `package.json` (`workspaces`) y `bunfig.toml`:

```yaml
packages:
  - desktop
  - extension
nodeLinker: hoisted
```

- `nodeLinker: hoisted` deja `node_modules` plano, como lo necesitan React Native y Expo. En pnpm 11 esta opción ya **no** se lee del `.npmrc`.
- `packages` instala también las dependencias de `desktop/` y `extension/`. El código compartido de la app las importa aunque en Android no se usen (por ejemplo `@radix-ui/colors`).

## Pasos

### 1. Instalar dependencias

```shell
pnpm install
```

### 2. Generar el script inyectado

La app inyecta `assets/scripts/main.bjs` en las páginas de YouTube. Este archivo está en `.gitignore`, así que hay que generarlo a partir de `content/`:

```shell
pnpm bundle   # ejecuta: bun build --target browser content/main.ts --outfile assets/scripts/main.bjs
```

Este paso necesita `bun` instalado. Si `content/` no ha cambiado respecto a una versión oficial de NouTube, el archivo es idéntico al `res/raw/assets_scripts_main.bjs` de la APK oficial de esa versión.

### 3. Generar el proyecto nativo

`android/` se genera a partir de `app.config.ts` (nombre, ID del paquete, iconos, plugins):

```shell
CI=1 pnpm exec expo prebuild -p android --clean --no-install
```

Hay que repetirlo cada vez que cambies `app.config.ts`, los iconos o los plugins.

### 4. Compilar la variante foss

```shell
cd android
NODE_ENV=production ./gradlew assembleFossRelease -PreactNativeArchitectures=arm64-v8a
cd ..
```

- `foss` excluye ML Kit. Firebase queda en forma mínima porque lo arrastra `expo-notifications`, pero **no puede activarse**: el proyecto no incluye `google-services.json` ni ninguna configuración de Firebase.
- `-PreactNativeArchitectures=arm64-v8a` compila solo para arm64, lo que sirve para cualquier móvil moderno y reduce mucho el tiempo. Gradle genera igualmente una APK por arquitectura, pero solo la de arm64 sirve.
- La primera compilación tarda unos 30 minutos.

El resultado, sin firmar, queda en `android/app/build/outputs/apk/foss/release/app-foss-arm64-v8a-release-unsigned.apk`.

### 5. Firmar la APK

El plugin `plugins/withAndroidPlugin.ts` quita la firma de las compilaciones release, así que hay que firmarla a mano. Para uso personal basta con la keystore de depuración local de Android:

```shell
BT=$ANDROID_HOME/build-tools/36.1.0
mkdir -p dist
$BT/zipalign -f -p 4 android/app/build/outputs/apk/foss/release/app-foss-arm64-v8a-release-unsigned.apk dist/aligned.apk
$BT/apksigner sign --ks ~/.android/debug.keystore --ks-pass pass:android \
    --ks-key-alias androiddebugkey --key-pass pass:android \
    --out dist/NoTube-<versión>-foss-arm64.apk dist/aligned.apk
rm dist/aligned.apk dist/*.idsig
$BT/apksigner verify --print-certs dist/NoTube-<versión>-foss-arm64.apk
```

Las actualizaciones deben firmarse **con la misma keystore**. Si cambia (otro ordenador, keystore borrada), hay que desinstalar NoTube antes de instalar la nueva versión, y se pierden los datos de la app.

### 6. Instalar

Copia la APK al móvil y ábrela, o instálala con `adb`:

```shell
adb install -r dist/NoTube-<versión>-foss-arm64.apk
```

## Desarrollo

Para probar cambios con recarga en caliente:

```shell
pnpm exec expo run:android --variant fossDebug
```

## Problemas conocidos

| Error | Causa y solución |
|---|---|
| `Cannot find module '@expo/config-plugins'` en `createReleaseExpoConfig` | `node_modules` no está plano. Comprueba que `pnpm config get node-linker` devuelve `hoisted` y reinstala (`rm -rf node_modules && pnpm install`). |
| `Unable to resolve module @radix-ui/colors` (u otro paquete de `desktop/` o `extension/`) | Faltan las dependencias de esos sub-proyectos. Comprueba la sección `packages` de `pnpm-workspace.yaml` y reinstala. |
| `Failed to resolve the Android SDK path` | Falta `ANDROID_HOME`. |
| El launcher sigue mostrando el icono antiguo | Desinstala la app y vuelve a instalarla; algunos launchers guardan el icono en caché. |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` al instalar | La APK está firmada con otra clave que la instalada. Desinstala NoTube primero. |

Para comprobar rápido que el JavaScript empaqueta sin errores, sin lanzar Gradle:

```shell
NODE_ENV=production pnpm exec expo export:embed --platform android --dev false \
    --entry-file index.js --bundle-output /tmp/index.android.bundle --assets-dest /tmp/notube-assets
```
