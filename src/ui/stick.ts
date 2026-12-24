/** 조이스틱 기울기를 정해진 단계(32방향, 세기 0~2)로 바꾼다. 모든 모드가 같은 정수값을 쓴다. */
export function quantizeStick(x: number, y: number): { dir: number; power: number } {
  const tilt = Math.hypot(x, y);
  if (tilt < 0.22) return { dir: 0, power: 0 };
  // 화면 위쪽(y가 음수)이 0, 시계 방향으로 커진다.
  const dir = Math.round((Math.atan2(x, -y) / (Math.PI * 2)) * 32) & 31;
  return { dir, power: tilt < 0.72 ? 1 : 2 };
}
