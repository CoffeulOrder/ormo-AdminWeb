import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Callout, Field, IconButton, ListItem, ScrollFog, Switch, Tabs, TextInput, Textarea } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { ImageFrame } from '../../ds/ImageFrame';
import { MenuCard } from '../../ds/MenuCard';
import { useOverflow } from '../../layout/DetailPanel';
import { won } from '../../data/format';
import type { Category, Menu, OptionGroup, Store } from '../../data/types';
import { cx } from '../../lib/cx';
import { MENU_DESC_MAX, MENU_NAME_MAX, MENU_STATE, digits, groupSummary, menuState, priceInput, type MenuWithPhoto } from './menuFormat';
import { SelectField } from './SelectField';

export type MenuTab = 'basic' | 'options';
export const MENU_TABS: Array<{ value: MenuTab; label: string }> = [
  { value: 'basic', label: '기본 정보' },
  { value: 'options', label: '옵션' },
];

/**
 * 메뉴 상세 패널(오른쪽 440) — 위(제목 · X) / (탭) / 스크롤 / 아래 버튼.
 * layout/DetailPanel과 같은 틀(같은 클래스)인데, Figma처럼 탭이 위 칸과 스크롤 사이에 있어서 따로 둬요.
 */
export function MenuPanel({ overlay, onClose, label, header, tabs, footer, children }: {
  overlay?: boolean;
  onClose: () => void;
  label: string;
  header: ReactNode;
  tabs?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const [scrollRef, more] = useOverflow<HTMLDivElement>();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.dialog-wrap, .ds-menu')) onClose(); };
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
      <div className="detail-pane__scroll menu-pane__scroll" ref={scrollRef}>{children}</div>
      {footer && (
        <div className="detail-pane__footer">
          {more && <ScrollFog className="detail-pane__fog" />}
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

export function MenuTabs({ value, onChange }: { value: MenuTab; onChange: (t: MenuTab) => void }) {
  return <Tabs className="menu-tabs" items={MENU_TABS} value={value} onChange={onChange} label="메뉴 상세" />;
}

/** 제목(메뉴 이름 + 상태 배지) / '커피 · 범석관 카페'. 모바일은 Body xl/Semibold + 배지 M */
export function MenuDetailHeader({ menu, category, store, mobile }: { menu: Menu | null; category: Category | null; store: Store; mobile?: boolean }) {
  const st = menu ? MENU_STATE[menuState(menu)] : null;
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className={cx(mobile ? 't-body-xl-semibold' : 't-display-xs-bold', 'c-primary hug')}>{menu ? menu.name : '새 메뉴'}</h2>
        {st && <Badge tone={st.tone} size={mobile ? 'm' : 'l'}>{st.label}</Badge>}
      </div>
      <p className="t-body-md-regular c-secondary">{menu && category ? `${category.name} · ${store.name}` : store.name}</p>
    </>
  );
}

// ───────── 기본 정보 ─────────
export interface MenuDraft { name: string; categoryId: string; description: string; price: string; photo?: string; visible: boolean }
export const draftOf = (menu: Menu | null, categoryId: string): MenuDraft => ({
  name: menu?.name ?? '',
  categoryId: menu?.categoryId ?? categoryId,
  description: menu?.description ?? '',
  price: menu ? String(menu.price) : '',
  photo: (menu as MenuWithPhoto | null)?.photo,
  visible: menu?.visible ?? true,
});
export type DraftErrors = Partial<Record<'name' | 'price' | 'category', string>>;
export const validate = (d: MenuDraft): DraftErrors => ({
  ...(d.name.trim() ? {} : { name: '메뉴 이름을 적어 주세요' }),
  ...(d.categoryId ? {} : { category: '카테고리를 골라 주세요' }),
  ...(d.price ? {} : { price: '가격을 적어 주세요' }),
});
/** 필수(이름·카테고리·가격)를 다 채웠는지 — [추가하기] 켜기(5.1.10) */
export const filled = (d: MenuDraft) => !!(d.name.trim() && d.categoryId && d.price);

export function NameField({ draft, onDraft, errors }: { draft: MenuDraft; onDraft: (p: Partial<MenuDraft>) => void; errors: DraftErrors }) {
  return (
    <Field label="메뉴 이름" required htmlFor="menu-name" counter={`${draft.name.length}/${MENU_NAME_MAX}`} invalid={!!errors.name} description={errors.name ? <FieldError>{errors.name}</FieldError> : undefined}>
      <TextInput id="menu-name" size="l" value={draft.name} onChange={v => onDraft({ name: v.slice(0, MENU_NAME_MAX) })} maxLength={MENU_NAME_MAX} invalid={!!errors.name} placeholder="예: 아메리카노" />
    </Field>
  );
}

/** 카테고리 칸(DS Text Input + chevron-down → DS Menu). 저장된 메뉴는 옮기면 맨 아래로 간다는 설명을 붙여요(5.1.11) */
export function CategoryField({ draft, onDraft, categories, errors, hint }: {
  draft: MenuDraft; onDraft: (p: Partial<MenuDraft>) => void; categories: Category[]; errors: DraftErrors; hint?: boolean;
}) {
  const description = errors.category ? <FieldError>{errors.category}</FieldError> : hint ? '카테고리를 바꾸면 메뉴가 새 카테고리 맨 아래로 옮겨져요' : undefined;
  return (
    <Field label="카테고리" required htmlFor="menu-category" invalid={!!errors.category} description={description}>
      <SelectField
        id="menu-category"
        value={draft.categoryId}
        options={categories.map(c => ({ value: c.id, label: c.name }))}
        onChange={v => onDraft({ categoryId: v })}
        placeholder="카테고리 고르기"
        invalid={!!errors.category}
      />
    </Field>
  );
}

export function PriceField({ draft, onDraft, errors }: { draft: MenuDraft; onDraft: (p: Partial<MenuDraft>) => void; errors: DraftErrors }) {
  return (
    <Field label="가격" required htmlFor="menu-price" invalid={!!errors.price} description={errors.price ? <FieldError>{errors.price}</FieldError> : undefined}>
      <TextInput
        id="menu-price"
        size="l"
        inputMode="numeric"
        value={priceInput(draft.price)}
        onChange={v => onDraft({ price: digits(v).slice(0, 7) })}
        invalid={!!errors.price}
        placeholder="0"
        suffix={<span className="ds-input__suffix-text t-body-md-regular hug">원</span>}
      />
    </Field>
  );
}

/** '고객 앱에 메뉴 보여주기' 줄(DS List Item 2 · 오른쪽 Switch M) */
export function ShowInAppRow({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="ds-list-item menu-show__row">
      <span className="ds-list-item__content"><span className="ds-list-item__title t-body-lg-bold">고객 앱에 메뉴 보여주기</span></span>
      <Switch checked={checked} onChange={onChange} label="고객 앱에 메뉴 보여주기" />
    </div>
  );
}

/** 사진 · 메뉴 이름(20자) · 카테고리 · 설명(40자) · 가격(원) · 고객 앱에 메뉴 보여주기 + Menu Card 미리보기 */
export function MenuBasicForm({ draft, onDraft, errors, menu, categories, onVisible }: {
  draft: MenuDraft;
  onDraft: (patch: Partial<MenuDraft>) => void;
  errors: DraftErrors;
  menu: Menu | null;
  categories: Category[];
  /** 저장된 메뉴는 스위치가 바로 반영돼요(목록 스위치와 같게) */
  onVisible: (v: boolean) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | undefined>(undefined);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const photo = preview ?? draft.photo;
  const pick = (f?: File) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    setPreview(url);
    onDraft({ photo: url });
  };
  const soldOut = menu?.status === 'soldout';
  return (
    <>
      <div className="menu-photo">
        <ImageFrame size={80} radius="md" src={photo} alt={photo ? `${draft.name} 사진` : ''} />
        <div className="menu-photo__text">
          <Button variant="outline" size="s" onClick={() => file.current?.click()}>{photo ? '사진 바꾸기' : '사진 올리기'}</Button>
          <input ref={file} type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />
        </div>
      </div>
      <NameField draft={draft} onDraft={onDraft} errors={errors} />
      <CategoryField draft={draft} onDraft={onDraft} categories={categories} errors={errors} hint={!!menu} />
      <Field label="설명" htmlFor="menu-desc" counter={`${draft.description.length}/${MENU_DESC_MAX}`}>
        <Textarea id="menu-desc" value={draft.description} onChange={v => onDraft({ description: v.slice(0, MENU_DESC_MAX) })} maxLength={MENU_DESC_MAX} placeholder="고객 앱 메뉴 이름 아래에 보여요" />
      </Field>
      <PriceField draft={draft} onDraft={onDraft} errors={errors} />
      <div className="menu-show">
        <ShowInAppRow checked={draft.visible} onChange={v => { onDraft({ visible: v }); onVisible(v); }} />
        {draft.visible && (
          <div className="menu-preview" aria-label="고객 앱 미리보기" role="img">
            <MenuCard
              name={draft.name || '메뉴 이름'}
              price={won(Number(draft.price || 0))}
              description={draft.description}
              badge={menu?.badge}
              soldOut={soldOut}
              image={photo}
            />
          </div>
        )}
      </div>
    </>
  );
}

// ───────── 옵션 ─────────
/**
 * 옵션 그룹 묶음 — 제목 + [추가] / Callout(Neutral) / 줄(DS List Item 2줄 · ›).
 * 줄 누르기 → 옵션 그룹 창(5.1.14) · 길게 누르기 · 오른쪽 클릭 · ContextMenu 키 → 메뉴(5.1.16)
 */
export function MenuOptions({ menu, groups, onOpenGroup, onGroupMenu }: {
  menu: Menu | null;
  groups: OptionGroup[];
  onOpenGroup: (groupId: string | null) => void;
  onGroupMenu?: (group: OptionGroup, row: HTMLElement) => void;
}) {
  const list = menu ? menu.optionGroupIds.map(id => groups.find(g => g.id === id)).filter((g): g is OptionGroup => !!g) : [];
  const press = useRef<{ timer: number; fired: boolean } | null>(null);
  const startPress = (g: OptionGroup, el: HTMLElement) => {
    if (!onGroupMenu) return;
    const p = { timer: 0, fired: false };
    p.timer = window.setTimeout(() => { p.fired = true; onGroupMenu(g, el); }, 500);
    press.current = p;
  };
  const endPress = () => { if (press.current) window.clearTimeout(press.current.timer); };
  return (
    <section className="d-section menu-groups" aria-labelledby="menu-groups-title">
      <div className="d-section__head">
        <h3 id="menu-groups-title" className="d-section__title t-body-lg-bold">옵션 그룹</h3>
        <Button variant="outline" size="s" disabled={!menu} onClick={() => onOpenGroup(null)}>추가</Button>
      </div>
      <Callout>{menu ? '여기서 바꾸면 고객 앱 옵션 화면에 바로 보여요.' : '메뉴를 먼저 저장하면 옵션 그룹을 붙일 수 있어요.'}</Callout>
      {list.map(g => (
        <div
          key={g.id}
          className="menu-groups__row"
          onContextMenu={e => { if (!onGroupMenu) return; e.preventDefault(); onGroupMenu(g, e.currentTarget); }}
          onPointerDown={e => { if (e.pointerType !== 'mouse') startPress(g, e.currentTarget); }}
          onPointerUp={endPress}
          onPointerCancel={endPress}
          onPointerLeave={endPress}
          onClickCapture={e => { if (press.current?.fired) { e.stopPropagation(); press.current = null; } }}
          onKeyDown={e => { if (onGroupMenu && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); onGroupMenu(g, e.currentTarget); } }}
        >
          <ListItem className="menu-groups__item" title={g.name} description={groupSummary(g)} onClick={() => onOpenGroup(g.id)} />
        </div>
      ))}
    </section>
  );
}
