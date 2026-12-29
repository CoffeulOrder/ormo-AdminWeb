'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { AdminLayout } from '../../layout/AdminLayout';
import { PageHead } from '../../layout/PageHead';
import { ActionMenu, BottomCTA, Button, Chip, Icon, Result, Snackbar, TextInput } from '../../ds';
import { ChipMenu } from '../../layout/ChipMenu';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { actions, getDB, useDB } from '../../data/store';
import type { Category, Menu, OptionGroup, Store } from '../../data/types';
import { MENU_STATE, MENU_STATE_OPTIONS, eul, menuState, type MenuState, type MenuWithPhoto } from './menuFormat';
import { CategoryTable, MenuMobileList, MenuTable, type MenuColumn } from './MenuTable';
import {
  CategoryField, MenuBasicForm, MenuDetailHeader, MenuOptions, MenuPanel, MenuTabs, NameField, PriceField, ShowInAppRow,
  draftOf, filled, validate, type DraftErrors, type MenuDraft, type MenuTab,
} from './MenuDetail';
import { OptionGroupDialog } from './OptionGroupDialog';
import { CategoryDialog } from './CategoryDialog';
import { ConfirmDialog } from './ConfirmDialog';
import './menus.css';

type CatDialog = { kind: 'add' } | { kind: 'rename' | 'delete' | 'cannot'; cat: Category };
type GroupDialog = { kind: 'edit'; groupId: string | null } | { kind: 'delete' | 'detach'; group: OptionGroup; row?: HTMLElement };

/**
 * 5.1 메뉴 관리(12/03 v3) — 주소: /menus?store&cat&status&q · /menus/:menuId(기본 정보) · /menus/:menuId/options · /menus/new
 * 데스크톱: [카테고리 판 | 메뉴 판], 상세가 열리면 카테고리 판을 접고 메뉴 판 위 칩으로 바꿔요.
 */
export function MenusPage() {
  const { menuId, tab: tabParam } = useParams();
  const [params, setParams] = useSearchParams();
  const db = useDB();
  const bp = useBreakpoint();
  const go = useGo();

  const isNew = menuId === 'new';
  const menu = menuId && !isNew ? db.menus.find(m => m.id === menuId) ?? null : null;
  const detailOpen = isNew || !!menu;
  const tab: MenuTab = tabParam === 'options' ? 'options' : 'basic';

  // 필터 — 주소에 남겨서 새로고침·공유해도 같은 목록이 보여요
  const storeId = (params.get('store') && db.stores.some(s => s.id === params.get('store')) ? params.get('store')! : menu?.storeId) ?? db.stores[0].id;
  const store = db.stores.find(s => s.id === storeId)!;
  const cats = db.categories.filter(c => c.storeId === storeId);
  const catParam = params.get('cat');
  const catId = (catParam && cats.some(c => c.id === catParam) ? catParam : menu?.storeId === storeId ? menu.categoryId : undefined) ?? cats[0]?.id ?? null;
  const category = cats.find(c => c.id === catId) ?? null;
  const status = params.get('status') as MenuState | null;
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [snack, setSnack] = useState<string | null>(null);
  const [catMenu, setCatMenu] = useState<{ cat: Category; el: HTMLElement } | null>(null);
  const [catDialog, setCatDialog] = useState<CatDialog | null>(null);
  const [groupMenu, setGroupMenu] = useState<{ group: OptionGroup; el: HTMLElement } | null>(null);
  const [groupDialog, setGroupDialog] = useState<GroupDialog | null>(null);
  const [menuDelete, setMenuDelete] = useState(false);

  const update = (patch: Record<string, string | null>, path?: string) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    if (path) { go(`${path}${next.toString() ? `?${next}` : ''}`); return; }
    withTransition(() => setParams(next, { replace: true }));
  };
  useEffect(() => { const id = setTimeout(() => { if ((params.get('q') ?? '') !== query) update({ q: query || null }); }, 0); return () => clearTimeout(id); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);
  // 다른 메뉴로 옮기면 열려 있던 창·메뉴는 닫아요
  useEffect(() => { setMenuDelete(false); setGroupDialog(null); setGroupMenu(null); }, [menuId]);

  const storeMenus = useMemo(() => db.menus.filter(m => m.storeId === storeId), [db.menus, storeId]);
  const counts = useMemo(() => Object.fromEntries(cats.map(c => [c.id, storeMenus.filter(m => m.categoryId === c.id).length])), [cats, storeMenus]);
  const catMenus = storeMenus.filter(m => m.categoryId === catId);
  const q = query.trim().toLowerCase();
  const rows = catMenus.filter(m => !status || menuState(m) === status).filter(m => !q || m.name.toLowerCase().includes(q));

  const qs = params.toString() ? `?${params.toString()}` : '';
  const openMenu = (m: Menu) => go(`/menus/${m.id}${tab === 'options' && menu ? '/options' : ''}${qs}`);
  const closeMenu = useCallback(() => go(`/menus${qs}`), [go, qs]);
  const addMenu = () => go(`/menus/new${qs}`);
  const changeTab = (t: MenuTab) => go(`/menus/${menuId}${t === 'options' ? '/options' : ''}${qs}`);
  const pickStore = (v: string) => update({ store: v === db.stores[0].id ? null : v, cat: null, status: null }, detailOpen ? '/menus' : undefined);
  const pickCat = (c: Category) => update({ cat: c.id === cats[0]?.id ? null : c.id });

  /** 보이는 목록 안에서 옮긴 자리를 전체 목록 자리로 바꿔요(고객 앱 메뉴판 순서) */
  const moveMenu = (list: Menu[]) => (id: string, to: number) => {
    const target = list[to];
    if (target) actions.moveMenu(id, getDB().menus.findIndex(m => m.id === target.id));
  };
  const moveCategory = (id: string, to: number) => {
    const target = cats[to];
    if (target) actions.moveCategory(id, getDB().categories.findIndex(c => c.id === target.id));
  };

  // ───────── 카테고리: 추가 ↔ 이름 바꾸기 ↔ 삭제(5.1.5~5.1.9) ─────────
  const closeCatDialog = () => withTransition(() => setCatDialog(null));
  const submitCategory = (name: string) => {
    if (!catDialog) return;
    withTransition(() => {
      if (catDialog.kind === 'add') actions.addCategory({ id: `cat-${Date.now().toString(36)}`, storeId, name });
      else actions.renameCategory(catDialog.cat.id, name);
      setCatDialog(null);
    });
  };
  const askDeleteCategory = (c: Category) => withTransition(() => setCatDialog({ kind: (counts[c.id] ?? 0) > 0 ? 'cannot' : 'delete', cat: c }));
  const deleteCategory = (c: Category) => {
    withTransition(() => {
      actions.deleteCategory(c.id);
      setCatDialog(null);
      setSnack(`${c.name} 카테고리를 삭제했어요`);
      if (c.id === catId) update({ cat: null });
    });
  };
  const catNames = (except?: string) => cats.filter(c => c.id !== except).map(c => c.name);

  // ───────── 메뉴: 추가 · 저장 · 삭제(5.1.10~5.1.13) ─────────
  const saveMenu = (draft: MenuDraft) => {
    const patch = { name: draft.name.trim(), description: draft.description.trim(), price: Number(draft.price), photo: draft.photo } as Partial<MenuWithPhoto>;
    if (menu) {
      actions.updateMenu(menu.id, patch);
      actions.moveMenuToCategory(menu.id, draft.categoryId);
      setSnack('저장했어요');
      go(`/menus${qs}`);
      return;
    }
    const id = `m-${Date.now().toString(36)}`;
    actions.addMenu({ id, storeId, categoryId: draft.categoryId, optionGroupIds: [], status: 'selling', visible: draft.visible, ...patch } as Menu);
    setSnack(`${eul(patch.name ?? '')} 추가했어요`);
    // 추가한 카테고리를 보여 줘요(맨 아래에 새 줄)
    const next = new URLSearchParams(params);
    if (draft.categoryId === cats[0]?.id) next.delete('cat'); else next.set('cat', draft.categoryId);
    go(`/menus${next.toString() ? `?${next}` : ''}`);
  };
  const deleteMenu = () => {
    if (!menu) return;
    actions.deleteMenu(menu.id);
    setMenuDelete(false);
    setSnack(`${eul(menu.name)} 삭제했어요`);
    go(`/menus${qs}`);
  };

  // ───────── 옵션 그룹: 추가 ↔ 삭제 · 연결 ↔ 빼기(5.1.14~5.1.17) ─────────
  const closeGroupDialog = () => withTransition(() => setGroupDialog(null));
  const saveGroup = (g: OptionGroup) => {
    withTransition(() => {
      actions.saveOptionGroup(g);
      if (menu && !menu.optionGroupIds.includes(g.id)) actions.updateMenu(menu.id, { optionGroupIds: [...menu.optionGroupIds, g.id] });
      setGroupDialog(null);
      setSnack('저장했어요');
    });
  };
  const deleteGroup = (g: OptionGroup) => withTransition(() => {
    actions.deleteOptionGroup(g.id);
    setGroupDialog(null);
    setSnack(`${g.name} 옵션 그룹을 삭제했어요`);
  });
  const detachGroup = (g: OptionGroup) => withTransition(() => {
    if (menu) actions.detachOptionGroup(menu.id, g.id);
    setGroupDialog(null);
    setSnack(`${g.name} 옵션 그룹을 뺐어요`);
  });
  const groupUsers = (g: OptionGroup) => db.menus.filter(m => m.optionGroupIds.includes(g.id)).length;

  // ───────── 공통 조각 ─────────
  const storeChip = (
    <ChipMenu label={store.name} selected options={db.stores.map(s => ({ value: s.id, label: s.name }))} value={storeId} onSelect={pickStore} />
  );
  const catLabel = (c: Category) => `${c.name} ${counts[c.id] ?? 0}`;
  const catChips = cats.map(c => (
    <Chip key={c.id} selected={c.id === catId} onClick={() => pickCat(c)}>{catLabel(c)}</Chip>
  ));
  const catChipMenu = category && (
    <ChipMenu label={catLabel(category)} selected options={cats.map(c => ({ value: c.id, label: catLabel(c) }))} value={catId} onSelect={v => pickCat(cats.find(c => c.id === v)!)} />
  );
  const statusChip = (
    <ChipMenu label={status ? MENU_STATE[status].label : '상태'} selected={!!status} options={MENU_STATE_OPTIONS} value={status} onSelect={v => update({ status: v === status ? null : v })} />
  );
  const search = (
    <TextInput
      value={query}
      onChange={setQuery}
      prefixIcon="search"
      placeholder="메뉴 이름으로 찾기"
      clearable
      aria-label="메뉴 찾기"
      wrapClassName="toolbar__search"
    />
  );
  const addMenuButton = <Button variant="brand-solid" size="l" disabled={!category} onClick={addMenu}>메뉴 추가</Button>;
  const empty = (
    <div className="menus__empty">
      {!category ? (
        <Result
          icon="coffee"
          title="아직 카테고리가 없어요"
          description="카테고리를 만들고 메뉴를 추가해 보세요."
          actions={bp === 'desktop' && !detailOpen ? undefined : <Button variant="brand-solid" size="m" onClick={() => withTransition(() => setCatDialog({ kind: 'add' }))}>카테고리 추가</Button>}
        />
      ) : catMenus.length === 0 ? (
        <Result icon="coffee" title={`${category.name}에 메뉴가 없어요`} description="메뉴를 추가하면 고객 앱 메뉴판에 보여요." actions={<Button variant="brand-solid" size="m" onClick={addMenu}>메뉴 추가</Button>} />
      ) : (
        <Result icon="search" title="메뉴를 찾지 못했어요" description={<>{category.name}에서 찾았어요.<br />다른 카테고리를 골라 보세요.</>} />
      )}
    </div>
  );
  const help = <p id="reorder-help" className="sr-only">끌거나 위아래 화살표 키로 순서를 바꿔요. 고객 앱 메뉴판도 같은 순서예요.</p>;
  const mobile = bp === 'mobile';
  const editing = groupDialog?.kind === 'edit' ? groupDialog : null;
  const editGroup = editing?.groupId ? db.optionGroups.find(g => g.id === editing.groupId) ?? null : null;
  const dialogs = (
    <>
      {catMenu && (
        <ActionMenu
          label={`${catMenu.cat.name} 카테고리`}
          anchor={catMenu.el}
          // Figma 5.1.5: 메뉴 오른쪽 끝 = ⋯ 오른쪽 − 24, 위 = ⋯ 위 − 56
          place={r => ({ left: r.right - 264, top: r.top - 56 })}
          onClose={() => setCatMenu(null)}
          items={[
            { label: '이름 바꾸기', icon: 'edit', onSelect: () => withTransition(() => setCatDialog({ kind: 'rename', cat: catMenu.cat })) },
            { label: '삭제하기', icon: 'trash', tone: 'critical', onSelect: () => askDeleteCategory(catMenu.cat) },
          ]}
        />
      )}
      {catDialog?.kind === 'add' && <CategoryDialog mode="add" taken={catNames()} mobile={mobile} onClose={closeCatDialog} onSubmit={submitCategory} />}
      {catDialog?.kind === 'rename' && <CategoryDialog mode="rename" initial={catDialog.cat.name} taken={catNames(catDialog.cat.id)} mobile={mobile} onClose={closeCatDialog} onSubmit={submitCategory} />}
      {catDialog?.kind === 'cannot' && (
        <ConfirmDialog
          single
          title={`${catDialog.cat.name} 카테고리를 삭제할 수 없어요`}
          description={`카테고리에 메뉴 ${counts[catDialog.cat.id] ?? 0}개가 있어요. 다른 카테고리로 옮기거나 삭제한 뒤 다시 시도해 주세요.`}
          confirmLabel="확인"
          mobile={mobile}
          onClose={closeCatDialog}
          onConfirm={closeCatDialog}
        />
      )}
      {catDialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`${catDialog.cat.name} 카테고리를 삭제할까요?`}
          description="비어 있는 카테고리예요. 삭제하면 되돌릴 수 없어요."
          confirmLabel="삭제하기"
          mobile={mobile}
          onClose={closeCatDialog}
          onConfirm={() => deleteCategory(catDialog.cat)}
        />
      )}
      {menu && menuDelete && (
        <ConfirmDialog
          title={`${eul(menu.name)} 삭제할까요?`}
          description={mobile ? '고객 앱에서 바로 사라지고 되돌릴 수 없어요.' : '고객 앱에서 바로 사라지고 되돌릴 수 없어요. 지난 주문 내역에는 그대로 남아요.'}
          callout={mobile ? undefined : '잠시 팔지 않을 거라면 [고객 앱에 메뉴 보여주기]를 끄면 돼요.'}
          confirmLabel="삭제하기"
          mobile={mobile}
          onClose={() => withTransition(() => setMenuDelete(false))}
          onConfirm={deleteMenu}
        />
      )}
      {groupMenu && (
        <ActionMenu
          label={`${groupMenu.group.name} 옵션 그룹`}
          anchor={groupMenu.el}
          // Figma 5.1.16: 메뉴 오른쪽 끝 = 줄 오른쪽 + 8, 위 = 줄 위 − 36
          place={r => ({ left: r.right - 232, top: r.top - 36 })}
          onClose={() => setGroupMenu(null)}
          items={[
            { label: '옵션 그룹 수정', icon: 'edit', onSelect: () => withTransition(() => setGroupDialog({ kind: 'edit', groupId: groupMenu.group.id })) },
            { label: '이 메뉴에서 빼기', icon: 'trash', tone: 'critical', onSelect: () => withTransition(() => setGroupDialog({ kind: 'detach', group: groupMenu.group, row: groupMenu.el })) },
          ]}
        />
      )}
      {editing && menu && (
        <OptionGroupDialog
          key={editing.groupId ?? 'new'}
          group={editGroup}
          storeId={storeId}
          mobile={mobile}
          onClose={closeGroupDialog}
          onSave={saveGroup}
          onDelete={editGroup ? () => withTransition(() => setGroupDialog({ kind: 'delete', group: editGroup })) : undefined}
        />
      )}
      {groupDialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`${groupDialog.group.name} 옵션 그룹을 삭제할까요?`}
          description={`이 그룹을 쓰는 메뉴 ${groupUsers(groupDialog.group)}개에서 모두 빠져요. 삭제하면 되돌릴 수 없어요.`}
          confirmLabel="삭제하기"
          mobile={mobile}
          // Figma 5.1.15 [닫기] → 5.1.14(옵션 그룹 창으로 돌아가요)
          onClose={() => withTransition(() => setGroupDialog({ kind: 'edit', groupId: groupDialog.group.id }))}
          onConfirm={() => deleteGroup(groupDialog.group)}
        />
      )}
      {groupDialog?.kind === 'detach' && menu && (
        <ConfirmDialog
          tone="brand"
          title={`${menu.name}에서 ${groupDialog.group.name} 옵션 그룹을 뺄까요?`}
          description="옵션 그룹은 그대로 남고, 이 메뉴의 옵션 화면에서만 사라져요."
          confirmLabel="빼기"
          mobile={mobile}
          // Figma 5.1.17 [닫기] → 5.1.16(메뉴를 다시 열어요)
          onClose={() => withTransition(() => {
            const { group, row } = groupDialog;
            setGroupDialog(null);
            if (row?.isConnected) setGroupMenu({ group, el: row });
          })}
          onConfirm={() => detachGroup(groupDialog.group)}
        />
      )}
    </>
  );
  const detailKey = `${menuId}`;

  // ───────── 모바일 ─────────
  if (mobile) {
    if (detailOpen) {
      return (
        <AdminLayout active="menus" mobileTitle={menu ? '메뉴' : '새 메뉴'} onBack={closeMenu}>
          <MobileMenuDetail key={detailKey} menu={menu} store={store} categories={cats} categoryId={catId ?? ''} onSave={saveMenu} onDelete={() => withTransition(() => setMenuDelete(true))} />
          {dialogs}
          {snack && <div className="snackbar-slot menus__snack--m-detail"><Snackbar message={snack} /></div>}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="menus">
        <div className="m-body menus-m-body">
          {search}
          <div className="m-filters">
            {storeChip}
            <span className="toolbar__divider menus__divider" />
            {catChips}
          </div>
          {rows.length === 0 ? empty : <MenuMobileList rows={rows} groups={db.optionGroups} onOpen={m => go(`/menus/${m.id}${qs}`)} onMove={moveMenu(rows)} />}
        </div>
        {category && (
          <button type="button" className="ds-btn ds-btn--xl ds-btn--brand-solid m-fab" aria-label="메뉴 추가" onClick={addMenu}>
            <Icon name="plus" size={24} />
          </button>
        )}
        {dialogs}
        {help}
        {snack && <div className="snackbar-slot menus__snack--m"><Snackbar message={snack} /></div>}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const narrow = detailOpen && !tablet; // 데스크톱에서 상세가 열리면 카테고리 판을 접고 위 칩으로 바꿔요
  const showCats = !tablet && !narrow;
  const columns: MenuColumn[] = narrow || tablet ? ['price', 'state', 'app'] : ['price', 'options', 'state', 'app'];
  const table = (
    <MenuTable
      rows={rows}
      groups={db.optionGroups}
      columns={columns}
      selectedId={menu && !tablet ? menu.id : null}
      onOpen={openMenu}
      onMove={moveMenu(rows)}
      empty={empty}
    />
  );

  return (
    <AdminLayout active="menus">
      <div className="split">
        {showCats && (
          <section className="menus-cats" aria-label="카테고리">
            <PageHead title="메뉴 관리" filters={storeChip} className="menus-cats__head" />
            <CategoryTable
              categories={cats}
              counts={counts}
              selectedId={catId}
              onSelect={pickCat}
              onMove={moveCategory}
              onMore={(c, el) => setCatMenu(cur => (cur?.cat.id === c.id ? null : { cat: c, el }))}
            />
            <Button variant="neutral-weak" size="l" prefixIcon="plus" fullWidth onClick={() => withTransition(() => setCatDialog({ kind: 'add' }))}>카테고리 추가</Button>
          </section>
        )}
        <section className="list-pane menus-list" aria-label="메뉴 목록">
          {showCats ? (
            <div className="toolbar">
              {statusChip}
              <div className="toolbar__spacer" />
              {search}
              {addMenuButton}
            </div>
          ) : (
            <PageHead
              title="메뉴 관리"
              right={<>{search}{addMenuButton}</>}
              filters={tablet
                ? <>{storeChip}<span className="toolbar__divider" />{catChips}</>
                : <>{storeChip}{catChipMenu}{statusChip}</>}
            />
          )}
          {table}
        </section>
        {detailOpen && (
          <DesktopMenuDetail
            key={detailKey}
            menu={menu}
            category={menu ? catOf(menu) : category}
            categories={cats}
            store={store}
            overlay={tablet}
            tab={tab}
            onTab={changeTab}
            onClose={closeMenu}
            onSave={saveMenu}
            onDelete={() => withTransition(() => setMenuDelete(true))}
            onOpenGroup={groupId => withTransition(() => setGroupDialog({ kind: 'edit', groupId }))}
            onGroupMenu={(group, el) => setGroupMenu({ group, el })}
            groups={db.optionGroups}
          />
        )}
      </div>
      {snack && <div className="menus__snack"><Snackbar message={snack} /></div>}
      {dialogs}
      {help}
    </AdminLayout>
  );
}

/** 상세 칸 상태(고칠 값) — 메뉴가 바뀌면 key로 새로 만들어요 */
function useDraft(menu: Menu | null, categoryId: string) {
  const [draft, setDraft] = useState<MenuDraft>(() => draftOf(menu, categoryId));
  const [errors, setErrors] = useState<DraftErrors>({});
  const onDraft = (p: Partial<MenuDraft>) => {
    setDraft(d => ({ ...d, ...p }));
    if (Object.keys(errors).length) setErrors(validate({ ...draft, ...p }));
  };
  const trySave = (save: (d: MenuDraft) => void) => {
    const e = validate(draft);
    setErrors(e);
    if (!Object.keys(e).length) save(draft);
  };
  // 저장된 메뉴의 고객 앱 스위치는 바로 반영(목록 스위치와 같은 값)
  const onVisible = (v: boolean) => { if (menu) actions.setMenuVisible(menu.id, v); };
  const shown = menu ? { ...draft, visible: menu.visible } : draft;
  return { draft: shown, errors, onDraft, trySave, onVisible };
}

function DesktopMenuDetail({ menu, category, categories, store, overlay, tab, onTab, onClose, onSave, onDelete, onOpenGroup, onGroupMenu, groups }: {
  menu: Menu | null;
  category: Category | null;
  categories: Category[];
  store: Store;
  overlay: boolean;
  tab: MenuTab;
  onTab: (t: MenuTab) => void;
  onClose: () => void;
  onSave: (d: MenuDraft) => void;
  onDelete: () => void;
  onOpenGroup: (id: string | null) => void;
  onGroupMenu: (g: OptionGroup, el: HTMLElement) => void;
  groups: OptionGroup[];
}) {
  const { draft, errors, onDraft, trySave, onVisible } = useDraft(menu, category?.id ?? '');
  // 새 메뉴(5.1.10)는 탭 없이 기본 정보만, 필수를 다 채우면 [추가하기]가 켜져요
  const footer = !menu
    ? <Button variant="brand-solid" size="l" fullWidth disabled={!filled(draft)} onClick={() => trySave(onSave)}>추가하기</Button>
    : tab === 'basic'
      ? (
        <div className="menu-footer">
          <Button variant="critical-weak" size="l" className="menu-footer__delete" onClick={onDelete}>삭제</Button>
          <Button variant="brand-solid" size="l" className="menu-footer__save" onClick={() => trySave(onSave)}>저장하기</Button>
        </div>
      )
      : undefined;
  return (
    <MenuPanel
      overlay={overlay}
      onClose={onClose}
      label={menu ? menu.name : '새 메뉴'}
      header={<MenuDetailHeader menu={menu} category={category} store={store} />}
      tabs={menu ? <MenuTabs value={tab} onChange={onTab} /> : undefined}
      footer={footer}
    >
      {tab === 'basic' || !menu
        ? <MenuBasicForm draft={draft} onDraft={onDraft} errors={errors} menu={menu} categories={categories} onVisible={onVisible} />
        : <MenuOptions menu={menu} groups={groups} onOpenGroup={onOpenGroup} onGroupMenu={onGroupMenu} />}
    </MenuPanel>
  );
}

/** 모바일 메뉴 상세(5.1.11 모바일) — 이름 · 카테고리 · 가격 + 고객 앱 스위치, 아래 [삭제 | 저장하기]. 옵션은 데스크톱에서 연결해요 */
function MobileMenuDetail({ menu, store, categories, categoryId, onSave, onDelete }: {
  menu: Menu | null;
  store: Store;
  categories: Category[];
  categoryId: string;
  onSave: (d: MenuDraft) => void;
  onDelete: () => void;
}) {
  const { draft, errors, onDraft, trySave, onVisible } = useDraft(menu, categoryId);
  const cat = categories.find(c => c.id === (menu?.categoryId ?? categoryId)) ?? null;
  return (
    <>
      <div className="m-detail menus-m-detail">
        <div className="menus-m-detail__titles">
          <MenuDetailHeader menu={menu} category={cat} store={store} mobile />
        </div>
        <div className="menus-m-detail__content">
          <div className="menus-m-detail__fields">
            <NameField draft={draft} onDraft={onDraft} errors={errors} />
            <CategoryField draft={draft} onDraft={onDraft} categories={categories} errors={errors} />
            <PriceField draft={draft} onDraft={onDraft} errors={errors} />
          </div>
          <section className="d-section menus-m-detail__app" aria-labelledby="m-app-title">
            <div className="d-section__head"><h3 id="m-app-title" className="d-section__title t-body-lg-bold">고객 앱</h3></div>
            <ShowInAppRow checked={draft.visible} onChange={v => { onDraft({ visible: v }); onVisible(v); }} />
          </section>
        </div>
      </div>
      <BottomCTA className="m-cta menus-m-cta">
        {menu ? (
          <>
            <Button variant="critical-weak" size="xl" className="menus-m-cta__delete" onClick={onDelete}>삭제</Button>
            <Button variant="neutral-weak" size="xl" className="menus-m-cta__save" onClick={() => trySave(onSave)}>저장하기</Button>
          </>
        ) : (
          <Button variant="brand-solid" size="xl" fullWidth disabled={!filled(draft)} onClick={() => trySave(onSave)}>추가하기</Button>
        )}
      </BottomCTA>
    </>
  );
}

const catOf = (m: Menu) => getDB().categories.find(c => c.id === m.categoryId) ?? null;
