/** 따라 하기 연습의 다섯 걸음. {이름}은 키보드면 키, 터치면 버튼 이름으로 바뀐다. */
export type LessonId = 'move' | 'combo' | 'dash' | 'guard' | 'ult';
export interface Lesson {
  readonly id: LessonId;
  readonly title: string;
  readonly keys: string;
  readonly touch: string;
  /** 진행을 세는 말과 목표 수. */
  readonly goals: readonly (readonly [string, number])[];
  /** 이 걸음에서 빛나는 터치 버튼. */
  readonly buttons: readonly ('melee' | 'dash' | 'guard' | 'ult')[];
}
export const LESSONS: readonly Lesson[] = [
  { id: 'move', title: '움직이기', keys: '{up} {left} {down} {right} 키로 돌아다녀 보세요', touch: '화면 왼쪽을 누른 채 밀어서 돌아다녀 보세요', goals: [['걸음', 10]], buttons: [] },
  { id: 'combo', title: '이어 때리기', keys: '상대에게 붙어서 {melee}를 계속 누르세요', touch: '상대에게 붙어서 {melee} 버튼을 계속 누르세요', goals: [['이어서 맞힘', 4]], buttons: ['melee'] },
  { id: 'dash', title: '대시', keys: '{dash}만 누르면 상대에게 돌진하고, {left}나 {right}와 함께 누르면 옆으로 빠져요', touch: '{dash}만 누르면 상대에게 돌진하고, 왼손을 옆으로 밀면서 누르면 옆으로 빠져요', goals: [['돌진', 1], ['옆으로', 1]], buttons: ['dash'] },
  { id: 'guard', title: '막기', keys: '철산이 때리러 와요. {guard}를 누르고 있으면 막아요', touch: '철산이 때리러 와요. {guard} 버튼을 누르고 있으면 막아요', goals: [['막음', 2]], buttons: ['guard'] },
  { id: 'ult', title: '필살기', keys: '가까이 붙어서 {ult}를 누르세요. 빗나가면 다시 쓰면 돼요', touch: '가까이 붙어서 {ult} 버튼을 누르세요. 빗나가면 다시 쓰면 돼요', goals: [['적중', 1]], buttons: ['ult'] },
];
