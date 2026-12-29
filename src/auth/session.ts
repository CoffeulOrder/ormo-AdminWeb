// 로그인 세션 — 지금 로그인한 관리자 id · 역할(+ 서버가 주면 권한 목록).
// 탭을 새로고침해도 남게 sessionStorage('ormo-admin-session')에 둬요(탭을 닫으면 사라져요).
// 서버가 붙으면 signIn()에 로그인 응답(관리자 id · 역할 · 권한 목록)을 넣고, 토큰은 httpOnly 쿠키로 받아요(여기엔 두지 않아요).
import { useMemo } from 'react';
import { createStore } from '../data/createStore';
import { adminStore, useAdmins, type Admin, type AdminRole } from '../data/admins';
import type { Permission } from './permissions';

export interface Session {
  /** 로그인 아이디(= 관리자 id) */
  id: string;
  role: AdminRole;
  /** 서버가 로그인 응답으로 준 권한 목록. 없으면 역할 표(ROLE_PERMISSIONS)를 써요 */
  permissions?: Permission[];
}

/** 비교·흐름 도구(tools/visual.mjs · flows.mjs)도 이 키로 세션을 미리 넣어요(기본 = 최고 관리자) */
export const SESSION_KEY = 'ormo-admin-session';

function read(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Session>;
    if (typeof v.id === 'string' && (v.role === 'owner' || v.role === 'ops')) return { id: v.id, role: v.role, ...(Array.isArray(v.permissions) ? { permissions: v.permissions } : {}) };
  } catch { /* 깨진 값이면 로그인 전으로 봐요 */ }
  return null;
}

export const sessionStore = createStore<{ session: Session | null }>({ session: read() });

export function signIn(s: Session) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch { /* 저장을 못 해도 이 탭에선 로그인돼요 */ }
  sessionStore.set({ session: s });
}

export function signOut() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* 없으면 그만 */ }
  sessionStore.set({ session: null });
}

export const getSession = () => sessionStore.get().session;
export const useSession = () => sessionStore.use().session;

/** 로그인한 관리자 계정(이름 바꾸기 등이 바로 보이게 관리자 목록에서 찾아요). 없거나 세션이 없으면 null */
export function useCurrentAdmin(): Admin | null {
  const session = useSession();
  const admins = useAdmins();
  return useMemo(() => (session ? admins.find(a => a.id === session.id) ?? null : null), [session, admins]);
}
export function getCurrentAdmin(): Admin | null {
  const s = getSession();
  return s ? adminStore.get().admins.find(a => a.id === s.id) ?? null : null;
}
