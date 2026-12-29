// 베타 전 가짜 인증 — 서버가 없어서 화면 동작만 흉내 내요. 진짜 계정·비밀번호가 아니에요.
// 데모 규칙(시험용 계정 목록은 docs/AUTH.md)
//  · 관리자 목록(src/data/admins.ts)의 계정 아이디 + 프로젝트 데모 비밀번호(DEMO_PASSWORD)면 통과해요.
//    역할은 계정에 적힌 대로예요(gaeul.admin = 최고 관리자 · minjae.ops 등 = 운영 담당).
//  · 비활성 계정은 비밀번호가 맞아도 들어가지 못해요('inactive').
//  · 5번 틀리면 30초 동안 잠겨요(0.1.3, 사장님 웹과 같은 규칙). 시간이 지나면 다시 입력할 수 있어요.
//  · 2차 비밀번호는 공통 창(src/layout/SecondPinDialog)에 있어요.
// 실제 서버가 붙으면 checkAdmin만 POST /auth/login 호출로 바꾸고, 응답의 관리자 id · 역할 · 권한 목록을 signIn()에 넣어요.
import { adminStore, type Admin } from '../../data/admins';

/** 프로젝트 안 데모 비밀번호(모든 시험용 계정 공통) */
const DEMO_PASSWORD = 'ormo-demo';

export const MAX_FAILS = 5;
export const LOCK_SECONDS = 30;

/** 틀린 횟수·잠금은 화면을 옮겨 다녀도 남게 모듈에 둬요(새로고침하면 처음부터) */
function makeGuard() {
  let fails = 0;
  let lockedUntil: number | null = null;
  return {
    get lockedUntil() { return lockedUntil && lockedUntil > Date.now() ? lockedUntil : null; },
    /** 맞으면 'ok', 틀리면 'mismatch', 이번에 5번째로 틀리면 'locked' */
    record(ok: boolean): 'ok' | 'mismatch' | 'locked' {
      if (ok) { fails = 0; return 'ok'; }
      fails += 1;
      if (fails >= MAX_FAILS) { fails = 0; lockedUntil = Date.now() + LOCK_SECONDS * 1000; return 'locked'; }
      return 'mismatch';
    },
    unlock() { lockedUntil = null; },
  };
}

export const loginGuard = makeGuard();

export type LoginResult = { result: 'ok'; admin: Admin } | { result: 'mismatch' | 'locked' | 'inactive' };

export function checkAdmin(id: string, password: string): LoginResult {
  const admin = adminStore.get().admins.find(a => a.id === id.trim());
  const match = !!admin && password === DEMO_PASSWORD;
  // 아이디 · 비밀번호가 맞을 때만 비활성 여부를 알려 줘요(틀린 횟수에는 넣지 않아요)
  if (match && admin.status !== 'active') return { result: 'inactive' };
  const r = loginGuard.record(match);
  return r === 'ok' && admin ? { result: 'ok', admin } : { result: r === 'ok' ? 'mismatch' : r };
}
