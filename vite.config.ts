import { build as viteBuild, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'extension-scripts',
    apply: 'build',
    async closeBundle() {
      // Build background and content scripts separately so shared modules (like
      // i18n) are inlined into each script instead of splitting out chunks that
      // break content script reinjection or Firefox classic background scripts.
      for (const [name, entry] of [
        ['background', 'src/background/index.ts'],
        ['content', 'src/content/index.ts'],
      ] as const) {
        await viteBuild({
          configFile: false,
          publicDir: false,
          build: {
            outDir: 'dist',
            emptyOutDir: false,
            rollupOptions: {
              input: resolve(__dirname, entry),
              output: {
                entryFileNames: `${name}.js`,
                inlineDynamicImports: true,
              },
            },
          },
          plugins: [{
            name: `isolated-${name}-script`,
            generateBundle(_options, bundle) {
              const chunk = bundle[`${name}.js`];
              if (chunk?.type !== 'chunk') return;
              if (chunk.imports.length) {
                this.error(`The ${name} script must remain self-contained for browser injection.`);
              }
              // executeScript may load content.js again after an extension update.
              // Keep lexical declarations local so reinjection can replace listeners
              // without a top-level "Identifier has already been declared" failure.
              chunk.code = `(() => {\n${chunk.code}\n})();`;
            },
          }],
        });
      }
    },
  }],
  resolve: {
    // Use the patched non-minified ES build so MV3 remote-code removals
    // (pdfobject CDN, loadFile XHR, canvg dynamic import) are included.
    // package.json "browser"/"module" point at jspdf.es.min.js which is harder to patch fully.
    alias: {
      jspdf: resolve(__dirname, 'node_modules/jspdf/dist/jspdf.es.js'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'index.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
