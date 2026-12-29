// 아주 작은 상태 저장소 — 화면은 useDB()로 읽고, 바꾸는 건 actions로만 해요.
import { useSyncExternalStore } from 'react';
import { CAMPUSES, CATEGORIES, MENUS, OPTION_GROUPS, ORDERS, OWNERS, STORES } from './fixtures';
import { nowIso } from './clock';
import type { Campus, Category, Menu, OptionGroup, Order, Owner, Refund, Store } from './types';

export interface DB {
  campuses: Campus[];
  stores: Store[];
  owners: Owner[];
  orders: Order[];
  categories: Category[];
  menus: Menu[];
  optionGroups: OptionGroup[];
}

let db: DB = {
  campuses: CAMPUSES, stores: STORES, owners: OWNERS, orders: ORDERS,
  categories: CATEGORIES, menus: MENUS, optionGroups: OPTION_GROUPS,
};
const subs = new Set<() => void>();
function set(next: Partial<DB>) { db = { ...db, ...next }; subs.forEach(f => f()); }

const initialDb = db;

export function useDB(): DB {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => db, () => initialDb);
}
export const getDB = () => db;

export const sel = {
  campus: (id: string) => db.campuses.find(c => c.id === id)!,
  store: (id: string) => db.stores.find(s => s.id === id),
  owner: (id: string) => db.owners.find(o => o.id === id),
  order: (id: string) => db.orders.find(o => o.id === id),
  menu: (id: string) => db.menus.find(m => m.id === id),
};

export const actions = {
  // ── 3.1 주문 · 환불(B) ──
  /** 환불 한 번 더하기(전액 · 일부). 남은 금액이 0이 되면 상태가 '환불됨'으로 바뀌어요. 남은 금액보다 크면 무시해요.
   *  관리자 웹 · 사장님 앱 · PG 취소 모두 이걸로 들어와요(서버: POST /orders/:id/refunds). 정산은 이 기록에서 계산해요 */
  refundOrder(id: string, r: Omit<Refund, 'id' | 'at'> & { at?: string }) {
    set({
      orders: db.orders.map(o => {
        if (o.id !== id) return o;
        const left = o.amount - o.refunds.reduce((s, x) => s + x.amount, 0);
        if (r.amount <= 0 || r.amount > left) return o;
        const refund: Refund = { ...r, id: `rf-${o.id.replace(/^od-/, '')}-${o.refunds.length + 1}`, at: r.at ?? nowIso() };
        return { ...o, refunds: [...o.refunds, refund], status: r.amount === left ? 'refunded' : o.status };
      }),
    });
  },
  setMenuVisible(id: string, visible: boolean) {
    set({ menus: db.menus.map(m => (m.id === id ? { ...m, visible } : m)) });
  },
  updateMenu(id: string, patch: Partial<Menu>) {
    set({ menus: db.menus.map(m => (m.id === id ? { ...m, ...patch } : m)) });
  },
  addMenu(menu: Menu) { set({ menus: [...db.menus, menu] }); },
  saveOptionGroup(group: OptionGroup) {
    const exists = db.optionGroups.some(g => g.id === group.id);
    set({ optionGroups: exists ? db.optionGroups.map(g => (g.id === group.id ? group : g)) : [...db.optionGroups, group] });
  },
  moveMenu(id: string, toIndex: number) {
    const list = [...db.menus];
    const from = list.findIndex(m => m.id === id);
    if (from < 0) return;
    const [it] = list.splice(from, 1);
    list.splice(toIndex, 0, it);
    set({ menus: list });
  },
  setStoreVisible(id: string, visible: boolean) {
    set({ stores: db.stores.map(s => (s.id === id ? { ...s, visible } : s)) });
  },
  saveHours(id: string, hours: Store['hours']) {
    set({ stores: db.stores.map(s => (s.id === id ? { ...s, hours } : s)) });
  },
  unlockAccount(id: string) {
    set({ stores: db.stores.map(s => (s.id === id ? { ...s, account: 'normal', failedLogins: 0, lockedAt: undefined } : s)) });
  },
  addStore(store: Store) { set({ stores: [...db.stores, store] }); },
  // ── 2.2 사장님 ── (수수료율은 매장별 — src/data/stores.ts storeAreaActions.scheduleFee · cancelFee)
  /** PG [다시 확인] — 포트원에 연동 상태를 다시 물어본 시각(ISO)을 남겨요(가짜: 상태는 그대로) */
  recheckPg(ownerId: string, checkedAt: string) {
    set({ owners: db.owners.map(o => (o.id === ownerId ? { ...o, pgCheckedAt: checkedAt } : o)) });
  },
  /** 사장님 정보 바꾸기(v3: 사업자 정보 수정 · PG 연동 · 거래 정지/다시 시작) — 뜻은 src/data/owners.ts가 묶어요 */
  updateOwner(ownerId: string, patch: Partial<Owner>) {
    set({ owners: db.owners.map(o => (o.id === ownerId ? { ...o, ...patch } : o)) });
  },
  // ── 2.3 매장 ──
  updateStore(id: string, patch: Partial<Store>) {
    set({ stores: db.stores.map(s => (s.id === id ? { ...s, ...patch } : s)) });
  },
  /** 매장 등록 6/6 — 사장님(2단계에서 만든)과 매장을 같이 넣어요 */
  registerStore(store: Store, owner: Owner) {
    set({ stores: [...db.stores, store], owners: [...db.owners, owner] });
  },
  // ── 5. 메뉴 ──
  /** 카테고리 순서 바꾸기(고객 앱 메뉴판도 같은 순서) — toIndex = 전체 목록에서 놓을 자리 */
  moveCategory(id: string, toIndex: number) {
    const list = [...db.categories];
    const from = list.findIndex(c => c.id === id);
    if (from < 0) return;
    const [it] = list.splice(from, 1);
    list.splice(toIndex, 0, it);
    set({ categories: list });
  },
  addCategory(category: Category) { set({ categories: [...db.categories, category] }); },
  // ── 5.1 메뉴 · 보완(12/03): 추가 ↔ 이름 바꾸기 ↔ 삭제 ──
  renameCategory(id: string, name: string) {
    set({ categories: db.categories.map(c => (c.id === id ? { ...c, name } : c)) });
  },
  /** 빈 카테고리만 지워요(메뉴가 있으면 화면에서 막아요 — 5.1.8) */
  deleteCategory(id: string) {
    if (db.menus.some(m => m.categoryId === id)) return;
    set({ categories: db.categories.filter(c => c.id !== id) });
  },
  deleteMenu(id: string) { set({ menus: db.menus.filter(m => m.id !== id) }); },
  /** 카테고리를 바꾸면 새 카테고리 맨 아래로 옮겨요(전체 목록 끝 = 그 카테고리 마지막) */
  moveMenuToCategory(id: string, categoryId: string) {
    const it = db.menus.find(m => m.id === id);
    if (!it || it.categoryId === categoryId) return;
    set({ menus: [...db.menus.filter(m => m.id !== id), { ...it, categoryId }] });
  },
  /** 옵션 그룹 삭제 — 이 그룹을 쓰는 메뉴에서도 모두 빠져요(5.1.15) */
  deleteOptionGroup(id: string) {
    set({
      optionGroups: db.optionGroups.filter(g => g.id !== id),
      menus: db.menus.map(m => (m.optionGroupIds.includes(id) ? { ...m, optionGroupIds: m.optionGroupIds.filter(g => g !== id) } : m)),
    });
  },
  /** 이 메뉴에서만 빼기 — 그룹은 그대로 남아요(5.1.17) */
  detachOptionGroup(menuId: string, groupId: string) {
    set({ menus: db.menus.map(m => (m.id === menuId ? { ...m, optionGroupIds: m.optionGroupIds.filter(g => g !== groupId) } : m)) });
  },
  // ── 2.1 학교(src/data/schools.ts가 불러요) — 새 학교도 매장 등록·주문 학교 칩에 보이게 ──
  addCampus(campus: Campus) { set({ campuses: [...db.campuses, campus] }); },
  updateCampus(campus: Campus) { set({ campuses: db.campuses.map(c => (c.id === campus.id ? campus : c)) }); },
  removeCampus(id: string) { set({ campuses: db.campuses.filter(c => c.id !== id) }); },
};
