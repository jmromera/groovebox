# 0001. Stack: Vite + TypeScript + Tone.js 15, sin framework de UI

- **Estado:** Aceptado
- **Fecha:** 2026-12-03
- **Sustituye a:** –
- **Origen:** plan de la fase 1 (aprobado en chat)

## Contexto

App web personal tipo groovebox, sin publicar. Toda la síntesis y la secuenciación se hacen en el navegador. La UI es un aparato con pads, knobs y LEDs: pocos componentes, mucho estado de audio que cambia en tiempo real. La lógica musical (patrones, cálculo de pasos, cuantización) tiene que poder probarse sin AudioContext.

## Decisión

- Usamos **Vite + TypeScript estricto** como build y **Tone.js 15** para audio, con los getters de la v15 (`Tone.getTransport()`, `Tone.getDraw()`, `Tone.getDestination()`).
- La UI es **DOM simple** con módulos TS, sin framework.
- Separamos en capas: los módulos **puros** (`src/patterns/*`, `src/sequencer/steps.ts`, `quantize.ts`, `recorder.ts`, `tapTempo.ts`) **no importan Tone** y se prueban con **Vitest** en Node.

## Alternativas

- **React/Svelte**: el reconciliado no aporta nada para una UI casi estática, y el estado de audio vive fuera del framework.
- **Web Audio a pelo**: obliga a reimplementar transporte, sintes y efectos que Tone ya resuelve.
- **Mockear Tone en los tests**: frágil. Es mejor que la lógica no dependa de Tone.

## Consecuencias

- **Positivas:** dependencias mínimas y tests rápidos y deterministas.
- **Negativas / costes:** el binding DOM ↔ estado se hace a mano.
- **Obligaciones:** ningún módulo puro puede importar `tone`. Todo lo programado en el tiempo usa el reloj de audio (`scheduleRepeat` + `Draw`), nunca `setTimeout`.
