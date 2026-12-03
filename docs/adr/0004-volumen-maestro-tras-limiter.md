# 0004. Volumen maestro al final de la cadena, tras el limiter

- **Estado:** Propuesto
- **Fecha:** 2026-12-03
- **Sustituye a:** – (amplía 0002 sin cambiar su decisión)
- **Origen:** petición del usuario (volumen general); D7 del roadmap

## Contexto

El usuario pidió un volumen general además del de cada canal. La cadena de [0002](0002-bus-maestro-comun.md) termina en `Limiter → getDestination()` y no tiene control de nivel global.

## Decisión

- Añadimos un `Tone.Volume` maestro **después del limiter**: `… → Reverb → Limiter → Volumen maestro → getDestination()`.
- El bus expone `setMasterVolume(db)` y `masterVolume`.
- El mute de cada canal es un `Gain` propio, independiente del `Volume` del canal.

## Alternativas

- **Volumen antes del limiter**: subirlo solo haría que el limiter comprimiera más, sin dar más nivel; bajarlo cambiaría cuánto actúa el limiter.
- **Mute con `Tone.Volume.mute`**: pone el volumen a −∞, y mover el knob de volumen después quita el mute sin que el botón lo refleje.

## Consecuencias

- **Positivas:** el volumen general baja el nivel sin cambiar el sonido de la mezcla. Mute y volumen no se pisan.
- **Negativas / costes:** por encima de 0 dB el maestro puede pasar del techo del limiter (−1 dBFS) y saturar; por eso el knob llega solo a +6 dB.
- **Obligaciones:** las fuentes nuevas (canción en la fase 2) entran por `createChannel` y quedan bajo este volumen.
