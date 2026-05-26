import { resolve } from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "fs";

function copyManifestPlugin() {
  return {
    name: "copy-manifest",
    closeBundle() {
      const dist = resolve(__dirname, "dist");
      mkdirSync(dist, { recursive: true });
      copyFileSync(
        resolve(__dirname, "manifest.json"),
        resolve(dist, "manifest.json")
      );
      copyFileSync(
        resolve(__dirname, "public/pcm-processor.js"),
        resolve(dist, "pcm-processor.js")
      );
      copyFileSync(
        resolve(__dirname, "public/background.jpg"),
        resolve(dist, "background.jpg")
      );
      const iconsDir = resolve(dist, "icons");
      mkdirSync(iconsDir, { recursive: true });
      for (const size of [16, 48, 128]) {
        copyFileSync(
          resolve(__dirname, `public/icons/icon${size}.png`),
          resolve(iconsDir, `icon${size}.png`)
        );
      }
      const fontsSrc = resolve(__dirname, "public/fonts");
      const fontsDest = resolve(dist, "fonts");
      if (existsSync(fontsSrc)) {
        mkdirSync(fontsDest, { recursive: true });
        for (const file of readdirSync(fontsSrc)) {
          if (/\.(woff2?|ttf|otf)$/i.test(file)) {
            copyFileSync(resolve(fontsSrc, file), resolve(fontsDest, file));
          }
        }
      }
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), copyManifestPlugin()],
  resolve: {
    alias: { "@": resolve(__dirname, "src") },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, "sidepanel.html"),
        options: resolve(__dirname, "options.html"),
        background: resolve(__dirname, "src/background.ts"),
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});
