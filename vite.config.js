import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Dirección final de la página. WhatsApp la necesita completa para mostrar la imagen de vista previa.
const SITIO = process.env.SITIO ?? 'https://rvillegast.github.io/saludo-navidad/';

// Todo queda en docs/index.html, la carpeta que publica GitHub Pages.
export default defineConfig({
  plugins: [viteSingleFile(), { name: 'sitio', transformIndexHtml: (html) => html.replaceAll('%SITIO%', SITIO) }],
  build: { outDir: 'docs', assetsInlineLimit: 10_000_000, chunkSizeWarningLimit: 2000 },
});
