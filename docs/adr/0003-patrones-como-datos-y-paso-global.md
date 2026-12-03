# 0003. Patrones como datos relativos al acorde y paso global derivado de los ticks

- **Estado:** Aceptado
- **Fecha:** 2026-12-03
- **Sustituye a:** –
- **Origen:** plan de la fase 1 (aprobado en chat)

## Contexto

Todas las variaciones tienen que combinar siempre sobre la progresión fija Am–F–C–G. Los patrones de 4 compases tienen que seguir alineados con la progresión aunque se cambie de variación a mitad. El usuario pidió que los patrones sean datos, no código.

## Decisión

- **Patrones:** son strings de pasos (`x` golpe, `X` acento, `.` silencio, `-` mantener).
  - Batería: un string de 16 pasos por voz.
  - Bajo y acordes: grados **relativos al acorde** (`1` raíz, `3` tercera, `5` quinta, `8` octava, `c` acorde completo). Un patrón de 1 compás se repite sobre los 4 acordes.
  - Melodía: grados de la pentatónica de La menor.
  - `parse.ts` resuelve todo esto contra la progresión y produce `StepEvent[]` ya con notas absolutas.
- **Paso global:** `step = Math.round(getTicksAtTime(time) / (PPQ/4))`. De él salen `bar = step/16`, `chord = bar % 4`, `stepInBar = step % 16` y el índice en patrones de 4 compases, `step % 64`.
- **Cuantización:** los cambios de pad se aplican en el callback del reloj cuando `stepInBar === 0`, antes de disparar las notas de ese paso.

## Alternativas

- **Notas absolutas en los datos**: más difíciles de escribir, y una errata puede sacar una nota del tono.
- **Contador de pasos propio** (`i++` en cada callback): se desincroniza si cambia el tempo o se reinicia el transporte.
- **`Tone.Sequence` por patrón**: el inicio de cada secuencia dependería de cuándo se activó, no de la posición en la progresión.

## Consecuencias

- **Positivas:** todo está en tono por construcción y la alineación es exacta.
- **Negativas / costes:** las notas fuera de los grados previstos necesitan ampliar la notación.
- **Obligaciones:** el secuenciador solo lee `StepEvent[]` ya resueltos y no conoce la notación.
