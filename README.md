# Groovebox

Mesa de loops en el navegador, para uso personal: cuatro filas de patrones que siempre combinan
(La menor, Am – F – C – G), teclado y percusión en directo, grabación de loops con overdub y efectos maestros.
Todo el sonido está sintetizado con Tone.js; no hay samples.

## Arrancar

```bash
npm install
npm run dev      # abre http://localhost:5173 y pulsa ON
npm test         # tests unitarios (Vitest)
npm run build    # comprobación de tipos + build de producción
```

Hace falta Node 20 o superior. Cada push a `main` pasa los tests y publica la web en GitHub Pages: https://jmromera.github.io/groovebox/

El botón **ON** desbloquea el audio; el navegador (sobre todo iOS) solo deja arrancarlo tras un toque.

## Cómo se usa

- **Play / Stop**, **BPM** (60–180, con − / +, escribiendo el número o con **Tap**). Los 16 LEDs marcan la semicorchea.
- **Filas** (Batería, Bajo, Acordes, Melodía): pulsa un pad y entra al empezar el siguiente compás; mientras espera, parpadea.
  Pulsar el pad que suena lo para en el siguiente compás. Con el transporte parado, el cambio es inmediato.
- **Volúmenes**: knob **Vol** en cada fila, en el teclado y en la percusión, y **Volumen** general en el panel de efectos.
  Al mínimo, el canal queda en silencio. **Mute** silencia la fila.
- **REC**: espera al siguiente compás, graba 2 compases de teclado y percusión (cuantizado a semicorcheas) y los repite.
  Pulsa REC otra vez para grabar encima. **Borrar** vacía el loop. Si el transporte está parado, REC lo arranca.
- **Efectos**: knob **Filtro** (izquierda = graves, centro = abierto, derecha = agudos), **Reverb** y **Eco teclado**.

Knobs: arrastra arriba/abajo (con Mayús, más fino), usa la rueda o las flechas; doble clic para volver al valor inicial.

## Mapa de teclas

| Teclas | Acción |
|---|---|
| `A` `S` `D` `F` `G` `H` `J` `K` | Teclado: A C D E G A C D (pentatónica de La menor) |
| `Z` `X` `C` `V` | Bombo, caja, platillo, palmada |

Las teclas no hacen nada mientras escribes en el campo de BPM. Se usa la posición física de la tecla, así que funciona con cualquier distribución de teclado.

## Estructura

```
src/
  audio/       bus maestro, motor e instrumentos sintetizados
  sequencer/   reloj, cálculo de pasos, cuantización, grabador, tap tempo
  patterns/    teoría (La menor) y patrones como datos de texto
  ui/          interfaz DOM (sin framework)
  app.ts       controlador que une todo
tests/         tests de la lógica pura
docs/          ADRs y roadmap
specs/         especificación de cada fase
```

Los patrones están en `src/patterns/*.ts` como texto (`x` golpe, `.` silencio, `-` mantener; grados relativos al acorde).
Para crear uno nuevo, añádelo a la lista: el formato se explica en [`src/patterns/types.ts`](src/patterns/types.ts).

## Licencia

[MIT](LICENSE).
