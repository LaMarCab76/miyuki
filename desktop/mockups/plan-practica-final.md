# Plan: práctica de final por paradigma, simulacro de 2:30 y rediseño de Miyuki

Estado: **completado el 16/12/2026** (plan v3 aprobado con las respuestas recomendadas de §10; incorpora dos rondas de revisión adversarial). Las 5 fases están terminadas: 1 (motor), 2 (UI base), 3 (contenido: 26 temas, banco anterior retirado), 4 (simulacro: backend, UI y los 5 simulacros) y 5 (tests de punta a punta, READMEs, build firmado y notarizado, instalación con respaldo y migración verificada sobre el progreso real). Queda opcional para después la segunda tanda de simulacros 2016–2019 (§10.6).
Mock navegable: [`final-practica.html`](final-practica.html). Se abre en el navegador. Es HTML/CSS/JS real que se porta a `ui/`, salvo lo marcado como «solo demo» en §5.3.

## 0. Decisiones tomadas

| Tema | Decisión |
| --- | --- |
| Estructura | Práctica dividida por paradigma. Cada **tema** = lectura de teoría + 3 ejercicios: **Fácil**, **Parcial**, **Final**. |
| Ejercicios | Mixtos: código corregido con tests (Haskell/Hspec, Prolog/plunit, Wollok) + opción múltiple, multiselección y V/F justificado. |
| Simulacro | Final completo de los tres paradigmas, cuenta regresiva de 2:30:00, **corrección solo al entregar** (o al vencer el tiempo), regla real: 60 % del total **y** mitad de los puntos en cada paradigma. |
| Libro actual | «Final de Paradigmas» se reemplaza; sus 23 preguntas se reubican y el progreso de las ya resueltas se copia a su lugar nuevo. «Objetos: recuperatorio» no se toca. |
| Apertura | La app abre en una **biblioteca**: primero el libro empezado e incompleto, después el resto en orden (regla completa en §4 `store.rs`). |
| Diseño | Identidad visual nueva para toda la app (deja `mumuki-styles`). La UI la hace GPT 6.3 Astra (xhigh, velocidad normal). |

## 1. Lo que encontramos

**Teoría** (30 archivos: Funcional 7 módulos + apunte de Hspec; Lógico 6; Objetos 16). Los módulos se agrupan en 23 temas de 10-15 min de lectura; con los temas nuevos 66, 85 y 86 son 26 (tabla en §2).

**Finales** (19 de 2015-2019 con texto, 13 de 2023-2025 escaneados). El formato actual es fijo:

- Tres partes A/B/C, una por paradigma, en **orden variable** (F-L-O 5 veces, L-F-O 3, O-L-F 2, F-O-L 2, O-F-L 1): el simulacro no fija el orden.
- Condiciones: «completar (bien) el 60 % del examen y obtener al menos la mitad de los puntos en cada paradigma». V/F sin justificar vale 0.
- Puntajes casi nunca impresos; los dos que los tienen suman 10 (O 4, L 3, F 3) y 8. Normalizamos a **10 puntos**, 3-4 por paradigma.
- Cada parte: código dado → predecir / V/F justificado / detectar problemas → solución superadora → identificar conceptos o inversibilidad. Escribir desde cero es minoría.
- Lo que más se repite: composición + aplicación parcial y orden superior (13/13), tipos (9/13), evaluación diferida (8/13), inversibilidad y generadores (12/13), forall/not/findall mal usados (13/13), polimorfismo sin herencia y composición/strategy por cambio en runtime (10/13), consistencia ante errores (4/13).
- Hay **gemelos idénticos** (misma consigna y mismo código, salvo los nombres): 17/02/2024 A y 22/02/2025 C; 27/09/2023 B y C contra 19/07/2025 B y C (4110); 14/12/2024 C contra Peajes (03/08/2024 C); 21/12/2024 B contra 03/08/2024 A (4204). Esto define qué finales pueden ser simulacro (§3).
- El libro actual cita dos finales que no están en la carpeta: 15/02/2025 (4106, 4205) y 01/03/2025 (4109). Hay que conseguirlos o corregir las citas (§6).
- Las resoluciones que circulan (nicolev) aciertan en código pero **fallan en evaluación diferida y en existenciales**: no se usan como clave sin revisar.

**Código** (`desktop/`): el contenido se carga de YAML (`content.rs`), pero hoy solo admite Wollok y opción simple; no hay lecturas, ni niveles, ni multiselección desde YAML, ni modo examen; el progreso es `guía*100 + n` por `scope` (`starter:3` para el libro final). En esta Mac hay 10 ejercicios del final resueltos (4101–4110), un borrador (4111) y `last:starter:3 = 4111`; el recuperatorio está completo (37/37). La app de desarrollo (`cargo run`) y la instalada usan **la misma base** (`org.mumuki.miyuki.desktop`).

## 2. Estructura nueva del libro «Final de Paradigmas»

Se conserva la organización 3 (`scope starter:3`). Capítulos = paradigmas. Ids de guía **nuevos**: nunca se reusan 41/42, para no pegar progreso viejo a ejercicios distintos.

Cada guía de tema tiene siempre 4 ejercicios: `n=1` Teoría (`type Reading`), `n=2` Fácil, `n=3` Parcial, `n=4` Final.

### Capítulo 1 · Funcional (Haskell) — guías 51–57

| Guía | Tema | Módulo | En finales |
| --- | --- | --- | --- |
| 51 | Funciones, transparencia referencial y guardas | 1 | baja (como distractor «efecto») |
| 52 | Composición y aplicación parcial | 2 | muy alta (13/13) |
| 53 | Modelado de información: listas, tuplas y data | 3 | media-alta |
| 54 | Recursividad y evaluación diferida (+ `repeat` e `iterate`) | 4 | muy alta (lazy 8/13) |
| 55 | Orden superior: filter, map, any/all, find, fold, zipWith, flip y $ | 5 | muy alta (13/13) |
| 56 | Lambdas, where y currificación (+ expresividad vs declaratividad) | 6 | media |
| 57 | Sistema de tipos, typeclasses e inferencia (+ «No instance for Show») | 7 | muy alta (9/13) |

### Capítulo 2 · Lógico (Prolog) — guías 61–66

| Guía | Tema | Módulo | En finales |
| --- | --- | --- | --- |
| 61 | Hechos, reglas y consultas: universo cerrado, inversibilidad y respuestas repetidas por el generador | 1+2 | media |
| 62 | Individuos simples y compuestos: aritmética, listas y functores | 3 | alta |
| 63 | Orden superior: not, forall, findall, generadores y máximos/agregados por grupo | 4 | muy alta (13/13) |
| 64 | Recursividad en lógico | 5 | baja (última en 2018) |
| 65 | Diseño en lógico: modelado, acoplamiento y code smells | 6 | alta |
| **66** | **Inversibilidad a fondo: análisis por argumento y contraejemplos** (nuevo) | 2-4 | muy alta (12/13) |

El tema 66 no es un módulo propio: cubre el hueco más grande que encontró la síntesis. Su Final (6604) es **24/02/2024 B1+B2**: tabla sí/no por argumento de `añosLectivosTranscurridos/3` (dado como stub no inversible) y el contraejemplo que distingue las soluciones.

El máximo con forall y la agregación por grupo (promedio con `findall` + `sum_list` + `length`, grupo vacío, comparar agregados) no están en la teoría de la cátedra y sí en los finales: van en la lectura de 63 y en su Parcial (6303, tomado de 06/12/2025 5a/5b).

### Capítulo 3 · Objetos (Wollok) — guías 71–81

| Guía | Tema | Módulos | En finales |
| --- | --- | --- | --- |
| 71 | Objetos, mensajes, estado e identidad | 01+02 | media |
| 72 | Polimorfismo (sin herencia; tipado dinámico) | 03 | muy alta (13/13) |
| 73 | Objetos básicos, bloques y colecciones | 04 | alta |
| 74 | Testeo unitario y objetos anónimos | 05+06 | muy baja |
| 75 | Propiedades y clases | 07+08 | media |
| 76 | Instanciación y colecciones con clases (+ elegir el diagrama) | 09+12 | baja |
| 77 | Manejo de errores: excepciones y consistencia | 10 | alta |
| 78 | Testeo unitario avanzado | 11 | muy baja |
| 79 | Herencia, super, redefinición y clases abstractas | 13 | alta |
| 80 | Igualdad e identidad; cohesión, acoplamiento y delegación | 14+15 | alta |
| 81 | Herencia vs. composición: strategy, template method, composite, decorator y null object | 16 | muy alta (10/13) |

### Capítulo 4 · Entre paradigmas — guías 85–86

| Guía | Tema | Por qué |
| --- | --- | --- |
| 85 | El mismo problema en los tres paradigmas (polimorfismo con funciones, functores y mensajes; efecto vs inmutabilidad; bloques vs lambdas) | 07/12/2024 y 06/12/2025 usan un dominio único en los tres |
| 86 | Identificar conceptos: dónde y para qué (sin conceptos triviales) | Pedido en 8 de los 13 finales recientes, ningún tema lo practica |

Total: **26 temas = 26 lecturas + 78 ejercicios**. En la pantalla de cada paradigma se muestra la frecuencia en finales para priorizar.

### Qué es cada nivel

Los niveles son de **dificultad**; el formato orienta, pero la asignación de cada pregunta es una decisión curada que se revisa en §6:

- **Fácil**: una sola idea, directa (opción o V/F). Puede venir de un final si la pregunta es directa, con su fecha. Ej.: «¿son polimórficas estas publicidades?».
- **Parcial**: **escribir código** con tests en un dominio chico. Si sale de un final, cita la fecha. Ej.: `clientesQueDeben`, `hayFacturaDe`, `deudaTotal` sin recursión.
- **Final**: lo más difícil del tema, con el formato de la mesa: razonar sobre código dado o combinar conceptos (V/F justificado, «¿termina?», tipos, inversibilidad por argumento, crítica de diseño, comparación entre paradigmas), de un final real con fecha. Única excepción: en 64, 74 y 78 no hay consignas reales suficientes, y el Final es «estilo final» sin fecha, dicho en el enunciado.

Todo Final, y todo Parcial o Fácil que salga de un final, lleva `source` con la fecha y la parte, y la fecha se ve en el enunciado.

### Teoría

Lectura propia por tema, redactada desde los PDFs de la cátedra (no se copian): resumen, secciones, código de ejemplo resaltado, errores comunes y «cómo lo pregunta el final» (con fechas, nunca las reservadas para simulacros). Usa el vocabulario que corrige la cátedra: «termina / no termina», «evaluación diferida», «inversible por argumento», «polimorfismo sin herencia». Se marca como leída con «Ya lo leí» y cuenta en el progreso.

Excepciones: Decorator y Null Object no están en ningún PDF; se redactan desde los finales 07/12/2024 O2, 09/12/2017 A2 y 03/12/2016 C-B2. Lo mismo para máximos/agregados en 63 (06/12/2025).

### Reubicación de las 23 preguntas actuales

Van a Fácil, Parcial o Final según los niveles de arriba. El progreso solo existe para 4101–4111. Al separarlas, cada una recibe su `source` (hoy solo 4101 cita la fecha de Peajes).

| Hoy | Pregunta | Va a | Fuente |
| --- | --- | --- | --- |
| 4101 | Peajes: ¿hace falta Vehiculo? | 7204 Polimorfismo · Final | 03/08/2024 C1a |
| 4102 | Peajes: cambiar de medio de pago | 8102 Herencia vs composición · Fácil *(fase 3: es una sola idea)* | 03/08/2024 C1c |
| 4103 | Peajes: ¿queda consistente? | 7704 Excepciones · Final | 03/08/2024 C1d |
| 4104 | Peajes: la solución superadora (Wollok) | 7703 Excepciones · Parcial | 03/08/2024 C2 |
| 4105 | Publicidades: ¿son polimórficas? | 7202 Polimorfismo · Fácil | 24/02/2024 A1c |
| 4106 | Calendario: preguntar el tipo | 8004 Cohesión y delegación · Final | 18/10/2024 C1 (la cita a 15/02/2025 se sacó: no está disponible) |
| 4107 | Calendario: la solución (Wollok) | 8003 Cohesión y delegación · Parcial | 18/10/2024 C2 |
| 4108 | Jugadores: ¿hay efecto? | 7304 Bloques y colecciones · Final | 22/02/2025 A1a |
| 4109 | Ferretería: polimorfismo con una implementación | 7902 Herencia y super · Fácil *(fase 3: es una sola idea; el Final 7904 sale de 20/02/2016 B1-B2)* | Consigna estilo final (01/03/2025 no está disponible) |
| 4110 | Críticos: preferencias combinables (Wollok) | 8103 Herencia vs composición · Parcial | 19/07/2025 C1-C2 |
| 4111 | Pollos: el mismo problema en objetos (borrador) | 8503 Entre paradigmas · Parcial | 06/12/2025 3a |
| 4201 | Lazy: ¿termina con listas infinitas? | 5704 Tipos · Final, **ampliada** con la consigna de tipo de la misma `f` | 24/02/2024 C1-C2 |
| 4202 | Lazy: la varicela | 5404 Evaluación diferida · Final | 27/07/2024 |
| 4203 | Tipos de una función de orden superior | 5702 Tipos · Fácil | 27/07/2024 A1 (su `cura` es la del final; se encontró en la revisión de la fase 1) |
| 4204 | ¿Tipa? (any invertido) | 5504 Orden superior · Final | 03/08/2024 A2a |
| 4205 | La variable libre en el forall | 6304 Orden superior lógico · Final | 22/02/2025 B1, con otros nombres |
| 4206 | ¿42 es una banda rockera? | 6504 Code smells · Final | 03/08/2024 B1-B2 |
| 4207 | not sin generador | 6602 Inversibilidad · Fácil | 19/07/2025 A1-A2 |
| 4208 | Universo cerrado | 6102 Hechos y consultas · Fácil | 19/07/2025 A3 |
| 4209 | Polimorfismo en los tres paradigmas | 8504 Entre paradigmas · Final | 07/12/2024 |
| 4210 | Efecto contra inmutabilidad | 8502 Entre paradigmas · Fácil | 06/12/2025 |
| 4211 | Cambiar en tiempo de ejecución | 8104 Herencia vs composición · Final *(fase 3: consigna nueva de 21/12/2024 A2 sobre la misma idea; 4211 no tenía progreso)* | 21/12/2024 A2 |
| 4212 | Expresividad y declaratividad | 5602 Lambdas y expresividad · Fácil | — |

Notas:

- 4104 es ante todo un rediseño con composición; 3 de sus 7 tests son de consistencia ante errores. Al migrarla a Excepciones se le suma un test de consistencia más (un pago que falla a mitad no deja la autopista ni el medio de pago a medias).
- Los slots 5104, 5604, 7104 y 7203 pasan a contenido nuevo.
- El contexto de Peajes hoy es un ancla YAML (`&peajes`) y los alias no cruzan archivos: se copia en 72, 77 y 81.
- Resuelto en la fase 3 (Peajes, al mover 4104 a 7703; el auto paga $10 fijos, el camión $20 por eje y `Vehiculo` declara `method tarifa()` abstracto): el contexto dice «Los autos pagan $10 por eje», pero el final (03/08/2024) dice «$10 para el auto y $20 por cada eje en el caso del camión». Los tests de 4104 usan $10 por eje, así que el contexto, los tests y la solución se corrigen juntos en 09/72/77/81. En el mismo paso, el `why` de 4101 que menciona `method tarifaPorEje()` «en la solución» tiene que seguir apuntando a algo que exista (la superadora de 7703).

### Migración del progreso

- **Por id y registrada**: tabla `migrated(scope, legacy, target, at)`. En cada arranque, para cada id `legacy` con fila en `progress` que todavía no esté en `migrated`: si su destino existe en el libro, se copian `draft/submitted/result/passed` al destino (solo si el destino no tiene fila; si ya la tiene, no se pisa) y se registra en `migrated`. Lo que no tiene destino se reintenta en el próximo arranque. Así «Reiniciar guía» no se deshace: lo migrado no se vuelve a copiar.
- **Copia, no borra**: los ids 41xx/42xx nunca se reusan, así que las filas viejas no molestan y una versión anterior de la app (la copia que se guarda al instalar) sigue viendo su progreso. No se sube `user_version`.
- Copia de seguridad de la base antes de la primera escritura de cada arranque que copie algo, como en la importación de Electron.
- También se remapea `last:starter:3` (hoy 4111 → 8503), para que «Continuar» lleve al borrador de Pollos y no a la teoría de la guía 51.
- En la UI, al cargar, las claves de `localStorage` `['miyuki-draft','starter:3',41xx]` pasan a su id nuevo.
- Mientras existan, las guías 41/42 viven en un capítulo temporal «Banco anterior» (no bajo Funcional/Lógico). Se retiran en el mismo commit que completa los 23 destinos (fin de la fase 3). Validación de carga: si 41/42 ya no están, cada id 4101–4111 y 4201–4212 aparece exactamente una vez en algún `legacy`.

## 3. Simulacros

**Regla de oro: el simulacro usa finales que no tienen gemelo idéntico en la práctica.** Gemelo idéntico = la misma consigna con el mismo código, salvo los nombres del dominio. El mismo *esqueleto* con otro código sí se permite: eso mide transferencia, como en la mesa real.

| # | Final | Orden | Esqueleto parecido en la práctica | Notas |
| --- | --- | --- | --- | --- |
| 1 | 17/02/2024 | F-L-O | 4205 (variable libre en el forall) | 22/02/2025 C (podrianAyudar) es idéntica a su Parte A: **queda fuera de la práctica**. Tiene resolución de alumno (revisar los why). A2 pregunta por *tu* solución y C2 pide un diagrama: las dos son autoevaluadas. |
| 2 | 16/12/2023 | F-L-O | 06/12/2025 5a/5b (máximo con forall, en 6303) | Radio con estilos (strategy). Es la foto de un examen rendido: se transcribe limpio. |
| 3 | 14/12/2019 | L-F-O | — | Mueblería (modelar sin listas, functores, forall), lambdas y `$`, taller de ropa (explosión combinatoria → composición). |
| 4 | 10/02/2018 | O-L-F | 4101 (¿hace falta la superclase?) | Granjero que pregunta `esCaballo`/`esChancho`; el mismo dominio traducido a Prolog con errores conceptuales (`Kilos = Kilos + 3`); tipos, expresividad y evaluación diferida. |
| 5 | 23/02/2019 | O-F-L | 4205 (forall) y 6303 (máximo) | Venta online (responsabilidades, excepciones), futbolistas (lazy, Show, tipos), fechas de final (findall con variable libre, máximo sin listas). |

En los tres finales de 2018-2019 se actualiza la sintaxis de Wollok y se descarta el código Smalltalk.

Quedan fuera de los simulacros, por tener gemelos idénticos en la práctica: **27/09/2023** (su Funcional B1 es la de 19/07/2025 B1 y su Objetos ya está resuelto en 4110; la parte lógica solo comparte el dominio), **14/12/2024** (su Objetos es Peajes con un parque de diversiones) y **21/12/2024** (su Funcional es la de 03/08/2024 A, la del any invertido de 4204, con alimentos en vez de destinos). Pueden usarse como fuente de la práctica si suman algo. Opcional después: una segunda tanda con otros finales 2016-2019 (`usable_as_simulacro` en la investigación).

**Fechas reservadas**: 16/12/2023, 17/02/2024, 14/12/2019, 10/02/2018 y 23/02/2019 (y la consigna podrianAyudar de 22/02/2025). No se citan ni se usan en lecturas ni ejercicios de práctica.

**Formato de cada simulacro** (`content/simulacros/*.yml`, guías ocultas 91–95 que no aparecen en ningún libro). `points` es la parte que se corrige sola y `self_points` la autoevaluada; el máximo de una consigna es `points + self_points`, cada parte suma entre 3 y 4, y el simulacro suma 10.

```yaml
id: 91
name: "Simulacro 1"
based_on: "Final 17/02/2024"
minutes: 150
pass: { total: 0.6, each: 0.5 }
parts:
  - paradigm: funcional
    title: "Parte A · Funcional"
    context: |
      ```haskell
      data Persona = Persona { nombre :: String, habilidades :: [Habilidad] }
      ```
    items:
      - name: "podrianAyudar"
        points: 1.25
        language: haskell
        stubs: |            # el resto del módulo, para compilar la consigna sola
          sirve :: Problema -> Habilidad -> Bool
          sirve = ...
        test: |
          describe "podrianAyudar" $ do
            it "elige a quien tiene alguna habilidad que sirve" $ ...
        solution: |
          podrianAyudar problema = filter (any (sirve problema) . habilidades)
      - name: "Conceptos en tu solución"
        points: 0           # pregunta por la solución del alumno: solo autoevaluación
        self_points: 0.75
        choices: ["Orden superior", "Composición", "Aplicación parcial", "Pattern matching"]
        answers: ["Orden superior", "Composición", "Aplicación parcial"]   # clave que se muestra en la revisión
        rubric: ["Marcaste los conceptos que realmente usa tu solución", "Explicás para qué sirve cada uno ahí", "No nombrás conceptos que no usaste"]
      - name: "Con habilidades infinitas"
        points: 1
        choices: [...]
        answer: "..."
```

**Cómo se corrige**

- **Opción y V/F justificado**: «Verdadero, porque… / Falso, porque…», una sola correcta. Elegir V con la justificación equivocada da 0, como en la mesa. Se corrigen en Rust, sin Docker.
- **Multiselección**: `answers: [...]` en el YAML, todo o nada. Se autocorrige solo cuando pregunta por **código dado en el enunciado**. Si pregunta por la solución del alumno (como 17/02/2024 A2, «qué conceptos usaste»), es autoevaluada: el alumno marca y explica durante el examen, y en la revisión compara con la clave y la rúbrica.
- **Sin filtraciones**: ninguna consigna muestra durante el examen la solución (ni parte de ella) de otra consigna del mismo simulacro; la solución modelo aparece recién en la revisión. Se valida al cargar.
- **Código**: tests ocultos que corren **recién al entregar**. Cada consigna se compila **sola** (su definición + `stubs` con el resto), así que un error en una no arrastra a las demás. Crédito parcial = `points` × tests que pasan / tests totales, truncado a centésimos *(provisorio, §10.3)*; si no hubo tests que correr (error de compilación, ejecución abortada), vale 0 sin dividir. Se agregan tests de extensibilidad (un tipo nuevo definido en el test que tiene que funcionar sin tocar el código del alumno), de cambio en runtime y de consistencia después de un error.
- **«Verificar que compila»**: botón en cada consigna de código durante el examen. Corre el evaluador con un **test centinela trivial** (Wollok `test "compila" { assert.that(true) }`, Hspec `it "compila" $ True \`shouldBe\` True`, plunit `test(compila) :- true.`) y muestra solo si compila o el error de sintaxis o de tipos, nunca resultados de tests. En la mesa un paréntesis no anula la consigna; acá tampoco debería. En la revisión, un error de compilación se muestra como tal, no como «0 de N pruebas».
- **Errores del evaluador nunca valen 0**. Cada respuesta queda `pendiente`, `corregida` o `error del evaluador`:
  - Es **error de la entrega** (0, con el motivo «no termina» o «se quedó sin memoria») si en Haskell o Prolog el runner responde `exit: aborted`, o si en Wollok el proceso sale con 124, 134 o 137.
  - Es **error del evaluador** (sigue pendiente) si no hay conexión, falta la imagen o vence el timeout HTTP. Ese timeout se fija por encima del límite interno de cada runner, así que solo vence si el evaluador se colgó.
  - Mientras haya respuestas pendientes, el intento queda en «Corrigiendo» con «Preparar evaluador y reintentar», sin calcular nota.
- **Autoevaluación** *(provisorio, §10.2)*: lo que no se autocorrige (justificación escrita, conceptos de la propia solución, diagramas) vale `self_points` **dentro de los 10**. Durante el examen se escribe una nota libre; en la revisión se marca una rúbrica de 2-4 criterios contra una respuesta modelo, y cada rúbrica aporta `self_points × criterios marcados / criterios`. Nota = automática + autoevaluada.
- **Resultado provisorio con cotas**: mientras falten rúbricas, lo autoevaluado cuenta 0 y el resultado se muestra como provisorio, pero solo donde todavía puede cambiar. Si un paradigma no llega a la mitad ni sumando todos sus `self_points` pendientes (o el total no llega al 60 % ni sumándolos todos), el **Desaprobado es definitivo** y se muestra con su motivo. Si aprueba aun con 0 en lo pendiente, el Aprobado también es definitivo.
- **Puntaje y redondeo**: todo en centésimos enteros; cada consigna se trunca hacia abajo. Aprobado ⇔ `100·obtenido ≥ 60·total` **y**, para cada paradigma, `2·obtenido ≥ máximo`. En pantalla, siempre dos decimales («2,37/3»).

**Estados de un intento**

`en curso` → `entregado` (por botón o por vencimiento) → `corrigiendo` → `corregido`. Además, **Abandonar** (con confirmación) borra el intento y sus respuestas, y no queda en el historial.

- Hay **un solo intento abierto en total** (índice único parcial en la base).
- **Margen de 30 s**: al llegar a 0:00 la UI muestra «Entregando…», vacía lo pendiente y entrega. El backend acepta guardados hasta `deadline + 30 s` y recién ahí cierra por vencimiento y arranca la corrección. Ni `exam_status` ni el arranque cierran antes de ese margen.
- Al abrir la app: intento en curso → directo al examen. Intento vencido sin entregar → el backend lo entrega con `submitted_at = deadline` y muestra «Se entregó solo a las HH:MM». Entregado sin corregir → se reanuda la corrección.
- El reloj se calcula contra un `deadline` guardado: cerrar la app **no** pausa *(provisorio, §10.4)*.

**Durante el examen**: sin feedback, sin pistas, sin consola (salvo «Verificar que compila»). Autoguardado con espera corta. La entrega automática no pasa por el bloqueo de acciones de la UI (`occupied`): espera las escrituras y reintenta hasta que el backend confirme. Antes de largar el reloj, chequeo previo de Docker y de los tres evaluadores; se repite al entregar.

**Resultado**: nota sobre 10, aprobado o no con el motivo («Lógico 1,40/3: menos de la mitad»), barra por paradigma con la marca del 50 %, total con la marca del 60 %, cuántos puntos son autoevaluados, y revisión consigna por consigna (por qué la opción elegida no se sostiene, la correcta, tests, error de compilación si lo hubo, y solución modelo). Historial de intentos, que se revisa con la **copia del simulacro guardada al empezar** (el contenido vive en el binario y cambia con cada versión).

## 4. Cambios en Rust (`desktop/src`)

### `content.rs`

- `Guide`: campos nuevos `paradigm` (funcional | logico | objetos | entre), `theory` (Markdown), `modules`, `frequency`. Si hay `theory`, se inserta como ejercicio 1 con `type = 'Reading'`.
- `Exercise`: `level` (facil | parcial | final), `language`, `expectations`, `source` («Final 03/08/2024 · C1c»), `legacy` (ids viejos) y `answers` (multiselección).
- **Lenguaje**: lecturas y preguntas de opción usan siempre `text` (id 3). Así no desaparecen del `JOIN languages` y `local_choice` las corrige en Rust sin Docker. El lenguaje por defecto del paradigma aplica solo al código; en las guías 85-86, `language` es obligatorio para el código.
- Lenguajes `haskell` (1, comment_type haskell) y `prolog` (4) con `INSERT OR REPLACE`; el corolario usa el bloque del lenguaje (```haskell / ```prolog) en vez de ```wollok fijo.
- **Multiselección**: con `answers`, el loader inserta editor 4 y la regla `equal` con los índices ordenados de forma ascendente unidos por «:» (el orden del DOM), y valida que existan. Reordenar las opciones invalida las respuestas guardadas: se avisa en `content/README.md`.
- **Validaciones al cargar**:
  - La estructura lectura + Fácil + Parcial + Final, en ese orden, se exige solo a las guías con `paradigm` (las 41/42 del «Banco anterior» quedan exentas hasta retirarlas).
  - Código con test (`it`/`describe` en Haskell, `test(` en Prolog); `expectations` prohibidas en opciones (las mandarían al runner).
  - Ids de guía únicos y ≠ 1; ≤ 99 ejercicios por guía; `legacy` completo cuando 41/42 no están (§2).
  - Todo Final tiene `source` (o es «estilo final» en 64, 74 y 78); ninguna fecha reservada ni `podrianAyudar` en la práctica (§3).
- `Exam` / `Part` / `Item` con su loader desde `content/simulacros/`: `points ≥ 0`, `self_points ≥ 0`, `points + self_points > 0`, cada parte entre 3 y 4, total 10, los tres paradigmas presentes, `stubs` en cada consigna de código, y ninguna consigna cuyo enunciado o contexto contenga la `solution` de otra.
- `BOOKS`: un `build.rs` genera la lista de YAML para no olvidar archivos.

### `catalog.rs`

- `level`, `paradigm`, `frequency`, `modules` y `kind` **no tienen columna** en el esquema Mumuki, y `catalog::book` también lee catálogos SQLite externos de solo lectura. Se arma un mapa en Rust (id de guía o ejercicio → metadata) desde `content::BOOKS` y se aplica en `book()` solo cuando `path` es `None`. No se usa `settings` (viaja al evaluador). `catalog_import_is_scoped_and_idempotent` tiene que seguir pasando.
- Teoría con código resaltado: `markdown()` agrega `.add_allowed_classes("code", &["language-haskell", "language-prolog", "language-wollok"])` (hoy ammonia borra esa clase) y la UI pasa esos bloques por CodeMirror en modo solo lectura.

### `store.rs`

- Tablas aditivas (`CREATE TABLE IF NOT EXISTS`, sin subir `user_version`), separadas de `progress` (el simulacro no marca la práctica como resuelta):
  - `exam_attempts(id, exam, snapshot, started_at, deadline, submitted_at, graded_at, score)` con `CREATE UNIQUE INDEX ... ON exam_attempts((1)) WHERE submitted_at IS NULL` (un solo intento abierto; probado en SQLite). `snapshot` es el JSON del simulacro al empezar (enunciados, opciones, claves, tests, soluciones y puntos), para revisar el historial aunque el contenido cambie.
  - `exam_answers(attempt, exercise, content, saved_at, state, result, earned, note, rubric, self_score, PRIMARY KEY(attempt, exercise))`. `state` = pending | graded | runner_error; `rubric` = JSON con los criterios marcados.
  - `migrated(scope, legacy, target, at, PRIMARY KEY(scope, legacy))` para la migración (§2).
- `library()` usa su propia conexión `catalog::open(None)` (no `lab.catalog`, que puede ser el externo). Devuelve cada libro incluido y el **último catálogo externo recordado** como un estante más (si el archivo no está, tarjeta «No disponible» con «Buscar…»). Para cada uno: resueltos/total, si empezó, última actividad y siguiente paso. `hasStarted` deja de contar filas huérfanas.
- **Orden de la biblioteca**: entre los empezados e incompletos, primero el de actividad más reciente; si no hay ninguno, el primer libro no completo; el resto en el orden de `BOOKS` (Final, recuperatorio…) y al final el externo.
- **Actividad**: preferencia `activity:{scope}` con epoch, actualizada en cada `exercise` y `evaluate`.
- **Dos preferencias en vez de una**: hoy la presencia de `catalog` significa «lo último abierto fue el externo». Pasa a haber `catalog` (ruta del externo recordado, para la biblioteca) y `open` (`starter:{org}` o `external`, para decidir qué reabre `Lab::new`). `Lab::select` deja de borrar `catalog`; `missing` se calcula solo si `open = external` y el archivo no existe.
- Migración `legacy` por id (§2), con backup.

### `lib.rs` (comandos Tauri nuevos)

`library`, `open_book(org)`, `exam_list`, `exam_status`, `start_exam`, `exam_item`, `save_exam_answer`, `save_self_assessment`, `check_compiles`, `submit_exam`, `abandon_exam`, `exam_result`, `runner_status`, `prepare_runners`.

- El examen abre su propia conexión al catálogo incluido, para funcionar aunque haya un SQLite externo abierto.
- `exam_status` (y el arranque) cierra los intentos vencidos recién pasado `deadline + 30 s`, con `submitted_at = deadline`, y encola su corrección.
- `save_exam_answer` acepta hasta `deadline + 30 s` y rechaza si ya se entregó.
- En builds de debug, la base va a otro archivo (`progress-dev.sqlite3`), que se puede sembrar con una copia de la real para probar la migración. La app instalada no se toca hasta la fase 5.

### `runner.rs`

- **Errores tipados**: `Infra` (sin conexión, HTTP, imagen faltante, timeout HTTP) o `Entrega` (Haskell/Prolog con `exit: aborted`; Wollok con exit 124, 134 o 137). Con `Infra` la consigna queda sin corregir; con `Entrega` vale 0 con el motivo. El timeout HTTP de Haskell (180 s) y de Prolog queda por encima del límite interno de su runner.
- **Estado y preparación por lenguaje**:
  - Haskell y Prolog: `docker info`, sondeo HTTP al puerto e `image inspect` dentro del dind, **sin pull**. `prepare_runners` hace pull solo si falta la imagen.
  - Wollok no tiene servicio HTTP: su imagen (`miyuki-wollok-local:4.3.0-2`) vive en el Docker del host y se construye, no se baja. El estado es `docker image inspect` en el host; preparar es el build que ya hace `runner::start("wollok")`.
  - El progreso se informa por polling (`runner_status`/`exam_status`); la app no tiene capabilities de eventos.
- **Multiselección en `choice_result`**: rama para editor 4 que parte los índices y devuelve el `why` de cada distractor marcado y de cada correcta omitida, más la lista correcta (hoy busca el texto completo y solo revela con editor 3). En la UI, `markChoices` también marca editor 4.
- `check_compiles`: arma la consigna con sus `stubs` y el test centinela de su lenguaje (§3).
- Puntaje del simulacro como función pura con tests (reglas de §3, en centésimos enteros, con cotas para el provisorio).
- Corrección diferida: las opciones se corrigen en Rust al entregar; el código corre en serie con progreso («Corrigiendo 3 de 8»), con estado por respuesta, y se reanuda si la app se cierra a mitad.
- Precalentar el evaluador de Haskell en el chequeo previo (GHC bajo emulación amd64 en Apple Silicon puede pasar los 90 s actuales).

## 5. UI (la hace GPT 6.3 Astra, xhigh)

### 5.1 Pantallas

1. **Biblioteca** (abre acá): «Continuar» con el libro empezado e incompleto y su siguiente paso; después el resto en el orden de §4 (incluido el catálogo externo recordado); «Abrir catálogo SQLite…». Si hay un simulacro en curso, vencido o corrigiéndose, se abre en ese estado (§3).
2. **Libro Final**: tres paradigmas con progreso y temas, «Entre paradigmas» y el bloque Simulacro.
3. **Paradigma**: recorrido de temas; cada uno con sus 4 pasos (Teoría → Fácil → Parcial → Final), su estado y la frecuencia en finales.
4. **Teoría**: lectura con código resaltado, una sección «Cómo lo pregunta el final» con consignas fechadas, y «Ya lo leí → Ejercicio fácil».
5. **Ejercicio**: el paso dentro del tema reemplaza la barra de 10 px; el nivel y la fuente se ven en el título; el estado del evaluador (Docker) está a la vista y se puede preparar desde ahí; el resultado deja de pelearse con enunciados largos.
6. **Simulacro**: inicio (reglas y datos del simulacro elegido: consignas, puntos autoevaluables; chequeo previo) → en curso (cronómetro fijo con avisos a 30/10/5 min, navegador de consignas por paradigma con respondida / sin responder, autoguardado, «Verificar que compila», Entregar con confirmación, Abandonar) → corrigiendo (con «Preparar evaluador y reintentar» si hace falta) → resultado → revisión con autoevaluación.

**«Siguiente»**: dentro de un tema, va al siguiente paso **pendiente** y saltea los resueltos (siguen accesibles desde la barra de pasos), como la app actual. Al cerrar un tema: «Siguiente tema: <nombre>». Al cerrar el último tema de un paradigma (57, 66, 81): cierre del paradigma con su progreso, «Ir a <paradigma siguiente>» y «Preparar simulacro». Nunca salta entre paradigmas sin avisar.

### 5.2 Técnico

`ui/app.css` nuevo con tokens (claro/oscuro), tipografías del sistema, como el mock (están siempre disponibles sin conexión, así que no se empaquetan fuentes; decidido en la revisión de la fase 2), íconos SVG inline, CodeMirror 5 con tema propio, `app.js` partido en módulos chicos (`library.js`, `practice.js`, `exam.js`) sin framework. Se sacan del flujo principal el blockquote promocional y el concepto «organización» (queda en Configuración → Catálogo). `mumuki-styles` y Font Awesome se dejan de cargar. Puntajes siempre con dos decimales.

**Accesibilidad del cronómetro**: el aviso textual («Últimos 10 min») o un ícono con nombre accesible se mantiene a cualquier ancho (la ventana puede bajar a 420 px); `role="timer"` con `aria-live="off"` y anuncio en la región `status` a los 30, 10 y 5 minutos y en la entrega automática; con `forced-colors`, la urgencia se marca con borde o ícono, no solo con color.

### 5.3 Qué del mock no se porta

- **Solo demo** (marcado con `data-demo-only` o `/* DEMO ONLY */`): el selector «Pantallas de la demo», «Adelantar tiempo», `examTests()`/`sampleReport()` (corrigen con regex), `consoleQuery` (responde desde un mapa fijo), los textos «En esta demo…», «Usar este catálogo», los datos simulados (`overview`, `historyList`, `outlines`, `briefQuiz`: los temas sin contenido real usan consignas de relleno) y el resaltador por regex `highlight`/`editorHtml`, que se reemplaza por CodeMirror 5.
- **Función del mock → comando real**:

| Mock | Comando |
| --- | --- |
| `overview`, `pending` | `library`, `open_book` |
| `openExercise` | `exercise` (existente) |
| `perform('test')` → `evaluate()` | `evaluate` con `action: test` (existente) |
| `consoleQuery` | `evaluate` con `action: query` (existente) |
| «Buscar…», «Abrir catálogo SQLite…» | `choose_catalog` (existente) |
| `checkList`, `prepare` | `runner_status`, `prepare_runners` |
| `start()`, reloj | `start_exam`, `exam_status` |
| `saveAnswer`, `examNote` | `save_exam_answer` |
| «Verificar que compila» | `check_compiles` |
| `markAttempt`, `verdict` | `submit_exam`, `exam_result` |
| rúbrica, `estimate()` | `save_self_assessment`, `exam_result` |
| «Abandonar» | `abandon_exam` |

## 6. Producción del contenido

Es el grueso del trabajo: 26 lecturas, 78 ejercicios y 5 simulacros. Se hace con un workflow por paradigma:

0. **Fechas reservadas**: 16/12/2023, 17/02/2024, 14/12/2019, 10/02/2018 y 23/02/2019, y la consigna podrianAyudar de 22/02/2025, no se citan ni se usan. Las marcas `[S#]` de la investigación corresponden a otro juego de simulacros y no valen. Un test de carga falla si un YAML de práctica contiene una de esas fechas o `podrianAyudar`.
1. **Fuentes**: los enunciados de 15/02/2025 y 01/03/2025 (citados por 4106, 4109 y 4205) no aparecieron. En la fase 3 se sacaron esas citas y 4109 pasó a «estilo final».
2. **Redactar** cada tema en YAML desde los PDFs (lectura + 3 niveles), con `why` en cada opción incorrecta, `source` en lo que salga de un final y código con `initial` que falla y `solution` que pasa. Al usar un enunciado de un final, corregir sus erratas (p. ej. las comillas de «boliches» del 03/08/2024 y «es buen mimo» → «se divierte» del 27/07/2024).
3. **Verificar con los runners reales**: un test `live_builtin_<lenguaje>` corre cada solución modelo (tiene que pasar) y cada `initial` (tiene que fallar) en Docker. También el test centinela de «Verificar que compila» en los tres lenguajes.
4. **Revisión adversarial** por paradigma: semántica de Haskell/Prolog (lazy, inversibilidad, existenciales), fidelidad a la cátedra, que cada pregunta esté en el nivel que le corresponde, que el Final cite su fecha y que no aparezcan fechas reservadas.
5. **Transcribir los simulacros**, fijar la interfaz y los `stubs` de las consignas de código y repartir los 10 puntos:
   - 16/12/2023: enunciado limpio, sin las respuestas del alumno ni las correcciones del docente; reconstruir los renglones tapados de la Parte C.
   - 17/02/2024: revisar los why contra la resolución de alumno; A2 (conceptos de tu solución) y el diagrama de C2 van a autoevaluación; B2 no puede mostrar el antecedente que se completa en B1.
   - 14/12/2019, 10/02/2018 y 23/02/2019: pasar a la sintaxis actual de Wollok, descartar el código Smalltalk y escribir los tests desde el enunciado.

## 7. Tests

- **Actualizar**: `objetos_book_is_the_default_and_complete` (generalizar a Haskell/Prolog, lecturas y editor 4), `live_objetos_solutions` (separar por lenguaje), `tests/objetos_flow.js` (parte del final), `tests/desktop_flow.js` y `catalog_flow.js` (selectores nuevos).
- **Contenido**: carga de Haskell/Prolog desde YAML; lecturas y opciones con `text`; estructura lectura + 3 niveles solo con `paradigm`; multiselección (editor 4, índices ordenados, todo o nada, `why` por opción en `choice_result`); `legacy` completo; `source` en todo Final; ninguna fecha reservada en la práctica; la clase `language-*` sobrevive a ammonia y cualquier otra `class` se borra.
- **Simulacros (carga)**: suma 10 y cada parte entre 3 y 4 con `points + self_points`; ninguna consigna contiene la solución de otra.
- **Migración**: idempotente (dos arranques = mismo resultado); no borra filas viejas; copia solo si el destino existe y está vacío; «Reiniciar guía» no se deshace en el próximo arranque; remapea `last:starter:3`; backup.
- **Biblioteca y catálogo**: orden (empezado más reciente primero, ninguno empezado, todos completos, externo presente y ausente); abrir un libro incluido no olvida el externo; `Lab::new` reabre lo último abierto según `open`; `missing` solo si lo último fue el externo y falta.
- **Runner**: Haskell/Prolog `aborted` → Entrega (0); Wollok 124/134/137 → Entrega; sin conexión → Infra (no 0); `runner_status` de Wollok mira la imagen del host; test centinela en vivo en los tres lenguajes.
- **Simulacro**: puntaje con bordes (60 % justo, un paradigma en 49 %, crédito parcial truncado, consigna sin tests = 0); cotas del provisorio (desaprobado definitivo con rúbricas pendientes; aprobado definitivo con 0 en lo pendiente); `deadline` persistido al reabrir; un guardado a las 0:00 + 10 s se acepta; reabrir pasado el margen entrega solo; un segundo intento arranca vacío (claves locales por intento); guardado rechazado pasado el margen; las opciones no se corrigen al guardar; aislamiento simulacro/práctica; un solo intento abierto; evaluador apagado al entregar → no se puntúa 0 y queda en «Corrigiendo»; error de compilación en una consigna no afecta a otra; abandonar no deja historial; el historial se revisa con el `snapshot`.
- **UI**: flujo con un simulacro de 1 minuto para probar la entrega automática.

## 8. Orden de implementación

Cada fase deja la app funcionando y termina en un commit. Hasta la fase 5 se trabaja con la base de desarrollo; la app instalada no cambia.

1. **Esquema y motor** (Rust): lenguajes, lecturas, niveles, multiselección, metadata, validaciones, `library()`, `open_book`, preferencias `catalog`/`open`, actividad, errores tipados del runner, `runner_status`. Con 1 tema de muestra por paradigma. Las guías 41/42 pasan al capítulo temporal «Banco anterior».
2. **UI base** (GPT 6.3 Astra): nueva identidad, biblioteca, libro, paradigma, teoría y ejercicio.
3. **Contenido** (workflow por paradigma, en paralelo): los 26 temas, verificados con los runners. En el commit que completa los 23 destinos se retiran 41/42 y se activa la migración.
4. **Simulacro**: backend (tablas, comandos, puntaje, corrección diferida, estados) y UI (inicio, examen, corrigiendo, resultado, revisión), más los 5 simulacros.
5. **Cierre**: tests de punta a punta, README de `desktop/` y de `content/`, build firmado y notarizado e instalación en tu Mac (con copia de la app anterior). Recién acá corre la migración sobre tu progreso real.

## 9. Riesgos

- **Runners Haskell/Prolog**: son imágenes amd64 (emulación en Apple Silicon, lenta), necesitan un Docker privilegiado y la primera descarga es de varios GB. No se probó contenido Haskell/Prolog incluido contra el runner real en este fork: cada solución se valida en vivo antes de publicarla.
- **Volumen y calidad del contenido**: 104 piezas en voseo, cada opción incorrecta con su `why`. La revisión adversarial es obligatoria (las resoluciones que circulan tienen errores conceptuales).
- **Realismo del simulacro**: el final real es en papel; en la app la justificación es elegida, no escrita. La autoevaluación con rúbrica lo compensa en parte.
- **Diseño en código**: los tests verifican comportamiento, no que no haya `if` sobre strings. Lo mitigan los tests de extensibilidad y de cambio en runtime.
- **Finales de 2018-2019**: Wollok con sintaxis vieja y partes en Smalltalk; la transcripción puede introducir errores. Se revisan con el mismo proceso adversarial. Tres de los cinco simulacros son de esa época porque los finales recientes ya alimentan la práctica; el formato (tres partes, 60 % + mitad por paradigma) es el mismo desde 2017.

## 10. Preguntas abiertas

Respondidas el 16/12/2026: se aceptaron todas las recomendaciones. Lo marcado «provisorio» en §3 queda como definitivo. Los finales del 15/02/2025 y del 01/03/2025 no están disponibles: en la fase 3 se corrigen esas citas (§6, paso 1).

1. **Libro «Funcional · guía inicial»** (6 ejercicios de Mumuki, se superpone con el capítulo Funcional): ¿lo sacamos de la biblioteca (queda solo para tests) o lo dejamos al final de la lista? **Decidido: se saca.**
2. **Autoevaluación** con puntos propios dentro de los 10: ¿la incluimos? **Decidido: sí.**
3. **Crédito parcial** del código en el simulacro: ¿proporcional a los tests que pasan o todo o nada? **Decidido: proporcional.**
4. **Cerrar la app durante el simulacro**: ¿el reloj sigue corriendo? **Decidido: sí.**
5. **Simulacros 3, 4 y 5**: pasan de 27/09/2023, 21/12/2024 y 14/12/2024 a 14/12/2019, 10/02/2018 y 23/02/2019, porque los primeros tienen consignas idénticas a la práctica. **Decidido: se acepta.**
6. **Segunda tanda** con otros finales 2016-2019: ¿la agregamos después? **Decidido: sí, después de la fase 5.** No pueden ser simulacro los que ya usa la práctica: 16/07/2016 (Parcial de 72 y teoría de 57 y 72), 09/12/2017 (teoría de 72 y Excepciones) y 03/12/2016 (teoría de 57 y Excepciones).
