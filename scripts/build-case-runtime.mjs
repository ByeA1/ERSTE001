import { build } from 'vite';
import { resolve } from 'node:path';

// Ship self-contained browser entries so a deep link needs no module waterfall.
for (const [entry, output] of [
  ['public/cases/erste002/story-app.js', 'cases/erste002/story-app.js'],
  ['src/standalone-navigation.ts', 'cases/shared/toolbar.js'],
]) {
  await build({
    configFile: false, publicDir: false, logLevel: 'warn',
    build: {
      outDir: 'dist', emptyOutDir: false, target: 'es2022',
      rollupOptions: {
        input: resolve(entry),
        output: { format: 'es', inlineDynamicImports: true, entryFileNames: output },
      },
    },
  });
}
