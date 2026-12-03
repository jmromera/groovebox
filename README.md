# Groovebox

[![Publicar en GitHub Pages](https://github.com/jmromera/groovebox/actions/workflows/pages.yml/badge.svg)](https://github.com/jmromera/groovebox/actions/workflows/pages.yml)

Una mesa de loops para el navegador. Lanzas patrones de batería, bajo, acordes y melodía que siempre combinan, tocas encima con el teclado y la percusión, grabas tu propio loop y lo pasas por un filtro de DJ.

### ▶ [Pruébala en jmromera.github.io/groovebox](https://jmromera.github.io/groovebox/)

No hay que instalar nada: pulsa **ON**, luego **Play**, y empieza a encender pads. Funciona en el ordenador y en el móvil.

<p align="center">
  <img src="docs/img/groovebox.png" alt="La groovebox en el ordenador: cuatro filas de pads de colores, knobs de volumen, panel de efectos, teclado de colores, pads de percusión y botón de grabar" width="720">
  &nbsp;
  <img src="docs/img/groovebox-movil.png" alt="La misma groovebox en el móvil, con las filas apiladas" width="210">
</p>

## Qué hace

- **4 filas con 4 variaciones cada una.** Batería (pop, disco, hip-hop, breakbeat), bajo, acordes y melodía. Todo va en La menor sobre la progresión Am – F – C – G, así que cualquier combinación suena bien.
- **Cambios a tiempo.** Lo que pulsas entra al empezar el siguiente compás, nunca a destiempo. Mientras espera, el pad parpadea.
- **Teclado y percusión en directo.** 8 notas de la pentatónica (no hay ninguna que desafine) y 4 golpes: bombo, caja, platillo y palmada.
- **Grabación de loops.** Graba 2 compases de lo que toques, ajustado a semicorcheas, y lo repite. Puedes grabar encima tantas veces como quieras.
- **Efectos.** Filtro de DJ (graves ↔ agudos), reverb, eco para el teclado y volumen por canal y general.
- **Se acuerda de todo.** Al volver, la mesa está como la dejaste.
- **Sin samples.** Cada sonido se sintetiza en el momento con [Tone.js](https://tonejs.github.io/).

## Cómo se usa

| Control | Qué hace |
|---|---|
| **Play / Stop** (`Espacio`) | Arranca y para. Stop vuelve al principio y conserva el loop grabado. |
| **BPM** | Tempo entre 60 y 180: con − / +, escribiendo el número o pulsando **Tap** al ritmo. |
| **Pads de las filas** | Pulsa uno para que entre en el siguiente compás. Pulsa el que suena para pararlo. Con la música parada, el cambio es inmediato. |
| **Vol** | Volumen de cada fila, del teclado y de la percusión. Al mínimo, el canal se apaga. |
| **Mute** | Silencia una fila sin pararla, así vuelve a entrar en su sitio. |
| **REC** (`R`) | Espera al siguiente compás y graba 2 compases. Si la música está parada, la arranca. Púlsalo otra vez durante la grabación para cancelarla. |
| **Borrar** | Vacía el loop grabado. |
| **Filtro** | Hacia la izquierda deja solo los graves, hacia la derecha solo los agudos y en el centro no filtra. |
| **Reverb**, **Eco teclado**, **Volumen** | Cantidad de reverb, eco para lo que toques en el teclado y volumen general. |

**Tu sesión se guarda sola** en el navegador: al volver y pulsar ON, la mesa está como la dejaste (pads, volúmenes, efectos, tempo y loop grabado), parada hasta que des Play.

**Knobs:** arrástralos hacia arriba o hacia la derecha para subir (con Mayús, más fino). También funcionan con la rueda del ratón y las flechas. Doble clic los devuelve a su valor inicial.

### Teclas

| Teclas | Acción |
|---|---|
| `A` `S` `D` `F` `G` `H` `J` `K` | Teclado: La Do Re Mi Sol La Do Re |
| `Z` `X` `C` `V` | Bombo, caja, platillo, palmada |
| `Espacio` | Play / Stop |
| `R` | Grabar loop (o cancelar la grabación) |

Se usa la posición física de la tecla, así que funciona con cualquier distribución de teclado. Las teclas no hacen nada mientras escribes el BPM.

## Desarrollo

Hace falta Node 20 o superior.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # tests unitarios (Vitest)
npm run build    # comprobación de tipos + build de producción en dist/
```

Cada push a `main` pasa los tests y, si están en verde, publica la web en GitHub Pages ([workflow](.github/workflows/pages.yml)).

### Cómo está hecho

- **Vite + TypeScript, sin framework de UI.** La interfaz es DOM directo.
- **Un bus maestro común.** Todo el audio entra por canales con volumen y mute, y después pasa por el filtro, la reverb, el limiter y el volumen general.
- **El paso actual se calcula a partir de los ticks del transporte de Tone.** Por eso los patrones de 4 compases siguen alineados con los acordes aunque cambies de variación a mitad.
- **Los patrones son texto.** `x` es un golpe, `.` un silencio y `-` mantiene la nota; las notas van como grados relativos al acorde. Para añadir una variación basta con escribir una línea en [`src/patterns/`](src/patterns/). El formato está en [`types.ts`](src/patterns/types.ts).
- **La lógica musical no depende de Tone.** El parseo, el cálculo de pasos, la cuantización y el grabador se prueban con Vitest, sin navegador.

```
src/
  audio/       bus maestro, motor e instrumentos sintetizados
  sequencer/   reloj, cálculo de pasos, cuantización, grabador, tap tempo
  patterns/    teoría (La menor) y patrones como texto
  ui/          interfaz
  app.ts       controlador que une todo
tests/         tests de la lógica pura
docs/          decisiones de arquitectura (adr/) y roadmap
specs/         especificación de cada fase
```

Las decisiones de diseño están en [`docs/adr/`](docs/adr/) y lo que viene después, en el [roadmap](docs/roadmap.md):
- un **modo canción** para cargar un audio y cambiarle velocidad, tono y filtro, hacer bucles A-B, quitar la voz y sincronizarlo con la mesa;
- un **importador local** de audio.

## Licencia

[MIT](LICENSE).
