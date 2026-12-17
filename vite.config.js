import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const isPublicEdition = mode === 'public' || process.env.VITE_EDITION === 'public';

  return {
    base: './',
    plugins: isPublicEdition
      ? [
          {
            name: 'public-edition-cards',
            enforce: 'pre',
            resolveId(source) {
              if (source.endsWith('/tarotCards.js') || source === './tarotCards.js') {
                return path.resolve(__dirname, 'src/config/tarotCards.public.js');
              }
              return null;
            },
          },
        ]
      : [],
    build: {
      outDir: isPublicEdition ? 'dist-public' : 'dist',
      target: 'esnext',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
          },
        },
      },
    },
    server: {
      host: true,
      port: 5173,
    },
  };
});
