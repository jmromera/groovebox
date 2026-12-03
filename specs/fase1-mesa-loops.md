# Spec: Fase 1 — Mesa de loops

- **Estado:** Implementada (falta CA8, prueba de escucha)
- **Fecha:** 2026-12-03

## Objetivo

Una groovebox en el navegador, para uso personal. Se lanzan loops de batería, bajo, acordes y melodía que siempre combinan, se toca encima con teclado y percusión, y se graba un loop propio, todo pasando por efectos maestros.

## Fuera de alcance

- Cargar audio o samples externos, el modo canción y el importador (fases 2 y 3).
- Guardar o exportar sesiones, MIDI, cambiar de tonalidad o de progresión.

## Comportamiento

- **Transporte:**
  - Play y Stop.
  - BPM entre 60 y 180, 100 por defecto. Los valores fuera de rango se limitan a ese rango.
  - Tap tempo: hace la media de los últimos toques. Si pasan más de 2 s sin tocar, se reinicia.
  - 16 LEDs marcan la semicorchea actual.
- **Armonía:** La menor, Am–F–C–G, un acorde por compás.
- **Filas:** cuatro (Batería, Bajo, Acordes, Melodía), con 4 pads cada una.
  - Al pulsar un pad, el cambio queda pendiente y el pad parpadea hasta el siguiente compás, cuando entra.
  - Pulsar el pad activo detiene la fila al siguiente compás.
  - Con el transporte parado, el cambio se aplica al momento sin arrancar (D1).
- **Por fila:** volumen en dB y mute.
- **Volúmenes de directo y general:** knob de volumen para el teclado, otro para la percusión en directo, y volumen maestro al final de la cadena. Al mínimo, silencio total.
- **Directo:**
  - Teclado de 8 notas: A C D E G A C D, en las teclas A S D F G H J K.
  - Percusión: bombo, caja, platillo y palmada, en las teclas Z X C V.
  - Se toca con ratón o táctil (pointerdown).
  - Se ignora el autorepeat del teclado y las teclas cuando el foco está en un input.
- **Grabar:**
  1. Si el transporte está parado, lo arranca.
  2. Espera al siguiente compás y graba 2 compases, cuantizados a semicorcheas.
  3. Lo repite en bucle.
  - Volver a grabar añade encima, alineado con lo que ya hay.
  - Borrar vacía el loop.
  - Stop no borra el loop (D3).
  - El loop del teclado pasa por el eco, igual que el directo (D2).
- **Efectos:**
  - Knob de filtro DJ: a la izquierda paso bajo, en el centro sin filtro, a la derecha paso alto.
  - Reverb con cantidad ajustable.
  - Eco del teclado activable.
  - Limiter al final de la cadena.
- **Bola de discoteca:** pulsa con cada tiempo. Con `prefers-reduced-motion` no se anima.

## Criterios de aceptación

- [x] **CA1**: Los patrones definidos en `src/patterns/` se parsean a eventos por paso (`DrumHit[][]` de 16 pasos en batería, `NoteEvent` de 64 pasos en el resto). Una notación inválida lanza un error con el nombre del patrón (test).
- [x] **CA2**: Dado un número de ticks, `stepFromTicks` devuelve el paso redondeado, y `bar`, `chordIdx` y `stepInBar` son correctos, también con ticks decimales del tipo 191,9999 (test).
- [x] **CA3**: Un cambio pendiente solo se aplica en `stepInBar === 0`. Pulsar el pad activo deja la fila en `stop` (test).
- [x] **CA4**: El grabador guarda las notas en `(step - anchor) mod 32`. Una nota redondeada hacia delante no vuelve a sonar en la misma vuelta (test).
- [x] **CA5**: El tap tempo da el BPM medio, limitado a 60–180, y se reinicia tras 2 s sin toques (test).
- [x] **CA6**: Todas las notas de bajo, acordes y melodía, resueltas, pertenecen a La menor natural (test).
- [x] **CA7**: `npm run build` compila sin errores de tipos.
- [x] **CA9**: Los knobs de volumen de las filas, el teclado, la percusión y el maestro cambian el nivel de su canal y arrancan con el valor real del canal (comprobación en el navegador).
- [ ] **CA8**: En el navegador suenan las 4 filas, el teclado, la percusión, la grabación y los efectos, sin errores en consola (comprobación manual).

## ADRs aplicables

- [0001-stack-vite-ts-tonejs](../docs/adr/0001-stack-vite-ts-tonejs.md): stack y separación de los módulos puros.
- [0002-bus-maestro-comun](../docs/adr/0002-bus-maestro-comun.md): enrutado del audio.
- [0003-patrones-como-datos-y-paso-global](../docs/adr/0003-patrones-como-datos-y-paso-global.md): notación y alineación.

## Preguntas abiertas

- D1–D3 decididas en el roadmap.
- REC con grabación en curso → cancela y conserva lo capturado (D4, implementada con mi propuesta).
- Pad pendiente pulsado de nuevo → cancela; otro pad → sustituye (D5, implementada con mi propuesta).
- Knob de volumen al mínimo → silencio total (D6, implementada con mi propuesta).
- Volumen maestro tras el limiter (D7, ADR 0004 propuesto).

## Cambios

- 2026-12-03: versión inicial.
- 2026-12-03: el usuario pide volumen para el teclado, la percusión y uno general (además del de cada fila). Se añade CA9 y `setMasterVolume` en el bus.
