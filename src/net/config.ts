/**
 * Firebase 웹 설정값. 비밀번호가 아니라 공개돼도 되는 값이다. 데이터는 보안 규칙(firebase/database.rules.json)이 지킨다.
 * null로 바꾸면 온라인 버튼이 사라진다.
 */
export const FIREBASE: Record<string, string> | null = {
  apiKey: 'AIzaSyBtEQlVoyaDkWrNRkDg-a4fW910i0rtDV4',
  authDomain: 'gangcheol-resonance.firebaseapp.com',
  databaseURL: 'https://gangcheol-resonance-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'gangcheol-resonance',
  appId: '1:499222525299:web:c561b4c0d8d2a6e8d40106',
};

/** 자동 확인용: 내 컴퓨터(localhost)에서 열었을 때만 시험용 데이터베이스를 쓴다. 예) {"port":9100,"ns":"demo"} */
export function testBase(): { port: number; ns: string } | null {
  if (location.hostname !== 'localhost') return null;
  try { return JSON.parse(localStorage.getItem('gangcheol.testbase') ?? 'null') as { port: number; ns: string } | null; } catch { return null; }
}
export const onlineReady = (): boolean => FIREBASE !== null || testBase() !== null;
