import { Fragment } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

const logo = '/logo/ormo.svg';
const logoRail = '/logo/ormo-rail.svg';

export type NavKey = 'dashboard' | 'orders' | 'settlement' | 'stores' | 'owners' | 'menus' | 'schools' | 'members' | 'admins' | 'policy';
type NavItem = { key: NavKey; label: string; icon: IconName };
/** Figma Side Nav(1052:64980) 12/03 — 묶음(구분선 + 묶음 이름) 4개 + 대시보드 */
export const NAV_GROUPS: Array<{ label: string | null; items: NavItem[] }> = [
  { label: null, items: [{ key: 'dashboard', label: '대시보드', icon: 'grid' }] },
  { label: '주문·정산', items: [{ key: 'orders', label: '주문 조회', icon: 'document' }, { key: 'settlement', label: '정산', icon: 'document' }] },
  { label: '매장 운영', items: [{ key: 'stores', label: '매장', icon: 'store' }, { key: 'owners', label: '사장님', icon: 'users' }, { key: 'menus', label: '메뉴 관리', icon: 'coffee' }] },
  { label: '학교·회원', items: [{ key: 'schools', label: '학교', icon: 'school' }, { key: 'members', label: '회원', icon: 'user-square' }] },
  { label: '설정', items: [{ key: 'admins', label: '관리자', icon: 'shield-user' }, { key: 'policy', label: '정책', icon: 'settings' }] },
];
export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap(g => g.items);

export interface SideNavProps {
  size: 'expanded' | 'rail';
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  name: string;
  role: string;
  onLogout?: () => void;
  /** 보여 줄 메뉴인지(권한) — 없으면 전부. 묶음 안 메뉴가 다 빠지면 묶음(구분선 · 이름)도 숨겨요 */
  canSee?: (key: NavKey) => boolean;
  className?: string;
}

/** Side Nav — 펼침 240 / 아이콘만 72. 앱 배경과 같은 회색 + 오른쪽 선, 선택 메뉴는 Brand Weak */
export function SideNav({ size, active, onNavigate, name, role, onLogout, canSee, className }: SideNavProps) {
  const rail = size === 'rail';
  const groups = NAV_GROUPS.map(g => ({ ...g, items: canSee ? g.items.filter(it => canSee(it.key)) : g.items })).filter(g => g.items.length > 0);
  return (
    <nav className={cx('ds-side-nav', `ds-side-nav--${size}`, className)} aria-label="관리자 메뉴">
      {/* 창 높이가 낮으면 메뉴 칸만 스크롤하고 계정 줄은 아래에 붙어 있어요(12/03) */}
      <div className="ds-side-nav__menu">
      <div className="ds-side-nav__brand">
        {rail ? <img src={logoRail} width={43.5} height={18.47} alt="ORMO" /> : <img src={logo} width={67} height={28} alt="ORMO" />}
      </div>
      {groups.map(g => (
        <Fragment key={g.label ?? 'home'}>
          {g.label && (
            <div className="ds-side-nav__section" role="presentation">
              <div className="ds-side-nav__divider" />
              {!rail && <div className="ds-side-nav__label t-body-xs-medium hug">{g.label}</div>}
            </div>
          )}
          {g.items.map(it => {
            const sel = it.key === active;
            return (
              <button
                key={it.key}
                className={cx('ds-side-nav__item', sel && 'ds-side-nav__item--selected')}
                aria-current={sel ? 'page' : undefined}
                aria-label={rail ? it.label : undefined}
                title={rail ? it.label : undefined}
                onClick={() => onNavigate(it.key)}
              >
                <Icon name={it.icon} size={24} />
                {!rail && <span className="t-body-md-semibold hug">{it.label}</span>}
              </button>
            );
          })}
        </Fragment>
      ))}
      <div className="ds-side-nav__spacer" />
      </div>
      <div className="ds-side-nav__account">
        <Icon name="user-circle" size={32} className="ds-side-nav__avatar" title={rail ? `${name} · ${role}` : undefined} />
        {!rail && (
          <>
            <div className="ds-side-nav__who">
              <span className="ds-side-nav__name t-body-md-semibold hug">{name}</span>
              <span className="ds-side-nav__role t-body-sm-regular hug">{role}</span>
            </div>
            <button className="ds-side-nav__logout" aria-label="로그아웃" title="로그아웃" onClick={onLogout}><Icon name="logout" size={20} /></button>
          </>
        )}
      </div>
    </nav>
  );
}
