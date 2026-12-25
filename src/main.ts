import '@fontsource/hahmlet/korean-400.css';
import '@fontsource/hahmlet/latin-400.css';
import '@fontsource/hahmlet/korean-800.css';
import '@fontsource/hahmlet/latin-800.css';
import './ui/title.css';
import './ui/game.css';
import './ui/brush.css';
import * as THREE from 'three';
import { Music } from './audio/music';
import { Sfx } from './audio/sfx';
import { Battle, type BattleSetup } from './battle';
import { onlineReady } from './net/config';
import type { OnlineMode } from './onlineMode';
import { CHARACTER_IDS, CHARACTERS } from './data/characters';
import { renderPortrait } from './render/battleView';
import { SelectView } from './render/selectView';
import { createTitleScene } from './render/titleScene';
import { ARCADE_LEVELS, type ArcadeRun, BOSS_TOUGH, createRun, FINAL_AT, isBoss, loadCleared, loadRun, RIVAL_AT, saveCleared, saveRun, stageOf } from './arcade';
import { ENDINGS, FINAL_WINS, OPENINGS, pairTalk, parseTalk, RIVAL_WINS, type Tale } from './data/story';
import type { Beat } from './data/story/episodes';
import type { Line } from './data/story';
import type { BattleState } from './sim/state';
import { cardOf, episodeSetup, episodesOf, loadStory, MAIN, winEpisode } from './story';
import { buildSaga, buildStoryEnd, buildStoryHub, buildTale } from './ui/storyScreen';
import { buildArcade, buildFinale, buildLadder } from './ui/arcadeScreens';
import { Talk, type TalkScene } from './ui/talk';
import { LessonCoach } from './lesson';
import { Controls } from './ui/controls';
import { buildHelp, buildLearned, buildPause, buildResult, buildSettings, buildSounds, buildSetup, showOnly as showScreen, showPortrait } from './ui/screens';
import { loadSettings } from './ui/settings';

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const game = document.querySelector<HTMLElement>('#game')!;

try {
  startApp(new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
} catch (error) {
  // WebGL(브라우저의 3D 기능)을 못 쓰는 기기: 제목은 그대로 두고 안내만 띄운다.
  console.warn('3D 화면을 시작하지 못했습니다.', error);
  canvas.hidden = true;
  document.querySelector<HTMLElement>('.menu')!.hidden = true;
  document.querySelector<HTMLElement>('#no-webgl')!.hidden = false;
}

/** 지금 하는 스토리 편. story는 'main'이거나 기체 이름표다. */
interface Playing { story: string; at: number; easy: boolean }

function startApp(renderer: THREE.WebGLRenderer): void {
  const settings = loadSettings();
  const sfx = new Sfx();
  const music = new Music(() => sfx.context);
  const controls = new Controls(settings);
  const title = createTitleScene(renderer);
  const setup: BattleSetup = { mine: 'gangrim', foe: 'yuhwa', assists: ['cheolsan', 'seolrin'], level: 'easy', stage: 'random' };
  let battle: Battle | null = null;
  let talk: Talk | null = null;
  /** 지금 하는 아케이드. 배틀 모드면 null. */
  let run: ArcadeRun | null = null;
  /** 지금 하는 스토리 편. 스토리 모드가 아니면 null. */
  let episode: Playing | null = null;
  const portraits: Record<string, string> = {};
  let painting = false;
  sfx.setVolume(settings.volume);
  music.setVolume(settings.music);
  sfx.picks = settings.strikeSounds;
  sfx.onDip = (level, seconds) => music.dip(level, seconds);
  sfx.onRenew = () => music.renew();
  sfx.load();
  // 아이폰은 손가락을 누를 때가 아니라 뗄 때만 소리를 켤 수 있어서 둘 다 듣는다.
  for (const on of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(on, () => { sfx.unlock(); music.wake(); }, true);
  void music.prepare('title');
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('button:not([data-pick], .mix)')) sfx.ui((e.target as Element).closest('.ink') !== null); });

  const resize = () => {
    const limit = { low: 1, mid: 1.5, high: 2 }[settings.quality];
    const ratio = Math.min(devicePixelRatio, limit);
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    title.resize(innerWidth, innerHeight, ratio);
    battle?.resize(innerWidth, innerHeight);
    talk?.resize(innerWidth, innerHeight);
    select?.resize(innerWidth, innerHeight);
    if (battle && matchMedia('(orientation: portrait) and (pointer: coarse)').matches) pause(true);
  };

  /** 선택 화면에 선 3D 기체. 그 화면을 떠나면 치운다. */
  let select: SelectView | null = null;
  const showOnly = (id: string | null) => {
    if (id !== 'setup' && id !== 'arcade' && id !== 'room') { select?.dispose(); select = null; }
    // 메뉴에도 곡이 흐른다. 설정·조작법·일시정지·결과 화면은 흐르던 곡을 그대로 둔다.
    const song = id === 'setup' || id === 'arcade' || id === 'ladder' || id === 'online' || id === 'room' ? 'select' : id === 'title' || id === 'story' || id === 'finale' ? 'title' : null;
    if (song) { music.duck(1); void music.play(song); }
    showScreen(id);
  };
  const stand = (ids: readonly string[]) => select?.set(ids);
  const openSelect = (id: 'setup' | 'arcade' | 'room') => {
    select?.dispose();
    const root = document.querySelector<HTMLElement>(`#${id}`)!;
    const panel = (q: string) => root.querySelector(q)?.getBoundingClientRect() ?? null;
    select = new SelectView(renderer, settings, () => [panel('.hero.mine'), panel('.hero.foe')]);
    select.resize(innerWidth, innerHeight);
  };
  const goTitle = () => showOnly('title');
  // 아이폰은 웹페이지가 스스로 전체 화면을 켤 수 없어서 홈 화면에 추가하는 방법을 알려 준다.
  const install = document.querySelector<HTMLElement>('.install')!;
  install.hidden = !/iPhone|iPod/.test(navigator.userAgent) || /CriOS|FxiOS/.test(navigator.userAgent) || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true;
  install.querySelector('button')!.onclick = () => { install.hidden = true; };
  const goSetup = () => {
    run = episode = null;
    openSelect('setup');
    buildSetup(setup, portraits, stand, () => fade(fight), goTitle);
    showOnly('setup');
    if (!painting) paintPortraits();
  };
  const goArcade = () => {
    run = episode = null;
    openSelect('arcade');
    buildArcade(setup, loadRun(), loadCleared(), portraits, {
      stand,
      start: () => { run = createRun(setup.mine, setup.assists); saveRun(run); playTale(OPENINGS[run.mine]!, ladder); },
      resume: () => { run = loadRun(); ladder(); },
      back: goTitle,
    });
    showOnly('arcade');
    if (!painting) paintPortraits();
  };
  /** 화면을 잠깐 어둡게 하고 장면을 바꾼다. 짓는 동안 멈칫하는 것도 가려진다. */
  const veil = document.querySelector<HTMLElement>('#fade')!;
  let changing = false;
  const fade = (change: () => void) => {
    // 이미 어두운 동안 이어지는 장면은 바로 바꾼다. 그 밖의 연타는 무시한다.
    if (changing) return change();
    if (veil.classList.contains('on')) return;
    veil.classList.add('on');
    setTimeout(() => {
      changing = true;
      try { change(); } finally { changing = false; }
      requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('on')));
    }, 230);
  };
  const playTalk = (scene: TalkScene, next: (skipped: boolean) => void) => fade(() => {
    endBattle();
    fullscreen();
    talk = new Talk(renderer, scene, settings, (skipped) => fade(() => { endTalk(); next(skipped); }));
    talk.resize(innerWidth, innerHeight);
    music.duck(0.55);
    void music.play(scene.stage);
    game.append(talk.root);
    (document.activeElement as HTMLElement | null)?.blur();
    showOnly(null);
  });
  const playTale = (t: Tale, next: () => void) => playTalk({ stage: t.stage, cast: t.cast, lines: parseTalk(t.text) }, next);
  const endTalk = () => { talk?.dispose(); talk = null; };

  // ── 아케이드 진행: 상대 소개 → 대화 → 전투 → (이긴 뒤 대화) → 다음 상대 ──
  const ladder = () => {
    const now = run!;
    buildLadder(now, portraits, () => playTalk({ stage: stageOf(now), cast: [now.mine, now.foes[now.at]!], lines: pairTalk(now.mine, now.foes[now.at]!) }, fight), goTitle);
    showOnly('ladder');
    if (!painting) paintPortraits();
  };
  const arcadeSetup = (now: ArcadeRun): BattleSetup => ({ mine: now.mine, foe: now.foes[now.at]!, assists: now.assists, level: ARCADE_LEVELS[now.at]!, stage: stageOf(now), ...(isBoss(now) ? { bossTough: BOSS_TOUGH } : {}) });
  const arcadeEnd = (now: ArcadeRun, state: BattleState): [string, () => void][] => {
    now.seconds += state.frame / 60;
    const leave = () => { endBattle(); goTitle(); };
    if (state.winner !== 0) {
      if (state.winner === 1) now.retries++;
      saveRun(now);
      return [[state.winner === 2 ? '재대결' : '이어하기', () => fade(fight)], ['타이틀로', leave]];
    }
    const at = now.at++;
    const foe = now.foes[at]!;
    const won = at === FINAL_AT ? FINAL_WINS[now.mine] : at === RIVAL_AT ? RIVAL_WINS[now.mine] : undefined;
    const stage = battle!.stage;
    const onward = at === FINAL_AT ? () => playTale(ENDINGS[now.mine]!, finale) : () => fade(() => { endBattle(); ladder(); });
    if (at === FINAL_AT) saveCleared(now.mine); else saveRun(now);
    return [['다음', won ? () => playTalk({ stage, cast: [now.mine, foe], lines: parseTalk(won), fallen: foe }, at === FINAL_AT ? onward : ladder) : onward], ['타이틀로', leave]];
  };

  // ── 스토리 진행: 목록 → 싸우기 전 이야기 → 전투 → 싸운 뒤 이야기 → 목록 ──
  const goStory = () => {
    run = episode = null;
    buildStoryHub(loadStory(), portraits, openStory, goTitle);
    showOnly('story');
    if (!painting) paintPortraits();
  };
  const openStory = (story: string) => {
    run = episode = null;
    const done = loadStory()[story]!;
    const play = (at: number) => playEpisode(story, at);
    if (story === MAIN) buildSaga(done, portraits, play, goStory); else buildTale(story, done, portraits, play, goStory);
    showOnly('story');
    if (!painting) paintPortraits();
  };
  /** 여러 토막을 이어서 보여 준다. 건너뛰면 남은 토막도 함께 건너뛴다. */
  const playBeats = (beats: readonly Beat[], next: () => void, card?: TalkScene['card'], past: readonly Line[] = []) => {
    const [beat, ...rest] = beats;
    if (!beat) return next();
    const lines = parseTalk(beat.text);
    playTalk({ stage: beat.stage, cast: beat.cast, lines, past, ...(beat.fallen ? { fallen: beat.fallen } : {}), ...(card ? { card } : {}) }, (skipped) => (skipped ? next() : playBeats(rest, next, undefined, [...past, ...lines])));
  };
  const playEpisode = (story: string, at: number) => {
    episode = { story, at, easy: false };
    playBeats(episodesOf(story)[at]!.before, fight, cardOf(story, at, (id) => CHARACTERS[id]!.name));
  };
  const storyEnd = (now: Playing, state: BattleState): [string, () => void][] => {
    const all = episodesOf(now.story);
    const toList = () => openStory(now.story);
    const list: [string, () => void] = ['이야기 목록', () => { endBattle(); toList(); }];
    if (state.winner !== 0) {
      const again = (easy: boolean) => () => { now.easy = easy; fade(fight); };
      return [[state.winner === 2 ? '재대결' : '다시 도전', again(now.easy)], ...(now.easy || all[now.at]!.level === 'easy' ? [] : [['쉬움으로 도전', again(true)] as [string, () => void]]), list];
    }
    // 이긴 뒤의 이야기를 보다가 나가도 이긴 것은 남는다.
    const last = now.at === all.length - 1;
    winEpisode(now.story, now.at);
    return [['다음', () => playBeats(all[now.at]!.after, last ? () => storyFinale(now.story) : toList)], list];
  };
  const storyFinale = (story: string) => {
    buildStoryEnd(story, goStory, goTitle);
    showOnly('finale');
  };
  const finale = () => {
    buildFinale(run!, goArcade, goTitle);
    showOnly('finale');
  };
  const fullscreen = () => {
    // 폰에서는 전체 화면으로 넓게 쓴다. 지원하지 않는 기기(아이폰 등)는 그대로 진행한다.
    if (controls.device !== 'touch' || document.fullscreenElement) return;
    document.documentElement.requestFullscreen?.().then(() => (screen.orientation as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {});
  };
  /** 12기의 초상화를 한 화면에 하나씩 그린다. 한꺼번에 그리면 폰에서 잠깐 멈춘다. */
  const paintPortraits = () => {
    const id = CHARACTER_IDS.find((c) => !portraits[c]);
    painting = id !== undefined && !battle && !talk;
    if (!painting || !id) return;
    showPortrait(id, portraits[id] = renderPortrait(renderer, id, false));
    requestAnimationFrame(paintPortraits);
  };
  const openSettings = (back: () => void) => {
    buildSettings(settings, () => {
      controls.apply(settings);
      sfx.setVolume(settings.volume);
      music.setVolume(settings.music);
      battle?.setOptions(settings);
      resize();
    }, back, () => openSounds(() => openSettings(back)));
    showOnly('settings');
  };
  const openSounds = (back: () => void) => {
    buildSounds(settings, sfx, back);
    showOnly('sounds');
  };
  const openHelp = (back: () => void) => {
    buildHelp(settings, back);
    showOnly('help');
  };

  function endBattle(): void {
    battle?.dispose();
    battle = null;
    controls.active = false;
    controls.root.remove();
    document.body.classList.remove('fighting');
  }

  function fight(): void {
    endBattle();
    fullscreen();
    const now = run;
    const tale = episode;
    const seed = (Date.now() & 0x7fffffff) | 1;
    mount(new Battle(renderer, now ? arcadeSetup(now) : tale ? episodeSetup(tale.story, tale.at, tale.easy) : setup, settings, controls, sfx, seed, (state) => {
      controls.release();
      controls.active = false;
      document.body.classList.remove('fighting');
      music.duck(0.5);
      buildResult(state, now ? arcadeEnd(now, state) : tale ? storyEnd(tale, state) : [['다시 붙기', () => fade(fight)], ['기체 바꾸기', () => { endBattle(); goSetup(); }]]);
      showOnly('result');
    }, pause));
  }

  /** 따라 하기 연습: 강림으로 철산을 상대하며 다섯 가지를 배운다. */
  function learn(): void {
    endBattle();
    fullscreen();
    run = episode = null;
    const leave = () => fade(() => { endBattle(); goTitle(); });
    const coach = new LessonCoach(controls, settings, sfx, () => {
      controls.release();
      controls.active = false;
      document.body.classList.remove('fighting');
      music.duck(0.5);
      buildLearned(() => fade(() => { endBattle(); setup.level = 'easy'; goSetup(); }), () => fade(learn), leave);
      showOnly('finale');
    }, leave);
    mount(new Battle(renderer, { mine: 'gangrim', foe: 'cheolsan', assists: ['yuhwa', 'seolrin'], level: 'training', stage: 'temple' }, settings, controls, sfx, 1, () => {}, pause, null, coach));
    // 조이스틱 영역보다 위에 있어야 폰에서 "그만하기"가 눌린다.
    controls.root.after(coach.root);
  }

  /** 만든 전투를 화면에 올린다. */
  function mount(next: Battle): void {
    battle = next;
    music.duck(1);
    void music.play(battle.stage);
    battle.resize(innerWidth, innerHeight);
    game.append(battle.hud.root, controls.root);
    controls.release();
    controls.root.hidden = false;
    controls.active = true;
    document.body.classList.add('fighting');
    (document.activeElement as HTMLElement | null)?.blur();
    showOnly(null);
  }

  // ── 온라인: 이 메뉴에 들어갈 때만 필요한 프로그램을 내려받는다 ──
  let online: OnlineMode | null = null;
  const goOnline = async () => {
    run = episode = null;
    try {
      online ??= (await import('./onlineMode')).createOnlineMode({
        mine: () => ({ c: setup.mine, a: setup.assists[0], b: setup.assists[1] }),
        keep: (p) => { setup.mine = p.c; setup.assists = [p.a, p.b]; },
        portraits, show: showOnly, fade, stand, endBattle, goTitle,
        openRoom: () => openSelect('room'),
        paint: () => { if (!painting) paintPortraits(); },
        fight: (driver, watching, onEnd) => {
          endBattle();
          fullscreen();
          mount(new Battle(renderer, setup, settings, controls, sfx, 1, () => {
            controls.release();
            controls.active = false;
            document.body.classList.remove('fighting');
            music.duck(0.5);
            onEnd();
          }, pause, driver));
          controls.active = !watching;
          controls.root.hidden = watching;
          return battle!;
        },
        hold: () => { controls.release(); controls.active = false; document.body.classList.remove('fighting'); },
        resume: () => { controls.active = !controls.root.hidden; document.body.classList.add('fighting'); (document.activeElement as HTMLElement | null)?.blur(); showOnly(null); },
      });
      online.open();
    } catch (error) {
      console.warn(error);
      tell('온라인을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.');
    }
  };

  /** auto는 사람이 누른 것이 아니라 화면이 가려져서 멈추는 경우. 온라인 전투는 멈출 수 없다. */
  function pause(auto = false): void {
    if (battle?.driver) { if (!auto) online?.menu(); return; }
    if (!battle || battle.paused || !controls.active) return;
    battle.paused = true;
    music.duck(0.35);
    controls.release();
    controls.active = false;
    document.body.classList.remove('fighting');
    sfx.charge(false);
    const menu = () => showOnly('pause');
    buildPause({
      resume: () => {
        battle!.paused = false;
        music.duck(1);
        controls.active = true;
        document.body.classList.add('fighting');
        (document.activeElement as HTMLElement | null)?.blur();
        showOnly(null);
      },
      settings: () => openSettings(menu),
      help: () => openHelp(menu),
      quit: () => { endBattle(); goTitle(); },
    });
    menu();
  }

  addEventListener('keydown', (e) => { if (e.code === 'Escape' && battle && !battle.paused && document.querySelector<HTMLElement>('#result')!.hidden) pause(); });
  document.addEventListener('visibilitychange', () => {
    // 다른 탭으로 가면 전투도 음악도 멈춘다.
    if (document.hidden) { pause(true); music.mark(); sfx.sleep(); } else sfx.awake();
  });
  addEventListener('resize', resize);
  document.querySelector<HTMLElement>('[data-go=setup]')!.onclick = goSetup;
  document.querySelector<HTMLElement>('[data-go=arcade]')!.onclick = goArcade;
  document.querySelector<HTMLElement>('[data-go=story]')!.onclick = goStory;
  const onlineButton = document.querySelector<HTMLElement>('[data-go=online]')!;
  onlineButton.hidden = !onlineReady();
  onlineButton.onclick = () => { void goOnline(); };
  document.querySelector<HTMLElement>('[data-go=learn]')!.onclick = () => fade(learn);
  document.querySelector<HTMLElement>('[data-go=help]')!.onclick = () => openHelp(goTitle);
  document.querySelector<HTMLElement>('[data-go=settings]')!.onclick = () => openSettings(goTitle);
  const gate = document.querySelector<HTMLElement>('#gate')!;
  const enter = () => { gate.hidden = true; removeEventListener('keydown', enter); };
  gate.onclick = enter;
  addEventListener('keydown', enter);
  void music.play('title');
  resize();

  let last = performance.now();
  let lost = false;
  const trouble = document.querySelector<HTMLElement>('#trouble')!;
  const tell = (text: string) => { trouble.querySelector('p')!.textContent = text; trouble.hidden = !text; };
  trouble.querySelector('button')!.onclick = () => location.reload();
  // 폰이 다른 앱에 다녀오면 3D 화면이 끊길 수 있다. 전투를 멈추고, 돌아오면 이어 간다.
  canvas.addEventListener('webglcontextlost', () => { lost = true; pause(true); tell('화면을 되살리고 있습니다. 오래 걸리면 새로고침해 주세요.'); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; select?.refresh(); tell(''); });
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (lost) return;
    try {
      if (battle) battle.frame(dt);
      else if (talk) talk.frame(dt);
      else if (select) select.render(dt);
      else title.render(now);
    } catch (error) {
      // 멈춘 화면만 남지 않게 안내를 띄운다. 아케이드와 스토리 진행은 저장되어 있다.
      renderer.setAnimationLoop(null);
      tell('게임에 문제가 생겨 멈췄습니다. 새로고침하면 마지막 진행부터 이어집니다.');
      throw error;
    }
    // 화면 확인 스크립트가 "첫 화면이 그려졌는지" 알 수 있게 표시한다.
    canvas.dataset['ready'] = 'true';
  });
  // 개발·자동 확인용: 전투 상태를 읽기만 한다.
  Object.defineProperty(window, '__battle', { get: () => battle?.state ?? null });
  Object.defineProperty(window, '__arcade', { get: () => run });
  Object.defineProperty(window, '__story', { get: () => episode });
  Object.defineProperty(window, '__talk', { get: () => talk && { index: talk.index } });
  Object.defineProperty(window, '__music', { get: () => music.playing });
  Object.defineProperty(window, '__online', { get: () => online });
  Object.defineProperty(window, '__stage', { get: () => battle?.stage ?? null });
  Object.defineProperty(window, '__render', { get: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }) });
}
