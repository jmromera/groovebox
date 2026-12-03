import { defineConfig } from "vitest/config";

export default defineConfig({
  // Rutas relativas: el build funciona tanto en la raíz como en un subdirectorio
  // (GitHub Pages lo sirve en /groovebox/).
  base: "./",
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
