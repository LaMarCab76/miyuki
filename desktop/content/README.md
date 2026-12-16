# Libros incluidos

Cada carpeta con un `libro.yml` es un libro con su propia organización. El escritorio incorpora al
compilar todos los `.yml` de cada carpeta (lo genera `build.rs`): no hace falta registrarlos en el
código. Los libros se ordenan por nombre de carpeta y las guías de un libro, por nombre de archivo.

| Carpeta | Libro | Organización |
| --- | --- | --- |
| [`final/`](final/) | Final de Paradigmas (se abre por defecto) | 3 |
| [`recuperatorio/`](recuperatorio/) | Objetos: recuperatorio | 2 |

## `libro.yml`

```yaml
id: 3                                   # libro y organización; el progreso usa el scope starter:{id}
organization: "Final · todos los paradigmas"
name: "Final de Paradigmas"
description: |
  Markdown.
chapters:                               # el capítulo n es la posición en esta lista, desde 1
  - name: Funcional
    paradigm: funcional                 # opcional: funcional | logico | objetos | entre
    description: |
      Markdown.
```

## Guías

```yaml
id: 57          # único entre todos los libros, de 2 a 999; el progreso usa id * 100 + número
chapter: 1
paradigm: funcional         # opcional. Con paradigm, la guía es un tema: teoría + Fácil + Parcial + Final
name: "Sistema de tipos, typeclasses e inferencia"
description: |
  Resumen del tema (Markdown), una o dos oraciones.
modules: "Módulo 7"         # opcional: de qué módulos de la cátedra sale
frequency: "9/13 finales"   # opcional: cuánto aparece en los finales recientes («Alta», «Baja», «9/13 finales»)
frequency_note: ""          # opcional: aclaración de la frecuencia
theory: |
  Opcional (obligatoria en los temas). La lectura del tema en Markdown: se agrega como ejercicio 1
  («Teoría», tipo Reading) y los ejercicios de abajo se numeran desde 2. Los bloques ```haskell,
  ```prolog y ```wollok se muestran resaltados.
context: |
  Opcional. Código (Markdown) que necesitan todos los ejercicios de la guía. Se muestra dentro
  de cada ejercicio, bajo «Código del enunciado», y también en la portada de la guía.
exercises:
  - name: Una pregunta de opción
    level: facil              # facil | parcial | final; en un tema, exactamente uno de cada uno y en ese orden
    source: "Final 24/02/2024 · A1c"   # obligatorio en todo Final y en lo que salga de un final
    legacy: [4105]            # ids de ejercicios retirados cuyo progreso se copia acá (ver abajo)
    description: |
      Markdown, con bloques ```haskell, ```prolog o ```wollok si hace falta.
    context: &peajes |
      Opcional. Reemplaza el context de la guía para este ejercicio. Con un ancla YAML
      (&nombre) otros ejercicios del mismo archivo lo reutilizan escribiendo `context: *peajes`.
      Los anclas no cruzan archivos: entre guías, el texto se copia.
    choices:
      - "Opción correcta con su justificación"
      - option: "Otra opción"
        why: |
          Qué razonamiento lleva a elegirla y por qué no se sostiene. Se muestra al elegirla.
    answer: "Opción correcta con su justificación"
    hint: Opcional.
    explanation: |
      Por qué la correcta es correcta. Se muestra al acertar y también, junto con la respuesta
      correcta, después de una respuesta incorrecta.
  - name: Una multiselección
    level: final
    source: "Final 24/02/2024 · B1"
    description: Marcá todas las afirmaciones correctas.
    choices:
      - option: "Es inversible para el primer argumento"
        why: Por qué hay que marcarla (se muestra si se omite).
      - option: "Es inversible para el tercer argumento"
        why: Por qué no se sostiene (se muestra si se marca).
    answers: ["Es inversible para el primer argumento"]   # todo o nada; una o más opciones
  - name: Un ejercicio de código
    level: parcial
    language: haskell         # haskell | prolog | wollok. Por defecto, el del paradigma de la guía
                              # (funcional → haskell, logico → prolog, objetos → wollok); obligatorio en «entre».
    description: Consigna e interfaz que usan las pruebas.
    extra: |
      Código dado. Se muestra siempre junto a la consigna («Código ya cargado») y se antepone a la solución.
    initial: |
      Código con el que empieza el editor. Tiene que fallar las pruebas.
    test: |
      describe "..." $ do
        it "..." $ f 1 `shouldBe` 2
    solution: |
      Solución modelo. Tiene que pasar las pruebas. Se muestra cuando el ejercicio pasa.
    expectations:             # opcional, solo en código: inspecciones de Mulang que cuentan para aprobar
      - { binding: f, inspection: UsesComposition }
    explanation: Discusión de diseño.
```

Pruebas según el lenguaje:

- **Haskell** (Hspec): `describe "..." $ do` con `it "..." $ ... \`shouldBe\` ...`. Sin `import` ni `main`.
- **Prolog** (plunit): una cláusula `test(nombre) :- ...` por prueba; también `test(nombre, fail)`,
  `test(nombre, nondet)`, `test(nombre, set(X == [a, b]))` y `test(nombre, all(X == [...]))`.
  Ojo: un error de sintaxis en la solución no hace fallar las pruebas en el evaluador de Prolog; el
  escritorio lo marca como error igual.
- **Wollok**: `describe "..." { test "..." { assert.equals(esperado, obtenido) } }`.

Las inspecciones automáticas del evaluador (por ejemplo, identificadores muy cortos) no cuentan en los
libros incluidos: solo cuentan las `expectations` declaradas, así que no hace falta `Except:`.

## Reglas que se validan al cargar

- La estructura de un tema (guía con `paradigm`): `theory` más tres ejercicios, `facil`, `parcial` y
  `final`, en ese orden. Su `paradigm` es el de su capítulo, y en un capítulo con paradigma toda guía
  es un tema.
- Todo ejercicio `final` tiene `source`, salvo en los temas 64, 74 y 78, cuyo Final es «estilo final»
  (sin fecha, dicho en el enunciado).
- Las opciones de un ejercicio no se repiten; `answer` (opción simple) o `answers` (multiselección)
  están entre ellas. Las opciones no llevan `language`, `test`, `solution` ni `expectations`.
- El código tiene `test` y `solution`, y las pruebas tienen el formato de su lenguaje. Las
  `expectations` no usan `Except:`.
- Ningún ejercicio de práctica cita las fechas reservadas para los simulacros (16/12/2023, 17/02/2024,
  14/12/2019, 10/02/2018 y 23/02/2019) ni usa la consigna `podrianAyudar` (22/02/2025 C).
- `legacy`: solo en `final/`, solo con los 23 ejercicios retirados del banco anterior (4101 a 4111 y
  4201 a 4212), y cada uno exactamente en un ejercicio: las guías 41 y 42 ya no están en el libro, así
  que todos tienen destino.
- Solo se leen archivos `.yml` (un `.yaml` es un error); se ignoran los ocultos, como `.DS_Store`.

## Progreso y migración

No cambies el orden de los ejercicios de una guía ya usada: el progreso guardado se asocia a su
posición. En una multiselección, la respuesta guardada son las posiciones de las opciones marcadas:
reordenar sus opciones invalida las respuestas guardadas.

Los ejercicios del banco anterior (guías 41 y 42, ya retiradas) viven en sus temas, y cada uno lleva
`legacy: [id viejo]`. Al abrir la app, el progreso del id viejo se copia al nuevo si el nuevo todavía
no tiene progreso, una sola vez y con copia de seguridad previa en `respaldos/`. Las filas viejas no se
borran, así que una versión anterior de la app las sigue viendo. Si el id viejo era el último
ejercicio abierto, «Continuar» pasa al nuevo.

## Comprobar el contenido

```sh
cargo test --locked --manifest-path desktop/Cargo.toml --lib
cargo test --locked --manifest-path desktop/Cargo.toml --lib -- --include-ignored live_builtin
```

Las pruebas comunes verifican la carga completa, las reglas de arriba, que cada opción incorrecta
tenga su `why` y que en las multiselecciones todas las opciones lo tengan. `live_builtin` corre cada
`solution` (tiene que pasar) y cada `initial` (tiene que fallar) en los evaluadores locales de Docker.

Para validar un solo archivo mientras se escribe (las mismas reglas de carga, sin exigir que los 23
ejercicios retirados tengan destino, porque eso depende del libro entero):

```sh
MIYUKI_CHECK_GUIDE="$PWD/desktop/content/final/51-funciones.yml" \
  cargo test --locked --manifest-path desktop/Cargo.toml --lib check_guide_file -- --ignored --nocapture
```
