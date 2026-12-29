import { Icon } from './Icon';

/** Mobile Top Bar (관리자 웹 로컬 부품) — 56 · ☰ 또는 ‹ */
export function MobileTopBar({ leading, title, onLeading }: { leading: 'menu' | 'back'; title: string; onLeading: () => void }) {
  return (
    <header className="ds-top-bar">
      <button className="ds-top-bar__leading" aria-label={leading === 'menu' ? '메뉴 열기' : '뒤로'} onClick={onLeading}>
        <Icon name={leading === 'menu' ? 'menu' : 'chevron-left'} size={24} />
      </button>
      <h1 className="ds-top-bar__title t-body-lg-semibold ellipsis">{title}</h1>
    </header>
  );
}
