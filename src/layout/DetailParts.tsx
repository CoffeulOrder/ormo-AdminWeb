import type { ReactNode } from 'react';

/** 상세 묶음: 제목(Body lg/Bold) + 줄들 — 묶음 안 간격 0 */
export function DSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="d-section">
      <div className="d-section__head">
        <h3 className="d-section__title t-body-lg-bold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** 라벨 112 · 값 · (오른쪽 Ghost S 버튼) */
export function DRow({ label, value, action, strong }: { label: string; value: ReactNode; action?: ReactNode; strong?: boolean }) {
  return (
    <div className="d-row">
      <span className="d-row__label t-body-md-regular">{label}</span>
      <span className={`d-row__value ${strong ? 't-body-md-semibold' : 't-body-md-medium'}`}>{value}</span>
      {action}
    </div>
  );
}
