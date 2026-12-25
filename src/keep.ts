let asked = false;
/** 기록을 처음 저장할 때 한 번, 브라우저에 "공간이 모자라도 이 기록은 지우지 말아 달라"고 부탁한다. 들어줄지는 브라우저가 정한다. */
export function keepSaves(): void {
  if (asked) return;
  asked = true;
  try { void navigator.storage?.persist?.().catch(() => undefined); } catch { /* 이 기능이 없는 브라우저 */ }
}
