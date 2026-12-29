// 12/03: 쪽 머리는 DS 패턴 src/ds/PageHeader.tsx로 옮겼어요. 기존 화면이 쓰는 이름(PageHead · right)은 그대로 이어 줘요.
import type { ReactNode } from 'react';
import { PageHeader, MonthNav } from '../ds/PageHeader';

export { MonthNav };

export function PageHead({ right, ...rest }: { title?: ReactNode; description?: ReactNode; lead?: ReactNode; right?: ReactNode; filters?: ReactNode; className?: string }) {
  return <PageHeader {...rest} actions={right} />;
}
