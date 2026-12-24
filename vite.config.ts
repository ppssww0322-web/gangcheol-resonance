import { defineConfig } from 'vite';

export default defineConfig({
  // 상대 경로로 빌드해서 GitHub Pages의 하위 주소(/gangcheol-resonance/)에서도 열리게 한다.
  base: './',
  // three.js 자체가 500kB를 넘으므로 경고 기준만 올린다.
  build: { chunkSizeWarningLimit: 900 },
});
