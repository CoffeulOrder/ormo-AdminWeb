'use client';
import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useLocation } from '../lib/router-compat';
import { signOut, useCurrentAdmin, useSession } from './session';
import { NAV_PERMISSION, navKeyOf, permissionsOf } from './permissions';
import { Forbidden } from './Forbidden';

/**
 * 라우트 가드 — 로그인 뒤 화면을 모두 감싸요(app/(protected)/layout.tsx).
 * 1) 로그인 전이면 /login으로(돌아올 주소는 ?from=)
 * 2) 계정이 없어졌거나 비활성이면 세션을 지우고 /login으로(명세 4.2.8 '바로 로그아웃돼요')
 * 3) 주소 첫 마디(= 메뉴)의 권한이 없으면 그 화면 대신 Forbidden — 화면 컴포넌트는 그리지도 않아요
 * 서버가 붙으면 2)는 서버 세션 확인(401 → 로그인)으로, 3)의 진짜 검증은 API(403)로 해요. 여기는 화면 편의예요.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const session = useSession();
  const me = useCurrentAdmin();
  const loc = useLocation();
  const router = useRouter();
  const valid = !!session && !!me && me.status === 'active' && me.role === session.role;

  useEffect(() => { if (session && !valid) signOut(); }, [session, valid]);
  useEffect(() => {
    if (valid) return;
    const from = encodeURIComponent(`${loc.pathname}${loc.search}`);
    router.replace(`/login?from=${from}`);
  }, [valid, loc.pathname, loc.search, router]);

  if (!valid) return null;
  const key = navKeyOf(loc.pathname);
  if (key && !permissionsOf(session).includes(NAV_PERMISSION[key])) return <Forbidden navKey={key} />;
  return <>{children}</>;
}
