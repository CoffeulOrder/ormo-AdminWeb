import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton, ScrollFog } from '../ds';
import { cx } from '../lib/cx';

/** 스크롤 칸이 넘치고 끝까지 안 내렸으면 true — 아래 Scroll Fog를 보여요 */
export function useOverflow<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const check = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 1);
    check();
    const ro = new ResizeObserver(check); ro.observe(el); Array.from(el.children).forEach(c => ro.observe(c));
    el.addEventListener('scroll', check, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener('scroll', check); };
  });
  return [ref, more] as const;
}

export interface DetailPanelProps {
  /** 태블릿: 오른쪽 끝에 붙어 덮는 패널 + Dim(바깥 누르면 닫힘) */
  overlay?: boolean;
  onClose: () => void;
  label: string;
  header: ReactNode;
  /** 위와 스크롤 사이 고정 줄(Tabs · 단계 표시) — 위·아래 간격 20, 스크롤 안 돼요 */
  tabs?: ReactNode;
  footer?: ReactNode;
  /** 넘칠 때 아래 버튼 위 Scroll Fog(기본 켬). 사장님 v3처럼 Figma에 흐림이 없는 상세는 false */
  fog?: boolean;
  children: ReactNode;
}

/** 목록 오른쪽 상세 패널 440 — 위(제목 · X) / (탭) / 스크롤 / 아래 버튼 */
export function DetailPanel({ overlay, onClose, label, header, tabs, footer, fog = true, children }: DetailPanelProps) {
  const [scrollRef, more] = useOverflow<HTMLDivElement>();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.dialog-wrap')) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const panel = (
    <aside className={cx('detail-pane', overlay && 'detail-pane--overlay')} aria-label={label} role={overlay ? 'dialog' : 'region'} aria-modal={overlay || undefined}>
      <div className="detail-pane__top">
        <div className="detail-pane__titles">{header}</div>
        <IconButton icon="close" label="닫기" size="m" onClick={onClose} />
      </div>
      {tabs}
      <div className="detail-pane__scroll" ref={scrollRef}>{children}</div>
      {footer && (
        <div className="detail-pane__footer">
          {more && fog && <ScrollFog className="detail-pane__fog" />}
          {footer}
        </div>
      )}
    </aside>
  );
  if (!overlay) return panel;
  return (
    <>
      <div className="ds-dim detail-dim" onClick={onClose} aria-hidden />
      {panel}
    </>
  );
}
