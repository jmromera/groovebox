import type { App } from "../app";
import { parseSession, serializeSession, type Session } from "./session";

const KEY = "groovebox:session";
const SAVE_DELAY_MS = 400;

/** localStorage puede no existir o fallar (modo privado, cuota llena): nunca rompe la app. */
function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(json: string): void {
  try {
    localStorage.setItem(KEY, json);
  } catch (err) {
    console.warn("[groovebox] no se pudo guardar la sesión:", err);
  }
}

/** Restaura la sesión guardada, si la hay. Debe llamarse antes de montar la interfaz. */
export function restoreSession(app: App): boolean {
  const session = parseSession(read(), app.getSession());
  if (!session) return false;
  app.applySession(session);
  return true;
}

/** Guarda la sesión poco después de cada cambio y al cerrar o esconder la pestaña. */
export function autosaveSession(app: App): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const saveNow = () => {
    clearTimeout(timer);
    timer = undefined;
    const s: Session = app.getSession();
    write(serializeSession(s));
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(saveNow, SAVE_DELAY_MS);
  };
  app.on("changed", schedule);
  app.on("rec", schedule);
  window.addEventListener("pagehide", saveNow);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveNow();
  });
}
