# Escritorio Miyuki

Miyuki usa Tauri 2, Rust, SQLite y CodeMirror 5, con una interfaz propia en temas claro y oscuro (no carga `mumuki-styles` ni Font Awesome). Abre en **Mi biblioteca**, con el último libro empezado e incompleto primero para retomar de inmediato.

Incluye dos libros listos para usar:

- **Final de Paradigmas** (por defecto): 26 temas divididos en **Funcional** (Haskell), **Lógico** (Prolog), **Objetos** (Wollok) y **Entre paradigmas**. Cada tema tiene una lectura de teoría con código resaltado y tres ejercicios por dificultad (**Fácil**, **Parcial** con pruebas y **Final**, tomado de finales reales con fecha). Incluye además **Simulacro de final**, con cinco finales reales cronometrados de 2:30 h.
- **Objetos: recuperatorio**: guías armadas a partir de parciales reales de Wollok, con preguntas de opción justificada y ejercicios de código.

Desde **Mi biblioteca** (**Abrir catálogo SQLite…**) o desde **Configuración → Catálogo** podés abrir un catálogo externo, como [la base PDEP](../dists/pdep/README.md), y elegir organización (incluida la guía inicial de Haskell, fuera de la biblioteca). El último catálogo externo queda recordado en la biblioteca.

El contenido de los libros y simulacros está en [`content/`](content/README.md), un archivo YAML por guía o simulacro.

## Usar o compilar

Abrí el paquete correspondiente a tu sistema. Para compilar y ejecutar en desarrollo, instalá Rust estable y las [dependencias de Tauri del sistema operativo](https://v2.tauri.app/start/prerequisites/). Desde la raíz del repositorio:

```sh
cargo run --locked --manifest-path desktop/Cargo.toml
```

Las compilaciones de desarrollo (`cargo run`) guardan su estado en `progress-dev.sqlite3`, separado del `progress.sqlite3` que usa la app instalada.

Para generar un instalador, entrá en `desktop` y ejecutá uno de estos comandos con Node 22 y npm:

| Sistema | Comando en su máquina de compilación |
| --- | --- |
| macOS | `npx --yes @tauri-apps/cli@2.12.6 build --bundles app -- --locked` |
| Windows | `npx --yes @tauri-apps/cli@2.12.6 build --bundles nsis -- --locked` |
| Linux Debian/Ubuntu | `npx --yes @tauri-apps/cli@2.12.6 build --bundles deb -- --locked` |

Los paquetes aparecen en `desktop/target/release/bundle`. En macOS, `tauri.conf.json` usa firma ad-hoc (`-`) por defecto; para firmar con un certificado de distribución, definí `APPLE_SIGNING_IDENTITY` al compilar y notarizá el `.app` con `xcrun notarytool` y `xcrun stapler`. El flujo de GitHub Actions «Escritorio Rust» también prepara artefactos de prueba de las tres plataformas. La distribución Electron continúa disponible para quienes usen el despliegue anterior.

## Trabajar con el laboratorio

Desde **Mi biblioteca** podés retomar tu libro en curso con **Continuar** o explorar el índice por paradigma, tema y guía. Miyuki guarda el borrador mientras escribís y conserva por separado la última solución enviada. **Continuar** y **Siguiente** avanzan al próximo paso pendiente y saltean los ya resueltos (que siguen accesibles desde la barra de pasos y las listas). Al terminar el último tema de un paradigma, Miyuki muestra su pantalla de cierre con el progreso alcanzado en lugar de saltar de paradigma sin avisar. El catálogo se abre en modo de solo lectura y el progreso se identifica por ruta de catálogo y organización (conservá esa ruta al actualizar una base externa). La interfaz está en español y admite tema claro, oscuro o del sistema desde **Configuración**.

Podés navegar, leer teoría (**Ya lo leí**) y resolver preguntas de opción única o selección múltiple sin iniciar Docker; en esas consignas no aparece el evaluador local. Una respuesta incorrecta explica por qué las opciones equivocadas no se sostienen, qué faltó marcar (en multiselección) y cuál es la respuesta correcta con su justificación. Si marcás una opción y pasás al siguiente ejercicio sin enviarla, Miyuki la corrige primero.

### Simulacro de final

Dentro de **Final de Paradigmas**, el bloque **Simulacro de final** ofrece cinco finales reales completos (Funcional, Lógico y Objetos en el orden original de cada mesa):

- Cuenta regresiva de **2:30 h** contra un vencimiento guardado: cerrar la app no pausa el reloj y al llegar a `0:00` se entrega solo.
- Las respuestas se guardan automáticamente; no hay corrección ni pistas durante el examen, pero las consignas de código tienen **Verificar que compila** (sin mostrar resultados de pruebas).
- Al entregar, las opciones se corrigen al instante en Rust y el código corre después consigna por consigna en los evaluadores locales, con crédito parcial proporcional a las pruebas que pasan. Si un evaluador falla o se desconecta, esas consignas quedan pendientes para reintentar (nunca valen 0).
- Para aprobar hace falta alcanzar al menos el **60 % del total** y **la mitad de los puntos en cada paradigma**. Las consignas abiertas o de reflexión se completan con rúbricas de autoevaluación en la revisión, donde también se ven la solución modelo y el detalle por prueba.
- El historial guarda una copia del simulacro tal como estaba al empezarlo. Abandonar un intento en curso lo borra sin dejar historial.

### Evaluadores locales (Docker)

Para evaluar código, instalá Docker con el complemento Compose. En cada ejercicio de código (y en la preparación del simulacro) se muestra el estado del evaluador y podés prepararlo en segundo plano sin trabar la navegación. Si Docker Desktop está cerrado, Miyuki lo abre (en macOS y Windows) y espera a que su motor responda. La descarga o construcción inicial necesita Internet.

| Lenguaje | Evaluación |
| --- | --- |
| Haskell, Prolog, Bash, HTML | Imágenes del mantenedor de Miyuki y sus workers en un daemon Docker anidado dedicado. Se arrancan por lenguaje. |
| Texto | Las opciones simples y de selección múltiple con regla de igualdad se corrigen en Rust sin Docker. Las demás consignas usan el runner de texto. |
| Wollok | Intérprete Wollok-TS 4.3.0 (`miyuki-wollok-local:4.3.0-2`) en un contenedor efímero, con red desactivada, sin carpetas del host y con límites de CPU, memoria y tiempo. La primera preparación construye la imagen a partir de los archivos incluidos en el instalador. |

El daemon anidado requiere que Docker admita contenedores privilegiados. Sus workers comparten únicamente volúmenes del proyecto. Los servicios HTTP se publican en loopback en los puertos 3030 a 3034. La subred de Compose se puede cambiar con `MIYUKI_RUNNER_SUBNET` si coincide con una red existente. Desde el repositorio podés detener los servicios del escritorio conservando las imágenes y los volúmenes:

```sh
docker compose -p miyuki-desktop -f desktop/runners.yml stop
```

El escritorio cubre los tipos de ejercicios y editores presentes en PDEP. Los catálogos con extensiones JavaScript propias, editores `custom` o `free_form`, o evaluación docente, requieren el laboratorio web.

## Datos locales, migración y progreso de Electron

Los datos del escritorio viven en el directorio de datos de la aplicación `org.mumuki.miyuki.desktop`, en `progress.sqlite3` (o `progress-dev.sqlite3` en compilaciones de desarrollo). Al abrir una versión nueva tras el retiro del banco anterior del libro Final (guías 41 y 42), Miyuki copia automáticamente tu progreso a los temas nuevos una sola vez, conservando las filas viejas y creando antes una copia de seguridad en `respaldos/`.

Para importar progreso desde la versión Electron:

1. En la versión Electron de este checkout, abrí el laboratorio con el perfil habitual y elegí **Ayuda → Exportar progreso para el escritorio Rust…**. Para un instalador anterior, ejecutá Electron desde `packager` con el mismo perfil para acceder al menú nuevo.
2. En el escritorio Rust, abrí el mismo catálogo SQLite, elegí la organización y abrí **Configuración → Catálogo → Importar progreso de Electron…**.
3. Revisá los conteos. La importación recupera entradas incógnitas, omite registros inválidos y preserva las respuestas locales existentes. Se puede repetir. Antes de cada importación genera una copia `antes-de-importar-*.sqlite3` y muestra su ubicación.

Para restaurar una copia, cerrá Miyuki, conservá una copia del archivo actual y reemplazalo por el respaldo elegido. La base del curso y el perfil de Electron se conservan por separado.

## Verificación

`cargo test --locked --manifest-path desktop/Cargo.toml` cubre los libros incluidos, los simulacros, validaciones de contenido, puntaje, biblioteca, persistencia, migración, aislamiento por organización, importación y estados de evaluación.

Con los evaluadores locales listos (`haskell`, `prolog` y `wollok`), podés correr las pruebas en vivo contra Docker:

```sh
cargo test --locked --manifest-path desktop/Cargo.toml --lib live_builtin_solutions -- --include-ignored
cargo test --locked --manifest-path desktop/Cargo.toml --lib live_exam_solutions -- --include-ignored
cargo test --locked --manifest-path desktop/Cargo.toml --lib live_compile_check -- --include-ignored
cargo test --locked --manifest-path desktop/Cargo.toml --lib live_grading_edge_cases -- --include-ignored
cargo test --locked --manifest-path desktop/Cargo.toml --lib live_runner_status -- --include-ignored
```

En `live_builtin_solutions`, `MIYUKI_LIVE=wollok` (o una lista separada por comas) elige lenguajes. Con el catálogo PDEP en `MIYUKI_TEST_CATALOG` y todos los runners levantados (incluidos `bash` y `text`), `cargo test --locked --manifest-path desktop/Cargo.toml --lib -- --include-ignored` corre la suite completa de integración.

Desde la raíz del repositorio, ejecutá cada flujo nativo por separado. Cada uno abre una WebView con un perfil de prueba aislado:

```sh
cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_UI_FLOW=objetos cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_UI_FLOW=final cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_UI_FLOW=simulacro MIYUKI_UI_FIXTURE_ONLY=1 cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
MIYUKI_TEST_CATALOG="$PWD/dists/pdep/development.sqlite3" cargo test --locked --manifest-path desktop/Cargo.toml --features ui-test --test desktop_flow
```

El flujo predeterminado (`MIYUKI_UI_FLOW=haskell`) usa el evaluador real de Haskell; el de `simulacro` usa un simulacro de prueba de 1 minuto (`tests/simulacro-prueba.yml`, solo compilado con `--features ui-test`) y los tres evaluadores locales.

Con Node 22 o posterior, ejecutá `node desktop/tests/preview/check.mjs` para verificar la vista previa sin Docker. Comprueba la CSP, la lista de scripts y hojas de estilo, los errores de página, la navegación por teclado y el desborde horizontal en todas las pantallas y en ambos temas a 420×460, 1120×760 y anchos equivalentes a zoom del 125 al 200 %.

El verificador busca `chrome-headless-shell` en `~/Library/Caches/ms-playwright`. Si falta, informa `SKIP`. Podés indicar el ejecutable con `CHROME`. Para guardar capturas en el directorio temporal, usá `MIYUKI_PREVIEW_SHOTS=1 node desktop/tests/preview/check.mjs`. Si cambia la forma de los datos de prueba, regenerá `desktop/tests/preview/data.js` con:

```sh
MIYUKI_WRITE_PREVIEW=1 cargo test --locked --manifest-path desktop/Cargo.toml --lib preview_fixtures -- --ignored
```
