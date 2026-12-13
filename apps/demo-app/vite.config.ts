import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// `npm run build` makes a normal static site (dist/) for any static host.
// `npm run build:single` makes one self-contained HTML file (dist-single/index.html)
// that opens on any phone or can be shared as a preview.
// In the single-file build there are no side files, so inline the favicon and drop
// links to the manifest and PNG icons.
function singleFileHead(): Plugin {
  const svg = readFileSync(new URL("./public/favicon.svg", import.meta.url), "utf8");
  const dataUri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  return {
    name: "single-file-head",
    transformIndexHtml: (html) =>
      html
        .replace(/\s*<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g, "")
        .replace(/\s*<link rel="icon" type="image\/png"[^>]*>/g, "")
        .replace('href="./favicon.svg"', `href="${dataUri}"`),
  };
}

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), ...(mode === "single" ? [singleFileHead(), viteSingleFile()] : [])],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: mode === "single" ? { outDir: "dist-single", assetsInlineLimit: 100_000_000, copyPublicDir: false } : { outDir: "dist" },
}));
