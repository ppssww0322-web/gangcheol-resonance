/**
 * 정수 전용 수학. 브라우저마다 끝자리가 다를 수 있는 삼각함수 대신 미리 만든 표를 쓴다.
 * 각도 1024 = 한 바퀴. 0은 +x, 256은 +z 방향.
 */
export const TURN = 1024;
export const ONE = 16384;

/** 0~90도 사인값 × 16384. */
const QUARTER: readonly number[] = [
  0, 101, 201, 302, 402, 503, 603, 704, 804, 904, 1005, 1105, 1205, 1306, 1406, 1506,
  1606, 1706, 1806, 1906, 2006, 2105, 2205, 2305, 2404, 2503, 2603, 2702, 2801, 2900, 2999, 3098,
  3196, 3295, 3393, 3492, 3590, 3688, 3786, 3883, 3981, 4078, 4176, 4273, 4370, 4467, 4563, 4660,
  4756, 4852, 4948, 5044, 5139, 5235, 5330, 5425, 5520, 5614, 5708, 5803, 5897, 5990, 6084, 6177,
  6270, 6363, 6455, 6547, 6639, 6731, 6823, 6914, 7005, 7096, 7186, 7276, 7366, 7456, 7545, 7635,
  7723, 7812, 7900, 7988, 8076, 8163, 8250, 8337, 8423, 8509, 8595, 8680, 8765, 8850, 8935, 9019,
  9102, 9186, 9269, 9352, 9434, 9516, 9598, 9679, 9760, 9841, 9921, 10001, 10080, 10159, 10238, 10316,
  10394, 10471, 10549, 10625, 10702, 10778, 10853, 10928, 11003, 11077, 11151, 11224, 11297, 11370, 11442, 11514,
  11585, 11656, 11727, 11797, 11866, 11935, 12004, 12072, 12140, 12207, 12274, 12340, 12406, 12472, 12537, 12601,
  12665, 12729, 12792, 12854, 12916, 12978, 13039, 13100, 13160, 13219, 13279, 13337, 13395, 13453, 13510, 13567,
  13623, 13678, 13733, 13788, 13842, 13896, 13949, 14001, 14053, 14104, 14155, 14206, 14256, 14305, 14354, 14402,
  14449, 14497, 14543, 14589, 14635, 14680, 14724, 14768, 14811, 14854, 14896, 14937, 14978, 15019, 15059, 15098,
  15137, 15175, 15213, 15250, 15286, 15322, 15357, 15392, 15426, 15460, 15493, 15525, 15557, 15588, 15619, 15649,
  15679, 15707, 15736, 15763, 15791, 15817, 15843, 15868, 15893, 15917, 15941, 15964, 15986, 16008, 16029, 16049,
  16069, 16088, 16107, 16125, 16143, 16160, 16176, 16192, 16207, 16221, 16235, 16248, 16261, 16273, 16284, 16295,
  16305, 16315, 16324, 16332, 16340, 16347, 16353, 16359, 16364, 16369, 16373, 16376, 16379, 16381, 16383, 16384,
  16384,
];

/** 0 쪽으로 버리는 정수 나눗셈. */
export const div = (a: number, b: number): number => Math.trunc(a / b) + 0;

export function sin(angle: number): number {
  const a = angle & 1023;
  if (a <= 256) return QUARTER[a]!;
  if (a <= 512) return QUARTER[512 - a]!;
  if (a <= 768) return 0 - QUARTER[a - 512]!;
  return 0 - QUARTER[1024 - a]!;
}
export const cos = (angle: number): number => sin(angle + 256);

/** 벡터 (x, z)가 가리키는 각도. 표를 이분 탐색한다. */
export function angleOf(x: number, z: number): number {
  if (x === 0 && z === 0) return 0;
  const ax = Math.abs(x);
  const az = Math.abs(z);
  let lo = 0;
  let hi = 256;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (QUARTER[mid]! * ax <= QUARTER[256 - mid]! * az) lo = mid;
    else hi = mid;
  }
  const base = ax === 0 ? 256 : lo;
  if (x >= 0) return z >= 0 ? base : (TURN - base) & 1023;
  return z >= 0 ? 512 - base : 512 + base;
}

/** from에서 to로 도는 가장 짧은 차이(-512~511). */
export const turnDiff = (from: number, to: number): number => ((to - from + 512) & 1023) - 512;

export function turnToward(from: number, to: number, limit: number): number {
  const d = turnDiff(from, to);
  return (from + Math.max(0 - limit, Math.min(limit, d))) & 1023;
}

/** 정수 제곱근(내림). */
export function isqrt(n: number): number {
  if (n < 2) return n;
  let x = n;
  let y = Math.floor((x + 1) / 2);
  while (y < x) {
    x = y;
    y = Math.floor((x + Math.floor(n / x)) / 2);
  }
  return x;
}
export const length = (x: number, z: number): number => isqrt(x * x + z * z);
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** 시드 기반 난수(xorshift32). 같은 시드면 항상 같은 순서가 나온다. */
export function nextRandom(seed: number): number {
  let x = seed | 0 || 0x9e3779b9 | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x | 0;
}
