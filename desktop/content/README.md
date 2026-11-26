# Libro de objetos

Cada guía es un archivo YAML. [`libro.yml`](libro.yml) define el nombre del libro y sus capítulos. El escritorio los incorpora al compilar: para que aparezca un archivo nuevo, agregalo a `GUIDES` en [`src/content.rs`](../src/content.rs).

```yaml
id: 21          # identificador estable de la guía; el progreso usa id * 100 + número de ejercicio
chapter: 2      # posición del capítulo en libro.yml, desde 1
name: Nombre de la guía
description: |
  Markdown.
exercises:
  - name: Una pregunta
    description: |
      Markdown, con bloques ```wollok si hace falta.
    choices:
      - "Opción correcta con su justificación"
      - "Otra opción"
    answer: "Opción correcta con su justificación"
    hint: Opcional.
    explanation: Se muestra cuando la respuesta es correcta.
  - name: Un ejercicio de Wollok
    description: Consigna e interfaz que usan las pruebas.
    extra: |
      Código dado. Se muestra en la pestaña Biblioteca y se antepone a la solución.
    initial: |
      Código con el que empieza el editor.
    test: |
      describe "..." { test "..." { assert.equals(1, 1) } }
    solution: |
      Solución modelo. Se muestra cuando el ejercicio pasa.
    explanation: Discusión de diseño.
```

No cambies el orden de los ejercicios de una guía ya usada: el progreso guardado se asocia a su posición.

Para comprobar el contenido con la imagen local de Wollok:

```sh
cargo test --locked --manifest-path desktop/Cargo.toml --lib -- --include-ignored live_objetos_solutions
```

Las pruebas comunes verifican que cada respuesta esté entre sus opciones y que el libro cargue completo.
