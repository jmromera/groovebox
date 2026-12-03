# 0002. Todo el audio pasa por un bus maestro común con canales

- **Estado:** Aceptado
- **Fecha:** 2026-12-03
- **Sustituye a:** –
- **Origen:** plan de la fase 1 (aprobado en chat)

## Contexto

La app tendrá tres fuentes de audio: loops y teclado (fase 1), una canción cargada (fase 2) y, más adelante, pistas separadas (fase 3). Los efectos maestros (filtro DJ, reverb, limiter) deben afectar a todas por igual.

## Decisión

Usamos un `MasterBus` con una interfaz estable:

```ts
createChannel(id: string): Channel   // Channel: input, Tone.Volume (dB), mute
setFilter(v: number)                  // -1 = paso bajo, 0 = sin filtro, +1 = paso alto
setReverb(wet: number)                // 0..1
```

- **Cadena:** canales → suma → filtro DJ (un paso bajo y un paso alto en serie, controlados por un solo valor) → `Reverb` → `Limiter` → `getDestination()`.
- **Efectos por canal** (por ejemplo, el eco del teclado): van dentro del propio canal, antes del bus.
- **Fase 2:** la canción entra como `createChannel('song')`.

## Alternativas

- **Conectar cada instrumento a `getDestination()`**: los efectos maestros habría que duplicarlos por fuente.
- **Efectos insert en cada instrumento**: rompe la idea de una mesa con un único knob de filtro.

## Consecuencias

- **Positivas:** las fases 2 y 3 enchufan su fuente sin tocar los efectos.
- **Negativas / costes:** la reverb es una sola, compartida, y no se ajusta por fuente.
- **Obligaciones:** ninguna fuente se conecta directamente a `getDestination()`; todas usan `createChannel`.
