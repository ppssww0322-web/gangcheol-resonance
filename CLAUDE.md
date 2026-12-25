# 강철공명전 — 3D 로봇 대전 격투 웹 게임

**작업 전에 `docs/SPEC.md`(기준 문서)와 `docs/PROGRESS.md`(진행 상황)를 먼저 읽는다.**
전투 수치를 정할 때는 `docs/REFERENCE.md`(참고 영상 분석)도 본다.
SPEC.md는 사용자가 준 원문이므로 고치지 않는다. 바뀐 결정은 PROGRESS.md에 적는다.

## 현재 단계
- 0~7단계 완료, 마지막 8단계(밸런스, 마무리)를 배포했다. 사용자 평가를 기다린다. 보안 규칙(`firebase/database.rules.json`)을 고치면 사용자가 콘솔에 다시 붙여넣어야 한다. 대사를 쓸 때는 `docs/STORY.md`의 말투와 규칙을 지킨다. 새 동작도 1차 피드백(꺾이는 관절, 갈라지는 연타, 덤블링·회전, 땅 깨기)을 지킨다. 타격음 손보기는 8단계.
- 한 단계가 끝나면 테스트 → 커밋 → 푸시 → PROGRESS.md 갱신 → 15줄 이내 보고 → 멈춤. 사용자가 "다음"이라고 해야 이어간다.
- 1단계(재미)와 2단계(디자인)는 사용자 승인 없이 넘어가지 않는다.

## 폴더 구조
| 위치 | 내용 |
|---|---|
| `src/sim/` | 전투 계산. 화면·시간·네트워크를 모른다. `step.ts` 규칙, `state.ts` 상태, `cpu.ts` 상대 |
| `src/render/` | Three.js 3D 그리기. `mech/` 부품 함수(`kit.ts`)·조립기(`builder.ts`)·기체 설계도(기체마다 파일 하나), `fighterModel.ts` 설계도를 뼈대 달린 모델로 합치기, `externalModel.ts` 외부 glTF 불러오기, `posesBase.ts` 공용 자세, `posesKit.ts` 10기 전용 자세, `kitMotions.ts` 10기 동작 표, `poses.ts`(합침)+`animator.ts` 동작, `battleView.ts` 카메라·이펙트, `shots.ts` 날아가는 것의 생김새, `ultKit.ts`·`ultShapes.ts`·`ultShow.ts` 필살기 장면(도구·모양·기체별 연출과 카메라), `ground.ts` 땅 깨기 바위판, `arena.ts` 임시 경기장 |
| `src/arcade.ts` | 아케이드 규칙(상대 뽑기·난이도·보스 보정)과 진행 저장 |
| `src/data/story/` | `pairs.ts` 대화 66조합, `victories.ts` 승리 대사, `solos.ts` 시작 장면·엔딩, `episodes.ts` 스토리 본편 15전, `tales.ts` 기체별 이야기 12×3편(사용자 요청으로 추가). `data/balance.ts`는 기체별 맷집, `index.ts` 읽는 함수 |
| `src/story.ts`, `src/ui/storyScreen.ts` | 스토리 진행 저장과 목록 화면 |
| 대화 장면 | `src/render/talkView.ts` 3D와 카메라, `src/render/talkPoses.ts` 서 있는 버릇과 몸짓, `src/ui/talk.ts` 글과 조작, `src/ui/arcadeScreens.ts` 아케이드 화면 |
| `src/battle.ts` | 한 판 진행(초당 60번 계산 + 화면 그리기 연결). `Driver`를 넘기면 온라인·관전이 전투를 움직인다 |
| `src/net/` | 온라인. `session.ts` 입력 지연+롤백(화면·통신을 모름), `replay.ts` 관전 기록과 재생, `link.ts` WebRTC와 중계, `peer.ts` 주고받는 묶음, `match.ts` 한 판과 끊김 판정, `online.ts` Firebase 방·관전석, `config.ts` 설정값. 온라인 메뉴에 들어갈 때만 내려받는다 |
| `src/onlineMode.ts`, `src/ui/onlineScreens.ts` | 온라인 화면 흐름과 화면. 남이 지은 이름은 textContent로만 넣는다 |
| `firebase/database.rules.json` | 보안 규칙. `scripts/make-rules.py`로 만들고, 고치면 사용자가 콘솔에 다시 붙여넣어야 한다 |
| `src/render/stages/` | 스테이지 10곳. `kit.ts` 짓는 도구(하늘·바닥·안개·날씨·반사), `props.ts` 모양 모음, `sky.ts`·`indoor.ts`·`land.ts` 설계, 이름과 파편 색은 `src/data/stages.ts` |
| `src/audio/` | `music.ts` 스테이지·메뉴 음악 합성(악보는 `src/data/music.ts`). 타격음은 `public/sounds/`의 무료 녹음(CC0)을 겹쳐 내고(`sounds.ts` 후보), 기운·버튼 소리와 타격음 밑의 저음 몸통은 합성(`sfx.ts`). 필살기 색깔은 `ULT_COLORS`, 다른 창에 다녀오면 `awake`→다음 터치에 소리 장치를 새로 만든다 |
| `src/lesson.ts`, `src/data/lessons.ts` | 첫 화면의 따라 하기 연습(안내, 상대 입력, 진행 세기) |
| `src/ui/` | HTML/CSS 화면. `controls.ts` 키보드·터치·게임패드, `hud.ts` 체력 표시, `screens.ts` 메뉴, `settings.ts` 설정 저장 |
| `src/data/` | 캐릭터·스테이지·대사·밸런스 수치. `battle.ts` 공통 규칙, `moves.ts` 강림·유화 기술과 합치기, `kit.ts` 연타 틀, `kits.ts` 나머지 10기 기술·발사체, `assists.ts` 지원(12기 자동 생성), `cpu.ts` 난이도. 한국어 주석 필수 |
| `tests/` | vitest 자동 테스트 |
| `scripts/` | Playwright 화면 확인 |
| `viewer/`, `src/viewer/` | 모델 뷰어(`/viewer/`): 동작·2P 색·각성·실루엣·전투 크기. 확인은 `node scripts/check-viewer.cjs` |
| `docs/screenshots/` | 단계별 확인 캡처 |
| `.github/workflows/deploy.yml` | main 푸시 → 테스트 → 빌드 → GitHub Pages |

## 명령
| 명령 | 하는 일 |
|---|---|
| `npm ci` | 의존성 설치 |
| `npm run dev` | 개발 서버 |
| `npm test` | 자동 테스트 |
| `npm run build` | 타입 검사 + `dist/` 빌드 |
| `npm run check:title` | 빌드된 타이틀 화면 캡처·검사(먼저 build). 주소를 붙이면 배포본을 검사 |
| `npm run check:battle -- pc` | 키보드 전투 확인·캡처(먼저 build) |
| `npm run check:battle -- touch` | 폰 화면에서 터치만으로 한 판 끝까지(약 2~3분) |
| `npm run check:battle -- hash` | 같은 입력 3,600프레임 결과가 node와 브라우저에서 같은지 |
| `node scripts/check-arcade.cjs <주소> gangrim,yuhwa` | 고른 기체로 아케이드 8전과 엔딩까지 진행 확인(먼저 build와 `npx vite preview`) |
| `node scripts/check-story.cjs <주소> main:1-15` | 본편을 대사까지 모두 넘겨 진행 확인(main:1-5처럼 나눠 동시에 돌려도 됨). 기체별 이야기는 `main:…` 대신 `gangrim,yuhwa` |
| `node scripts/check-rules.mjs` | 보안 규칙 허용·거부 확인(먼저 Firebase 데이터베이스 에뮬레이터를 9100번에 띄움) |
| `node scripts/check-online.cjs direct` | 브라우저 3개로 대전·관전 결과 비교(에뮬레이터와 `npx vite preview --port 4188` 필요). `lag` 지연·유실, `relay` 중계, `drop` 도중 이탈, `blip` 잠깐 끊김, `away` 방에서 기다리다 끊김, `lobby` 방 찾기. 앞에 `LIVE=<주소>`를 붙이면 실제 Firebase로 확인 |
| `node scripts/check-hostile.cjs` | 이상한 값을 보내는 상대가 와도 화면이 멈추지 않는지 확인(실제 Firebase, 미리보기 4188 필요). 인터넷으로 받은 값은 꼭 `src/net/check.ts`로 검사한 뒤 쓴다 |
| `node scripts/check-lesson.cjs pc` | 따라 하기 연습을 끝까지(`touch`는 폰). 미리보기 4188 필요 |
| `node scripts/check-return.cjs` | 폰에서 다른 창에 다녀온 뒤 소리가 되살아나는지. 미리보기 4188 필요 |
| `node scripts/shot-roster.cjs` | 12기 실루엣·색 비교 이미지(먼저 build) |

Playwright는 작업 환경에 미리 설치된 것을 쓴다(package.json에 넣지 않음).

## 절대 어기면 안 되는 규칙
1. `src/sim/`은 Three.js, 화면, 시간, 네트워크를 참조하지 않는다. `Math.sin/cos/random`, `Date` 금지. 정수(고정소수점)·각도 표·시드 난수만 쓴다. `tests/simBoundary.test.ts`가 검사하며, 이 검사를 느슨하게 만들지 않는다.
2. 전투는 초당 60회 고정, `step(state, inputP1, inputP2) → state`. 상태는 통째로 저장·복원 가능해야 한다.
3. 애니메이션·이펙트는 전투 결과에 영향을 주지 않는다.
4. 캐릭터·이름·기술명·음악·외형은 모두 오리지널. 기존 로봇 작품의 특징적 외형을 피한다.
5. 유료 서비스·결제 수단 등록 금지. Firebase는 Spark 요금제만, Cloud Functions 금지, 열린 테스트 모드 규칙 배포 금지.
6. 비밀번호·토큰·서비스 계정 키를 올리지 않는다(공개 저장소). 강제 푸시·기록 삭제 금지.
7. 커밋 메시지와 게임 문구는 한국어. 사용자는 비전공자이므로 전문용어는 풀어 쓴다.
8. 실행해 보지 않은 것을 "작동한다"고 쓰지 않는다 → "직접 확인 필요".
9. 기체·화면을 만들면 캡처해 눈으로 보고 SPEC의 자체 검수 항목에 걸리면 고친다.

## 아트 방향
수묵화로 그린 메카: 옅은 종이색 바탕, 3단계 먹 농담, 네온 발광은 화면의 약 10%. 글꼴은 모두 OFL 무료 글꼴: 큰 제목·기체 이름·콤보 숫자는 East Sea Dokdo(붓글씨, `--brush`), 나머지는 Hahmlet(`--display`, 굵기 800과 400). 버튼은 네모 상자를 쓰지 않고 `src/ui/brush.css`의 붓자국을 쓴다(모양 `--shape`, 색 `--stroke`). 붓 그림은 `python3 scripts/make-brush.py`로 다시 만든다.
