import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', tokens: 'src/tokens.ts' },
  format: ['esm'],
  dts: true,
  clean: false,
  sourcemap: true,
  target: 'es2022',
  external: ['react', 'react-dom', 'react/jsx-runtime'],
});
