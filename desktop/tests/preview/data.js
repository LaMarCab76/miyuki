const sample = {
  "exam": {
    "assessed": {
      "attempt": 1,
      "auto": false,
      "deadline": 1799913660,
      "exam": {
        "based_on": "Final de prueba",
        "id": 99,
        "minutes": 1,
        "name": "Simulacro de prueba"
      },
      "graded_at": 1799913680,
      "outcome": {
        "auto": 716,
        "definitive": true,
        "max": 1000,
        "obtained": 766,
        "parts": [
          {
            "max": 300,
            "name": "Funcional",
            "obtained": 300,
            "paradigm": "funcional",
            "pending": 0
          },
          {
            "max": 350,
            "name": "Lógico",
            "obtained": 250,
            "paradigm": "logico",
            "pending": 0
          },
          {
            "max": 350,
            "name": "Objetos",
            "obtained": 216,
            "paradigm": "objetos",
            "pending": 0
          }
        ],
        "pending": 0,
        "reasons": [],
        "self": 50,
        "self_max": 100,
        "state": "passed"
      },
      "parts": [
        {
          "context": "<p>Una veterinaria registra a sus pacientes:</p>\n<pre><code class=\"language-haskell\">data Mascota = Mascota { nombre :: String, edad :: Int } deriving (Show, Eq)\n</code></pre>\n",
          "items": [
            {
              "answer": "Una función de orden superior",
              "answers": [],
              "choices": [
                {
                  "option": "Una función de orden superior",
                  "why": ""
                },
                {
                  "option": "Un tipo de dato",
                  "why": "<p><code>map</code> recibe una función por parámetro: es una función, y de orden superior.</p>\n"
                },
                {
                  "option": "Una lista",
                  "why": "<p><code>map</code> devuelve una lista, pero ella misma es una función.</p>\n"
                }
              ],
              "content": "Una función de orden superior",
              "description": "<p>¿Qué es <code>map</code>?</p>\n",
              "earned": 100,
              "expected": [],
              "explanation": "",
              "id": 9901,
              "kind": "choice",
              "language": null,
              "marks": null,
              "model": "",
              "name": "Orden superior",
              "note": "",
              "number": 1,
              "points": 100,
              "result": {
                "status": "passed"
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "",
              "state": "graded"
            },
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "edades = map edad",
              "description": "<p>Definí <code>edades :: [Mascota] -&gt; [Int]</code>, que da la edad de cada mascota, en el mismo orden.</p>\n",
              "earned": 200,
              "expected": [],
              "explanation": "",
              "id": 9902,
              "kind": "code",
              "language": "haskell",
              "marks": null,
              "model": "",
              "name": "Edades",
              "note": "",
              "number": 2,
              "points": 200,
              "result": {
                "out": "",
                "status": "passed",
                "tests": [
                  {
                    "result": "",
                    "status": "passed",
                    "title": "edades sin mascotas no hay edades"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "edades da la edad de cada mascota en orden"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "edades repite las edades iguales"
                  }
                ]
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "edades :: [Mascota] -> [Int]\nedades = map edad\n",
              "state": "graded"
            }
          ],
          "max": 300,
          "paradigm": "funcional",
          "title": "Parte A · Funcional"
        },
        {
          "context": "<pre><code class=\"language-prolog\">progenitor(homero, bart).\nprogenitor(homero, lisa).\nprogenitor(abe, homero).\n</code></pre>\n",
          "items": [
            {
              "answer": "",
              "answers": [
                "`progenitor/2`",
                "`hermano(X, Y) :- progenitor(P, X), progenitor(P, Y), X \\= Y.`"
              ],
              "choices": [
                {
                  "option": "`progenitor/2`",
                  "why": "<p>Son hechos: ligan cualquier argumento.</p>\n"
                },
                {
                  "option": "`mayor(X, Y) :- X > Y.`",
                  "why": "<p><code>&gt;</code> necesita los dos valores ligados: no genera.</p>\n"
                },
                {
                  "option": "`hermano(X, Y) :- progenitor(P, X), progenitor(P, Y), X \\= Y.`",
                  "why": "<p><code>progenitor/2</code> liga a los tres antes de comparar.</p>\n"
                }
              ],
              "content": "0:1",
              "description": "<p>Marcá los predicados que son inversibles en todos sus argumentos.</p>\n",
              "earned": 0,
              "expected": [
                0,
                2
              ],
              "explanation": "",
              "id": 9903,
              "kind": "multiple",
              "language": null,
              "marks": null,
              "model": "",
              "name": "Inversibilidad",
              "note": "",
              "number": 3,
              "points": 100,
              "result": {
                "status": "failed"
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "",
              "state": "graded"
            },
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "abuelo(A, N) :- progenitor(A, P), progenitor(P, N).",
              "description": "<p>Definí <code>abuelo/2</code>, que relaciona a un abuelo con su nieto. Tiene que ser inversible.</p>\n",
              "earned": 250,
              "expected": [],
              "explanation": "",
              "id": 9904,
              "kind": "code",
              "language": "prolog",
              "marks": null,
              "model": "",
              "name": "Abuelo",
              "note": "",
              "number": 4,
              "points": 250,
              "result": {
                "out": "",
                "status": "passed",
                "tests": [
                  {
                    "result": "",
                    "status": "passed",
                    "title": "abe_es_abuelo_de_bart"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "nietos_de_abe"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "abuelos_de_lisa"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "homero_no_es_abuelo"
                  }
                ]
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "abuelo(Abuelo, Nieto) :- progenitor(Abuelo, Padre), progenitor(Padre, Nieto).\n",
              "state": "graded"
            }
          ],
          "max": 350,
          "paradigm": "logico",
          "title": "Parte B · Lógico"
        },
        {
          "context": "",
          "items": [
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(km) { energia = energia - 10 }\n}",
              "description": "<p>Definí el objeto <code>pepita</code>, que arranca con 100 de energía: <code>energia()</code> la informa y\n<code>volar(kilometros)</code> gasta un punto por kilómetro.</p>\n",
              "earned": 166,
              "expected": [],
              "explanation": "",
              "id": 9905,
              "kind": "code",
              "language": "wollok",
              "marks": null,
              "model": "",
              "name": "Pepita",
              "note": "",
              "number": 5,
              "points": 250,
              "result": {
                "out": "",
                "status": "failed",
                "tests": [
                  {
                    "result": "",
                    "status": "passed",
                    "title": "pepita arranca con 100 de energía"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "pepita volar gasta un punto por kilómetro"
                  },
                  {
                    "result": "Expected <85> but found <80>",
                    "status": "failed",
                    "title": "pepita los vuelos se acumulan"
                  }
                ]
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(kilometros) { energia = energia - kilometros }\n}\n",
              "state": "graded"
            },
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "",
              "description": "<p>Hacé el diagrama de objetos de <code>pepita</code> después de volar 10 kilómetros.</p>\n",
              "earned": 0,
              "expected": [],
              "explanation": "",
              "id": 9906,
              "kind": "open",
              "language": null,
              "marks": [
                true,
                false
              ],
              "model": "<p><code>pepita</code> → <code>energia</code> → <code>90</code></p>\n",
              "name": "Diagrama",
              "note": "pepita -> energia -> 90",
              "number": 6,
              "points": 0,
              "result": {
                "status": "self"
              },
              "rubric": [
                "Está `pepita` con su referencia `energia`",
                "`energia` apunta a 90"
              ],
              "self_points": 100,
              "self_score": 50,
              "solution": "",
              "state": "graded"
            }
          ],
          "max": 350,
          "paradigm": "objetos",
          "title": "Parte C · Objetos"
        }
      ],
      "started_at": 1799913600,
      "submitted_at": 1799913650
    },
    "compile": {
      "error": {
        "compiles": false,
        "out": "Línea 2, columna 11:\n    Couldn't match expected type ‘Int’ with actual type ‘Bool’"
      },
      "ok": {
        "compiles": true,
        "out": ""
      }
    },
    "list": {
      "exams": [
        {
          "based_on": "Final de prueba",
          "description": "<p>Un simulacro corto para probar la interfaz: una consigna de cada tipo en cada parte.</p>\n",
          "id": 99,
          "items": 6,
          "languages": [
            "haskell",
            "prolog",
            "wollok"
          ],
          "minutes": 1,
          "name": "Simulacro de prueba",
          "parts": [
            {
              "items": 2,
              "max": 300,
              "paradigm": "funcional",
              "self_points": 0,
              "title": "Parte A · Funcional"
            },
            {
              "items": 2,
              "max": 350,
              "paradigm": "logico",
              "self_points": 0,
              "title": "Parte B · Lógico"
            },
            {
              "items": 2,
              "max": 350,
              "paradigm": "objetos",
              "self_points": 100,
              "title": "Parte C · Objetos"
            }
          ],
          "self_points": 100
        },
        {
          "based_on": "Final 17/02/2024",
          "description": "<p>Reproduce el final del <strong>17/02/2024</strong>, con sus tres partes en el orden de la mesa:</p>\n<ul>\n<li><strong>Parte A · Funcional</strong>: problemas y habilidades.</li>\n<li><strong>Parte B · Lógico</strong>: personas y cosas valiosas.</li>\n<li><strong>Parte C · Objetos</strong>: películas que rompen estereotipos.</li>\n</ul>\n<p><strong>Condiciones de aprobación</strong> (las del final): para aprobar es necesario, simultáneamente,\ncompletar el 60 % del examen y obtener al menos la mitad de los puntos en cada paradigma. En todas\ntus respuestas sé puntual: no pierdas el foco de lo que se pregunta. Respuestas en exceso generales\nson tan malas como respuestas incompletas.</p>\n<p>Cómo se corrige acá:</p>\n<ul>\n<li>Las preguntas de opción se corrigen al entregar. En un verdadero o falso, el veredicto correcto\ncon una justificación equivocada vale 0: la consigna pide justificar conceptualmente.</li>\n<li>El código se corre con pruebas ocultas recién al entregar, y vale según la proporción de pruebas\nque pasan. Mientras tanto, «Verificar que compila» te dice si compila, sin mostrar las pruebas.</li>\n<li>Lo que no se corrige solo (los conceptos de tu solución, el diseño y el diagrama) lo autoevaluás\nen la revisión, con una rúbrica y una respuesta modelo. Durante el examen, escribilo en la nota\nde la consigna.</li>\n</ul>\n",
          "id": 91,
          "items": 11,
          "languages": [
            "haskell",
            "prolog",
            "wollok"
          ],
          "minutes": 150,
          "name": "Simulacro 1",
          "parts": [
            {
              "items": 3,
              "max": 300,
              "paradigm": "funcional",
              "self_points": 50,
              "title": "Parte A · Funcional"
            },
            {
              "items": 3,
              "max": 300,
              "paradigm": "logico",
              "self_points": 0,
              "title": "Parte B · Lógico"
            },
            {
              "items": 5,
              "max": 400,
              "paradigm": "objetos",
              "self_points": 150,
              "title": "Parte C · Objetos"
            }
          ],
          "self_points": 200
        },
        {
          "based_on": "Final 16/12/2023",
          "description": "<p>Reproduce el final del 16/12/2023, con sus tres partes en el orden de ese final:</p>\n<ul>\n<li><strong>Parte A · Funcional</strong>: un cóctel para un grupo de personas, a partir de dos funciones dadas,\ny los conceptos que usa tu solución.</li>\n<li><strong>Parte B · Lógico</strong>: completar de dos maneras un predicado misterioso, con sus consultas y\nnombres más expresivos.</li>\n<li><strong>Parte C · Objetos</strong>: refactorizar una radio que decide según su estilo, y los conceptos del\ncambio.</li>\n</ul>\n<p><strong>Condiciones de aprobación</strong>, como en la mesa: completar el 60 % del examen y obtener al menos la\nmitad de los puntos en cada paradigma. En todas tus respuestas sé puntual, no pierdas el foco de lo\nque se pregunta: las respuestas demasiado generales son tan malas como las incompletas.</p>\n",
          "id": 92,
          "items": 8,
          "languages": [
            "haskell",
            "prolog",
            "wollok"
          ],
          "minutes": 150,
          "name": "Simulacro 2",
          "parts": [
            {
              "items": 2,
              "max": 300,
              "paradigm": "funcional",
              "self_points": 75,
              "title": "Parte A · Funcional"
            },
            {
              "items": 4,
              "max": 300,
              "paradigm": "logico",
              "self_points": 0,
              "title": "Parte B · Lógico"
            },
            {
              "items": 2,
              "max": 400,
              "paradigm": "objetos",
              "self_points": 0,
              "title": "Parte C · Objetos"
            }
          ],
          "self_points": 75
        },
        {
          "based_on": "Final 14/12/2019",
          "description": "<p>Reproduce el final del 14/12/2019, con sus tres partes en el mismo orden: <strong>lógico</strong> (el stock\nde una fábrica de muebles), <strong>funcional</strong> (una función con una lambda: qué hace, cómo escribirla\nmejor, listas infinitas y tipos) y <strong>objetos</strong> (un taller de confección de ropa: análisis de un\ndiseño dado y una solución superadora con su diagrama).</p>\n<p>Para aprobar hace falta, a la vez, el 60 % del examen y al menos la mitad de los puntos de cada\nparadigma. Como decía el enunciado: <em>«En todas tus respuestas sé puntual, no pierdas el foco de\nlo que se pregunta. Respuestas en exceso generales son tan malas como respuestas incompletas»</em>.</p>\n<p>Las consignas de código se corrigen al entregar, con pruebas ocultas: respetá los nombres y el\norden de los argumentos que pide cada una. Lo que no se puede corregir solo (la expresividad de\ntu versión de la función, el diseño de tu solución superadora y el diagrama) se autoevalúa en la\nrevisión, con una rúbrica.</p>\n",
          "id": 93,
          "items": 18,
          "languages": [
            "prolog",
            "haskell",
            "wollok"
          ],
          "minutes": 150,
          "name": "Simulacro 3",
          "parts": [
            {
              "items": 6,
              "max": 350,
              "paradigm": "logico",
              "self_points": 0,
              "title": "Parte A · Lógico"
            },
            {
              "items": 6,
              "max": 300,
              "paradigm": "funcional",
              "self_points": 70,
              "title": "Parte B · Funcional"
            },
            {
              "items": 6,
              "max": 350,
              "paradigm": "objetos",
              "self_points": 120,
              "title": "Parte C · Objetos"
            }
          ],
          "self_points": 190
        },
        {
          "based_on": "Final 10/02/2018",
          "description": "<p>Un granjero alimenta a sus caballos y a sus chanchos. La Parte A discute el diseño en objetos y\npide mejorarlo; la Parte B analiza una traducción a Prolog del mismo problema y pide arreglarla; la\nParte C trabaja sobre una función de Haskell: su tipo, su expresividad y su evaluación con listas\ninfinitas.</p>\n<p>Para aprobar hace falta, a la vez, el 60 % del examen y al menos la mitad de los puntos de cada\nparadigma. En los verdadero o falso, cada opción trae su justificación: el veredicto correcto con\nuna justificación equivocada no suma, como en la mesa.</p>\n",
          "id": 94,
          "items": 14,
          "languages": [
            "wollok",
            "prolog"
          ],
          "minutes": 150,
          "name": "Simulacro 4",
          "parts": [
            {
              "items": 5,
              "max": 340,
              "paradigm": "objetos",
              "self_points": 0,
              "title": "Parte A · Objetos"
            },
            {
              "items": 4,
              "max": 330,
              "paradigm": "logico",
              "self_points": 50,
              "title": "Parte B · Lógico"
            },
            {
              "items": 5,
              "max": 330,
              "paradigm": "funcional",
              "self_points": 60,
              "title": "Parte C · Funcional"
            }
          ],
          "self_points": 110
        },
        {
          "based_on": "Final 23/02/2019",
          "description": "<p>Reproduce el final del 23/02/2019, con sus tres partes en el orden original:</p>\n<ul>\n<li><strong>Parte A · Objetos</strong>: el sistema de ventas de una empresa de venta online. Cuatro afirmaciones\npara responder V o F con su justificación, y una solución superadora, con código y diagrama de\nclases.</li>\n<li><strong>Parte B · Funcional</strong>: futbolistas en Haskell. Qué pasa en tres consolas, una consulta con\ncomposición y el tipo de tres expresiones.</li>\n<li><strong>Parte C · Lógico</strong>: inscripciones a mesas de final en Prolog. Qué responde una consulta,\nreescribir un predicado y qué significan otras dos consultas.</li>\n</ul>\n<p>Para aprobar hace falta, a la vez, completar el 60 % del examen y tener al menos la mitad de los\npuntos de cada paradigma. Como avisa el final: sé puntual y no pierdas el foco de lo que se\npregunta. Una respuesta demasiado general es tan mala como una incompleta.</p>\n<p>El código de objetos está en la sintaxis actual de Wollok (el original también lo daba en\nSmalltalk).</p>\n",
          "id": 95,
          "items": 18,
          "languages": [
            "wollok",
            "haskell",
            "prolog"
          ],
          "minutes": 150,
          "name": "Simulacro 5",
          "parts": [
            {
              "items": 6,
              "max": 400,
              "paradigm": "objetos",
              "self_points": 50,
              "title": "Parte A · Objetos"
            },
            {
              "items": 7,
              "max": 300,
              "paradigm": "funcional",
              "self_points": 20,
              "title": "Parte B · Funcional"
            },
            {
              "items": 5,
              "max": 300,
              "paradigm": "logico",
              "self_points": 20,
              "title": "Parte C · Lógico"
            }
          ],
          "self_points": 90
        }
      ],
      "history": [
        {
          "attempt": 1,
          "auto": false,
          "based_on": "Final de prueba",
          "exam": 99,
          "graded_at": 1799913680,
          "name": "Simulacro de prueba",
          "outcome": {
            "auto": 716,
            "definitive": true,
            "max": 1000,
            "obtained": 766,
            "parts": [
              {
                "max": 300,
                "name": "Funcional",
                "obtained": 300,
                "paradigm": "funcional",
                "pending": 0
              },
              {
                "max": 350,
                "name": "Lógico",
                "obtained": 250,
                "paradigm": "logico",
                "pending": 0
              },
              {
                "max": 350,
                "name": "Objetos",
                "obtained": 216,
                "paradigm": "objetos",
                "pending": 0
              }
            ],
            "pending": 0,
            "reasons": [],
            "self": 50,
            "self_max": 100,
            "state": "passed"
          },
          "started_at": 1799913600,
          "submitted_at": 1799913650
        }
      ],
      "now": 1800000000
    },
    "result": {
      "attempt": 1,
      "auto": false,
      "deadline": 1799913660,
      "exam": {
        "based_on": "Final de prueba",
        "id": 99,
        "minutes": 1,
        "name": "Simulacro de prueba"
      },
      "graded_at": 1799913680,
      "outcome": {
        "auto": 716,
        "definitive": false,
        "max": 1000,
        "obtained": 716,
        "parts": [
          {
            "max": 300,
            "name": "Funcional",
            "obtained": 300,
            "paradigm": "funcional",
            "pending": 0
          },
          {
            "max": 350,
            "name": "Lógico",
            "obtained": 250,
            "paradigm": "logico",
            "pending": 0
          },
          {
            "max": 350,
            "name": "Objetos",
            "obtained": 166,
            "paradigm": "objetos",
            "pending": 100
          }
        ],
        "pending": 100,
        "reasons": [
          "Objetos 1,66/3,50: menos de la mitad"
        ],
        "self": 0,
        "self_max": 100,
        "state": "provisional"
      },
      "parts": [
        {
          "context": "<p>Una veterinaria registra a sus pacientes:</p>\n<pre><code class=\"language-haskell\">data Mascota = Mascota { nombre :: String, edad :: Int } deriving (Show, Eq)\n</code></pre>\n",
          "items": [
            {
              "answer": "Una función de orden superior",
              "answers": [],
              "choices": [
                {
                  "option": "Una función de orden superior",
                  "why": ""
                },
                {
                  "option": "Un tipo de dato",
                  "why": "<p><code>map</code> recibe una función por parámetro: es una función, y de orden superior.</p>\n"
                },
                {
                  "option": "Una lista",
                  "why": "<p><code>map</code> devuelve una lista, pero ella misma es una función.</p>\n"
                }
              ],
              "content": "Una función de orden superior",
              "description": "<p>¿Qué es <code>map</code>?</p>\n",
              "earned": 100,
              "expected": [],
              "explanation": "",
              "id": 9901,
              "kind": "choice",
              "language": null,
              "marks": null,
              "model": "",
              "name": "Orden superior",
              "note": "",
              "number": 1,
              "points": 100,
              "result": {
                "status": "passed"
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "",
              "state": "graded"
            },
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "edades = map edad",
              "description": "<p>Definí <code>edades :: [Mascota] -&gt; [Int]</code>, que da la edad de cada mascota, en el mismo orden.</p>\n",
              "earned": 200,
              "expected": [],
              "explanation": "",
              "id": 9902,
              "kind": "code",
              "language": "haskell",
              "marks": null,
              "model": "",
              "name": "Edades",
              "note": "",
              "number": 2,
              "points": 200,
              "result": {
                "out": "",
                "status": "passed",
                "tests": [
                  {
                    "result": "",
                    "status": "passed",
                    "title": "edades sin mascotas no hay edades"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "edades da la edad de cada mascota en orden"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "edades repite las edades iguales"
                  }
                ]
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "edades :: [Mascota] -> [Int]\nedades = map edad\n",
              "state": "graded"
            }
          ],
          "max": 300,
          "paradigm": "funcional",
          "title": "Parte A · Funcional"
        },
        {
          "context": "<pre><code class=\"language-prolog\">progenitor(homero, bart).\nprogenitor(homero, lisa).\nprogenitor(abe, homero).\n</code></pre>\n",
          "items": [
            {
              "answer": "",
              "answers": [
                "`progenitor/2`",
                "`hermano(X, Y) :- progenitor(P, X), progenitor(P, Y), X \\= Y.`"
              ],
              "choices": [
                {
                  "option": "`progenitor/2`",
                  "why": "<p>Son hechos: ligan cualquier argumento.</p>\n"
                },
                {
                  "option": "`mayor(X, Y) :- X > Y.`",
                  "why": "<p><code>&gt;</code> necesita los dos valores ligados: no genera.</p>\n"
                },
                {
                  "option": "`hermano(X, Y) :- progenitor(P, X), progenitor(P, Y), X \\= Y.`",
                  "why": "<p><code>progenitor/2</code> liga a los tres antes de comparar.</p>\n"
                }
              ],
              "content": "0:1",
              "description": "<p>Marcá los predicados que son inversibles en todos sus argumentos.</p>\n",
              "earned": 0,
              "expected": [
                0,
                2
              ],
              "explanation": "",
              "id": 9903,
              "kind": "multiple",
              "language": null,
              "marks": null,
              "model": "",
              "name": "Inversibilidad",
              "note": "",
              "number": 3,
              "points": 100,
              "result": {
                "status": "failed"
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "",
              "state": "graded"
            },
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "abuelo(A, N) :- progenitor(A, P), progenitor(P, N).",
              "description": "<p>Definí <code>abuelo/2</code>, que relaciona a un abuelo con su nieto. Tiene que ser inversible.</p>\n",
              "earned": 250,
              "expected": [],
              "explanation": "",
              "id": 9904,
              "kind": "code",
              "language": "prolog",
              "marks": null,
              "model": "",
              "name": "Abuelo",
              "note": "",
              "number": 4,
              "points": 250,
              "result": {
                "out": "",
                "status": "passed",
                "tests": [
                  {
                    "result": "",
                    "status": "passed",
                    "title": "abe_es_abuelo_de_bart"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "nietos_de_abe"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "abuelos_de_lisa"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "homero_no_es_abuelo"
                  }
                ]
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "abuelo(Abuelo, Nieto) :- progenitor(Abuelo, Padre), progenitor(Padre, Nieto).\n",
              "state": "graded"
            }
          ],
          "max": 350,
          "paradigm": "logico",
          "title": "Parte B · Lógico"
        },
        {
          "context": "",
          "items": [
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(km) { energia = energia - 10 }\n}",
              "description": "<p>Definí el objeto <code>pepita</code>, que arranca con 100 de energía: <code>energia()</code> la informa y\n<code>volar(kilometros)</code> gasta un punto por kilómetro.</p>\n",
              "earned": 166,
              "expected": [],
              "explanation": "",
              "id": 9905,
              "kind": "code",
              "language": "wollok",
              "marks": null,
              "model": "",
              "name": "Pepita",
              "note": "",
              "number": 5,
              "points": 250,
              "result": {
                "out": "",
                "status": "failed",
                "tests": [
                  {
                    "result": "",
                    "status": "passed",
                    "title": "pepita arranca con 100 de energía"
                  },
                  {
                    "result": "",
                    "status": "passed",
                    "title": "pepita volar gasta un punto por kilómetro"
                  },
                  {
                    "result": "Expected <85> but found <80>",
                    "status": "failed",
                    "title": "pepita los vuelos se acumulan"
                  }
                ]
              },
              "rubric": [],
              "self_points": 0,
              "self_score": null,
              "solution": "object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(kilometros) { energia = energia - kilometros }\n}\n",
              "state": "graded"
            },
            {
              "answer": "",
              "answers": [],
              "choices": [],
              "content": "",
              "description": "<p>Hacé el diagrama de objetos de <code>pepita</code> después de volar 10 kilómetros.</p>\n",
              "earned": 0,
              "expected": [],
              "explanation": "",
              "id": 9906,
              "kind": "open",
              "language": null,
              "marks": null,
              "model": "<p><code>pepita</code> → <code>energia</code> → <code>90</code></p>\n",
              "name": "Diagrama",
              "note": "pepita -> energia -> 90",
              "number": 6,
              "points": 0,
              "result": {
                "status": "self"
              },
              "rubric": [
                "Está `pepita` con su referencia `energia`",
                "`energia` apunta a 90"
              ],
              "self_points": 100,
              "self_score": null,
              "solution": "",
              "state": "graded"
            }
          ],
          "max": 350,
          "paradigm": "objetos",
          "title": "Parte C · Objetos"
        }
      ],
      "started_at": 1799913600,
      "submitted_at": 1799913650
    },
    "status": {
      "closed": [],
      "current": {
        "answered": [
          9901
        ],
        "attempt": 2,
        "auto": false,
        "deadline": 1800000040,
        "exam": {
          "based_on": "Final de prueba",
          "id": 99,
          "minutes": 1,
          "name": "Simulacro de prueba"
        },
        "grace": 30,
        "items": 6,
        "now": 1800000000,
        "progress": {
          "done": 0,
          "errors": [],
          "failed": [],
          "total": 0
        },
        "started_at": 1799999980,
        "state": "in_progress",
        "submitted_at": null
      },
      "now": 1800000000
    },
    "view": {
      "attempt": 2,
      "deadline": 1800000040,
      "exam": {
        "based_on": "Final de prueba",
        "description": "<p>Un simulacro corto para probar la interfaz: una consigna de cada tipo en cada parte.</p>\n",
        "id": 99,
        "minutes": 1,
        "name": "Simulacro de prueba"
      },
      "grace": 30,
      "now": 1800000000,
      "parts": [
        {
          "context": "<p>Una veterinaria registra a sus pacientes:</p>\n<pre><code class=\"language-haskell\">data Mascota = Mascota { nombre :: String, edad :: Int } deriving (Show, Eq)\n</code></pre>\n",
          "items": [
            {
              "choices": [
                "Una función de orden superior",
                "Un tipo de dato",
                "Una lista"
              ],
              "description": "<p>¿Qué es <code>map</code>?</p>\n",
              "id": 9901,
              "initial": "",
              "kind": "choice",
              "language": null,
              "name": "Orden superior",
              "note": false,
              "number": 1,
              "points": 100,
              "saved": {
                "content": "Una función de orden superior",
                "note": "",
                "saved_at": 1799999990
              },
              "self_points": 0
            },
            {
              "choices": [],
              "description": "<p>Definí <code>edades :: [Mascota] -&gt; [Int]</code>, que da la edad de cada mascota, en el mismo orden.</p>\n",
              "id": 9902,
              "initial": "",
              "kind": "code",
              "language": "haskell",
              "name": "Edades",
              "note": false,
              "number": 2,
              "points": 200,
              "saved": null,
              "self_points": 0
            }
          ],
          "max": 300,
          "paradigm": "funcional",
          "title": "Parte A · Funcional"
        },
        {
          "context": "<pre><code class=\"language-prolog\">progenitor(homero, bart).\nprogenitor(homero, lisa).\nprogenitor(abe, homero).\n</code></pre>\n",
          "items": [
            {
              "choices": [
                "`progenitor/2`",
                "`mayor(X, Y) :- X > Y.`",
                "`hermano(X, Y) :- progenitor(P, X), progenitor(P, Y), X \\= Y.`"
              ],
              "description": "<p>Marcá los predicados que son inversibles en todos sus argumentos.</p>\n",
              "id": 9903,
              "initial": "",
              "kind": "multiple",
              "language": null,
              "name": "Inversibilidad",
              "note": false,
              "number": 3,
              "points": 100,
              "saved": null,
              "self_points": 0
            },
            {
              "choices": [],
              "description": "<p>Definí <code>abuelo/2</code>, que relaciona a un abuelo con su nieto. Tiene que ser inversible.</p>\n",
              "id": 9904,
              "initial": "",
              "kind": "code",
              "language": "prolog",
              "name": "Abuelo",
              "note": false,
              "number": 4,
              "points": 250,
              "saved": null,
              "self_points": 0
            }
          ],
          "max": 350,
          "paradigm": "logico",
          "title": "Parte B · Lógico"
        },
        {
          "context": "",
          "items": [
            {
              "choices": [],
              "description": "<p>Definí el objeto <code>pepita</code>, que arranca con 100 de energía: <code>energia()</code> la informa y\n<code>volar(kilometros)</code> gasta un punto por kilómetro.</p>\n",
              "id": 9905,
              "initial": "",
              "kind": "code",
              "language": "wollok",
              "name": "Pepita",
              "note": false,
              "number": 5,
              "points": 250,
              "saved": null,
              "self_points": 0
            },
            {
              "choices": [],
              "description": "<p>Hacé el diagrama de objetos de <code>pepita</code> después de volar 10 kilómetros.</p>\n",
              "id": 9906,
              "initial": "",
              "kind": "open",
              "language": null,
              "name": "Diagrama",
              "note": true,
              "number": 6,
              "points": 0,
              "saved": null,
              "self_points": 100
            }
          ],
          "max": 350,
          "paradigm": "objetos",
          "title": "Parte C · Objetos"
        }
      ],
      "started_at": 1799999980
    }
  },
  "exercises": {
    "5701": {
      "choices": [],
      "comment_type": "cpp",
      "corollary": "",
      "description": "<h2>La idea</h2>\n<p>En Haskell todo valor tiene un tipo, y el compilador lo conoce <strong>antes de ejecutar</strong>: si una\nexpresión no tipa, el programa no compila. Además, no hace falta escribir los tipos: Haskell los\n<strong>infiere</strong> a partir de cómo se usa cada cosa en la definición. Lo que escribís con <code>::</code> es la\n<strong>firma</strong>, y el compilador la chequea contra lo que infiere.</p>\n<pre><code class=\"language-haskell\">aprobo :: Int -&gt; Bool\naprobo nota = nota &gt;= 6\n</code></pre>\n<p>Aunque se puedan inferir, conviene escribir las firmas: documentan qué recibe y qué devuelve cada\nfunción, y hacen que un error aparezca donde está y no tres funciones más allá. En el final,\nademás, te las piden.</p>\n<p>Una aclaración de vocabulario que corrige la cátedra: el <strong>tipado estático</strong> es una\ncaracterística de Haskell, no del paradigma funcional. Hay lenguajes funcionales con tipado\ndinámico (Lisp, Scheme o Clojure, por ejemplo).</p>\n<h2>Variables de tipo: polimorfismo paramétrico</h2>\n<p>¿De qué tipo es <code>id x = x</code>? Sirve para un <code>Bool</code>, para un <code>String</code> y hasta para una función. Su\ntipo usa una <strong>variable de tipo</strong>, que se escribe en minúscula:</p>\n<pre><code class=\"language-haskell\">id :: a -&gt; a\nlength :: [a] -&gt; Int\nhead :: [a] -&gt; a\nfst :: (a, b) -&gt; a\nmap :: (a -&gt; b) -&gt; [a] -&gt; [b]\nfilter :: (a -&gt; Bool) -&gt; [a] -&gt; [a]\n</code></pre>\n<ul>\n<li><code>a</code> quiere decir «cualquier tipo, pero el mismo en todos los lugares donde aparece <code>a</code>».\n<code>id :: a -&gt; a</code> dice que devuelve algo del mismo tipo que recibe.</li>\n<li>Letras distintas quieren decir que <strong>pueden</strong> ser tipos distintos, no que <strong>tienen</strong> que\nserlo: <code>fst (2, 5)</code> es válido, con <code>a</code> y <code>b</code> ambos numéricos.</li>\n<li>Las variables de tipo de la firma no tienen nada que ver con las de la definición. En\n<code>id :: a -&gt; a</code> y <code>id a = a</code>, la primera <code>a</code> es un tipo y la segunda, un valor.</li>\n</ul>\n<p>Una función que acepta cualquier tipo, sin pedirle nada, tiene <strong>polimorfismo paramétrico</strong>: se\ndefine una vez y sirve para todos. <code>length</code> no mira los elementos de la lista; por eso no les\npide nada.</p>\n<p>Si lo probás con <code>:t</code> en un GHC actual, <code>length</code>, <code>elem</code>, <code>sum</code>, <code>maximum</code> o <code>foldr</code> aparecen\ncon <code>Foldable t =&gt; t a</code> en lugar de <code>[a]</code> (por ejemplo, <code>length :: Foldable t =&gt; t a -&gt; Int</code>):\nes una generalización para recorrer otras estructuras además de las listas. En la materia, como\nen el apunte, se responde con listas.</p>\n<h2>Typeclasses: cuando no sirve cualquier tipo</h2>\n<p><code>(+)</code> suma <code>Int</code>, <code>Float</code> y <code>Double</code>, pero su tipo no puede ser <code>a -&gt; a -&gt; a</code>: <code>True + False</code> o\n<code>head + last</code> no tienen sentido. Hace falta decir «cualquier tipo, siempre que sea un número».\nEso es una <strong>restricción de typeclass</strong>, y va antes de <code>=&gt;</code>:</p>\n<pre><code class=\"language-haskell\">(+)  :: Num a =&gt; a -&gt; a -&gt; a\n(&gt;)  :: Ord a =&gt; a -&gt; a -&gt; Bool\n(==) :: Eq a  =&gt; a -&gt; a -&gt; Bool\n</code></pre>\n<p>Una <strong>typeclass</strong> agrupa tipos que comparten una interfaz (operaciones que cada tipo\nimplementa) y puede dar implementaciones por defecto. Las tres que más aparecen:</p>\n<table><thead><tr><th>Typeclass</th><th>Qué permite</th><th>Ejemplos de tipos</th></tr></thead><tbody>\n<tr><td><code>Eq</code></td><td><code>==</code>, <code>/=</code> y lo que las usa, como <code>elem</code></td><td>números, <code>Char</code>, <code>Bool</code>, <code>String</code>, tuplas y listas de tipos <code>Eq</code></td></tr>\n<tr><td><code>Ord</code></td><td><code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>, <code>max</code>, <code>min</code>, <code>maximum</code>, <code>minimum</code></td><td>números, <code>Char</code>, <code>String</code> (orden alfabético), tuplas y listas de tipos <code>Ord</code></td></tr>\n<tr><td><code>Num</code></td><td><code>+</code>, <code>-</code>, <code>*</code>, <code>abs</code>, <code>negate</code>, <code>sum</code> y los literales como <code>10</code></td><td><code>Int</code>, <code>Integer</code>, <code>Float</code>, <code>Double</code></td></tr>\n</tbody></table>\n<p>Las relaciones que el final da por sabidas:</p>\n<ul>\n<li><strong>Todo <code>Ord</code> es <code>Eq</code></strong>: <code>Ord</code> extiende a <code>Eq</code> (para saber si <code>a &lt;= b</code>, hay que saber si son\niguales). Con <code>Ord a</code> ya podés usar <code>==</code>, sin agregar <code>Eq a</code>.</li>\n<li><strong><code>Num</code> no implica <code>Ord</code> ni <code>Eq</code></strong>: son typeclasses independientes. Un tipo puede sumarse sin\ntener orden (los números complejos, por ejemplo). Si una función suma <strong>y</strong> compara, lleva las\ndos restricciones: <code>(Ord a, Num a) =&gt;</code>.</li>\n<li><strong>Las funciones no son instancias de <code>Eq</code>, <code>Ord</code>, <code>Num</code> ni <code>Show</code></strong>: no se pueden comparar,\nordenar, sumar ni mostrar.</li>\n</ul>\n<p>Que <code>==</code>, <code>&gt;</code> o <code>+</code> acepten muchos tipos, pero no todos, se llama <strong>polimorfismo ad-hoc</strong>.</p>\n<p>Las restricciones de una función salen de lo que <strong>usa</strong> su definición:</p>\n<pre><code class=\"language-haskell\">estaEn elemento lista = elem elemento lista\n-- estaEn :: Eq a =&gt; a -&gt; [a] -&gt; Bool          (elem compara con ==)\n\nsuperaA10 numero = numero &gt; 10\n-- superaA10 :: (Ord a, Num a) =&gt; a -&gt; Bool    (&gt; pide Ord, el 10 pide Num)\n\nesCero numero = numero == 0\n-- esCero :: (Eq a, Num a) =&gt; a -&gt; Bool        (Num no trae ==)\n</code></pre>\n<p>Y si un campo de un <code>data</code> ya fija el tipo, no hay variable: con\n<code>data Cafe = Cafe { precio :: Number, ... }</code>, la función\n<code>aumentarPrecio monto cafe = cafe { precio = precio cafe + monto }</code> es <code>Number -&gt; Cafe -&gt; Cafe</code>, y\nno <code>Num a =&gt; a -&gt; Cafe -&gt; Cafe</code> (esa firma no compila: <code>monto</code> se suma con un <code>Number</code>).</p>\n<h2>Cómo inferir un tipo, paso a paso</h2>\n<p>El método de la cátedra:</p>\n<ol>\n<li><strong>Contá los parámetros</strong>, incluidos los implícitos. En una definición sin el último argumento\n(<em>point-free</em>), la composición devuelve una función: la lista que le falta a <code>filter</code> o a\n<code>map</code> es un parámetro más.</li>\n<li><strong>Seguí la composición de derecha a izquierda</strong>: en <code>g . h</code> primero se aplica <code>h</code>, y lo que\ndevuelve cada función es lo que recibe la siguiente. Escribí el tipo de cada pieza y hacelas\ncoincidir.</li>\n<li><strong>Juntá las restricciones</strong> según lo que se usa: comparaciones (<code>Ord</code>), igualdades (<code>Eq</code>),\ncuentas y literales numéricos (<code>Num</code>).</li>\n<li><strong>Dejá el tipo más general</strong>: si nada obliga a que algo sea <code>Int</code> o <code>String</code>, va una variable\nde tipo.</li>\n</ol>\n<p>Un ejemplo del final del 04/12/2018 (A1):</p>\n<pre><code class=\"language-haskell\">f h j = sum . map j . filter h\n</code></pre>\n<ul>\n<li>A la composición le falta un argumento, la lista: <code>f</code> recibe <code>h</code>, <code>j</code> y una lista.</li>\n<li><code>filter h</code> recibe la lista. Si es <code>[a]</code>, entonces <code>h :: a -&gt; Bool</code>, y devuelve <code>[a]</code>.</li>\n<li><code>map j</code> recibe esa <code>[a]</code>: <code>j :: a -&gt; c</code>, y devuelve <code>[c]</code>.</li>\n<li><code>sum</code> recibe <code>[c]</code> y devuelve un <code>c</code>. Para sumar, <code>Num c</code>.</li>\n<li>No hay ninguna comparación: no va <code>Ord</code>.</li>\n</ul>\n<pre><code class=\"language-haskell\">f :: Num c =&gt; (a -&gt; Bool) -&gt; (a -&gt; c) -&gt; [a] -&gt; c\n</code></pre>\n<p>Otro, con patrones y guardas (está en el apunte y lo tomó el final del 16/07/2016, C1):</p>\n<pre><code class=\"language-haskell\">f x _ [] = x\nf x y (z:zs)\n  | y z &gt; 0   = z + f x y zs\n  | otherwise = f x y zs\n</code></pre>\n<ul>\n<li>Por el primer patrón, el tercer parámetro es una lista y <code>f</code> devuelve lo mismo que recibe como\nprimer parámetro: <code>a -&gt; ?? -&gt; [b] -&gt; a</code>.</li>\n<li>En <code>y z &gt; 0</code>, <code>y</code> recibe un elemento de la lista y lo que devuelve se compara con <code>&gt;</code> contra un\nliteral: <code>y :: b -&gt; c</code>, con <code>Ord c</code> y <code>Num c</code>.</li>\n<li>En <code>z + f x y zs</code> se suma un elemento de la lista con lo que devuelve <code>f</code>: <code>b</code> y <code>a</code> son el\nmismo tipo, y numérico.</li>\n</ul>\n<pre><code class=\"language-haskell\">f :: (Num a, Ord c, Num c) =&gt; a -&gt; (a -&gt; c) -&gt; [a] -&gt; a\n</code></pre>\n<p>Fijate que los elementos de la lista no necesitan <code>Ord</code>: lo que se compara es lo que devuelve\n<code>y</code>, no los elementos.</p>\n<h2>Alias de tipo y listas de funciones</h2>\n<p><code>type</code> le pone un nombre del dominio a un tipo que ya existe. No crea un tipo nuevo: es un\nsinónimo que hace más legible la firma.</p>\n<pre><code class=\"language-haskell\">type Medicamento = [String] -&gt; [String]\ntype Requisito = Alimento -&gt; Bool\n\ncalorias :: Alimento -&gt; Float\nesBajoEnCalorias :: Alimento -&gt; Bool\ntieneProteinas :: Alimento -&gt; Bool\n\nana :: [Requisito]             -- lo mismo que [Alimento -&gt; Bool]\nana = [esBajoEnCalorias, tieneProteinas]\n</code></pre>\n<p>Una lista de funciones es tan válida como una de números, pero <strong>todas tienen que ser del mismo\ntipo</strong>. <code>[esBajoEnCalorias, calorias]</code> no tipa: una es <code>Alimento -&gt; Bool</code> y la otra,\n<code>Alimento -&gt; Float</code> (GHC: <em>Couldn't match type ‘Float’ with ‘Bool’</em>). No alcanza con que las\ndos reciban un <code>Alimento</code>: también tiene que coincidir lo que devuelven.</p>\n<h2>data, deriving y «No instance for Show»</h2>\n<p>Un <code>data</code> nuevo no sabe mostrarse, compararse ni ordenarse hasta que lo hacés instancia de esas\ntypeclasses:</p>\n<pre><code class=\"language-haskell\">data Concepto = Insuficiente | Regular | Aprobado | Sobresaliente\n</code></pre>\n<pre><code>&gt; Regular\nNo instance for (Show Concepto) arising from a use of 'print'\n&gt; Sobresaliente &gt; Regular\nNo instance for (Ord Concepto) arising from a use of '&gt;'\n</code></pre>\n<p>La forma corta es <code>deriving</code>: Haskell genera las instancias por vos.</p>\n<pre><code class=\"language-haskell\">data Concepto = Insuficiente | Regular | Aprobado | Sobresaliente\n  deriving (Show, Eq, Ord)\n</code></pre>\n<p>Lo que conviene saber de lo derivado:</p>\n<ul>\n<li><strong>El <code>Ord</code> derivado sigue el orden en que escribiste las cosas.</strong> En una enumeración, el primer\nconstructor es el menor: <code>Insuficiente &lt; Sobresaliente</code>. En un registro, compara campo por\ncampo <strong>empezando por el primero</strong>: si el primer campo de <code>Persona</code> es el nombre, las ordena\nalfabéticamente, no por edad. Para otro criterio, se escribe la instancia a mano\n(<code>instance Ord Persona where ...</code>) o, más simple, se compara por un criterio\n(<code>maximum (map edad personas)</code>).</li>\n<li><strong>Derivar exige que las partes sean instancias.</strong> <code>deriving Show</code> en un registro necesita que\ncada campo sea <code>Show</code>, y <code>deriving Ord</code> necesita <code>Eq</code>: GHC lo rechaza con\n<em>No instance for (Eq Persona) arising from the 'deriving' clause</em>.</li>\n<li><strong>Las tuplas y las listas ya son <code>Eq</code> y <code>Ord</code></strong> si sus componentes lo son, y comparan en orden:\nprimero el primer componente y, si empatan, el segundo. <code>(3, 2) &gt; (1, 9)</code> es <code>True</code>.</li>\n</ul>\n<h3>Cuando lo que se quiere mostrar es una función</h3>\n<pre><code>&gt; map (+ 1)\nNo instance for (Show ([b0] -&gt; [b0]))\n  (maybe you haven't applied enough arguments to a function?)\n</code></pre>\n<p>Una función no es instancia de <code>Show</code>: la consola no sabe imprimirla. Casi siempre quiere decir\nque <strong>faltan argumentos</strong> (<code>map (+ 1) [1, 2, 3]</code> sí se muestra). En los TP se agrega\n<code>import Text.Show.Functions</code>, que muestra cualquier función como <code>&lt;function&gt;</code>; eso también\npermite derivar <code>Show</code> en un <code>data</code> que tiene un campo función.</p>\n<p>El mismo error aparece en las pruebas: <code>shouldBe</code> necesita <code>Show</code> (para mostrar lo esperado y lo\nobtenido) y <code>Eq</code> (para compararlos) del tipo que compara. Si tu <code>data</code> no los deriva, esa prueba\nno compila.</p>\n<h2>Typeclasses propias</h2>\n<p>Las typeclasses son abiertas: podés declarar una y sumarle tipos.</p>\n<pre><code class=\"language-haskell\">class Nota a where\n  aprobo :: a -&gt; Bool\n\ninstance Nota Integer where\n  aprobo nota = nota &gt;= 6\n\ninstance Nota Concepto where\n  aprobo Insuficiente = False\n  aprobo _ = True\n</code></pre>\n<p><code>aprobo :: Nota a =&gt; a -&gt; Bool</code> es polimórfica ad-hoc: sirve para los tipos que se suscribieron\na <code>Nota</code>, y para ningún otro. La typeclass no es un tipo: es un contrato que cada tipo firma.</p>\n<h2>Errores comunes</h2>\n<ul>\n<li><strong>Olvidar <code>Ord</code> cuando hay una comparación contra un número</strong> (<code>numero &gt; 10</code>). El literal pide\n<code>Num</code> y la comparación pide <code>Ord</code>, y ninguna implica a la otra.</li>\n<li><strong>Dar un tipo particular cuando se pide el más general</strong>: si <code>mayoresA x = filter (&gt; x)</code> se\nusa con notas, <code>Int -&gt; [Int] -&gt; [Int]</code> es correcto para ese uso, pero no es <em>el</em> tipo de la\nfunción: nada en la definición exige <code>Int</code>.</li>\n<li><strong>Pedir de más</strong>: <code>(Ord a, Num a)</code> para <code>esCero numero = numero == 0</code>, que nunca usa <code>&lt;</code> ni\n<code>&gt;</code>. Compila, pero no es el más general.</li>\n<li><strong>Poner una variable donde un campo ya fija el tipo</strong>: si <code>precio :: Number</code>, el monto que se le\nsuma es <code>Number</code>, no <code>Num a =&gt; a</code>.</li>\n<li><strong>Leer la composición de izquierda a derecha.</strong> En <code>g . h . k</code>, primero <code>k</code>.</li>\n<li><strong>Olvidar el parámetro implícito</strong> de una definición point-free.</li>\n<li><strong>Confundir el tipo del criterio con el del resultado</strong>: <code>takeWhile (&lt; x)</code> devuelve una lista,\naunque <code>(&lt; x)</code> devuelva <code>Bool</code>. Las que devuelven <code>Bool</code> son las que responden algo sobre toda\nla lista, como <code>any</code> y <code>all</code>.</li>\n<li><strong>Creer que el chequeo de tipos sabe si algo termina</strong>: <code>[1 ..]</code> es una <code>[Integer]</code> como\ncualquier otra. Tipar y terminar son preguntas distintas.</li>\n<li><strong>Esperar que el <code>Ord</code> derivado de un registro compare por el campo que te interesa</strong>: compara\npor el primero.</li>\n<li><strong>Querer mostrar una función</strong>: <em>No instance for Show</em> casi siempre avisa que faltan argumentos.</li>\n</ul>\n<h2>Cómo lo pregunta el final</h2>\n<p>Los tipos aparecen en 9 de los 13 finales de 2023 a 2025, siempre en la parte de funcional y con\nalguno de estos formatos:</p>\n<ul>\n<li><strong>Inferí el tipo de una función point-free</strong> con composición y orden superior. Es la consigna\nclásica: 03/12/2016 A1 (<code>f x y = (&gt;10) . head . filter (x y)</code>), 04/12/2018 A1 (la de arriba) y\n24/02/2024 C1, con <code>sum</code>, <code>filter</code>, <code>head</code> y tuplas (es el Final de este tema). Suele venir con\nverdaderos o falsos sobre la misma función: si es de orden superior, si usa aplicación parcial,\nsi termina con listas infinitas.</li>\n<li><strong>Da el tipo de todas las funciones</strong> de un enunciado con <code>data</code>: 07/12/2024 (por ejemplo,\n<code>esDesarrolladoPor dev = (== dev) . desarrolladora</code> es <code>String -&gt; Videojuego -&gt; Bool</code>, porque\n<code>desarrolladora</code> devuelve un <code>String</code>), y los cafés de 27/09/2023 B1 (con <code>Double</code>) y\n19/07/2025 B1 (con el <code>Number</code> de PdePreludat:\n<code>modificarCalorias :: (Number -&gt; Number) -&gt; Cafe -&gt; Cafe</code>).</li>\n<li><strong>El tipo de una lista de funciones</strong>: 18/10/2024 A1c (el de <code>juan</code>, una persona modelada\ncomo la lista de sus requisitos) y 21/12/2024 B1 (el de <code>ana</code>).</li>\n<li><strong>El tipo de un concepto del dominio</strong>: 27/07/2024 A1 pide el de un medicamento\n(<code>[String] -&gt; [String]</code>) y el de <code>curaTodosLos sintomas medicamento = medicamento sintomas == []</code>,\nque en su forma más general es <code>Eq b =&gt; a -&gt; (a -&gt; [b]) -&gt; Bool</code>.</li>\n<li><strong>¿Tipa?</strong>: decidir si una expresión tipa antes de preguntarse qué hace (03/08/2024 A2a).</li>\n<li><strong>Una firma demasiado específica</strong>: 20/02/2016 A3 pregunta qué problema tiene declarar\n<code>negate :: Int -&gt; Int</code> (pierde generalidad: es <code>Num a =&gt; a -&gt; a</code>).</li>\n</ul>\n<p>Al responder, escribí la firma completa con sus restricciones y justificá cada una con la parte\ndel código que la exige («<code>Ord</code>, por el <code>&gt;</code>»). El recuadro de cada final pide ser puntual\n(«respuestas en exceso generales son tan malas como respuestas incompletas»): eso habla de la\njustificación, que tiene que señalar el código concreto. El tipo, en cambio, sí tiene que ser el\nmás general.</p>\n",
      "editor": 0,
      "evaluator": false,
      "extension": "txt",
      "hint": "",
      "initial": "",
      "kind": "Reading",
      "language": "text",
      "layout": 0,
      "name": "Teoría",
      "number": 1,
      "queriable": false,
      "visible_extra": null
    },
    "5702": {
      "choices": [
        "cura :: String -> [String] -> [String]",
        "cura :: a -> [a] -> [a]",
        "cura :: Eq a => a -> [a] -> [a]",
        "cura :: Ord a => a -> [a] -> [a]",
        "cura :: Eq a => a -> [a] -> Bool"
      ],
      "comment_type": "cpp",
      "corollary": "<p><code>cura</code> recibe el síntoma y, por aplicación parcial, devuelve <code>filter (/= sintoma)</code>: una\nfunción <code>[a] -&gt; [a]</code>. La única operación sobre los elementos es <code>/=</code>, de la typeclass <code>Eq</code>,\nasí que esa es la única restricción. <code>String -&gt; [String] -&gt; [String]</code> es un caso particular,\ny en el final se pide el tipo más general.</p>\n<p>Para el medicamento conviene un alias: <code>type Medicamento = [String] -&gt; [String]</code>, y entonces\n<code>amoxicilina :: Medicamento</code>.</p>\n",
      "description": "<p><em>(Código del Final 27/07/2024 · Parte A, que pedía el tipo de un medicamento. Acá, el de\n<code>cura</code>.)</em></p>\n<p>Para modelar medicamentos que eliminan síntomas de una lista, se definió:</p>\n<pre><code class=\"language-haskell\">cura sintoma = filter (/= sintoma)\n\namoxicilina = cura \"infeccion\"\n</code></pre>\n<p>¿Cuál es el tipo <strong>más general</strong> de <code>cura</code>?</p>\n",
      "editor": 3,
      "evaluator": false,
      "extension": "txt",
      "hint": "",
      "initial": "",
      "kind": "Problem",
      "language": "text",
      "layout": 0,
      "name": "El tipo más general de cura",
      "number": 2,
      "queriable": false,
      "visible_extra": null
    },
    "5703": {
      "choices": [],
      "comment_type": "haskell",
      "corollary": "<p><strong>Las instancias.</strong> Sin <code>deriving</code>, fallan las pruebas que comparan, ordenan o muestran\nprioridades y pacientes, con <em>No instance for (Eq …)</em>, <em>(Ord …)</em> o <em>(Show …)</em>. En un GHC\nnormal ni siquiera compilarían, porque <code>shouldBe</code> pide <code>Show</code> y <code>Eq</code>; este evaluador difiere\nlos errores de tipos y los reporta en cada prueba que los usa. Y derivar <code>Show</code> en <code>Paciente</code>\nexige que sus campos sean <code>Show</code>: si <code>Prioridad</code> no lo deriva, mostrar un paciente falla con\n<em>No instance for (Show Prioridad)</em>. El <code>Ord</code>\nderivado sigue el orden en que declaraste los constructores: <code>Baja &lt; Media &lt; Alta &lt; Critica</code>.\nSi los escribías al revés, <code>Critica</code> quedaba como la menor y la guardia atendía primero a los\nleves.</p>\n<p><strong>Las firmas.</strong></p>\n<ul>\n<li><code>elMayorSegun :: Ord b =&gt; (a -&gt; b) -&gt; [a] -&gt; a</code>. A los elementos (<code>a</code>) no se les pide nada:\nsolo se comparan los resultados del criterio, con <code>&gt;</code>. Por eso va <code>Ord b</code> y no <code>Num b</code>: las\npruebas la usan con un <code>Char</code>, que no es número. (Con <code>foldl1</code>, un GHC actual infiere\n<code>Foldable t =&gt; t a</code> en lugar de <code>[a]</code>; las dos firmas pasan, y en la materia se escribe con\nlistas.)</li>\n<li><code>cuantosCon :: Eq b =&gt; (a -&gt; b) -&gt; b -&gt; [a] -&gt; Int</code>. Solo compara por igualdad, así que\nalcanza con <code>Eq b</code>. Con <code>Ord b</code> también compila, pero pide de más.</li>\n<li><code>proximoAAtender :: [Paciente] -&gt; Paciente</code>: acá sí el tipo es concreto, porque usa campos\nde <code>Paciente</code>.</li>\n</ul>\n<p>Una firma demasiado específica, como <code>(Paciente -&gt; Int) -&gt; [Paciente] -&gt; Paciente</code>, no pasa\nlas pruebas con palabras ni con tuplas. Una con restricciones de más, como\n<code>(Ord b, Num b) =&gt;</code>, tampoco es la más general: en GHC, usarla con un <code>Char</code> da\n<em>No instance for (Num Char)</em>. Ojo, que este evaluador difiere los errores de tipos y una\nrestricción que la función nunca usa puede pasar las pruebas igual.</p>\n<p><strong>El desempate.</strong> <code>(prioridad paciente, minutosEsperando paciente)</code> es una tupla, y las tuplas\nson <code>Ord</code> si sus componentes lo son: comparan primero la prioridad y, si empatan, los minutos.\nAsí <code>elMayorSegun</code> resuelve el desempate sin una función nueva. Al revés,\n<code>(minutosEsperando paciente, prioridad paciente)</code>, Eva (prioridad baja, 90 minutos) le ganaría\na Ana (prioridad media, 40 minutos).</p>\n<p><code>elMayorSegun</code> también se puede escribir con recursividad y guardas, o como\n<code>head (filter ((== maximum (map criterio lista)) . criterio) lista)</code>. Esa versión usa <code>==</code> y\nno hace falta agregar <code>Eq b</code>: todo <code>Ord</code> es <code>Eq</code>.</p>\n<h4>Una solución posible</h4>\n<pre><code class=\"language-haskell\">data Prioridad = Baja | Media | Alta | Critica\n  deriving (Show, Eq, Ord)\n\ndata Paciente = Paciente {\n  nombre :: String,\n  prioridad :: Prioridad,\n  minutosEsperando :: Int\n} deriving (Show, Eq)\n\nelMayorSegun :: Ord b =&gt; (a -&gt; b) -&gt; [a] -&gt; a\nelMayorSegun criterio = foldl1 (elMayorEntre criterio)\n\nelMayorEntre :: Ord b =&gt; (a -&gt; b) -&gt; a -&gt; a -&gt; a\nelMayorEntre criterio uno otro\n  | criterio otro &gt; criterio uno = otro\n  | otherwise = uno\n\nproximoAAtender :: [Paciente] -&gt; Paciente\nproximoAAtender = elMayorSegun (\\paciente -&gt; (prioridad paciente, minutosEsperando paciente))\n\ncuantosCon :: Eq b =&gt; (a -&gt; b) -&gt; b -&gt; [a] -&gt; Int\ncuantosCon criterio valor = length . filter ((== valor) . criterio)\n</code></pre>\n",
      "description": "<p>En la guardia de un hospital, cada paciente tiene una prioridad (<code>Baja</code>, <code>Media</code>, <code>Alta</code> o\n<code>Critica</code>, de menor a mayor) y los minutos que lleva esperando. El código ya declara los\ntipos, pero todavía no los hace instancia de ninguna typeclass.</p>\n<ol>\n<li>Hacé que las prioridades se puedan <strong>mostrar</strong>, <strong>comparar por igualdad</strong> y <strong>ordenar</strong>\n(<code>Critica</code> es la mayor), y que los pacientes se puedan mostrar y comparar por igualdad.\nLas pruebas comparan con <code>shouldBe</code>, que necesita <code>Show</code> y <code>Eq</code> del tipo que compara, y\ntambién usan <code>show</code>: esperan el texto que genera <code>deriving</code>.</li>\n<li><code>elMayorSegun criterio lista</code>: el elemento de la lista con el mayor valor según el\ncriterio. Tiene que servir para <strong>cualquier</strong> lista y cualquier criterio cuyo resultado se\npueda ordenar: pacientes por minutos, palabras por longitud, tuplas por su segundo\ncomponente. Suponé que la lista no está vacía.</li>\n<li><code>proximoAAtender pacientes</code>: el de mayor prioridad y, entre dos de la misma prioridad, el\nque más espera. Usá <code>elMayorSegun</code>.</li>\n<li><code>cuantosCon criterio valor lista</code>: cuántos elementos dan ese valor según el criterio. Por\nejemplo, <code>cuantosCon prioridad Alta guardia</code>. También para cualquier tipo.</li>\n</ol>\n<p>Escribí la <strong>firma</strong> de cada función con el <strong>tipo más general</strong>: las pruebas usan las\nfunciones con pacientes, números, palabras y tuplas, así que una firma demasiado específica\nno las pasa. Que estén las tres firmas también cuenta para aprobar: si falta alguna, el\nresultado la marca como <code>DeclaresTypeSignature:</code> seguido del nombre de la función.</p>\n",
      "editor": 0,
      "evaluator": true,
      "extension": "hs",
      "hint": "",
      "initial": "data Prioridad = Baja | Media | Alta | Critica\n\ndata Paciente = Paciente {\n  nombre :: String,\n  prioridad :: Prioridad,\n  minutosEsperando :: Int\n}\n\n-- Escribí la firma (con el tipo más general) y la definición de cada función.\n\nelMayorSegun = undefined\n\nproximoAAtender = undefined\n\ncuantosCon = undefined\n",
      "kind": "Problem",
      "language": "haskell",
      "layout": 0,
      "name": "Guardia: deriving, firmas y restricciones",
      "number": 3,
      "queriable": true,
      "visible_extra": "\nana = Paciente \"Ana\" Media 40\nbeto = Paciente \"Beto\" Critica 5\ncarla = Paciente \"Carla\" Alta 20\ndario = Paciente \"Dario\" Critica 15\neva = Paciente \"Eva\" Baja 90\n\nguardia = [ana, beto, carla, dario, eva]\n"
    },
    "5704": {
      "choices": [
        "El tipo más general de f es Num a => (a -> Bool) -> [(b, [a])] -> Bool: alcanza con Num, porque los números ya se pueden comparar.",
        "El tipo más general de f es (Ord a, Num a) => (a -> Bool) -> [(b, [a])] -> Bool.",
        "El tipo más general de f es (Ord a, Num a) => (a -> Bool) -> [(b, a)] -> Bool: filter h se queda con los segundos componentes que cumplen h.",
        "El tipo más general de f es (Ord a, Num a) => (a -> Bool) -> [(a, [a])] -> Bool: los dos componentes de cada par son del mismo tipo numérico.",
        "Si la lista de pares es infinita, f no termina: map snd tiene que transformar toda la lista antes de que head pueda tomar el primer elemento.",
        "Si la lista de pares es infinita y la lista de números del primer par es finita, f termina.",
        "Si la lista de números del primer par es infinita, f no termina, aunque sus primeros números ya sumen más de 15.",
        "Si el primer par tiene una lista finita de números pero algún par posterior tiene una lista infinita, f no termina."
      ],
      "comment_type": "cpp",
      "corollary": "<p><strong>El tipo.</strong> De derecha a izquierda, cada función recibe lo que devuelve la anterior:</p>\n<ul>\n<li><code>map snd :: [(b, c)] -&gt; [c]</code></li>\n<li><code>head :: [c] -&gt; c</code></li>\n<li><code>filter h :: [a] -&gt; [a]</code>, así que <code>c = [a]</code> y <code>h :: a -&gt; Bool</code></li>\n<li><code>sum :: [a] -&gt; a</code>, con <code>Num a</code></li>\n<li><code>(&gt;15) :: a -&gt; Bool</code>, con <code>Ord a</code> por el <code>&gt;</code> y <code>Num a</code> por el <code>15</code></li>\n</ul>\n<pre><code class=\"language-haskell\">f :: (Ord a, Num a) =&gt; (a -&gt; Bool) -&gt; [(b, [a])] -&gt; Bool\n</code></pre>\n<p>Las dos trampas: olvidar <code>Ord</code> (la resolución que circula pone solo <code>Num</code>) y no ver que\n<code>filter</code> se aplica a lo que devuelve <code>head</code>, así que el segundo componente de cada par es una\nlista. <code>sumatoriaMayorA15</code> tiene exactamente el mismo tipo.</p>\n<p><strong>¿Termina?</strong> Como afirmación general, es falsa: depende de cuál lista sea infinita. Con\nevaluación diferida, una lista infinita de pares no molesta, porque <code>head</code> solo pide el\nprimero. Lo que no termina es <code>sum</code> sobre una lista infinita: pasa si son infinitos los\nnúmeros <strong>del primer par</strong>, y solo en ese caso. En el final, un «Verdadero» o un «Falso» sin\ndistinguir escenarios no alcanza.</p>\n<p>Fijate también que el tipo no dice nada de la terminación: <code>[(\"a\", [1 ..])]</code> y\n<code>[(\"a\", [1, 2])]</code> tienen el mismo tipo. El chequeo de tipos ocurre antes de ejecutar y no sabe\nsi una lista es infinita.</p>\n",
      "description": "<p><em>(Final 24/02/2024 · Parte C)</em></p>\n<p>Dadas las siguientes definiciones de la misma función, ambas correctas:</p>\n<pre><code class=\"language-haskell\">f h = (&gt;15) . sum . filter h . head . map snd\n\nsumatoriaMayorA15 cond ((_, numeros) : _) = sumarSi cond numeros &gt; 15\nsumarSi _ [] = 0\nsumarSi cond (nro:resto)\n  | cond nro  = nro + sumarSi cond resto\n  | otherwise = sumarSi cond resto\n</code></pre>\n<p>El final pedía <strong>inferir el tipo de <code>f</code></strong> y decir, justificando, si es verdadero o falso que\n<strong>«la función <code>f</code> no termina de evaluarse si se usan listas infinitas en los argumentos»</strong>.</p>\n<p>Marcá <strong>todas</strong> las afirmaciones correctas.</p>\n",
      "editor": 4,
      "evaluator": false,
      "extension": "txt",
      "hint": "",
      "initial": "",
      "kind": "Problem",
      "language": "text",
      "layout": 0,
      "name": "Inferir el tipo y decidir si termina",
      "number": 4,
      "queriable": false,
      "visible_extra": null
    }
  },
  "library": {
    "current": "starter:3",
    "shelves": [
      {
        "activity": 0,
        "available": true,
        "complete": false,
        "continue": true,
        "kind": "builtin",
        "name": "Final de Paradigmas",
        "next": {
          "chapter": "Funcional",
          "guide": 51,
          "guide_name": "Funciones, transparencia referencial y guardas",
          "id": 5101,
          "kind": "Reading",
          "level": null,
          "name": "Teoría"
        },
        "org": 3,
        "scope": "starter:3",
        "shelf": "starter:3",
        "solved": 0,
        "started": false,
        "total": 104
      },
      {
        "activity": 0,
        "available": true,
        "complete": false,
        "kind": "builtin",
        "name": "Objetos: recuperatorio",
        "next": {
          "chapter": "Tu parcial: Barbie",
          "guide": 11,
          "guide_name": "Barbie: diagramas y verdadero o falso",
          "id": 1101,
          "kind": "Problem",
          "level": null,
          "name": "Diagrama dinámico: línea 1"
        },
        "org": 2,
        "scope": "starter:2",
        "shelf": "starter:2",
        "solved": 0,
        "started": false,
        "total": 37
      }
    ]
  },
  "overview": {
    "book": {
      "chapters": [
        {
          "description": "<p>Haskell: composición, aplicación parcial, orden superior, evaluación diferida y tipos.</p>\n",
          "id": 301,
          "name": "Funcional",
          "number": 1,
          "paradigm": "funcional"
        },
        {
          "description": "<p>Prolog: universo cerrado, inversibilidad, functores, not, forall y findall.</p>\n",
          "id": 302,
          "name": "Lógico",
          "number": 2,
          "paradigm": "logico"
        },
        {
          "description": "<p>Wollok: polimorfismo, colecciones, excepciones, herencia y composición.</p>\n",
          "id": 303,
          "name": "Objetos",
          "number": 3,
          "paradigm": "objetos"
        },
        {
          "description": "<p>El mismo problema en los tres paradigmas, e identificar conceptos: dónde y para qué.</p>\n",
          "id": 304,
          "name": "Entre paradigmas",
          "number": 4,
          "paradigm": "entre"
        }
      ],
      "description": "<p>Práctica para el final de Paradigmas de Programación (UTN FRBA), por paradigma. Cada tema\nempieza con su teoría y sigue con tres ejercicios: uno <strong>fácil</strong>, uno de <strong>parcial</strong> y uno de\n<strong>final</strong>, tomado de una mesa real. Al terminar, un simulacro de los tres paradigmas con el\nreloj de la mesa: 2:30 h.</p>\n<p>Para aprobar hace falta completar el 60 % del examen y sacar al menos la mitad de los puntos\n<strong>en cada paradigma</strong>.</p>\n<p>Las preguntas de opción se corrigen al instante. El código se corrige con los evaluadores\nlocales (Docker): la primera vez tocá <strong>Preparar evaluador</strong>.</p>\n",
      "exercises": [
        {
          "guide": 51,
          "id": 5101,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 51,
          "id": 5102,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "¿Da lo mismo sumar dos veces que duplicar?",
          "source": ""
        },
        {
          "guide": 51,
          "id": 5103,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Scoring: velocidades, guardas y multas",
          "source": ""
        },
        {
          "guide": 51,
          "id": 5104,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Jon Snow después de cursar",
          "source": "Final 16/12/2017 · A1b"
        },
        {
          "guide": 52,
          "id": 5201,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 52,
          "id": 5202,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Sin la lambda: composición y aplicación parcial",
          "source": "Final 18/07/2015 · B3"
        },
        {
          "guide": 52,
          "id": 5203,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Cafetería: agregados con composición y aplicación parcial",
          "source": "Final 27/09/2023 · B2"
        },
        {
          "guide": 52,
          "id": 5204,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Mayorista: generalizar queEmpieceConA",
          "source": "Final 18/10/2024 · A1"
        },
        {
          "guide": 53,
          "id": 5301,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 53,
          "id": 5302,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Saludos: el número mágico",
          "source": "Final 15/07/2017 · Ad"
        },
        {
          "guide": 53,
          "id": 5303,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Club de lectura: el gusto de cada lector",
          "source": ""
        },
        {
          "guide": 53,
          "id": 5304,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Atletas y competencias: ¿qué modelado cubre el enunciado?",
          "source": "Final 14/12/2024 · B1-B2"
        },
        {
          "guide": 54,
          "id": 5401,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 54,
          "id": 5402,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "¿Termina (length . iterate (+5)) 0?",
          "source": "Final 27/02/2016 · A2b"
        },
        {
          "guide": 54,
          "id": 5403,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Café infinito: iterate, takeWhile y recursividad",
          "source": "Final 19/07/2025 · B3"
        },
        {
          "guide": 54,
          "id": 5404,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Lazy: el mejor medicamento para la varicela",
          "source": "Final 27/07/2024 · A3"
        },
        {
          "guide": 55,
          "id": 5501,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 55,
          "id": 5502,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "¿f es de orden superior?",
          "source": "Final 04/12/2018 · A3a"
        },
        {
          "guide": 55,
          "id": 5503,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Inmobiliaria: requisitos y ajustes sin recursividad",
          "source": ""
        },
        {
          "guide": 55,
          "id": 5504,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "¿destinosElegidos funciona?",
          "source": "Final 03/08/2024 · A2a"
        },
        {
          "guide": 56,
          "id": 5601,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 56,
          "id": 5602,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Expresividad y declaratividad",
          "source": ""
        },
        {
          "guide": 56,
          "id": 5603,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Productora de cine: lambdas, where y uncurry",
          "source": ""
        },
        {
          "guide": 56,
          "id": 5604,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Alimentos: ¿funciona, es declarativa, es expresiva?",
          "source": "Final 21/12/2024 · B3a-c"
        },
        {
          "guide": 57,
          "id": 5701,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 57,
          "id": 5702,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "El tipo más general de cura",
          "source": "Final 27/07/2024 · A1"
        },
        {
          "guide": 57,
          "id": 5703,
          "kind": "Problem",
          "language": "haskell",
          "level": "parcial",
          "name": "Guardia: deriving, firmas y restricciones",
          "source": ""
        },
        {
          "guide": 57,
          "id": 5704,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Inferir el tipo y decidir si termina",
          "source": "Final 24/02/2024 · C1-C2"
        },
        {
          "guide": 61,
          "id": 6101,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 61,
          "id": 6102,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Universo cerrado: lo que Brunilda no disfrutó",
          "source": "Final 19/07/2025 · A3"
        },
        {
          "guide": 61,
          "id": 6103,
          "kind": "Problem",
          "language": "prolog",
          "level": "parcial",
          "name": "Los amigos de Ted: hechos, reglas y consultas",
          "source": "Final 27/02/2016 · B1"
        },
        {
          "guide": 61,
          "id": 6104,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Acuerdos comerciales: lo que no hubo y lo que no se puede generar",
          "source": "Final 04/12/2018 · B1 y B4"
        },
        {
          "guide": 62,
          "id": 6201,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 62,
          "id": 6202,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Correlativas: el problema del is",
          "source": "Final 03/12/2016 · B1"
        },
        {
          "guide": 62,
          "id": 6203,
          "kind": "Problem",
          "language": "prolog",
          "level": "parcial",
          "name": "Obreros: el sueldo con una cláusula por functor",
          "source": "Final 16/07/2016 · B1-B3"
        },
        {
          "guide": 62,
          "id": 6204,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Supermercado: comproMarca/2 con latas y lácteos",
          "source": "Final 18/10/2024 · B1"
        },
        {
          "guide": 63,
          "id": 6301,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 63,
          "id": 6302,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Parque: ¿para quiénes vale el forall?",
          "source": "Final 27/09/2023 · A1"
        },
        {
          "guide": 63,
          "id": 6303,
          "kind": "Problem",
          "language": "prolog",
          "level": "parcial",
          "name": "Criadero: promedio de peso por salud y el mayor promedio",
          "source": "Final 06/12/2025 · 5a-5b"
        },
        {
          "guide": 63,
          "id": 6304,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Quisquillosos: la variable libre en el forall",
          "source": "Final 22/02/2025 · B1"
        },
        {
          "guide": 64,
          "id": 6401,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 64,
          "id": 6402,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Todos resistentes: la recursión que da false",
          "source": "Final 20/02/2016 · C1"
        },
        {
          "guide": 64,
          "id": 6403,
          "kind": "Problem",
          "language": "prolog",
          "level": "parcial",
          "name": "Acuerdos comerciales: quién recibe de quién",
          "source": "Final 04/12/2018 · B2-B3"
        },
        {
          "guide": 64,
          "id": 6404,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Comidas ricas: findall contra una recursión que vuelve atrás",
          "source": "Final 15/07/2017 · B1-B3"
        },
        {
          "guide": 65,
          "id": 6501,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 65,
          "id": 6502,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Bodegones: ¿ofrece mila?",
          "source": "Final 16/02/2019 · B2"
        },
        {
          "guide": 65,
          "id": 6503,
          "kind": "Problem",
          "language": "prolog",
          "level": "parcial",
          "name": "Correo: refactorizar sin listas de más ni lógica repetida",
          "source": ""
        },
        {
          "guide": 65,
          "id": 6504,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Bandas: ¿42 es una banda rockera?",
          "source": "Final 03/08/2024 · B1-B2"
        },
        {
          "guide": 66,
          "id": 6601,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 66,
          "id": 6602,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "La pasó mal: not sin generador",
          "source": "Final 19/07/2025 · A1-A2"
        },
        {
          "guide": 66,
          "id": 6603,
          "kind": "Problem",
          "language": "prolog",
          "level": "parcial",
          "name": "Biblioteca: generadores para cuatro predicados",
          "source": ""
        },
        {
          "guide": 66,
          "id": 6604,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Inscripción a finales: inversibilidad por argumento y contraejemplos",
          "source": "Final 24/02/2024 · B1-B2"
        },
        {
          "guide": 71,
          "id": 7101,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 71,
          "id": 7102,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Farmacia: ¿el medicamento conoce el descuento?",
          "source": "Final 04/12/2018 · C1c"
        },
        {
          "guide": 71,
          "id": 7103,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Datos compartidos: Mica, Tomi y el plan familiar",
          "source": ""
        },
        {
          "guide": 71,
          "id": 7104,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Comité de videojuegos: ¿quién recibe preferidosDelComite?",
          "source": "Final 07/12/2024 · Objetos 1c"
        },
        {
          "guide": 72,
          "id": 7201,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 72,
          "id": 7202,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Publicidades: ¿son polimórficas?",
          "source": "Final 24/02/2024 · A1c"
        },
        {
          "guide": 72,
          "id": 7203,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Obreros: el empresario paga sin preguntar",
          "source": "Final 16/07/2016 · Parte A"
        },
        {
          "guide": 72,
          "id": 7204,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Peajes: ¿hace falta Vehiculo?",
          "source": "Final 03/08/2024 · C1a"
        },
        {
          "guide": 73,
          "id": 7301,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 73,
          "id": 7302,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Compliqueti101: la bandera que busca un 10",
          "source": "Final 16/12/2017 · C1c"
        },
        {
          "guide": 73,
          "id": 7303,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Vivero: consultas y riego sin recorrer a mano",
          "source": ""
        },
        {
          "guide": 73,
          "id": 7304,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Jugadores: ¿hay efecto?",
          "source": "Final 22/02/2025 · A1a"
        },
        {
          "guide": 74,
          "id": 7401,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 74,
          "id": 7402,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Cajero: ¿qué tiene que entender el cliente de prueba?",
          "source": ""
        },
        {
          "guide": 74,
          "id": 7403,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Lucía, la paseadora: perros de prueba",
          "source": ""
        },
        {
          "guide": 74,
          "id": 7404,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Bibliotecaria: ¿qué prueban estos tests?",
          "source": ""
        },
        {
          "guide": 75,
          "id": 7501,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 75,
          "id": 7502,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Farmacia: ¿la jubilación mínima es del cliente?",
          "source": "Final 04/12/2018 · C1d"
        },
        {
          "guide": 75,
          "id": 7503,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Bodega: de objetos repetidos a una clase",
          "source": ""
        },
        {
          "guide": 75,
          "id": 7504,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Comité de videojuegos: ¿cómo representar a los jugadores?",
          "source": "Final 07/12/2024 · Objetos 1a"
        },
        {
          "guide": 76,
          "id": 7601,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 76,
          "id": 7602,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Una función de teatro: ¿se puede pasar una const?",
          "source": ""
        },
        {
          "guide": 76,
          "id": 7603,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Reservas: quién las crea y dónde se guardan",
          "source": "Final 13/02/2016 · B1-B2"
        },
        {
          "guide": 76,
          "id": 7604,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Parque de diversiones: ¿cuál es el diagrama?",
          "source": "Final 14/12/2024 · C2"
        },
        {
          "guide": 77,
          "id": 7701,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 77,
          "id": 7702,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Líneas: ¿el error devuelto frena algo?",
          "source": "Final 27/07/2024 · C1b"
        },
        {
          "guide": 77,
          "id": 7703,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Peajes: la solución superadora",
          "source": "Final 03/08/2024 · C2"
        },
        {
          "guide": 77,
          "id": 7704,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Peajes: ¿queda consistente?",
          "source": "Final 03/08/2024 · C1d"
        },
        {
          "guide": 78,
          "id": 7801,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 78,
          "id": 7802,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Alcancía: ¿con cuántas monedas arranca el test?",
          "source": ""
        },
        {
          "guide": 78,
          "id": 7803,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Billetera virtual: errores que no dejan nada a medias",
          "source": ""
        },
        {
          "guide": 78,
          "id": 7804,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Kaio Ken: ¿qué test verifica lo pedido?",
          "source": "Final 03/12/2016 · C-B3"
        },
        {
          "guide": 79,
          "id": 7901,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 79,
          "id": 7902,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Ferretería: polimorfismo con una implementación",
          "source": ""
        },
        {
          "guide": 79,
          "id": 7903,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Cursadas: lo común arriba, lo propio con super",
          "source": "Final 16/12/2017 · C2-C3"
        },
        {
          "guide": 79,
          "id": 7904,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Mesas de trabajo: ¿la herencia alcanzó?",
          "source": "Final 20/02/2016 · B1-B2"
        },
        {
          "guide": 80,
          "id": 8001,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 80,
          "id": 8002,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Butacas: ¿está ocupada?",
          "source": ""
        },
        {
          "guide": 80,
          "id": 8003,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Calendario: la solución",
          "source": "Final 18/10/2024 · C2"
        },
        {
          "guide": 80,
          "id": 8004,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Calendario: preguntar el tipo",
          "source": "Final 18/10/2024 · C1"
        },
        {
          "guide": 81,
          "id": 8101,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 81,
          "id": 8102,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Peajes: cambiar de medio de pago",
          "source": "Final 03/08/2024 · C1c"
        },
        {
          "guide": 81,
          "id": 8103,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Críticos: preferencias combinables",
          "source": "Final 19/07/2025 · C1-C2"
        },
        {
          "guide": 81,
          "id": 8104,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Cuentas de streaming: cambiar de tipo sin perder los datos",
          "source": "Final 21/12/2024 · A2"
        },
        {
          "guide": 85,
          "id": 8501,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 85,
          "id": 8502,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Efecto contra inmutabilidad: invocación y respuesta",
          "source": "Final 06/12/2025 · 1b y 3b"
        },
        {
          "guide": 85,
          "id": 8503,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Pollos: el mismo problema en objetos",
          "source": "Final 06/12/2025 · 3a"
        },
        {
          "guide": 85,
          "id": 8504,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Polimorfismo en los tres paradigmas: el comité y el jugador flexible",
          "source": "Final 07/12/2024 · Funcional 1, Objetos 1d y Lógico 1-2"
        },
        {
          "guide": 86,
          "id": 8601,
          "kind": "Reading",
          "language": "text",
          "level": null,
          "name": "Teoría",
          "source": ""
        },
        {
          "guide": 86,
          "id": 8602,
          "kind": "Problem",
          "language": "text",
          "level": "facil",
          "name": "Autores de un solo género: ¿qué respuesta suma?",
          "source": "Final 21/12/2024 · C3"
        },
        {
          "guide": 86,
          "id": 8603,
          "kind": "Problem",
          "language": "wollok",
          "level": "parcial",
          "name": "Clima: polimorfismo, delegación y encapsulamiento, cada uno en su lugar",
          "source": "Final 18/07/2015 · A1 y A4"
        },
        {
          "guide": 86,
          "id": 8604,
          "kind": "Problem",
          "language": "text",
          "level": "final",
          "name": "Admisión a competencias: dónde y para qué",
          "source": "Final 14/12/2024 · B3-B4"
        }
      ],
      "guides": [
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "",
          "frequency": "Baja",
          "frequency_note": "Consigna directa: 16/12/2017 A1b. En finales recientes aparece de costado, en el contraste con objetos (06/12/2025; 22/02/2025 A1a). Las guardas aparecen dentro del código dado (24/05/2016, punto 2a).",
          "id": 51,
          "modules": "Módulo 1",
          "name": "Funciones, transparencia referencial y guardas",
          "number": 1,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "",
          "frequency": "13/13 finales",
          "frequency_note": "Casi nunca sola: viene con el tipo de la función generalizada, con el concepto que se aprovecha o con una lista de criterios que después se recorre con orden superior.",
          "id": 52,
          "modules": "Módulo 2",
          "name": "Composición y aplicación parcial",
          "number": 2,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "",
          "frequency": "Media-alta",
          "frequency_note": "Modelar (definir los tipos y representar los ejemplos, con criterios como funciones) se pidió en 07/12/2024, 14/12/2024 y 06/12/2025; varios otros finales (27/09/2023, 03/08/2024, 18/10/2024, 19/07/2025) dan un data con record syntax como contexto.",
          "id": 53,
          "modules": "Módulo 3",
          "name": "Modelado de información: listas, tuplas y data",
          "number": 3,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "",
          "frequency": "8/13 finales",
          "frequency_note": "Cuenta la pregunta de evaluación diferida («¿termina?», «¿qué responde?» con una lista infinita). La recursividad sola casi nunca es una consigna propia: aparece como trampa («no termina por ser recursiva») o para compararla con map y filter.",
          "id": 54,
          "modules": "Módulo 4",
          "name": "Recursividad y evaluación diferida (+ repeat e iterate)",
          "number": 4,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "",
          "frequency": "13/13 finales",
          "frequency_note": "Casi siempre junto con composición y aplicación parcial. El patrón que más se repite es una persona (o un comité, o una competencia) modelada como una lista de criterios.",
          "id": 55,
          "modules": "Módulo 5",
          "name": "Orden superior: filter, map, any/all, find, fold, zipWith, flip y $",
          "number": 5,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "",
          "frequency": "Media",
          "frequency_note": "En 2023-2025, como la elección entre lambda y aplicación parcial (07/12/2024) y como una lista de requisitos que hay que aplicarle a un valor (18/10/2024, 21/12/2024). where y la currificación no se preguntan solos: sostienen la aplicación parcial.",
          "id": 56,
          "modules": "Módulo 6",
          "name": "Lambdas, where y currificación (+ expresividad vs declaratividad)",
          "number": 6,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Funcional",
          "chapter_id": 301,
          "description": "<p>Cómo infiere Haskell el tipo de una función, qué piden <code>Eq</code>, <code>Ord</code> y <code>Num</code>, qué cambia\n<code>deriving</code> y qué quiere decir <em>No instance for Show</em>. En el final aparece como «inferí el tipo»\no «da el tipo de todas las funciones».</p>\n",
          "frequency": "9/13 finales",
          "frequency_note": "Casi siempre junto con preguntas de orden superior o de evaluación diferida sobre la misma función.",
          "id": 57,
          "modules": "Módulo 7",
          "name": "Sistema de tipos, typeclasses e inferencia",
          "number": 7,
          "paradigm": "funcional"
        },
        {
          "appendix": "",
          "chapter": "Lógico",
          "chapter_id": 302,
          "description": "",
          "frequency": "Media",
          "frequency_note": "Universo cerrado: 27/02/2016, 15/07/2017, 04/12/2018 y 19/07/2025. Dar o predecir consultas individuales y existenciales: 16/12/2017, 27/07/2024, 03/08/2024 y 07/12/2024. Además, hechos y reglas son la base de toda la parte de lógico.",
          "id": 61,
          "modules": "Módulos 1 y 2",
          "name": "Hechos, reglas y consultas: universo cerrado, inversibilidad y respuestas repetidas por el generador",
          "number": 1,
          "paradigm": "logico"
        },
        {
          "appendix": "",
          "chapter": "Lógico",
          "chapter_id": 302,
          "description": "",
          "frequency": "Alta",
          "frequency_note": "Functores y pattern matching sobre functores aparecen en los finales del 27/09/2023, 18/10/2024, 07/12/2024 y 19/07/2025, y en varios de 2016 y 2017; la aritmética con is y con listas, como error o como parte de la consigna, en 19/07/2025 y 06/12/2025.",
          "id": 62,
          "modules": "Módulo 3",
          "name": "Individuos simples y compuestos: aritmética, listas y functores",
          "number": 2,
          "paradigm": "logico"
        },
        {
          "appendix": "",
          "chapter": "Lógico",
          "chapter_id": 302,
          "description": "",
          "frequency": "13/13 finales",
          "frequency_note": "forall, not o findall aparecen en los 13 finales de 2023 a 2025, casi siempre junto con generadores e inversibilidad. El máximo y el promedio por grupo los pide 06/12/2025.",
          "id": 63,
          "modules": "Módulo 4",
          "name": "Orden superior: not, forall, findall, generadores y máximos/agregados por grupo",
          "number": 3,
          "paradigm": "logico"
        },
        {
          "appendix": "",
          "chapter": "Lógico",
          "chapter_id": 302,
          "description": "",
          "frequency": "Baja",
          "frequency_note": "En tres finales entre 2016 y 2018 (el último, el 04/12/2018); en ninguno de los de 2023 a 2025.",
          "id": 64,
          "modules": "Módulo 5",
          "name": "Recursividad en lógico",
          "number": 4,
          "paradigm": "logico"
        },
        {
          "appendix": "",
          "chapter": "Lógico",
          "chapter_id": 302,
          "description": "",
          "frequency": "Alta",
          "frequency_note": "Mejorar una solución dada (más declarativa, sin lógica repetida o con un nombre expresivo) se pide en la parte de Lógico de 7 de los 13 finales de 2023 a 2025.",
          "id": 65,
          "modules": "Módulo 6",
          "name": "Diseño en lógico: modelado, acoplamiento y code smells",
          "number": 5,
          "paradigm": "logico"
        },
        {
          "appendix": "",
          "chapter": "Lógico",
          "chapter_id": 302,
          "description": "",
          "frequency": "12/13 finales",
          "frequency_note": "Inversibilidad y generadores aparecen en 12 de los 13 finales de 2023 a 2025; not, forall y findall mal usados, en los 13.",
          "id": 66,
          "modules": "Módulos 2 a 4",
          "name": "Inversibilidad a fondo: análisis por argumento y contraejemplos",
          "number": 6,
          "paradigm": "logico"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Media",
          "frequency_note": "Casi nunca como definición: aparece al justificar quién recibe un mensaje y qué parámetros\n(27/09/2023, 07/12/2024), si un método produce efecto (22/02/2025) o qué pasa con la identidad\nal reemplazar un objeto (03/08/2024).\n",
          "id": 71,
          "modules": "Módulos 01 y 02",
          "name": "Objetos, mensajes, estado e identidad",
          "number": 1,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "13/13 finales",
          "frequency_note": "Casi siempre como verdadero o falso justificado sobre un código que funciona: «hace falta una\nsuperclase», «se agrega un tipo nuevo sin tocar nada», «hay buen uso del polimorfismo».\n",
          "id": 72,
          "modules": "Módulo 03",
          "name": "Polimorfismo (sin herencia; tipado dinámico)",
          "number": 2,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Alta",
          "frequency_note": "Como eje de una pregunta aparece en pocos finales (22/02/2025 A1, 19/07/2025 C1 y, antes,\n18/07/2015, 13/02/2016, 27/02/2016 y 16/12/2017), pero la mayoría de las soluciones superadoras\nde objetos se escriben con `filter`, `all`, `any` o `sum`, y el final corrige si usaste `forEach`\npara consultar.\n",
          "id": 73,
          "modules": "Módulo 04 (y los bloques del Módulo 12)",
          "name": "Objetos básicos, bloques y colecciones",
          "number": 3,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Muy baja",
          "frequency_note": "Un solo pedido explícito de test (03/12/2016, C-B3). En los finales recientes aparece de costado:\n«Mostrar ejemplos de invocación y respuesta» (06/12/2025) y «¿Sería posible incorporarlo sin\ncambiar lo anteriormente desarrollado?» (07/12/2024), que se demuestra con un objeto que tu\ncódigo no conoce.\n",
          "id": 74,
          "modules": "Módulos 05 y 06",
          "name": "Testeo unitario y objetos anónimos",
          "number": 4,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Media",
          "frequency_note": "Casi nunca se pregunta sola. Aparece al modelar, cuando hay que decidir entre objeto bien\nconocido y clase (27/09/2023, 07/12/2024, 06/12/2025); en el código que dan para criticar,\ndonde a menudo todo es `var property` aunque no se pregunte aparte (27/07/2024, 21/12/2024), y\nen preguntas sobre dónde guardar un dato (04/12/2018).\n",
          "id": 75,
          "modules": "Módulos 07 y 08",
          "name": "Propiedades y clases",
          "number": 5,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Baja",
          "frequency_note": "Como tema propio aparece poco (13/02/2016 B1). Lo que sí se repite es el diagrama de clases:\nviene en el enunciado o se pide junto con la solución superadora («con código y diagrama»), como\nen 03/08/2024, 18/10/2024 y 14/12/2024.\n",
          "id": 76,
          "modules": "Módulos 09 y 12",
          "name": "Instanciación y colecciones con clases (+ elegir el diagrama)",
          "number": 6,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Alta",
          "frequency_note": "En 4 de los 13 finales de 2023 a 2025, como verdadero o falso sobre código dado: «si falla a\nmitad de camino, ¿el estado queda consistente?» o un error devuelto como string. En esos mismos\ncuatro finales, la solución superadora tiene que validar con excepciones.\n",
          "id": 77,
          "modules": "Módulo 10",
          "name": "Manejo de errores: excepciones y consistencia",
          "number": 7,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Muy baja",
          "frequency_note": "Un solo final pidió escribir un test (03/12/2016), y ninguno de 2023 a 2025 lo pide. Sirve para\njustificar los V/F de consistencia ante errores pensando qué test lo probaría, y para leer las\npruebas de la app.\n",
          "id": 78,
          "modules": "Módulo 11",
          "name": "Testeo unitario avanzado",
          "number": 8,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Alta",
          "frequency_note": "Casi siempre dentro de un rediseño: algo que se comporta como otro y «además» pide más\n(`override` con `super`), la superclase con lo común y un método abstracto, o el verdadero o\nfalso «la repetición se arregla con herencia».\n",
          "id": 79,
          "modules": "Módulo 13",
          "name": "Herencia, super, redefinición y clases abstractas",
          "number": 9,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "Alta",
          "frequency_note": "La asignación de responsabilidades aparece en unos 7 de los 13 finales de 2023 a 2025: «la\nresponsabilidad está bien asignada», «¿se puede agregar un tipo sin tocar esta clase?», «¿quién\nrecibe el mensaje?». La igualdad y la identidad casi nunca se preguntan solas, pero están en\ntoda comparación.\n",
          "id": 80,
          "modules": "Módulos 14 y 15",
          "name": "Igualdad e identidad; cohesión, acoplamiento y delegación",
          "number": 10,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Objetos",
          "chapter_id": 303,
          "description": "",
          "frequency": "10/13 finales",
          "frequency_note": "Es el cierre típico de la parte de objetos: te dan un código con una subclase por combinación (o\ncon un string y una cadena de `if`), te preguntan si algo puede cambiar en tiempo de ejecución y\nte piden una solución superadora con composición.\n",
          "id": 81,
          "modules": "Módulo 16",
          "name": "Herencia vs. composición: strategy, template method, composite, decorator y null object",
          "number": 11,
          "paradigm": "objetos"
        },
        {
          "appendix": "",
          "chapter": "Entre paradigmas",
          "chapter_id": 304,
          "description": "",
          "frequency": "2/13 finales",
          "frequency_note": "Con un dominio único resuelto en los tres paradigmas: 07/12/2024 (videojuegos), 06/12/2025\n(pollos) y, antes, 21/02/2015 (pelotero, con objetos en Smalltalk). Como pregunta puntual:\n27/02/2016 B3 y 04/12/2018 A3.\n",
          "id": 85,
          "modules": "Funcional 5-6, Lógico 3-4, Objetos 03-04 y 12",
          "name": "El mismo problema en los tres paradigmas",
          "number": 1,
          "paradigm": "entre"
        },
        {
          "appendix": "",
          "chapter": "Entre paradigmas",
          "chapter_id": 304,
          "description": "",
          "frequency": "8/13 finales",
          "frequency_note": "Se pidió en 8 de los 13 finales de 2023 a 2025, y ningún otro tema lo practica. Sin conceptos\ntriviales: el 07/12/2024 lo aclara para objetos («objeto», «mensaje», «referencia»), y lo mismo\nvale para «uso funciones» o «uso variables».\n",
          "id": 86,
          "modules": "",
          "name": "Identificar conceptos: dónde y para qué",
          "number": 2,
          "paradigm": "entre"
        }
      ],
      "name": "Final de Paradigmas",
      "org_id": 3
    },
    "external": false,
    "failed": [],
    "last": null,
    "missing": false,
    "moved": {
      "4101": 7204,
      "4102": 8102,
      "4103": 7704,
      "4104": 7703,
      "4105": 7202,
      "4106": 8004,
      "4107": 8003,
      "4108": 7304,
      "4109": 7902,
      "4110": 8103,
      "4111": 8503,
      "4201": 5704,
      "4202": 5404,
      "4203": 5702,
      "4204": 5504,
      "4205": 6304,
      "4206": 6504,
      "4207": 6602,
      "4208": 6102,
      "4209": 8504,
      "4210": 8502,
      "4211": 8104,
      "4212": 5602
    },
    "organizations": [
      {
        "id": 1,
        "name": "Funcional · guía inicial"
      },
      {
        "id": 2,
        "name": "Objetos · recuperatorio"
      },
      {
        "id": 3,
        "name": "Final · todos los paradigmas"
      }
    ],
    "progress": {},
    "scope": "starter:3",
    "unchanged_copies": {}
  },
  "results": {
    "cura :: Eq a => a -> [a] -> Bool": {
      "choice": {
        "answer": "cura :: Eq a => a -> [a] -> [a]",
        "chosen": "cura :: Eq a => a -> [a] -> Bool",
        "explanation": "<p><code>cura</code> recibe el síntoma y, por aplicación parcial, devuelve <code>filter (/= sintoma)</code>: una\nfunción <code>[a] -&gt; [a]</code>. La única operación sobre los elementos es <code>/=</code>, de la typeclass <code>Eq</code>,\nasí que esa es la única restricción. <code>String -&gt; [String] -&gt; [String]</code> es un caso particular,\ny en el final se pide el tipo más general.</p>\n<p>Para el medicamento conviene un alias: <code>type Medicamento = [String] -&gt; [String]</code>, y entonces\n<code>amoxicilina :: Medicamento</code>.</p>\n",
        "why": "<p>Confunde el tipo del criterio con el de <code>filter</code>. <code>(/= sintoma)</code> devuelve <code>Bool</code>, pero\n<code>filter :: (a -&gt; Bool) -&gt; [a] -&gt; [a]</code> devuelve la lista filtrada. Entonces\n<code>filter (/= sintoma)</code> es <code>[a] -&gt; [a]</code>: la lista sin los elementos iguales a <code>sintoma</code>.</p>\n"
      },
      "out": "",
      "status": "failed",
      "tests": []
    },
    "cura :: Eq a => a -> [a] -> [a]": {
      "out": "",
      "status": "passed",
      "tests": []
    },
    "cura :: Ord a => a -> [a] -> [a]": {
      "choice": {
        "answer": "cura :: Eq a => a -> [a] -> [a]",
        "chosen": "cura :: Ord a => a -> [a] -> [a]",
        "explanation": "<p><code>cura</code> recibe el síntoma y, por aplicación parcial, devuelve <code>filter (/= sintoma)</code>: una\nfunción <code>[a] -&gt; [a]</code>. La única operación sobre los elementos es <code>/=</code>, de la typeclass <code>Eq</code>,\nasí que esa es la única restricción. <code>String -&gt; [String] -&gt; [String]</code> es un caso particular,\ny en el final se pide el tipo más general.</p>\n<p>Para el medicamento conviene un alias: <code>type Medicamento = [String] -&gt; [String]</code>, y entonces\n<code>amoxicilina :: Medicamento</code>.</p>\n",
        "why": "<p>Esa firma compila, porque todo <code>Ord</code> es también <code>Eq</code>, pero pide de más: <code>cura</code> nunca usa\n<code>&lt;</code> ni <code>&gt;</code>, solo <code>/=</code>. Con <code>Ord a</code> quedarían afuera los tipos que se pueden comparar por\nigualdad pero no tienen orden (por ejemplo, un <code>data</code> que solo deriva <code>Eq</code>). El más\ngeneral pide únicamente lo que se usa: <code>Eq a</code>.</p>\n"
      },
      "out": "",
      "status": "failed",
      "tests": []
    },
    "cura :: String -> [String] -> [String]": {
      "choice": {
        "answer": "cura :: Eq a => a -> [a] -> [a]",
        "chosen": "cura :: String -> [String] -> [String]",
        "explanation": "<p><code>cura</code> recibe el síntoma y, por aplicación parcial, devuelve <code>filter (/= sintoma)</code>: una\nfunción <code>[a] -&gt; [a]</code>. La única operación sobre los elementos es <code>/=</code>, de la typeclass <code>Eq</code>,\nasí que esa es la única restricción. <code>String -&gt; [String] -&gt; [String]</code> es un caso particular,\ny en el final se pide el tipo más general.</p>\n<p>Para el medicamento conviene un alias: <code>type Medicamento = [String] -&gt; [String]</code>, y entonces\n<code>amoxicilina :: Medicamento</code>.</p>\n",
        "why": "<p>Es el tipo con el que se usa en <code>amoxicilina</code>, donde los síntomas son <code>String</code>, y por eso\ntienta. Pero en <code>cura</code> no hay nada que exija strings: lo único que se hace con los\nelementos es compararlos con <code>/=</code>. Esta firma es un caso particular del tipo más general,\n<code>Eq a =&gt; a -&gt; [a] -&gt; [a]</code>.</p>\n"
      },
      "out": "",
      "status": "failed",
      "tests": []
    },
    "cura :: a -> [a] -> [a]": {
      "choice": {
        "answer": "cura :: Eq a => a -> [a] -> [a]",
        "chosen": "cura :: a -> [a] -> [a]",
        "explanation": "<p><code>cura</code> recibe el síntoma y, por aplicación parcial, devuelve <code>filter (/= sintoma)</code>: una\nfunción <code>[a] -&gt; [a]</code>. La única operación sobre los elementos es <code>/=</code>, de la typeclass <code>Eq</code>,\nasí que esa es la única restricción. <code>String -&gt; [String] -&gt; [String]</code> es un caso particular,\ny en el final se pide el tipo más general.</p>\n<p>Para el medicamento conviene un alias: <code>type Medicamento = [String] -&gt; [String]</code>, y entonces\n<code>amoxicilina :: Medicamento</code>.</p>\n",
        "why": "<p>La forma está bien (es la aplicación parcial de <code>filter</code>), pero falta la restricción.\n<code>(/= sintoma)</code> usa <code>/=</code>, que es de <code>Eq</code>, así que <code>a</code> no puede ser cualquier tipo: tiene\nque poder compararse por igualdad. Con esta firma, GHC rechaza la definición:\n<em>No instance for (Eq a) arising from a use of '/='</em>. Pensá en una lista de funciones:\nno hay forma de decir si dos son distintas.</p>\n"
      },
      "out": "",
      "status": "failed",
      "tests": []
    }
  }
};
