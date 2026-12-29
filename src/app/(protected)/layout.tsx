import { Suspense, type ReactNode } from 'react';
import { RequireAuth } from '../../auth/RequireAuth';

/** 로그인 뒤 화면을 모두 감싸는 라우트 가드(src/auth/RequireAuth.tsx) — App.tsx의 <RequireAuth> 구간과 같아요 */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <RequireAuth>{children}</RequireAuth>
    </Suspense>
  );
}
