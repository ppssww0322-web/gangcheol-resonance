import { BTN, type ButtonName, packInput } from '../sim/input';
import type { Action, Settings } from './settings';
import { quantizeStick } from './stick';

export type Device = 'keyboard' | 'touch' | 'gamepad';

/** 표준 게임패드 배치. */
const PAD: readonly (readonly [number, ButtonName])[] = [
  [2, 'melee'], [0, 'jump'], [1, 'shot'], [3, 'dash'], [5, 'guard'], [7, 'sub'], [6, 'charge'], [4, 'ult'],
  [12, 'awaken'], [14, 'skill1'], [15, 'skill2'], [10, 'assist1'], [11, 'assist2'],
];

const TOUCH_BUTTONS: readonly (readonly [ButtonName, string])[] = [
  ['melee', '근접'], ['jump', '점프'], ['shot', '원거리'], ['dash', '대시'], ['guard', '가드'], ['sub', '회피'], ['charge', '충전'],
  ['skill1', '스킬1'], ['skill2', '스킬2'], ['ult', '필살기'], ['awaken', '각성'], ['assist1', '지원1'], ['assist2', '지원2'],
];

/** 키보드, 게임패드, 터치를 한 프레임의 정수 입력으로 모은다. */
export class Controls {
  device: Device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
  onDevice: (d: Device) => void = () => {};
  private readonly down = new Set<string>();
  /** 한 프레임보다 짧게 누른 버튼도 놓치지 않도록 잠시 기억한다. */
  private latch = 0;
  private touchHeld = 0;
  private stick = { x: 0, y: 0 };
  private stickPointer = -1;
  private origin = { x: 0, y: 0 };
  readonly root = document.createElement('div');
  private readonly pad = document.createElement('div');
  private readonly knob = document.createElement('div');
  readonly buttons = new Map<ButtonName, HTMLElement>();
  active = false;

  constructor(private settings: Settings) {
    addEventListener('keydown', (e) => {
      if (!this.active || e.ctrlKey || e.metaKey || e.altKey) return;
      const action = this.actionOf(e.code);
      if (!action && !e.code.startsWith('Arrow')) return;
      e.preventDefault();
      this.use('keyboard');
      if (!e.repeat && action && action in BTN) this.latch |= BTN[action as ButtonName];
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.release());
    this.buildTouch();
    this.apply(settings);
  }

  private actionOf(code: string): Action | undefined {
    return (Object.keys(this.settings.keys) as Action[]).find((a) => this.settings.keys[a] === code);
  }

  private use(d: Device): void {
    if (this.device === d) return;
    this.device = d;
    if (d !== 'touch') { this.touchHeld = 0; this.endStick(); }
    this.root.classList.toggle('show', d === 'touch');
    this.onDevice(d);
  }

  release(): void {
    this.down.clear();
    this.latch = 0;
    this.touchHeld = 0;
    for (const b of this.buttons.values()) b.classList.remove('on');
    this.endStick();
  }

  private buildTouch(): void {
    this.root.className = 'touch';
    this.root.classList.toggle('show', this.device === 'touch');
    const zone = document.createElement('div');
    zone.className = 'stick-zone';
    this.pad.className = 'stick';
    this.knob.className = 'knob';
    this.pad.append(this.knob);
    zone.append(this.pad);
    zone.addEventListener('pointerdown', (e) => {
      if (this.stickPointer !== -1) return;
      e.preventDefault();
      this.stickPointer = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      this.origin = { x: e.clientX, y: e.clientY };
      this.pad.style.left = `${e.clientX}px`;
      this.pad.style.top = `${e.clientY}px`;
      this.pad.classList.add('on');
      this.moveStick(e);
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.stickPointer) this.moveStick(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      zone.addEventListener(type, (e) => { if (e.pointerId === this.stickPointer) this.endStick(); });
    }
    this.root.append(zone);
    const fan = document.createElement('div');
    fan.className = 'fan';
    for (const [name, label] of TOUCH_BUTTONS) {
      const b = document.createElement('div');
      b.className = `tb tb-${name}`;
      b.textContent = label;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.touchHeld |= BTN[name];
        this.latch |= BTN[name];
        b.classList.add('on');
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
        b.addEventListener(type, () => { this.touchHeld &= ~BTN[name]; b.classList.remove('on'); });
      }
      this.buttons.set(name, b);
      fan.append(b);
    }
    this.root.append(fan);
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.use('touch'); }, true);
    addEventListener('contextmenu', (e) => e.preventDefault());
    for (const type of ['touchmove', 'gesturestart'] as const) document.addEventListener(type, (e) => { if (this.active) e.preventDefault(); }, { passive: false });
  }

  private moveStick(e: PointerEvent): void {
    const radius = (62 * this.settings.touch.stick) / 100;
    let x = (e.clientX - this.origin.x) / radius;
    let y = (e.clientY - this.origin.y) / radius;
    const r = Math.hypot(x, y);
    if (r > 1) { x /= r; y /= r; }
    this.stick = { x, y };
    this.knob.style.transform = `translate(${x * radius * 0.62}px, ${y * radius * 0.62}px)`;
  }

  private endStick(): void {
    this.stickPointer = -1;
    this.stick = { x: 0, y: 0 };
    this.pad.classList.remove('on');
  }

  apply(s: Settings): void {
    this.settings = s;
    const style = this.root.style;
    style.setProperty('--stick', `${(124 * s.touch.stick) / 100}px`);
    style.setProperty('--unit', `${s.touch.size / 100}`);
    style.setProperty('--fade', `${s.touch.opacity / 100}`);
    style.setProperty('--dx', `${s.touch.x}px`);
    style.setProperty('--dy', `${s.touch.y}px`);
  }

  skip(): void { this.latch |= BTN.skip; }

  read(): number {
    let buttons = this.latch | this.touchHeld;
    this.latch = 0;
    const { keys } = this.settings;
    const held = (a: Action, arrow = '') => this.down.has(keys[a]) || (arrow !== '' && this.down.has(arrow));
    for (const name of Object.keys(BTN) as ButtonName[]) if (name !== 'skip' && held(name)) buttons |= BTN[name];
    if (this.down.has('Enter')) buttons |= BTN.skip;
    let x = this.stick.x + Number(held('right', 'ArrowRight')) - Number(held('left', 'ArrowLeft'));
    let y = this.stick.y + Number(held('down', 'ArrowDown')) - Number(held('up', 'ArrowUp'));
    const pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard');
    if (pad) {
      const [px = 0, py = 0] = pad.axes;
      if (Math.hypot(px, py) > 0.22) { x = px; y = py; this.use('gamepad'); }
      for (const [index, name] of PAD) if (pad.buttons[index]?.pressed) { buttons |= BTN[name]; this.use('gamepad'); }
      if (pad.buttons[9]?.pressed) buttons |= BTN.skip;
    }
    const { dir, power } = quantizeStick(x, y);
    return packInput(buttons, dir, power);
  }
}
