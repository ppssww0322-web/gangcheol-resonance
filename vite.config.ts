import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** 전투 결과에 영향을 주는 파일들의 요약값. */
const version = () => {
  const h = createHash('sha256');
  for (const dir of ['src/sim', 'src/data', 'src/net']) for (const f of readdirSync(page(dir)).filter((n) => n.endsWith('.ts') && n !== 'config.ts' && n !== 'music.ts').sort()) h.update(f).update(readFileSync(page(`${dir}/${f}`)));
  return h.digest('hex').slice(0, 10);
};

export default defineConfig({
  define: { __GAME_VERSION__: JSON.stringify(version()) },
  // 상대 경로로 빌드해서 GitHub Pages의 하위 주소(/gangcheol-resonance/)에서도 열리게 한다.
  base: './',
  build: {
    // three.js 자체가 500kB를 넘으므로 경고 기준만 올린다.
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { game: page('index.html'), viewer: page('viewer/index.html') } },
  },
});
