import { Button, Result, type NavKey } from '../ds';
import { AdminLayout } from '../layout/AdminLayout';
import { useBreakpoint } from '../lib/useBreakpoint';
import { useGo } from '../lib/transition';
import './auth.css';

/** 막힌 메뉴별 문구(시안 없음 — 정산 화면의 '최고 관리자만' 결과와 같은 말투) */
const COPY: Partial<Record<NavKey, { title: string; description: string }>> = {
  settlement: { title: '정산은 최고 관리자만 볼 수 있어요', description: '정산 내용이 필요하면 최고 관리자에게 요청해 주세요.' },
  admins: { title: '관리자 메뉴는 최고 관리자만 쓸 수 있어요', description: '계정 추가나 잠금 해제가 필요하면 최고 관리자에게 요청해 주세요.' },
};
const FALLBACK = { title: '이 메뉴는 볼 수 없어요', description: '필요하면 최고 관리자에게 권한을 요청해 주세요.' };

/**
 * 권한 없는 주소로 들어왔을 때(라우트 가드가 그 화면 대신 그려요) — 흰 판 가운데 DS Result + [대시보드로 가기].
 * 화면 안 데이터는 아예 불러오지 않아요. 실제로 막는 건 서버(API 403)이고 이건 안내예요.
 */
export function Forbidden({ navKey }: { navKey: NavKey }) {
  const bp = useBreakpoint();
  const go = useGo();
  const copy = COPY[navKey] ?? FALLBACK;
  const result = (
    <Result
      icon="lock"
      title={copy.title}
      description={copy.description}
      actions={<Button variant="neutral-weak" size="m" onClick={() => go('/dashboard', { replace: true })}>대시보드로 가기</Button>}
    />
  );
  if (bp === 'mobile') {
    return (
      <AdminLayout active={navKey}>
        <section className="auth-denied auth-denied--m" aria-label={copy.title}>{result}</section>
      </AdminLayout>
    );
  }
  return (
    <AdminLayout active={navKey}>
      <div className="split">
        <section className="list-pane auth-denied" aria-label={copy.title}>{result}</section>
      </div>
    </AdminLayout>
  );
}
