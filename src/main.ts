import '@fontsource/black-han-sans/korean-400.css';
import './ui/title.css';
import { startTitleScene } from './render/titleScene';

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;

try {
  startTitleScene(canvas);
} catch (error) {
  // WebGL(브라우저의 3D 기능)을 못 쓰는 기기: 제목은 그대로 두고 안내만 띄운다.
  console.warn('3D 화면을 시작하지 못했습니다.', error);
  canvas.hidden = true;
  document.querySelector<HTMLElement>('#no-webgl')!.hidden = false;
}
