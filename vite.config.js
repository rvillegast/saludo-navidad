import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';

// Dirección final de la página. WhatsApp la necesita completa para mostrar la imagen de vista previa.
const SITIO = process.env.SITIO ?? 'https://rvillegast.github.io/saludo-navidad/';

// index.html debe quedar liviano: con todo incrustado (778 KB) WhatsApp no mostraba la vista previa.
// El código va como script común, no como módulo, para que docs/index.html también abra con doble clic.
const liviano = {
  name: 'liviano',
  enforce: 'post',
  transformIndexHtml: (html) => html.replaceAll('%SITIO%', SITIO),
  generateBundle(_, archivos) {
    const html = archivos['index.html'];
    for (const [nombre, a] of Object.entries(archivos)) {
      if (a === html) continue;
      if (a.type === 'chunk') a.code = `(async()=>{${a.code}\n})();`;
      const v = createHash('sha256').update(a.code ?? a.source).digest('hex').slice(0, 8);
      html.source = html.source.replace(`./${nombre}"`, `./${nombre}?v=${v}"`);
    }
    html.source = html.source.replace('<script type="module" crossorigin', '<script defer').replace('<link rel="stylesheet" crossorigin', '<link rel="stylesheet"');
  },
};

// Se compila en docs/, la carpeta que publica GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [liviano],
  build: {
    outDir: 'docs', assetsInlineLimit: 10_000_000, chunkSizeWarningLimit: 2000, modulePreload: false,
    rollupOptions: { output: { entryFileNames: 'tarjeta.js', assetFileNames: 'tarjeta[extname]' } },
  },
});
