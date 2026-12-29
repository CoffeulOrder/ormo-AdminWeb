import { won } from '../../data/format';
import type { BadgeTone } from '../../ds/Badge';
import type { Menu, OptionGroup } from '../../data/types';

/** 관리자 웹 메뉴 상태 — 고객 앱 스위치를 끄면 '숨김'이 먼저, 품절은 사장님 웹에서 바꿔요 */
export type MenuState = 'selling' | 'soldout' | 'hidden';
export const menuState = (m: Pick<Menu, 'visible' | 'status'>): MenuState => (!m.visible ? 'hidden' : m.status === 'soldout' ? 'soldout' : 'selling');
export const MENU_STATE: Record<MenuState, { label: string; tone: BadgeTone }> = {
  selling: { label: '판매 중', tone: 'positive' },
  soldout: { label: '품절', tone: 'critical' },
  hidden: { label: '숨김', tone: 'neutral' },
};
export const MENU_STATE_OPTIONS = (Object.keys(MENU_STATE) as MenuState[]).map(k => ({ value: k, label: MENU_STATE[k].label }));

/** 메뉴에 붙은 옵션 그룹 이름: '사이즈 · 샷 · 시럽' (표에선 '샷 추가'를 '샷'으로 줄여요) */
export const optionNames = (m: Menu, groups: OptionGroup[]) =>
  m.optionGroupIds.map(id => groups.find(g => g.id === id)?.name.replace(/ 추가$/, '')).filter(Boolean).join(' · ');

/** 옵션 그룹 한 줄 설명: '필수 · 1개 · 기본 · 사이즈업 +900원 · 두 배 +1,800원' */
export const groupSummary = (g: OptionGroup) =>
  [g.required ? '필수 · 1개' : `선택 · 최대 ${g.max ?? g.choices.length}개`, ...g.choices.map(c => (c.price ? `${c.name} +${won(c.price)}` : c.name))].join(' · ');

/** 숫자만 남겨요('2,500원' → '2500') */
export const digits = (v: string) => v.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '');
/** 입력칸 금액 표시: '2500' → '2,500' */
export const priceInput = (v: string) => (v === '' ? '' : Number(v).toLocaleString('ko-KR'));

/** 사진(베타는 사진 없이 — MVP 여유 시). 서버가 붙기 전엔 메뉴 객체에 주소만 붙여 둬요 */
export type MenuWithPhoto = Menu & { photo?: string };

export const MENU_NAME_MAX = 20;
export const MENU_DESC_MAX = 40;

/** 받침에 맞춘 조사: eul('아메리카노') → '아메리카노를', eul('마들렌') → '마들렌을' */
export const eul = (word: string) => {
  const c = word.trim().charCodeAt(word.trim().length - 1);
  const hasBatchim = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? '을' : '를'}`;
};
