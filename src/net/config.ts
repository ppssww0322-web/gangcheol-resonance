/**
 * Firebase 웹 설정값. 공개돼도 되는 값이지만, 보안 규칙(firebase/database.rules.json)을 콘솔에 붙여넣은 뒤에만 채운다.
 * null이면 온라인 버튼이 보이지 않는다.
 */
export const FIREBASE: Record<string, string> | null = null;

/** 자동 확인용: 내 컴퓨터(localhost)에서 열었을 때만 시험용 데이터베이스를 쓴다. 예) {"port":9100,"ns":"demo"} */
export function testBase(): { port: number; ns: string } | null {
  if (location.hostname !== 'localhost') return null;
  try { return JSON.parse(localStorage.getItem('gangcheol.testbase') ?? 'null') as { port: number; ns: string } | null; } catch { return null; }
}
export const onlineReady = (): boolean => FIREBASE !== null || testBase() !== null;
