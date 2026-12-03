# Spec: Fase 2 — Modo canción

- **Estado:** Implementada (falta CA11, la escucha del usuario)
- **Fecha:** 2026-12-03

## Objetivo

Cargar una canción propia en la groovebox y tocar encima con la mesa. Se puede ajustar a gusto (velocidad, tono, filtro), repetir un trozo, quitarle la voz y hacer que la mesa vaya a su tempo.

## Fuera de alcance

- Descargar de YouTube u otros servicios (fase 3).
- Separar pistas con IA (fase 3, Demucs): aquí se quita la voz solo por cancelación del canal central.
- Detectar la tonalidad de la canción o transponer la mesa.
- Varias canciones a la vez, listas de reproducción o forma de onda con zoom.
- Guardar la canción entre visitas (D16).

## Comportamiento

- **Cargar:** con un botón o arrastrando un archivo al panel **Canción**.
  - Formatos: los que decodifique el navegador (MP3, WAV, OGG, M4A/AAC, FLAC según el navegador).
  - Mientras se decodifica aparece "Cargando…".
  - Si el archivo no es de audio o el navegador no lo puede decodificar, aparece un mensaje claro y la mesa sigue funcionando.
  - Si dura más de 12 minutos, se rechaza con un mensaje: memoria, D17.
  - Cargar otra canción sustituye a la anterior.
- **Reproducir:**
  - Play/Pausa propios de la canción.
  - Barra de posición con el tiempo actual y total; al pulsar o arrastrar, salta a esa posición.
  - Al terminar, se para al final.
- **Velocidad:** 50 %–150 %, sin cambiar el tono. Doble clic vuelve al 100 %.
- **Tono:** −12 a +12 semitonos, sin cambiar la velocidad. Doble clic vuelve a 0.
- **Filtro de la canción:** el mismo tipo de knob que el filtro DJ, pero solo para la canción (D14). El filtro maestro sigue afectando a todo.
- **Bucle A-B:**
  - Botones **A** y **B** marcan la posición actual; con los dos puestos, la canción repite ese tramo.
  - **Bucle** activa o desactiva la repetición.
  - Si B queda antes que A, se intercambian.
  - El tramo mínimo es 0,1 s.
  - Si la mesa está sincronizada, A y B se ajustan al tiempo (beat) más cercano.
- **Quitar voz:** un knob de 0 a 100 %.
  - Con 0 suena la canción original.
  - Con 100 % se cancela lo que suena igual en los dos canales (normalmente la voz) y se conservan los graves (D13).
  - En canciones mono no tiene efecto y se avisa.
- **BPM de la canción:**
  - Al cargar, se estima automáticamente y se muestra (D12).
  - Se puede corregir: escribir el número (con decimales), ×2 / ÷2, o Tap al ritmo de la canción.
  - Se puede mover el primer tiempo con **◀ ▶** (±1 tiempo y ajuste fino de ±10 ms), para que el compás de la mesa caiga donde toca.
- **Sincronizar (Sync):**
  - Al activarlo, el BPM de la mesa pasa a ser el de la canción multiplicado por su velocidad (D15). Si cambias la velocidad de la canción, la mesa la sigue.
  - Mientras está activo, el control de BPM de la mesa muestra el valor sincronizado y no se puede cambiar.
  - Con Sync, Play de la mesa y Play de la canción arrancan juntos: la canción empieza en el primer tiempo que tenga marcado y la mesa en el compás 1.
  - Si el BPM sincronizado sale del rango de la mesa (60–180), se usa el doble o la mitad para entrar en el rango, y se indica.
- **Volumen:** knob **Vol** del canal de la canción, que pasa por el bus maestro (ADR 0002).
- **Teclado:** Espacio y R siguen siendo de la mesa. La canción no tiene atajos en esta fase.

## Criterios de aceptación

- [x] **CA1**: Las conversiones de tiempo son correctas (test):
  - de posición de la canción a beat y de beat a posición, con BPM, primer tiempo y velocidad;
  - el ajuste de A y B al beat más cercano;
  - el intercambio de A y B si B queda antes;
  - el tramo mínimo de 0,1 s.
- [x] **CA2**: El BPM sincronizado es BPM de la canción × velocidad, y se lleva al rango 60–180 multiplicando o dividiendo por 2 (test).
- [x] **CA3**: La corrección de BPM funciona (test):
  - ×2 y ÷2 dentro de un rango razonable (40–240);
  - escribir un número ajusta al rango;
  - el Tap reutiliza la lógica del tap tempo.
- [x] **CA4**: Al cargar un archivo que no es audio, o uno de más de 12 minutos, aparece un mensaje de error y la mesa sigue sonando (navegador).
- [x] **CA5**: Con una canción cargada, cambiar la velocidad no cambia el tono y cambiar el tono no cambia la velocidad: medido con una pista de prueba, con un margen de ±1 % (navegador).
- [x] **CA6**: El bucle A-B repite el tramo marcado (navegador: la posición se mantiene entre A y B durante 3 vueltas).
- [x] **CA7**: Con Sync, al dar Play arrancan juntas la canción y la mesa, y el BPM de la mesa sigue a la velocidad de la canción (navegador).
- [x] **CA8**: Quitar voz al 100 % reduce al menos 20 dB una señal idéntica en los dos canales; una señal que solo está en un canal sigue sonando y pierde como mucho 6 dB (navegador, pista de prueba).
- [x] **CA9**: El resto de la mesa (filas, grabación, sesión) sigue funcionando igual: todos los tests de la fase 1 en verde.
- [x] **CA10**: `npm test` y `npm run build` en verde.
- [ ] **CA11**: Prueba de escucha del usuario con una canción real.

## ADRs aplicables

- [0002-bus-maestro-comun](../docs/adr/0002-bus-maestro-comun.md): la canción entra por `createChannel('song')`.
- [0005-time-stretch-signalsmith-y-contexto-nativo](../docs/adr/0005-time-stretch-signalsmith-y-contexto-nativo.md): motor de velocidad y tono, y contexto de audio compartido.

## Preguntas abiertas

Decididas el 2026-12-03 con mi propuesta (A en todas):

- Motor de velocidad y tono → **D11** (ADR 0005).
- Cómo se obtiene el BPM de la canción → **D12**.
- Cómo se quita la voz → **D13**.
- Filtro propio de la canción o solo el maestro → **D14**.
- Quién sigue a quién al sincronizar → **D15**.
- Guardar la canción entre visitas → **D16**.
- Duración máxima → **D17**.

## Cambios

- 2026-12-03: versión inicial.
- 2026-12-03: aprobada; D11–D17 decididas con la opción A.
- 2026-12-03: implementada.
  - CA8 cambia: con medio/lado, lo que solo está en un canal sale por los dos a la mitad (−6 dB). "No reduce" era imposible sin dejar de cancelar el centro.
  - Huecos de la spec, implementados con mi propuesta y abiertos en el roadmap: D18 (Play/Stop con Sync), D19 (BPM guardado con Sync), D20 (falso estéreo) y D21 (saltar fuera del bucle).
  - Comprobado en Chromium con pistas sintéticas:
    - CA4: un archivo que no es audio y uno de 12,5 min dan su mensaje y la mesa sigue sonando.
    - CA5: velocidad medida 0,999 / 1,497 / 0,499 para 1 / 1,5 / 0,5. Tono dentro del ±0,4 % con +5, −7 y −3 semitonos, también combinado con la velocidad.
    - CA6: tres vueltas en 5 s sin salir de A-B; B antes que A se intercambia.
    - CA7: arrancan juntas. La mesa pasa a 96 con velocidad 0,8 y a 129,6 con 1,08. La fase mesa-canción se mantiene (±0,05 tiempos, lo que da el aviso de posición cada 50 ms) tras 15 cambios seguidos de velocidad. Stop para las dos y la sesión guarda el BPM propio.
    - CA8: centro −65,7 dB, un solo canal −6 dB, graves conservados.
- 2026-12-03: el límite de 12 minutos se comprueba con los metadatos antes de decodificar (rechazo en 0,2 s). Si el navegador no da la duración, se comprueba tras decodificar. El BPM de la mesa con Sync muestra el valor nuevo en cuanto cambias la velocidad, no 0,1 s después.
