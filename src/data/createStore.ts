// 구역별 작은 상태 저장소 — 새 구역(대시보드·학교·정산·회원·관리자·정책)은 이걸로 자기 데이터를 따로 가져요.
// 쓰는 법: const s = createStore({ schools: SCHOOLS }); s.use() (화면) · s.get() · s.set({ ... })
import { useSyncExternalStore } from 'react';

export function createStore<T extends object>(init: T) {
  let state = init;
  const subs = new Set<() => void>();
  return {
    use(): T { return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => init); },
    get: () => state,
    set(patch: Partial<T>) { state = { ...state, ...patch }; subs.forEach(f => f()); },
  };
}
