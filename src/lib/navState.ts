// react-router의 navigate(to, { state }) 대신 — Next.js 라우팅은 주소에 없는 상태를 들고 다니지 않아서,
// 화면 전환 한 번에 한해 값을 들고 가는 아주 작은 자리예요. useGo(to, { state })로 넣고, 다음 화면이
// takeNavState()로 한 번 꺼내 가요(꺼내면 비워져요 — 새로고침하면 사라져요, react-router state와 같아요).
let pending: unknown = null;

export function setNavState(value: unknown) {
  pending = value;
}

export function takeNavState<T>(): T | null {
  const value = pending as T | null;
  pending = null;
  return value;
}
