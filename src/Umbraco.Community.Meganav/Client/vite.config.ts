import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: {
        meganav: "src/manifests.ts",
        index: "src/index.ts",
      },
      formats: ["es"],
      fileName: (_, name) => `${name}.js`,
    },
    outDir: "../wwwroot/App_Plugins/Meganav",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      external: [/^@umbraco/],
    },
  },
});
