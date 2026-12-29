import type { ReactNode } from 'react';
import { IconButton } from './Button';

/**
 * Page Header(DS 패턴, 12/03) — 쪽 맨 위에서 '이 화면이 무엇인지 · 주요 행동 · 거르기'를 한 자리에 모아요.
 * Figma: Design System › ❖ ADMIN WEB › Page Header (Type = Default | With filters | Month).
 *
 * 구성: [제목(Display xs/Bold · text-primary) 또는 Month Nav] [설명(선택)] · 빈칸 · [오른쪽 액션: 검색(315) · 버튼]
 *       아래 줄 = 필터(칩 · 세그먼트, gap spacing-8, 줄바꿈)
 * 여백: 위 spacing-20 · 제목 줄 ↔ 필터 spacing-16 · 머리 ↔ 본문 spacing-24(목록 판 gap, 정책 화면만 8)
 * 규칙: 설명은 기본으로 넣지 않아요(회색 보조 줄 금지) — 꼭 필요할 때만 한 줄(Body md/Regular · text-secondary).
 *       모바일은 Page Header 대신 Top Bar를 써요. 쪽 제목은 화면마다 하나(h1).
 */
export interface PageHeaderProps {
  /** 쪽 제목 */
  title?: ReactNode;
  /** 제목 아래 설명(선택, 기본 없음) */
  description?: ReactNode;
  /** 제목 자리에 넣을 것(예: <MonthNav/>) — Type = Month */
  lead?: ReactNode;
  /** 오른쪽 액션(검색칸 · 버튼) */
  actions?: ReactNode;
  /** 아래 줄 필터(칩 · 세그먼트 · 매장 선택) — Type = With filters */
  filters?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, lead, actions, filters, className }: PageHeaderProps) {
  const heading = title != null && <h1 className="page-title t-display-xs-bold hug">{title}</h1>;
  const bar = (
    <div className="toolbar">
      {description != null ? (
        <div className="page-heading">
          {heading}
          <p className="page-desc t-body-md-regular">{description}</p>
        </div>
      ) : heading}
      {lead}
      <div className="toolbar__spacer" />
      {actions}
    </div>
  );
  if (!filters) return className ? <div className={className}>{bar}</div> : bar;
  return (
    <div className={['page-head', className].filter(Boolean).join(' ')}>
      {bar}
      <div className="page-filters">{filters}</div>
    </div>
  );
}

/** Month Nav: '2026년 11월' + ‹ › (DS Action Button Icon Only · Neutral Weak · S) — Page Header Type = Month의 제목 자리 */
export function MonthNav({ label, onPrev, onNext, prevDisabled, nextDisabled }: {
  label: string; onPrev: () => void; onNext: () => void; prevDisabled?: boolean; nextDisabled?: boolean;
}) {
  return (
    <div className="month-nav">
      <h1 className="page-title t-display-xs-bold hug" aria-live="polite">{label}</h1>
      <IconButton icon="chevron-left" label="이전 달" size="s" variant="neutral-weak" onClick={onPrev} disabled={prevDisabled} />
      <IconButton icon="chevron-right" label="다음 달" size="s" variant="neutral-weak" onClick={onNext} disabled={nextDisabled} />
    </div>
  );
}
