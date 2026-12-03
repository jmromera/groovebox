/**
 * Los sintes monofónicos y las fuentes de Tone lanzan un error si se disparan dos veces
 * en el mismo instante. Además de usar instancias separadas para secuencia, directo y
 * loop, cada voz garantiza tiempos estrictamente crecientes como red de seguridad.
 */
export class StrictTime {
  private last = -Infinity;

  next(time: number): number {
    const t = time <= this.last ? this.last + 0.001 : time;
    this.last = t;
    return t;
  }
}

let warned = false;

/**
 * Ejecuta un disparo de sonido sin dejar que un error de programación de Tone corte el
 * callback del reloj (se perderían el resto de notas del paso) ni la entrada en directo.
 * Un golpe rechazado se descarta y se avisa una vez por consola.
 */
export function guarded(what: string, fn: () => void): void {
  try {
    fn();
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn(`[groovebox] golpe descartado (${what}):`, err);
    }
  }
}
