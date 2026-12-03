# Spec: Compensar la latencia de salida al grabar

- **Estado:** Implementada
- **Fecha:** 2026-12-03

## Objetivo

Que lo que grabas caiga en el paso en el que lo tocaste *según lo que oías*, también con altavoces o auriculares lentos (Bluetooth), en vez de un paso tarde.

## Fuera de alcance

- Calibración manual (un control para ajustar el retardo a mano): va a "Después".
- Compensar la latencia del teclado o la pantalla táctil (la entrada).

## Comportamiento

- Al grabar una nota o un golpe, su paso se calcula con el instante en que *sonaba* la música que estabas oyendo: el reloj de audio menos la latencia de salida que informa el navegador (`outputLatency` + `baseLatency` del AudioContext).
- La duración de las notas del teclado (al soltar) se calcula con la misma compensación.
- Si el navegador no informa la latencia o da un valor absurdo (negativo, no numérico o mayor de 0,5 s), se usa lo que sea válido, o 0, y se graba como hasta ahora.
- La latencia se lee en cada nota, así que cambiar de altavoces a auriculares en mitad de la sesión se tiene en cuenta.
- Lo que suena en directo no cambia: solo cambia dónde se guarda en el loop.

## Criterios de aceptación

- [x] **CA1**: `outputLatencySeconds` suma la latencia de salida y la base, trata como 0 los valores ausentes, negativos o no numéricos y limita el total a 0,5 s (test).
- [x] **CA2**: Con una latencia de 0,2 s a 100 BPM (1,33 pasos), una nota tocada en el paso continuo 10,4 se graba en el paso 9, no en el 10 (test).
- [x] **CA3**: En el navegador, grabar sigue funcionando (armado → grabando → loop listo) y la latencia que usa la app es la que informa el navegador.
- [x] **CA4**: `npm test` y `npm run build` en verde.

## ADRs aplicables

- [0001-stack-vite-ts-tonejs](../docs/adr/0001-stack-vite-ts-tonejs.md): el cálculo es puro; solo leer el AudioContext depende del navegador.

## Preguntas abiertas

- Ninguna: compensar con lo que informa el navegador sigue la propuesta ya anotada en "Después" del roadmap.

## Cambios

- 2026-12-03: versión inicial.
- 2026-12-03: el armado de REC también usa el paso oído; si no, con mucha latencia podía saltarse un compás. Comprobado en Chromium headless, que no informa `outputLatency` (solo `baseLatency` = 0,01 s): la app usa lo válido y graba bien.
