// 역할 → 권한 표. 화면은 역할을 직접 보지 않고 can('settlement.view')처럼 권한으로만 물어봐요.
//
// · 권한 하나 = 메뉴 하나(그 메뉴 안 기능까지). 주소 첫 마디(/settlement/…)와 사이드 메뉴 키(NavKey)가 같아요.
// · 서버가 붙으면: 로그인 응답에 권한 목록(예: ["dashboard.view", "orders.view", …])을 받아 session.permissions에 넣어요.
//   그러면 아래 ROLE_PERMISSIONS 대신 그 목록을 써요(sessionPermissions). 화면 코드는 바꾸지 않아도 돼요.
// · 화면에서 숨기고 막는 건 편의예요. 실제 검증은 서버가 API마다 해야 해요(정산 API를 운영 담당 토큰으로 부르면 403).
//
// 근거(명세 카드): 3.2.1 '최고 관리자만: 운영 담당은 사이드에 [정산]이 없어요' · 4.2.1 '최고 관리자 전용 메뉴 — 운영 담당에게는 사이드에서 숨김'
//                · 0.2.2 '해제: 최고 관리자 4.2.2 [잠금 풀기]' · QA 인과관계 '정산 3.2.1~3.2.8 (운영 담당은 메뉴 숨김)'
import type { NavKey } from '../ds/SideNav';
import type { AdminRole } from '../data/admins';
import { getSession, useSession } from './session';

export const PERMISSIONS = [
  'dashboard.view',
  'orders.view',
  /** 정산표 · 달력 · 정산서 · 확정 · CSV/PDF(3.2) */
  'settlement.view',
  'stores.view',
  'owners.view',
  'menus.view',
  'schools.view',
  'members.view',
  /** 관리자 계정 추가 · 수정 · 비밀번호 초기화 · 2차 비밀번호 잠금 풀기 · 비활성화(4.2) */
  'admins.manage',
  /** 운영 정책 바꾸기(6.1) */
  'policy.manage',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** 역할별 권한 — 최고 관리자 = 전부 · 운영 담당 = 정산 · 관리자 빼고 전부 */
export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  owner: PERMISSIONS,
  ops: PERMISSIONS.filter(p => p !== 'settlement.view' && p !== 'admins.manage'),
};

/** 메뉴(= 주소 첫 마디) → 들어가는 데 필요한 권한. 사이드 내비 거르기와 주소 막기가 같은 표를 써요 */
export const NAV_PERMISSION: Record<NavKey, Permission> = {
  dashboard: 'dashboard.view',
  orders: 'orders.view',
  settlement: 'settlement.view',
  stores: 'stores.view',
  owners: 'owners.view',
  menus: 'menus.view',
  schools: 'schools.view',
  members: 'members.view',
  admins: 'admins.manage',
  policy: 'policy.manage',
};

/** '/settlement/calendar?month=…' → 'settlement' (메뉴가 아닌 주소면 null) */
export function navKeyOf(pathname: string): NavKey | null {
  const seg = pathname.split('/')[1] ?? '';
  return seg in NAV_PERMISSION ? (seg as NavKey) : null;
}

/** 서버가 내려 준 권한 목록이 있으면 그걸, 없으면 역할 표를 써요 */
export function permissionsOf(s: { role: AdminRole; permissions?: readonly string[] } | null): readonly Permission[] {
  if (!s) return [];
  if (s.permissions) return s.permissions.filter((p): p is Permission => (PERMISSIONS as readonly string[]).includes(p));
  return ROLE_PERMISSIONS[s.role] ?? [];
}

/** 지금 로그인한 사람이 이 권한을 가졌는지(이벤트 처리 등 화면 밖에서) */
export const can = (perm: Permission) => permissionsOf(getSession()).includes(perm);
/** 화면에서 — 세션이 바뀌면 다시 그려요 */
export const useCan = (perm: Permission) => permissionsOf(useSession()).includes(perm);

/** 이 역할이 못 여는 메뉴 키(최고 관리자 기준으로 빠지는 것) — 관리자 화면 안내 문구에 써요 */
export const hiddenMenus = (role: AdminRole): NavKey[] =>
  (Object.keys(NAV_PERMISSION) as NavKey[]).filter(k => !ROLE_PERMISSIONS[role].includes(NAV_PERMISSION[k]));
