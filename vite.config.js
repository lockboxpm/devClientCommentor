import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/main.js'),
      name: 'DevCommentor',
      formats: ['iife'],
      fileName: () => 'dev-commentor.js',
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'style.css') return 'dev-commentor.css';
          return assetInfo.name;
        },
      },
    },
    cssCodeSplit: false,
  },
});
