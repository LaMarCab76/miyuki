# Escritorio Miyuki

Miyuki usa Tauri 2, Rust, SQLite y el editor CodeMirror del laboratorio. Abre directamente el libro **Objetos: recuperatorio**, armado a partir de parciales reales. Incluye además el libro **Final de Paradigmas**, armado a partir de los finales 2024 y 2025. Los dos tienen preguntas de verdadero o falso justificado y ejercicios de Wollok corregidos con pruebas. Desde la portada o desde **Catálogo → Organización** podés cambiar de libro o pasar a la guía inicial de Haskell. También podés abrir el libro PDEP completo desde **Catálogo → Abrir catálogo SQLite…**. La distribución proporciona [la base PDEP](../dists/pdep/README.md) por separado.

El contenido de los dos libros está en [`content/`](content/README.md), un archivo YAML por guía.

La interfaz utiliza la hoja distribuida con `mumuki-styles` 3.1.0, la misma versión que el laboratorio Rails. El CSS y las fuentes están incluidos en el paquete.

## Usar o compilar

Abrí el paquete correspondiente a tu sistema. Para compilar desde las fuentes, instalá Rust estable y las [dependencias de Tauri del sistema operativo](https://v2.tauri.app/start/prerequisites/). Desde la raíz del repositorio:

```sh
cargo run --locked --manifest-path desktop/Cargo.toml
```

Para generar un instalador, entrá en `desktop` y ejecutá uno de estos comandos con Node 22 y npm:

| Sistema | Comando en su máquina de compilación |
| --- | --- |
| macOS | `npx --yes @tauri-apps/cli@2.12.6 build --bundles app -- --locked` |
| Windows | `npx --yes @tauri-apps/cli@2.12.6 build --bundles nsis -- --locked` |
| Linux Debian/Ubuntu | `npx --yes @tauri-apps/cli@2.12.6 build --bundles deb -- --locked` |

Los paquetes aparecen en `desktop/target/release/bundle`. El flujo de GitHub Actions «Escritorio Rust» también prepara artefactos de prueba de las tres plataformas. La distribución Electron continúa disponible para quienes usen el despliegue anterior.

## Trabajar con el laboratorio

Elegí el libro, la guía y el ejercicio. Miyuki guarda el borrador mientras escribís y conserva por separado la última solución enviada. Cuando ya empezaste un libro, Miyuki se abre directamente en el primer ejercicio que te falta resolver, a partir del último que visitaste. **¡Seguí aprendiendo!** y **Siguiente ejercicio** también saltean los ejercicios resueltos. Los resueltos quedan marcados en las listas, en la barra de progreso y en su propio título, y se pueden abrir desde ahí cuando quieras repasarlos. El catálogo se abre en modo de solo lectura. El progreso se identifica por ruta de catálogo y organización. Conservá esa ruta al actualizar tu base. Desde **Catálogo** podés cambiar de organización. La interfaz de escritorio está en español.

Podés navegar, editar, confirmar lecturas y resolver preguntas de elección con regla de igualdad sin iniciar Docker; en esas preguntas no aparece el evaluador local. Una respuesta incorrecta muestra por qué la opción elegida no se sostiene, cuál es la correcta y su justificación. Si elegís una opción y pasás al siguiente ejercicio sin enviarla, Miyuki la corrige primero. La barra de progreso y la lista de la guía marcan en rojo las respuestas incorrectas.

Para evaluar código, instalá Docker con el complemento Compose. El primer envío ofrece **Iniciar evaluador** cuando falta el servicio. Si Docker Desktop está cerrado, Miyuki lo abre (en macOS y Windows) y espera a que su motor responda. Después de la preparación, volvé a enviar la solución. La descarga inicial necesita Internet.

| Lenguaje | Evaluación |
| --- | --- |
| Haskell, Prolog, Bash, HTML | Imágenes del mantenedor de Miyuki y sus workers en un daemon Docker anidado dedicado. Se arrancan por lenguaje. |
| Texto | Las opciones con regla de igualdad simple se corrigen en Rust. Las demás consignas usan el runner de texto. |
| Wollok | Intérprete Wollok-TS 4.3.0 en un contenedor efímero, con red desactivada, sin carpetas del host y con límites de CPU, memoria y tiempo. La primera preparación construye la imagen a partir de los archivos incluidos en el instalador. |

El daemon anidado requiere que Docker admita contenedores privilegiados. Sus workers comparten únicamente volúmenes del proyecto. Los servicios HTTP se publican en loopback en los puertos 3030 a 3034. La subred de Compose se puede cambiar con `MIYUKI_RUNNER_SUBNET` si coincide con una red existente. Desde el repositorio podés detener los servicios del escritorio conservando las imágenes y los volúmenes:

```sh
docker compose -p miyuki-desktop -f desktop/runners.yml stop
```

El escritorio cubre los tipos de ejercicios y editores presentes en PDEP. Los catálogos con extensiones JavaScript propias, editores `custom` o `free_form`, o evaluación docente, requieren el laboratorio web.

## Recuperar el progreso de Electron

1. En la versión Electron de este checkout, abrí el laboratorio con el perfil habitual y elegí **Ayuda → Exportar progreso para el escritorio Rust…**. Para un instalador anterior, ejecutá Electron desde `packager` con el mismo perfil para acceder al menú nuevo.
2. En el escritorio Rust, abrí el mismo catálogo, seleccioná la organización y elegí **Catálogo → Importar progreso de Electron…**.
3. Revisá los conteos. La importación recupera entradas incógnitas, omite registros inválidos y preserva las respuestas locales existentes. Se puede repetir. Antes de cada importación genera una copia SQLite y muestra su ubicación.

Los datos del nuevo escritorio viven en el directorio de datos de la aplicación `org.mumuki.miyuki.desktop`, en `progress.sqlite3`. Para restaurar una copia, cerrá Miyuki, conservá una copia del archivo actual y reemplazalo por el respaldo elegido. La base del curso y el perfil de Electron se conservan por separado.

## Verificación

`cargo test --locked --manifest-path desktop/Cargo.toml` cubre los libros incluidos, persistencia, aislamiento por organización, importación y estados de evaluación. Con el catálogo PDEP en `MIYUKI_TEST_CATALOG`, los runners listos y la imagen local de Wollok construida, `cargo test --locked --manifest-path desktop/Cargo.toml --lib -- --include-ignored` agrega las pruebas de integración. Con los evaluadores listos, `cargo test --locked --manifest-path desktop/Cargo.toml --lib live_builtin_solutions -- --include-ignored` (con Haskell, Prolog y Wollok listos; `MIYUKI_LIVE=wollok` elige lenguajes) comprueba que cada solución modelo de los libros incluidos pase y que cada código inicial falle.

Desde la raíz del repositorio, ejecutá cada flujo nativo por separado. Cada uno abre una WebView con un perfil de prueba aislado. El flujo predeterminado usa el evaluador real de Haskell. También podés elegirlo con `MIYUKI_UI_FLOW=haskell`. Si indicás una base con `MIYUKI_TEST_CATALOG`, se prueba un ejercicio de elección de ese catálogo.

```sh
cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_UI_FLOW=objetos cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_UI_FLOW=final cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_TEST_CATALOG="$PWD/dists/pdep/development.sqlite3" cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
```

Con Node 22 o posterior, ejecutá `node desktop/tests/preview/check.mjs` para verificar la vista previa sin Docker. Comprueba la CSP, la lista de scripts, los errores de página, la navegación por teclado y el desborde horizontal en ambos temas a 420×460 y 1120×760. También prueba los anchos equivalentes a un zoom del 125 al 200 % en la ventana grande.

El verificador busca `chrome-headless-shell` en `~/Library/Caches/ms-playwright`. Si falta, informa `SKIP`. Podés indicar el ejecutable con `CHROME`. El perfil se crea en el directorio temporal del sistema. Para guardar capturas ahí también, usá `MIYUKI_PREVIEW_SHOTS=1 node desktop/tests/preview/check.mjs`.
