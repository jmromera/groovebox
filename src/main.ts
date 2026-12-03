import "./ui/styles.css";
import { App } from "./app";
import { createEngine } from "./audio/engine";
import { autosaveSession, restoreSession } from "./session/storage";
import { h } from "./ui/dom";
import { mountDevice } from "./ui/device";

const root = document.getElementById("app")!;

/**
 * Pantalla de encendido: el audio solo puede arrancar dentro de un gesto del usuario
 * (obligatorio en iOS), así que motor y reloj se crean al pulsar ON.
 */
function showPowerScreen(): void {
  const btn = h("button", { class: "power__btn", type: "button" }, "ON");
  const msg = h("p", {}, "Pulsa para encender el sonido");
  root.replaceChildren(
    h("main", { class: "device power" }, h("h1", {}, "Groovebox"), btn, msg),
  );
  btn.focus();

  let starting = false;
  btn.addEventListener("click", async () => {
    if (starting) return;
    starting = true;
    msg.textContent = "Encendiendo…";
    try {
      const engine = await createEngine();
      const app = new App(engine);
      restoreSession(app);
      mountDevice(root, app);
      autosaveSession(app);
      if (import.meta.env.DEV) Object.assign(window, { app }); // depuración

    } catch (err) {
      console.error(err);
      starting = false;
      msg.className = "error";
      msg.textContent = `No se pudo iniciar el audio: ${err instanceof Error ? err.message : String(err)}`;
    }
  });
}

showPowerScreen();
