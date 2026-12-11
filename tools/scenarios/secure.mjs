// 0.2 2차 비밀번호 공통 창 — 정산 진입(3.2.1)에서 틀린 비밀번호를 넣어 상태를 만들어요(데모 비밀번호 1234)
const WRONG = [{ press: '0' }, { press: '0' }, { press: '0' }, { press: '0', wait: 150 }];
export default [
  { key: '1821-237120', name: '0.2.1 2차 비밀번호 · 잘못 입력', url: '/settlement', steps: [...WRONG, ...WRONG, ...WRONG] },
  { key: '1821-237287', name: '0.2.2 2차 비밀번호 · 사용 제한', url: '/settlement', steps: [...WRONG, ...WRONG, ...WRONG, ...WRONG, ...WRONG] },
];
