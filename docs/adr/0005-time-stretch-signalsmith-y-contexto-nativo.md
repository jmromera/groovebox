# 0005. Time-stretch con Signalsmith Stretch sobre un AudioContext nativo compartido con Tone

- **Estado:** Propuesto
- **Fecha:** 2026-12-03
- **Sustituye a:** –
- **Origen:** D11 del roadmap; spec [fase2-modo-cancion](../../specs/fase2-modo-cancion.md)

## Contexto

El modo canción tiene que cambiar la velocidad sin cambiar el tono, cambiar el tono sin cambiar la velocidad, repetir un tramo A-B y arrancar a la vez que el transporte de la mesa. El repo es público con licencia MIT.

Prueba aislada (2026-12-03, Chromium, pista sintética estéreo):

- **Signalsmith Stretch 1.3.2 (MIT, WASM en AudioWorklet):**
  - +2 semitonos a velocidad 1: 495 Hz medidos frente a 494 esperados.
  - Velocidad 0,75: 0,75 medido, con el tono sin cambiar (441 Hz).
  - Bucle 1–2 s: estable.
  - Arranque programado en el reloj de audio: correcto.
  - Latencia propia: 0,12 s, que el nodo compensa al programar.
- **Contexto de Tone:** `Tone.getContext().rawContext` no es el AudioContext nativo, sino el envoltorio `standardized-audio-context`.
  - `AudioWorkletNode` no se puede construir sobre él.
  - Un nodo nativo no se puede conectar a nodos de Tone.
- **Contexto nativo para Tone:** si se crea un `AudioContext` nativo y se entrega a Tone con `Tone.setContext(new Tone.Context(ctx))`, el stretch se conecta a la cadena de Tone. La reverb (que usa OfflineContext), el PolySynth FM y el NoiseSynth siguen funcionando sin errores.

## Decisión

- Usamos **Signalsmith Stretch** (`signalsmith-stretch`) para la canción. Cubre:
  - velocidad (`rate`) y tono (`semitones`) independientes;
  - bucle A-B (`loopStart` / `loopEnd`);
  - posición (`input`);
  - arranque y cambios programados en el reloj de audio (`output`).
- El motor **crea un `AudioContext` nativo** y se lo entrega a Tone antes de crear cualquier nodo. Tone y el stretch comparten ese contexto.
- El nodo de stretch entra en el bus maestro por `createChannel('song')` (ADR 0002), con su propia cadena antes del canal: quitar voz → filtro de la canción.

## Alternativas

- **`Tone.GrainPlayer`**: sin dependencias, pero el granulado deja artefactos audibles en música real y no tiene bucle de calidad ni compensación de latencia.
- **`<audio>` con `preservesPitch` + `Tone.PitchShift`**:
  - Velocidad buena y sin dependencias.
  - El tono por línea de retardo suena metálico.
  - El bucle A-B depende de temporizadores, con unos 15–250 ms de error.
  - No se puede programar el arranque en el reloj de audio.
- **Rubber Band (WASM)**: muy buena calidad, pero GPL-2.0, incompatible con publicar el repo como MIT.
- **SoundTouch (`@soundtouchjs/audio-worklet`)**: MPL-2.0, compatible, pero sin bucle ni programación en el reloj de audio, y de menor calidad que Signalsmith.
- **Acceder al contexto nativo por el campo privado de Tone**: funciona, pero depende de detalles internos que pueden cambiar en cualquier versión.

## Consecuencias

- **Positivas:**
  - Buena calidad con una sola dependencia MIT.
  - El bucle y la sincronización van con precisión de muestra.
  - El resto del motor no cambia.
- **Negativas / costes:**
  - Una dependencia WASM, de unos cientos de KB.
  - La canción decodificada ocupa memoria: ~10 MB por minuto en estéreo a 44,1 kHz, y el worklet guarda su propia copia.
  - El contexto ya no lo gestiona Tone: el motor es responsable de crearlo y de reanudarlo (`Tone.start()` sigue sirviendo).
- **Obligaciones:**
  - Ningún módulo crea su propio AudioContext.
  - Los nodos nativos se crean sobre el contexto compartido y se conectan con `Tone.connect`.
