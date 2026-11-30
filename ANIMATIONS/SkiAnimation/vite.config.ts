import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset paths, so the build also works from a subfolder.
  base: "./",
  build: {
    // three.js and postprocessing make one ~860 kB chunk (~235 kB gzipped).
    // That is expected for a WebGL scene, so the default 500 kB warning is raised.
    chunkSizeWarningLimit: 1000,
  },
});
