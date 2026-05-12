import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/test.ts"],
  format: ["cjs", "esm"],
  dts: true,
  clean: true,
  shims: true,
  sourcemap: false,
  splitting: false,
  outDir: "dist",
});
