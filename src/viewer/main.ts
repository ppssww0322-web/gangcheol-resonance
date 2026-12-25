import '@fontsource/hahmlet/korean-400.css';
import '@fontsource/hahmlet/latin-400.css';
import '@fontsource/hahmlet/korean-800.css';
import './viewer.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Music } from '../audio/music';
import { loadSettings } from '../ui/settings';
import { CHARACTER_IDS, CHARACTERS } from '../data/characters';
import { INTRO } from '../data/battle';
import { MOVES } from '../data/moves';
import { Animator } from '../render/animator';
import { createFighterModel, type FighterModel } from '../render/fighterModel';
import { createBattle } from '../sim/state';

/** 기체를 돌려 보며 동작·색·각성·실루엣을 확인하는 화면. */

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const paper = new THREE.Color(0xc9cfcb);
scene.background = paper;
scene.fog = new THREE.Fog(paper, 9, 22);
scene.add(new THREE.HemisphereLight(0xdfeaf0, 0x6d7674, 1.5));
const sun = new THREE.DirectionalLight(0xfff4e6, 2.5);
sun.position.set(-3, 5.5, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -2.5, near: 0.5, far: 14 });
sun.shadow.normalBias = 0.02;
scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xaeb6b3 }));
floor.receiveShadow = true;
scene.add(floor);
const mark = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.2, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6d7876 }));
mark.position.y = 0.004;
scene.add(mark);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;
orbit.enablePan = false;
orbit.minDistance = 1.2;
orbit.maxDistance = 14;
orbit.maxPolarAngle = 1.62;

// ── 상태 ──
let id = '';
let alternate = false;
let awake = false;
let silhouette = false;
let auto = !query.has('still');
let small = false;
let motion = 'idle';
let model: FighterModel;
let animator: Animator;
let battle = createBattle({ chars: ['gangrim', 'yuhwa'] });
let glow = 0;
let clock = 0;
const ink = new THREE.MeshBasicMaterial({ color: 0x0b0d0f });
const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

interface Motion { readonly name: string; run(t: number): void }
const fighter = () => battle.fighters[0];
/** 자세만 유지하는 동작. */
const hold = (st: string, speed = 0) => (t: number) => {
  Object.assign(fighter(), { st, t, vx: CHARACTERS[id]!.runSpeed * speed });
};
/** 기술을 이어서 보여 주고 잠깐 쉰 뒤 되풀이한다. */
const moves = (list: readonly string[]) => (t: number) => {
  const span = list.reduce((n, m) => n + MOVES[m]!.total, 0) + 34;
  let at = t % span;
  for (const m of list) {
    const total = MOVES[m]!.total;
    if (at < total) return void Object.assign(fighter(), { st: 'attack', move: m, t: at, vx: 0 });
    at -= total;
  }
  Object.assign(fighter(), { st: 'free', t: at, vx: 0 });
};
const motions = (): Record<string, Motion> => {
  const c = CHARACTERS[id]!;
  const p = c.first[0]!;
  return {
    idle: { name: '대기', run: hold('free') },
    walk: { name: '걷기', run: hold('free', 0.4) },
    run: { name: '달리기', run: hold('free', 1) },
    intro: { name: '등장', run: (t) => { hold('free')(t); battle.phase = 'intro'; battle.phaseT = Math.max(0, INTRO - (t % 190)); } },
    combo: { name: '연타', run: moves([`${p}_l1`, `${p}_l2`, `${p}_l3`, `${p}_l4`, `${p}_neutral`]) },
    turn: { name: '회전 공격', run: moves([c.combo[`${p}_l2`]!.side!, `${p}_sweep`]) },
    launch: { name: '띄우기', run: moves([c.launch]) },
    quake: { name: '땅 부수기', run: moves([`${p}_quake`]) },
    skill1: { name: c.skillNames[0], run: moves([c.skills[0]]) },
    skill2: { name: c.skillNames[1], run: moves([c.skills[1]]) },
    ult: { name: '필살기', run: (t) => { battle.cut = { who: 0, t: t % 400 }; } },
    awaken: { name: '각성 발동', run: (t) => hold('awaken')(t % 110) },
    charge: { name: '기력 충전', run: hold('charge') },
    guard: { name: '가드', run: hold('guard') },
    dash: { name: '돌진', run: hold('dash') },
    hurt: { name: '맞기', run: (t) => { hold('stun')(t % 60); fighter().stun = 40; if (t % 60 === 0) animator.hurt = (['face', 'gut', 'jawL', 'flankR'] as const)[(t / 60) % 4]!; } },
    win: { name: '승리', run: (t) => { hold('free')(t); battle.phase = 'over'; battle.phaseT = t; battle.winner = 0; } },
  };
};
let set: Record<string, Motion> = {};
let t = 0;

function reset(): void {
  battle = createBattle({ chars: [id, id] });
  battle.phase = 'fight';
  Object.assign(battle.fighters[0], { x: 0, z: 0, facing: 0 });
  battle.fighters[1].x = 90000;
  t = 0;
}

function paint(): void {
  for (const m of [model.armor, model.outline, model.light, ...model.ribbons.map((r) => r.mesh)]) {
    if (!m) continue;
    if (!saved.has(m)) saved.set(m, m.material);
    m.material = silhouette ? ink : saved.get(m)!;
  }
}

function show(next: FighterModel, label: string): void {
  if (model) {
    scene.remove(model.root, ...model.ribbons.map((r) => r.mesh));
    model.dispose();
  }
  saved.clear();
  model = next;
  animator = new Animator(model, id);
  scene.add(model.root, ...model.ribbons.map((r) => r.mesh));
  model.root.updateMatrixWorld(true);
  for (const r of model.ribbons) r.reset();
  paint();
  document.querySelector('#name')!.textContent = label;
}

function choose(next: string): void {
  id = next;
  show(createFighterModel(id, alternate), CHARACTERS[id]!.name);
  set = motions();
  if (!set[motion]) motion = 'idle';
  reset();
  document.querySelector('#info')!.textContent = `${CHARACTERS[id]!.type}. ${CHARACTERS[id]!.about}. 삼각형 ${model.triangles.toLocaleString('ko')}개`;
  draw();
}

function look(yaw: number, dist = small ? 11 : 5.2): void {
  const a = (yaw * Math.PI) / 180;
  orbit.target.set(0, small ? 1 : 0.98, 0);
  camera.position.set(Math.sin(a) * dist, small ? 2.4 : 1.25, Math.cos(a) * dist);
  orbit.update();
}

// ── 버튼 ──
function button(text: string, pressed: boolean | null, act: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
  b.onclick = act;
  return b;
}
const gap = () => Object.assign(document.createElement('span'), { className: 'gap' });

function draw(): void {
  document.querySelector('#fighters')!.replaceChildren(...CHARACTER_IDS.map((c) => button(CHARACTERS[c]!.name, c === id, () => choose(c))));
  const list = document.querySelector('#motions')!;
  const scroll = [list.scrollLeft, list.scrollTop] as const;
  list.replaceChildren(...Object.entries(set).map(([key, m]) => button(m.name, key === motion, () => { motion = key; reset(); draw(); })));
  [list.scrollLeft, list.scrollTop] = scroll;
  const toggle = (name: string, on: boolean, flip: () => void) => button(name, on, () => { flip(); draw(); });
  const file = document.createElement('label');
  file.className = 'file';
  file.textContent = '3D 파일 넣어 보기';
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.glb,.gltf' });
  input.onchange = () => { if (input.files?.[0]) void openFile(input.files[0]); };
  file.append(input);
  document.querySelector('#options')!.replaceChildren(
    button('정면', null, () => { auto = false; look(0); draw(); }), button('옆', null, () => { auto = false; look(90); draw(); }), button('뒤', null, () => { auto = false; look(180); draw(); }),
    toggle('자동 회전', auto, () => { auto = !auto; }), gap(),
    toggle('2P 색', alternate, () => { alternate = !alternate; choose(id); }),
    toggle('각성', awake, () => { awake = !awake; }),
    toggle('실루엣', silhouette, () => { silhouette = !silhouette; paint(); }),
    toggle('전투 크기', small, () => { small = !small; look((orbit.getAzimuthalAngle() * 180) / Math.PI); }), gap(), file,
  );
}

async function openFile(file: File): Promise<void> {
  const notice = document.querySelector<HTMLElement>('#notice')!;
  const { loadFighterModel } = await import('../render/externalModel');
  const url = URL.createObjectURL(file);
  try {
    show(await loadFighterModel(url), file.name.replace(/\.\w+$/, ''));
    document.querySelector('#info')!.textContent = `넣어 본 3D 파일. 삼각형 ${Math.round(model.triangles).toLocaleString('ko')}개`;
    notice.textContent = '파일을 불러왔어요. 위의 이름을 누르면 원래 기체로 돌아가요';
  } catch (error) {
    notice.textContent = error instanceof Error ? error.message : '파일을 읽지 못했어요';
  }
  URL.revokeObjectURL(url);
  notice.hidden = false;
  setTimeout(() => { notice.hidden = true; }, 5000);
}

function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < innerHeight ? 46 : 30;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

const back = new THREE.Vector3(0, 0, -1);
let pool = 0;
function advance(): void {
  battle.phase = 'fight';
  battle.cut = null;
  set[motion]!.run(t++);
  if (battle.cut) animator.tickCutscene((battle.cut as { t: number }).t, true, id);
  else animator.tick(battle.fighters[0], battle, 0);
}
function frame(dt: number, draws = true): void {
  pool = Math.min(pool + dt, 0.1);
  while (pool >= 1 / 60) { pool -= 1 / 60; advance(); }
  clock += dt;
  glow += ((awake || (motion === 'awaken' && t % 110 > 24) ? 1 : 0) - glow) * Math.min(1, dt * 6);
  model.setAwaken(glow, clock);
  model.root.updateMatrixWorld(true);
  for (const r of model.ribbons) r.update(dt, back);
  orbit.autoRotate = auto;
  orbit.autoRotateSpeed = 1.6;
  orbit.update();
  if (draws) renderer.render(scene, camera);
}

resize();
look(Number(query.get('yaw') ?? 28));
alternate = query.has('alt');
awake = query.has('awake');
silhouette = query.has('ink');
motion = query.get('motion') ?? 'idle';
choose((CHARACTER_IDS as readonly string[]).includes(query.get('c') ?? '') ? query.get('c')! : 'gangrim');
let last = performance.now();
renderer.setAnimationLoop((now) => {
  frame(Math.min(0.05, (now - last) / 1000));
  last = now;
});

/** 자동 검수용 손잡이. */
Object.assign(window, { __viewer: { choose, look, camera, orbit, renderer, scene, step: (n: number) => { for (let i = 1; i <= n; i++) frame(1 / 60, i === n); }, play: (m: string) => { motion = m; reset(); draw(); }, stop: () => renderer.setAnimationLoop(null), get model() { return model; } } });

// ── 배경 음악 ── 이 화면은 따로 열리는 페이지라 처음 누를 때 소리를 켠다.
let audio: AudioContext | null = null;
/** 폰이 다른 창에 다녀오면 소리 장치가 조용히 죽을 수 있어 다음 터치에 새로 만든다(audio/sfx.ts의 awake와 같은 까닭). */
let stale = false;
const music = new Music(() => audio);
music.setVolume(loadSettings().music);
void music.play('select');
for (const on of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(on, () => {
  if (audio && stale) { audio.close().catch(() => {}); audio = null; }
  const renew = stale;
  stale = false;
  audio ??= new AudioContext();
  audio.resume().catch(() => {});
  if (renew) music.renew(); else music.wake();
}, true);
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) { music.mark(); audio.suspend().catch(() => {}); } else { stale = matchMedia('(pointer: coarse)').matches; audio.resume().catch(() => {}); }
});
