// 4.2 관리자 · 권한 — 최고 관리자 1명 + 운영 담당 최대 5명(명세 4.2.1).
// 12/03 결정: 5명은 '사용 중' 계정만 세요. 비활성 계정을 [다시 사용하기]로 되돌릴 때도 같은 제한을 걸어요.
// 지금 로그인한 사람은 src/auth(useSession · useCurrentAdmin)에서 와요. 무엇을 할 수 있는지는 src/auth/permissions.ts.
// 날짜는 DATA_BASE(2026-12-01 14:20) 기준 ISO를 at()으로 감싸 적고, 글('오늘 09:12' · '2026.11.03')은 아래 라벨 함수로 만들어요.
import { createStore } from './createStore';
import { at, md, nowIso, rel, ymdDot } from './clock';
import type { BadgeTone } from '../ds/Badge';

export type AdminRole = 'owner' | 'ops';
export type AdminStatus = 'active' | 'inactive';
/** 비밀번호 줄에 붙는 말 — 본인이 바꿈 · 계정을 만들며 임시 발급 · 최고 관리자가 초기화 */
export type PasswordEvent = 'changed' | 'issued' | 'reset';

export interface Admin {
  /** 로그인 아이디가 곧 id(주소 /admins/jiwoo.ops) */
  id: string;
  name: string;
  role: AdminRole;
  status: AdminStatus;
  /** 최근 로그인 시각(ISO). 아직 없으면 null → '로그인 전' */
  lastLoginAt: string | null;
  /** 추가한 때(ISO) → '2026.11.03' */
  addedAt: string;
  /** 비밀번호를 마지막으로 바꾼 때(ISO)와 방법 → '11월 3일 변경' */
  passwordAt: string;
  passwordEvent: PasswordEvent;
  /** 2차 비밀번호 5번 틀려 잠김(0.2.2) */
  pinLocked: boolean;
  /** 잠긴 시각(ISO) → '오늘 10:14' */
  pinLockedAt?: string;
  pinFails: number;
}

/** 운영 담당 최대 인원(명세 4.2.1) — 사용 중(active) 계정만 세요(12/03 결정) */
export const OPS_MAX = 5;
/** 첫 최고 관리자(데모). 로그인한 나는 이 값이 아니라 src/auth의 세션이에요 */
export const OWNER_ID = 'gaeul.admin';
/** @deprecated 로그인한 나는 src/auth의 useSession() · useCurrentAdmin()을 써요. 정산 화면이 옮기면 지워요 */
export const ME = OWNER_ID;

export const ROLE_LABEL: Record<AdminRole, string> = { owner: '최고 관리자', ops: '운영 담당' };
export const ADMIN_STATUS: Record<AdminStatus, { label: string; tone: BadgeTone }> = {
  active: { label: '사용 중', tone: 'positive' },
  inactive: { label: '비활성', tone: 'neutral' },
};
const PASSWORD_EVENT: Record<PasswordEvent, string> = { changed: '변경', issued: '임시 발급', reset: '초기화' };

/** '오늘 09:12' · '어제 18:40' · '11월 28일 10:02' · '로그인 전' */
export const lastLoginLabel = (a: Admin) => (a.lastLoginAt ? rel(a.lastLoginAt) : '로그인 전');
/** '2026.11.03' */
export const addedLabel = (a: Admin) => ymdDot(a.addedAt);
/** '11월 3일 변경' · '12월 1일 임시 발급' · '12월 1일 초기화' */
export const passwordLabel = (a: Admin) => `${md(a.passwordAt)} ${PASSWORD_EVENT[a.passwordEvent]}`;
/** '오늘 10:14' */
export const pinLockedLabel = (a: Admin) => (a.pinLockedAt ? rel(a.pinLockedAt) : undefined);

const ADMINS: Admin[] = [
  { id: OWNER_ID, name: '가을', role: 'owner', status: 'active', lastLoginAt: at('2026-12-01T09:12'), addedAt: at('2026-10-15T10:00'), passwordAt: at('2026-10-15T10:00'), passwordEvent: 'changed', pinLocked: false, pinFails: 0 },
  { id: 'jiwoo.ops', name: '한지우', role: 'ops', status: 'active', lastLoginAt: at('2026-11-30T18:40'), addedAt: at('2026-11-03T10:00'), passwordAt: at('2026-11-03T10:00'), passwordEvent: 'changed', pinLocked: true, pinLockedAt: at('2026-12-01T10:14'), pinFails: 5 },
  { id: 'minjae.ops', name: '오민재', role: 'ops', status: 'active', lastLoginAt: at('2026-11-28T10:02'), addedAt: at('2026-11-03T10:00'), passwordAt: at('2026-11-03T10:00'), passwordEvent: 'changed', pinLocked: false, pinFails: 0 },
  { id: 'yujin.ops', name: '서유진', role: 'ops', status: 'inactive', lastLoginAt: at('2026-11-10T17:21'), addedAt: at('2026-11-05T10:00'), passwordAt: at('2026-11-05T10:00'), passwordEvent: 'changed', pinLocked: false, pinFails: 0 },
];

/** 시안 임시 비밀번호(4.2.4 · 4.2.9). 서버가 붙으면 서버가 한 번만 내려 줘요 */
const TEMP_PASSWORDS: Record<string, string> = { 'seoa.ops': 'R4t8 Lm2w', 'jiwoo.ops': 'P9x3 Kd7v' };
const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const four = () => Array.from({ length: 4 }, () => ALNUM[Math.floor(Math.random() * ALNUM.length)]).join('');
const tempPassword = (id: string) => TEMP_PASSWORDS[id] ?? `${four()} ${four()}`;

export const adminStore = createStore({ admins: ADMINS });
export const useAdmins = () => adminStore.use().admins;

/** 사용 중인 운영 담당 수 — 최대 인원은 이것만 세요(비활성 빼고) */
export const opsCount = (list: Admin[]) => list.filter(a => a.role === 'ops' && a.status === 'active').length;
/** 운영 담당을 한 명 더 쓸 수 있는지(추가 · 다시 사용하기 둘 다) */
export const hasOpsSeat = (list: Admin[]) => opsCount(list) < OPS_MAX;
/** 아이디 형식: 영문 소문자·숫자·점(.) 4~20자 */
export const isAdminId = (id: string) => /^[a-z0-9.]{4,20}$/.test(id);

const patch = (id: string, p: Partial<Admin>) =>
  adminStore.set({ admins: adminStore.get().admins.map(a => (a.id === id ? { ...a, ...p } : a)) });

// 서버가 붙으면 같은 검사를 서버도 해요(ADMIN_CREATE · ADMIN_UPDATE에서 인원 초과면 거절). 여기 검사는 화면 편의예요.
export const adminActions = {
  /** 4.2.3 [추가하기] — 임시 비밀번호를 돌려줘요(한 번만 보여 줘요). 자리가 없으면 null */
  add(name: string, id: string): string | null {
    const list = adminStore.get().admins;
    if (!hasOpsSeat(list) || list.some(a => a.id === id)) return null;
    const t = nowIso();
    adminStore.set({ admins: [...list, { id, name, role: 'ops', status: 'active', lastLoginAt: null, addedAt: t, passwordAt: t, passwordEvent: 'issued', pinLocked: false, pinFails: 0 }] });
    return tempPassword(id);
  },
  /** 4.2.5 [저장하기] — 이름만 바꿔요(아이디 · 역할은 못 바꿔요) */
  rename(id: string, name: string) { patch(id, { name }); },
  /** 4.2.6 [초기화하기] → 4.2.9 임시 비밀번호 */
  resetPassword(id: string): string {
    patch(id, { passwordAt: nowIso(), passwordEvent: 'reset' });
    return tempPassword(id);
  },
  /** 4.2.7 [잠금 풀기] → 4.2.10 */
  unlockPin(id: string) { patch(id, { pinLocked: false, pinLockedAt: undefined, pinFails: 0 }); },
  /** 4.2.8 [비활성화하기] → 4.2.11 · [다시 사용하기] → 4.2.2. 사용 중 운영 담당이 꽉 차면 다시 사용하기는 false */
  setStatus(id: string, status: AdminStatus): boolean {
    const list = adminStore.get().admins;
    const a = list.find(x => x.id === id);
    if (!a) return false;
    if (status === 'active' && a.status !== 'active' && a.role === 'ops' && !hasOpsSeat(list)) return false;
    patch(id, { status });
    return true;
  },
  /** 로그인하면 최근 로그인 시각을 지금으로 */
  touchLogin(id: string) { patch(id, { lastLoginAt: nowIso() }); },
};
