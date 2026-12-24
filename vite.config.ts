import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // 상대 경로로 빌드해서 GitHub Pages의 하위 주소(/gangcheol-resonance/)에서도 열리게 한다.
  base: './',
  build: {
    // three.js 자체가 500kB를 넘으므로 경고 기준만 올린다.
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { game: page('index.html'), viewer: page('viewer/index.html') } },
  },
});
