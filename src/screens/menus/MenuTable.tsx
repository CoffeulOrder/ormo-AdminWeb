import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Badge, Icon, IconButton, Switch, TD, TH } from '../../ds';
import { actions } from '../../data/store';
import { won } from '../../data/format';
import type { Category, Menu, OptionGroup } from '../../data/types';
import { cx } from '../../lib/cx';
import { MENU_STATE, menuState, optionNames } from './menuFormat';
import { useReorder } from './useReorder';
import { FitText } from './FitText';

/** 손잡이(Icon/drag-handle 20 · Tertiary) — 끌거나 ↑↓ 키로 순서를 바꿔요 */
export function DragHandle(props: ReturnType<ReturnType<typeof useReorder>['handleProps']>) {
  return (
    <button type="button" className="menus-handle" {...props}>
      <Icon name="drag-handle" size={20} />
    </button>
  );
}

const fixed = (w: number): CSSProperties => ({ width: w, flex: 'none' });
const fill: CSSProperties = { flex: '1 1 0', minWidth: 0 };
/** 줄 키보드: 줄 자체에 초점이 있을 때만 Enter·Space로 열어요(안의 스위치·손잡이 키는 그대로) */
const rowKey = (open: () => void) => (e: KeyboardEvent<HTMLDivElement>) => {
  if (e.target !== e.currentTarget) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
};

export type MenuColumn = 'price' | 'options' | 'state' | 'app';

/** 메뉴 표 — 순서(손잡이 56) · 메뉴(2줄) · 가격 110 · 옵션 180 · 상태 110 · 고객 앱 100 (DS Table / Cell 64) */
export function MenuTable({ rows, groups, columns, selectedId, onOpen, onMove, empty }: {
  rows: Menu[];
  groups: OptionGroup[];
  columns: MenuColumn[];
  selectedId: string | null;
  onOpen: (m: Menu) => void;
  onMove: (id: string, toIndex: number) => void;
  empty?: ReactNode;
}) {
  const { handleProps, rowProps } = useReorder(rows.map(r => r.id), onMove);
  const has = (c: MenuColumn) => columns.includes(c);
  return (
    <>
    <div role="table" aria-label="메뉴" className="ds-table menus-table">
      <div role="rowgroup" className="menus-table__head">
        <div role="row" className="ds-table__row">
          <TH style={fixed(56)}><span className="sr-only">순서</span></TH>
          <TH style={fill}>메뉴</TH>
          {has('price') && <TH style={fixed(110)}>가격</TH>}
          {has('options') && <TH style={fixed(180)}>옵션</TH>}
          {has('state') && <TH style={fixed(110)}>상태</TH>}
          {has('app') && <TH style={fixed(100)}>고객 앱</TH>}
        </div>
      </div>
      <div role="rowgroup">
        {rows.map(m => {
          const sel = m.id === selectedId;
          const st = MENU_STATE[menuState(m)];
          const rp = rowProps(m.id);
          return (
            <div
              key={m.id}
              role="row"
              aria-label={m.name}
              aria-selected={sel}
              tabIndex={0}
              className={cx('ds-table__row ds-table__row--clickable menus-row', rp['data-dragging'] && 'menus-row--dragging')}
              data-reorder-row=""
              style={rp.style}
              onClick={() => onOpen(m)}
              onKeyDown={rowKey(() => onOpen(m))}
            >
              <TD selected={sel} style={fixed(56)} className="menus-td-node" content={{ type: 'node', node: <DragHandle {...handleProps(m.id, m.name)} /> }} />
              <TD selected={sel} style={fill} content={{ type: 'two', text: m.name, sub: m.description }} />
              {has('price') && <TD selected={sel} style={fixed(110)} content={{ type: 'text', text: won(m.price) }} />}
              {has('options') && <TD selected={sel} style={fixed(180)} content={{ type: 'text', text: optionNames(m, groups) || '-' }} />}
              {has('state') && <TD selected={sel} style={fixed(110)} content={{ type: 'badge', label: st.label, tone: st.tone }} />}
              {has('app') && (
                <TD selected={sel} style={fixed(100)} className="menus-td-node" content={{ type: 'node', node: (
                  <Switch checked={m.visible} onChange={v => actions.setMenuVisible(m.id, v)} label={`${m.name} 고객 앱에 보이기`} />
                ) }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
    {rows.length === 0 && empty}
    </>
  );
}

/**
 * 왼쪽 카테고리 표(5.1.4 v3) — 순서 40 · 카테고리 · 개수 40 · ⋯ 48. 고른 줄 = Fill/Neutral Weak.
 * ⋯(Icon Only Ghost S + more-vertical) → onMore(카테고리, 버튼) — 줄은 고르지 않아요(5.1.9).
 */
export function CategoryTable({ categories, counts, selectedId, onSelect, onMove, onMore }: {
  categories: Category[];
  counts: Record<string, number>;
  selectedId: string | null;
  onSelect: (c: Category) => void;
  onMove: (id: string, toIndex: number) => void;
  onMore: (c: Category, button: HTMLElement) => void;
}) {
  const { handleProps, rowProps } = useReorder(categories.map(c => c.id), onMove);
  return (
    <div role="table" aria-label="카테고리" className="ds-table menus-cats__table">
      <div role="row" className="ds-table__row">
        <TH style={fixed(40)}><span className="sr-only">순서</span></TH>
        <TH style={fill}>카테고리</TH>
        <TH style={fixed(40)}><span className="sr-only">메뉴 수</span></TH>
        <TH style={fixed(48)}><span className="sr-only">더보기</span></TH>
      </div>
      {categories.map(c => {
        const sel = c.id === selectedId;
        const rp = rowProps(c.id);
        return (
          <div
            key={c.id}
            role="row"
            aria-label={`${c.name} 카테고리`}
            aria-selected={sel}
            tabIndex={0}
            className={cx('ds-table__row ds-table__row--clickable menus-row', rp['data-dragging'] && 'menus-row--dragging')}
            data-reorder-row=""
            style={rp.style}
            onClick={() => onSelect(c)}
            onKeyDown={rowKey(() => onSelect(c))}
          >
            <TD selected={sel} style={fixed(40)} className="menus-td-node" content={{ type: 'node', node: <DragHandle {...handleProps(c.id, c.name)} /> }} />
            <TD selected={sel} style={fill} content={{ type: 'text', text: c.name }} />
            <TD selected={sel} style={fixed(40)} className="menus-td-count" content={{ type: 'text', text: counts[c.id] ?? 0 }} />
            <TD selected={sel} style={fixed(48)} className="menus-td-more" content={{ type: 'node', node: (
              <IconButton
                icon="more-vertical"
                label={`${c.name} 카테고리 더보기`}
                size="s"
                aria-haspopup="menu"
                onClick={e => { e.stopPropagation(); onMore(c, e.currentTarget); }}
                onKeyDown={e => e.stopPropagation()}
              />
            ) }} />
          </div>
        );
      })}
    </div>
  );
}

/** 모바일 줄 — 손잡이 · 이름(품절 · 숨김 배지) / 가격 · 옵션 · 오른쪽 스위치 */
export function MenuMobileList({ rows, groups, onOpen, onMove }: {
  rows: Menu[];
  groups: OptionGroup[];
  onOpen: (m: Menu) => void;
  onMove: (id: string, toIndex: number) => void;
}) {
  const { handleProps, rowProps } = useReorder(rows.map(r => r.id), onMove);
  return (
    <div className="m-list" role="list" aria-label="메뉴">
      {rows.map(m => {
        const s = menuState(m);
        const rp = rowProps(m.id);
        const opts = optionNames(m, groups);
        return (
          <div key={m.id} role="listitem" className={cx('m-row menus-m-row', rp['data-dragging'] && 'menus-row--dragging')} data-reorder-row="" style={rp.style}>
            <DragHandle {...handleProps(m.id, m.name)} />
            <button type="button" className="menus-m-row__open" onClick={() => onOpen(m)}>
              <span className="m-row__text">
                <span className="menus-m-row__title">
                  <FitText className="m-row__title t-body-md-semibold">{m.name}</FitText>
                  {s !== 'selling' && <Badge tone={MENU_STATE[s].tone} size="m">{MENU_STATE[s].label}</Badge>}
                </span>
                <span className="m-row__sub t-body-sm-regular ellipsis">{opts ? `${won(m.price)} · ${opts}` : won(m.price)}</span>
              </span>
            </button>
            <Switch checked={m.visible} onChange={v => actions.setMenuVisible(m.id, v)} label={`${m.name} 고객 앱에 보이기`} />
          </div>
        );
      })}
    </div>
  );
}
