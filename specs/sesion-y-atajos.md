# Spec: Guardar la sesión y atajos de transporte

- **Estado:** Implementada
- **Fecha:** 2026-12-03

## Objetivo

Que al volver a abrir la groovebox esté como la dejaste, y que el transporte y la grabación se puedan manejar sin ratón.

## Fuera de alcance

- Varias sesiones con nombre, exportar o importar sesiones, sincronizar entre dispositivos.
- Un botón de "sesión nueva" (va a "Después" del roadmap).

## Comportamiento

- **Se guarda** en el navegador (localStorage), sin pedir nada:
  - BPM, la variación activa de cada fila, el volumen y el mute de cada fila;
  - el volumen del teclado, de la percusión y el general;
  - el filtro, la reverb y el eco;
  - el loop grabado.
- **Cuándo se guarda:** poco después de cada cambio (agrupando cambios seguidos) y al cerrar o esconder la pestaña.
- **Al pulsar ON:** se restaura todo con el transporte parado. Los pads activos aparecen encendidos y empiezan a sonar al dar Play.
- **Datos guardados dañados, de otra versión o fuera de rango:**
  - Si no se pueden leer, se ignoran y se arranca con los valores por defecto, sin error visible.
  - Si un valor está fuera de rango, se ajusta al rango.
  - Si un evento del loop es inválido, se descarta.
- **Atajos:**
  - `Espacio` hace Play/Stop y `R` hace lo mismo que el botón REC.
  - Igual que las demás teclas, se ignoran con autorepeat, con Ctrl/Alt/Cmd o cuando el foco está en un campo de texto.
  - `Espacio` también se ignora cuando el foco está en un botón, para no pulsar el botón y el transporte a la vez.

## Criterios de aceptación

- [x] **CA1**: Serializar un estado y volver a leerlo devuelve el mismo estado; los volúmenes en silencio (−∞) sobreviven al JSON (test).
- [x] **CA2**: Dado un JSON inválido, de otra versión o que no es un objeto, la lectura devuelve `null` (test).
- [x] **CA3**: Los valores fuera de rango se ajustan: BPM a 60–180, volúmenes a −30…+6 dB, filtro a −1…1, reverb a 0…1, pads a 0–3. Los eventos de loop inválidos se descartan (test).
- [x] **CA4**: El grabador exporta su loop y otro grabador que lo importa suena en los mismos pasos (test).
- [x] **CA5**: En el navegador, tras configurar filas, volúmenes, efectos y un loop y recargar, al pulsar ON todo aparece como estaba y suena igual al dar Play.
- [x] **CA6**: En el navegador, `Espacio` arranca y para, y `R` arma la grabación; ninguno actúa mientras se escribe el BPM.
- [x] **CA7**: `npm test` y `npm run build` en verde.

## ADRs aplicables

- [0001-stack-vite-ts-tonejs](../docs/adr/0001-stack-vite-ts-tonejs.md): la lectura y validación de la sesión es un módulo puro, sin Tone.
- [0002-bus-maestro-comun](../docs/adr/0002-bus-maestro-comun.md): los volúmenes que se guardan son los de los canales del bus.

## Preguntas abiertas

- Qué se guarda y dónde → D9 en el roadmap (implementada con mi propuesta).
- Qué teclas usan los atajos → D10 en el roadmap (implementada con mi propuesta).

## Cambios

- 2026-12-03: versión inicial.
