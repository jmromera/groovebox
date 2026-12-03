# Roadmap: groovebox

## Objetivo

Una groovebox / loop station personal en el navegador, inspirada en un DJ mixer de juguete: loops que siempre combinan, teclado en directo, grabación y efectos. Después se ampliará con un modo canción y un importador local de audio.

## Orden del plan

1. **Fase 1, mesa de loops**: es la base del motor, el reloj y el bus maestro que usan las demás fases.
2. **Fase 2, modo canción**: cargar un audio, time-stretch, tono, filtro, bucle A-B, quitar la voz y sincronizar el BPM con la mesa.
3. **Fase 3, importador local**: un servidor en localhost con yt-dlp + ffmpeg; más tarde, separación de pistas con Demucs.

## Tus decisiones

### D1. Qué pasa al pulsar un pad con el transporte parado

- **A. Aplicar el cambio al momento sin arrancar** (mi propuesta): se puede preparar la mezcla antes de dar Play.
- B. Arrancar el transporte: es más inmediato, pero no deja preparar la mezcla.

**Bloquea:** P2
**Estado:** Decidida: A (2026-12-03)

### D2. ¿El loop grabado del teclado pasa por el eco?

- **A. Sí, comparte el canal del teclado** (mi propuesta): el loop suena igual que cuando lo tocaste.
- B. No: el loop suena seco.

**Bloquea:** P4
**Estado:** Decidida: A (2026-12-03)

### D3. ¿Qué hace Stop con el loop grabado?

- **A. Lo conserva** (mi propuesta): Stop rebobina a 0 y el anchor se queda alineado al compás.
- B. Lo borra.

**Bloquea:** P4
**Estado:** Decidida: A (2026-12-03)

### D4. ¿Qué hace REC si ya está armado o grabando?

- **A. Cancela la grabación y conserva lo ya capturado** (mi propuesta, implementada): sirve para arrepentirse sin perder lo bueno.
- B. Lo ignora: no hay forma de cancelar salvo Stop.

**Bloquea:** nada (implementada con A; se puede cambiar)
**Estado:** Abierta, implementada con mi propuesta

### D5. ¿Qué hace pulsar otra vez un pad pendiente?

- **A. Cancela el cambio pendiente; pulsar otro pad lo sustituye** (mi propuesta, implementada).
- B. No hace nada hasta que entra.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D6. ¿Qué pasa con el knob de volumen al mínimo?

- **A. Silencio total (−∞)** (mi propuesta, implementada): el rango útil va de −30 a +6 dB y abajo del todo se apaga.
- B. Se queda en −30 dB: sigue oyéndose muy bajo.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D7. ¿Dónde va el volumen general en la cadena?

- **A. Tras el limiter** (mi propuesta, implementada): baja el nivel sin cambiar cómo comprime el limiter.
- B. Antes del limiter: subirlo solo comprimiría más.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta
**ADR:** [0004-volumen-maestro-tras-limiter](adr/0004-volumen-maestro-tras-limiter.md) (Propuesto)

### D8. ¿Publicar el repositorio?

- **A. Público con licencia MIT** (mi propuesta): Tone.js también es MIT, no hay samples ni marcas en el código y todo el sonido es sintético.
- B. Privado: sin cambios.

**Bloquea:** nada de la fase 1. Hay que tenerlo en cuenta para la fase 3 (descarga de YouTube): en un repo público conviene dejarla como herramienta local y no distribuir audio descargado.
**Estado:** Decidida: A (2026-12-03). LICENSE MIT añadida; subir el repo a GitHub queda en tus manos.

### D9. ¿Qué se guarda de la sesión y dónde?

- **A. Todo el estado de la mesa (BPM, filas, volúmenes, mutes, efectos y loop grabado) en localStorage, restaurado con el transporte parado** (mi propuesta, implementada): al volver está como lo dejaste y no suena nada hasta dar Play.
- B. Solo los ajustes (BPM, volúmenes, efectos), sin pads ni loop: más predecible, pero pierdes lo que estabas montando.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D10. ¿Qué teclas tienen los atajos de transporte?

- **A. `Espacio` = Play/Stop, `R` = REC** (mi propuesta, implementada): son las habituales en programas de audio y no chocan con A–K ni con Z–V.
- B. `Enter` = Play/Stop: choca con activar el botón que tenga el foco.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D11. ¿Con qué se cambia la velocidad y el tono de la canción?

- **A. Signalsmith Stretch (MIT, WASM) sobre un AudioContext nativo que compartimos con Tone** (mi propuesta): en la prueba aislada dio tono y velocidad independientes con precisión, bucle A-B estable y arranque programado al reloj de audio. Detalles en el [ADR 0005](adr/0005-time-stretch-signalsmith-y-contexto-nativo.md).
- B. `Tone.GrainPlayer`: sin dependencias, pero con artefactos audibles en música real y sin bucle de calidad.
- C. `<audio>` con `preservesPitch` + `Tone.PitchShift`: el tono suena metálico y el bucle A-B no es preciso.

**Bloquea:** P8 (todo el modo canción)
**Estado:** Decidida: A (2026-12-03)
**ADR:** [0005](adr/0005-time-stretch-signalsmith-y-contexto-nativo.md) (Aceptado)

### D12. ¿Cómo se obtiene el BPM de la canción?

- **A. Estimación automática al cargar (`web-audio-beat-detector`, MIT) y corrección a mano (escribir, ×2/÷2, Tap)** (mi propuesta): casi siempre acierta o se queda cerca. En la prueba dio 118 en una pista de 120, así que la corrección hace falta.
- B. Solo a mano: sin dependencia, pero obliga a saber el BPM o a hacer Tap siempre.

**Bloquea:** P8 (Sync)
**Estado:** Decidida: A (2026-12-03)

### D13. ¿Cómo se quita la voz?

- **A. Cancelación del centro (L − R) conservando los graves por debajo de ~150 Hz, con un knob de cantidad** (mi propuesta): la voz suele ir centrada; conservar los graves evita que desaparezcan el bombo y el bajo, que también van al centro.
- B. L − R a secas: más simple, pero el resultado se queda sin graves.
- C. Esperar a Demucs (fase 3): mucho mejor, pero necesita el servidor local.

**Bloquea:** P8 (quitar voz)
**Estado:** Decidida: A (2026-12-03)

### D14. ¿La canción tiene su propio filtro?

- **A. Sí, un knob de filtro DJ solo para la canción; el filtro maestro sigue afectando a todo** (mi propuesta): permite filtrar la canción y dejar la mesa limpia por encima, que es lo típico al mezclar.
- B. No, solo el filtro maestro: más simple, pero filtra también la mesa.

**Bloquea:** P8 (panel de la canción)
**Estado:** Decidida: A (2026-12-03)

### D15. Al sincronizar, ¿quién sigue a quién?

- **A. La mesa sigue a la canción: BPM de la mesa = BPM de la canción × velocidad** (mi propuesta): es lo que pediste en el plan inicial ("sincronizar el BPM de la mesa con la canción") y cambiar la velocidad de la canción arrastra a la mesa.
- B. La canción sigue a la mesa: la velocidad de la canción se ajusta al BPM de la mesa.

**Bloquea:** P8 (Sync)
**Estado:** Decidida: A (2026-12-03)

### D16. ¿Se guarda la canción entre visitas?

- **A. No en esta fase; se guarda solo la sesión de la mesa** (mi propuesta): una canción ocupa varios MB y localStorage no da; habría que usar IndexedDB. Va a "Después".
- B. Sí, en IndexedDB, con sus ajustes (velocidad, tono, A-B, BPM).

**Bloquea:** nada
**Estado:** Decidida: A (2026-12-03)

### D17. ¿Hay una duración máxima?

- **A. 12 minutos** (mi propuesta): una canción decodificada ocupa ~10 MB por minuto y el motor de stretch guarda otra copia; 12 min son ~250 MB, ya justos en un móvil.
- B. Sin límite: riesgo de que el móvil cierre la pestaña con archivos largos.

**Bloquea:** nada
**Estado:** Decidida: A (2026-12-03)

### D18. Con Sync, ¿cómo se relacionan los Play de la mesa y de la canción?

- **A. Sync une los transportes** (mi propuesta, implementada):
  - Play de la mesa o de la canción arranca las dos.
  - Stop de la mesa para las dos.
  - Pausa de la canción solo pausa la canción; la mesa sigue y puedes seguir tocando.
  - Si la mesa ya suena y das Play a la canción, la canción entra en el siguiente compás de la mesa, desde el inicio del compás de la canción en el que estaba.
- B. Cada Play es independiente y Sync solo iguala el BPM: no garantiza que los compases caigan juntos.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D19. Con Sync activo, ¿qué BPM se guarda en la sesión?

- **A. El BPM que tenía la mesa antes de activar Sync** (mi propuesta, implementada): la canción no se guarda (D16), así que al volver la mesa recupera su tempo propio.
- B. El BPM sincronizado: al volver, la mesa arranca al tempo de una canción que ya no está.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D20. ¿Una canción mono, o estéreo con los dos canales iguales, deja usar Quitar voz?

- **A. No: se trata como mono, el knob se desactiva y se avisa** (mi propuesta, implementada): con los dos canales iguales, quitar el centro dejaría la canción en silencio.
- B. Dejar el knob activo: al 100 % la canción desaparece.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

### D21. Con el bucle A-B activo, ¿qué pasa al saltar fuera del tramo?

- **A. Se apaga el bucle y se conservan A y B; Bucle lo vuelve a activar** (mi propuesta, implementada): si buscas otra parte de la canción, es que quieres salir del bucle.
- B. El salto se ignora y sigue el bucle: la barra no responde, parece un fallo.

**Bloquea:** nada (implementada con A)
**Estado:** Abierta, implementada con mi propuesta

## Tus manos

- [ ] Confirmar o cambiar D4–D7, D9 y D10 (comportamientos ya implementados con mi propuesta).
- [ ] Confirmar o cambiar D18–D21 (modo canción, implementados con mi propuesta).

## Pasos

| #  | Paso | Estado | Depende de | Comprobación |
|----|------|--------|------------|--------------|
| P0 | ADRs, spec y roadmap | Hecho y comprobado | – | Ficheros en docs/ y specs/ |
| P1 | Proyecto, motor, bus maestro y transporte (BPM, tap tempo, LEDs) | Hecho y comprobado | – | build + tests de steps, tapTempo y djFilter; LEDs avanzan en Chromium |
| P2 | Teoría, parseo, datos de patrones y 4 filas con cuantización | Hecho y comprobado | D1 | tests de parse y quantize; en el navegador el pad queda pendiente y entra en el paso 0 |
| P3 | Teclado y percusión en directo, con volumen propio | Hecho y comprobado | – | build; prueba de estrés con teclas en Chromium sin errores |
| P4 | Grabación (overdub de 2 compases) | Hecho y comprobado | D2, D3 | tests de recorder; en el navegador: armado → grabando → loop sonando; Stop lo conserva |
| P5 | Efectos, volumen general, aspecto, bola de discoteca y README | Hecho y comprobado | – | build, capturas de escritorio y móvil; CA8 escuchada y aprobada por el usuario |
| P6 | Guardar la sesión y atajos de transporte ([spec](../specs/sesion-y-atajos.md)) | Hecho y comprobado | D9, D10 | 50 tests en verde; en Chromium se monta una sesión, se recarga y vuelve igual (pads, mutes, knobs, BPM, eco a tempo y loop sonando); Espacio y R funcionan y se ignoran al escribir |
| P7 | Compensar la latencia de salida al grabar ([spec](../specs/latencia-grabacion.md)) | Hecho y comprobado | – | 6 tests nuevos (56 en total); en Chromium la grabación sigue funcionando y usa la latencia que informa el navegador |
| P8 | Fase 2: modo canción ([spec](../specs/fase2-modo-cancion.md)) | Hecho; falta tu escucha (CA11) | D11–D17 | tests de la lógica de tiempo/BPM + pruebas en el navegador + escucha del usuario |

Estados: `No empezado` · `Esperando <Dn / tus manos>` · `En curso` · `Hecho y comprobado`

## Definición de terminado

- [x] CA1–CA7 y CA9 de [specs/fase1-mesa-loops.md](../specs/fase1-mesa-loops.md) en verde (`npm test`, `npm run build`).
- [x] CA8 comprobado en el navegador (escuchado por el usuario).

## Después

- Botón de "sesión nueva" que vuelva a los valores por defecto.
- Los avisos "AudioContext was not allowed to start" en consola salen porque Tone crea el contexto al importarse. Se podría evitar cargando Tone con import dinámico al pulsar ON; hay que probar que no rompa el desbloqueo en iOS.
- Más tonalidades y progresiones.
- Calibración manual de la latencia (un control para ajustar el retardo a mano), por si algún navegador o dispositivo no la informa bien.
- Fases 2 y 3.

## Log

### 2026-12-03

- Hecho: plan aprobado; ADRs 0001–0003, la spec de la fase 1 y el roadmap.
- Comprobado: revisión de los documentos.
- Decisiones nuevas: D1–D3 (decididas con mi propuesta).
- Siguiente: P1.

### 2026-12-03 (implementación)

- Hecho: P1–P4 completos y P5 casi; volumen para el teclado, la percusión y uno general (petición del usuario durante la sesión, en la spec como CA9).
- Comprobado: 42 tests en verde (`npm test`) y `npm run build` sin errores. En Chromium (Playwright): cuantización, grabación, Stop, filtro, BPM 60/180 y volúmenes, con una prueba de estrés sin errores en consola (solo los avisos de AudioContext de Tone al cargar).
- Incidencia: una vez saltó "Start time must be strictly greater…" en la palmada en directo y no se pudo reproducir. Ahora la palmada usa un sinte por ráfaga y los disparos están protegidos (`guarded`): un golpe rechazado se descarta con un aviso, sin cortar el paso.
- Vitest en Windows: con la terminal en `c:` (minúscula) carga dos instancias y falla; `scripts/vitest.mjs` normaliza la letra de unidad.
- Corregido tras la revisión: el eco se calculaba a 120 BPM hasta que se tocaba el tempo (ahora 0,45 s a 100 BPM, comprobado); mover Vol con Mute activo volvía a sonar (ahora el mute es un Gain aparte, comprobado). Los knobs aceptan también arrastre horizontal.
- Decisiones nuevas: D4–D7 (comportamientos que había implementado sin registrar, quedan con mi propuesta y puedes cambiarlos) y D8 (publicar el repo). ADR 0004 propuesto.
- Siguiente: CA8, escuchar y ajustar el sonido (tus manos).

### 2026-12-03 (cierre de la fase 1)

- Hecho: repo público con licencia MIT, web publicada en GitHub Pages (https://jmromera.github.io/groovebox/), README con capturas y entrada en el perfil de GitHub.
- Comprobado: el despliegue de Pages funciona en la web publicada; el usuario la ha escuchado y le gusta (CA8).
- Decisiones pendientes: D4–D7 (implementadas con mi propuesta, falta que las confirmes); ADR 0004 propuesto.
- Siguiente: mejoras de "Después" o la spec de la fase 2.

### 2026-12-03 (sesión y atajos)

- Hecho: P6. La mesa se guarda sola en localStorage y se restaura al pulsar ON; `Espacio` = Play/Stop, `R` = REC.
- Comprobado: `npm test` (50) y `npm run build` en verde; en Chromium, ida y vuelta completa con recarga y atajos.
- Detalle: el volumen de los canales se guarda como "valor objetivo", porque el parámetro de audio tarda 50 ms en llegar (rampa) y leerlo al momento daba el valor viejo.
- Decisiones nuevas: D9 y D10 (implementadas con mi propuesta).
- Siguiente: más mejoras de "Después" o la spec de la fase 2.

### 2026-12-03 (latencia al grabar)

- Hecho: P7. Lo que se graba se coloca según lo que se oía, descontando `outputLatency` + `baseLatency`; REC también arma según lo oído.
- Comprobado: `npm test` (56) y `npm run build` en verde; en Chromium la grabación funciona. Ese Chromium no informa `outputLatency`; no lo he podido probar con auriculares Bluetooth.
- Decisiones nuevas: ninguna (seguía la propuesta de "Después").
- Siguiente: spec de la fase 2 (modo canción).

### 2026-12-03 (preparación de la fase 2)

- Hecho: spec de la fase 2 en borrador, ADR 0005 propuesto y decisiones D11–D17.
- Comprobado: prueba aislada en el scratchpad (Chromium, pista sintética). Con Signalsmith Stretch:
  - +2 semitonos dan 495 Hz frente a 494 esperados;
  - la velocidad 0,75 mide 0,75 sin cambiar el tono;
  - el bucle 1–2 s es estable y el arranque programado funciona.
  
  Tone sigue funcionando sobre un AudioContext nativo (reverb, FM, ruido). El detector de BPM dio 118 en una pista de 120.
- Decisiones nuevas: D11–D17.
- Siguiente: que decidas D11–D17; luego implementar P8.

### 2026-12-03 (modo canción)

- Hecho: P8. Panel **Canción** con:
  - carga por botón o arrastrando un archivo;
  - velocidad y tono independientes (Signalsmith Stretch, ADR 0005);
  - filtro propio, quitar voz (medio/lado conservando graves) y volumen;
  - BPM estimado y corregible (escribir, ×2, ÷2, Tap, ◀◀ ◀ ▶ ▶▶ para el primer tiempo);
  - bucle A-B y Sync con la mesa.
- Comprobado: 78 tests en verde, build en verde y CA4–CA8 medidos en Chromium (detalle en la spec). El build de producción carga el worklet y el detector.
- Decisiones nuevas: D18–D21 (huecos de la spec, implementados con mi propuesta).
- Siguiente: que escuches una canción real (CA11) y confirmes D18–D21.
