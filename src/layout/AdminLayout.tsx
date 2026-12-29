import { useEffect, useState, type ReactNode } from 'react';
import { MobileTopBar, SideNav, type NavKey } from '../ds';
import { useBreakpoint } from '../lib/useBreakpoint';
import { useGo, withTransition } from '../lib/transition';
import { getCurrentAdmin, getSession, signOut, useCurrentAdmin, useSession } from '../auth/session';
import { NAV_PERMISSION, permissionsOf } from '../auth/permissions';
import { ROLE_LABEL } from '../data/admins';
import './layout.css';

export const NAV_ROUTES: Record<NavKey, string> = {
  dashboard: '/dashboard', orders: '/orders', settlement: '/settlement', stores: '/stores', owners: '/owners', menus: '/menus',
  schools: '/schools', members: '/members', admins: '/admins', policy: '/policy',
};
export const NAV_TITLES: Record<NavKey, string> = {
  dashboard: '대시보드', orders: '주문 조회', settlement: '정산', stores: '매장', owners: '사장님', menus: '메뉴 관리',
  schools: '학교', members: '회원', admins: '관리자', policy: '정책',
};
/** 로그인한 관리자 — 다른 화면이 '처리한 사람'을 남길 때 써요(ADMIN.name). 세션에서 그때그때 읽어요 */
export const ADMIN = {
  get name() { return getCurrentAdmin()?.name ?? ''; },
  get role() { const s = getSession(); return s ? ROLE_LABEL[s.role] : ''; },
};

export interface AdminLayoutProps {
  active: NavKey;
  /** 모바일 위 바 제목(비우면 메뉴 이름) */
  mobileTitle?: string;
  /** 모바일 상세처럼 ‹ 뒤로가 있는 화면 */
  onBack?: () => void;
  children: ReactNode;
}

/** 데스크톱 = 내비 240 + 본문 · 태블릿 = 내비 72 + 본문 · 모바일 = 위 바 56 + ☰ 덮개 내비(280) */
export function AdminLayout({ active, mobileTitle, onBack, children }: AdminLayoutProps) {
  const bp = useBreakpoint();
  const go = useGo();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => { if (bp !== 'mobile') setDrawer(false); }, [bp]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') withTransition(() => setDrawer(false)); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);
  const navigate = (k: NavKey) => { setDrawer(false); go(NAV_ROUTES[k]); };
  const logout = () => { signOut(); go('/login'); };
  // 내비 = 권한 있는 메뉴만 · 아래 계정 줄 = 로그인한 사람(이름 · 역할)
  const session = useSession();
  const me = useCurrentAdmin();
  const perms = permissionsOf(session);
  const canSee = (k: NavKey) => perms.includes(NAV_PERMISSION[k]);
  const who = { name: me?.name ?? '', role: session ? ROLE_LABEL[session.role] : '' };

  if (bp === 'mobile') {
    return (
      <div className="app-m">
        <MobileTopBar
          leading={onBack ? 'back' : 'menu'}
          title={mobileTitle ?? NAV_TITLES[active]}
          onLeading={onBack ?? (() => withTransition(() => setDrawer(true)))}
        />
        <main className="app-m__body">{children}</main>
        {drawer && (
          <>
            <div className="ds-dim app-overlay" onClick={() => withTransition(() => setDrawer(false))} aria-hidden />
            <SideNav size="expanded" className="app-m__drawer" active={active} onNavigate={navigate} {...who} canSee={canSee} onLogout={logout} />
          </>
        )}
      </div>
    );
  }
  return (
    <div className="app-dt">
      <SideNav size={bp === 'desktop' ? 'expanded' : 'rail'} active={active} onNavigate={navigate} {...who} canSee={canSee} onLogout={logout} />
      <main className="app-dt__main">{children}</main>
    </div>
  );
}
