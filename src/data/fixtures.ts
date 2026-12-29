// 베타 전 가짜 데이터 — 값은 Figma 관리자 웹 화면에 적힌 그대로예요.
// 실제 서버가 붙으면 src/data/api.ts 의 함수만 바꾸면 돼요.
import type { Campus, Category, Menu, OptionGroup, Order, Owner, Store, BusinessHour } from './types';
// 날짜: DATA_BASE(12월 1일 14:20) 기준 ISO를 at()으로 감싸요 — 화면 글은 clock.ts 함수로
// 매장·사장님(C 담당) = atBase · 주문(B 담당) = atOrder + 주문번호 앞자리 mmdd()
import { at as atBase, at as atOrder, mmdd } from './clock';

export const CAMPUSES: Campus[] = [
  { id: 'c-sn', school: '을지대학교', schoolShort: '을지대', name: '성남캠퍼스', short: '성남' },
  { id: 'c-uj', school: '을지대학교', schoolShort: '을지대', name: '의정부캠퍼스', short: '의정부' },
];

const weekday = (to: string): BusinessHour[] => [
  { day: '월', open: true, from: '08:30', to: '19:00' },
  { day: '화', open: true, from: '08:30', to: '19:00' },
  { day: '수', open: true, from: '08:30', to: '19:00' },
  { day: '목', open: true, from: '08:30', to: '19:00' },
  { day: '금', open: true, from: '08:30', to },
  { day: '토', open: false, from: '', to: '' },
  { day: '일', open: false, from: '', to: '' },
  { day: '공휴일', open: false, from: '', to: '' },
];

export const STORES: Store[] = [
  {
    id: 's-bs', name: '범석관 카페', campusId: 'c-sn', ownerId: 'o-kjh', location: '범석관 1층',
    address: '경기도 성남시 수정구 산성대로 553 범석관 1층', pickupGuide: '',
    status: 'open', visible: true, account: 'normal', accountId: 'ormo_bs01', lastLoginAt: atBase('2026-12-01T08:02'), passwordChangedAt: atBase('2026-11-02T11:00'), failedLogins: 0,
    todayOrders: 42, hours: weekday('17:00'),
  },
  {
    id: 's-nm', name: '뉴밀레니엄관 카페', campusId: 'c-sn', ownerId: 'o-psj', location: '뉴밀레니엄관 1층',
    address: '경기도 성남시 수정구 산성대로 553 뉴밀레니엄관 1층', pickupGuide: '',
    status: 'paused', visible: true, account: 'locked', accountId: 'ormo_nm02', lastLoginAt: atBase('2026-12-01T12:31'), passwordChangedAt: atBase('2026-11-03T11:00'), failedLogins: 5, lockedAt: atBase('2026-12-01T12:40'),
    todayOrders: 18, hours: weekday('17:00'),
  },
  {
    id: 's-hs', name: '학생식당 카페', campusId: 'c-sn', ownerId: 'o-cyn', location: '학생식당 1층',
    address: '경기도 성남시 수정구 산성대로 553 학생식당 1층', pickupGuide: '',
    status: 'open', visible: true, account: 'normal', accountId: 'ormo_hs03', lastLoginAt: atBase('2026-12-01T07:55'), passwordChangedAt: atBase('2026-11-10T13:00'), failedLogins: 0,
    todayOrders: 27, hours: weekday('17:00'),
  },
  {
    id: 's-hh', name: '학생회관 카페', campusId: 'c-uj', ownerId: 'o-lhn', location: '학생회관 1층',
    address: '경기도 의정부시 서부로 545 학생회관 1층', pickupGuide: '',
    status: 'closed', visible: false, account: 'first-login', accountId: 'ormo_hh04', lastLoginAt: null, passwordChangedAt: null, failedLogins: 0,
    todayOrders: 0, hours: weekday('17:00'),
  },
];

export const OWNERS: Owner[] = [
  { id: 'o-kjh', name: '김지현', storeId: 's-bs', phone: '010-2412-5678', bizNo: '123-45-67890', ecommerceNo: '2026-성남수정-0123', address: '경기도 성남시 수정구 산성대로 553 범석관 1층', pg: 'linked', pgMid: 'MOI_ormo_bs01', pgCheckedAt: atBase('2026-12-01T09:00'), registeredAt: atBase('2026-11-02T10:20') },
  { id: 'o-psj', name: '박서준', storeId: 's-nm', phone: '010-3381-1203', bizNo: '234-56-78901', ecommerceNo: '2026-성남수정-0456', address: '경기도 성남시 수정구 산성대로 553 뉴밀레니엄관 1층', pg: 'error', pgMid: 'MOI_ormo_nm02', pgCheckedAt: atBase('2026-11-30T09:00'), registeredAt: atBase('2026-11-03T10:00') },
  { id: 'o-cyn', name: '최유나', storeId: 's-hs', phone: '010-5520-4410', bizNo: '456-78-90123', ecommerceNo: '2026-성남수정-0152', address: '경기도 성남시 수정구 산성대로 553 학생식당 1층', pg: 'linked', pgMid: 'MOI_ormo_hs03', pgCheckedAt: atBase('2026-12-01T09:00'), registeredAt: atBase('2026-11-10T11:00') },
  { id: 'o-lhn', name: '이하늘', storeId: 's-hh', phone: '010-7764-9921', bizNo: '345-67-89012', ecommerceNo: null, address: '경기도 의정부시 서부로 545 학생회관 1층', pg: 'none', pgMid: '-', pgCheckedAt: null, registeredAt: atBase('2026-11-20T15:30') },
];

// ── 3.1 주문(B 담당) ──
// 시각은 DATA_BASE(12월 1일 14:20) 기준으로 적고 at()으로 옮겨요. Figma 3.1 v2(11월 24일 화면)의 주문을 7일 뒤로 옮겨 적었어요 —
// 비교 도구가 now=2026-11-24T14:20으로 열면 at()이 7일 당겨서 시안과 같은 '오늘 13:10 · 11월 23일 12:48'이 나와요.
// 주문번호 앞자리(mmdd)는 주문 날짜에서 만들어요. id는 바뀌지 않는 열쇠예요(날짜·순번과 상관없어요).
// 회원은 memberId로만 이어요(이름·이메일은 src/data/members.ts 원본). 환불은 refunds[](여러 번 · 일부 금액).
const card = (c: string) => ({ card: c, pg: 'KG이니시스' });
type OrderInput = Omit<Order, 'orderNo' | 'refunds'> & { refunds?: Order['refunds'] };
function order(o: OrderInput): Order {
  const t = (v?: string) => (v ? atOrder(v) : undefined);
  const placedAt = atOrder(o.placedAt);
  return {
    ...o, placedAt, acceptedAt: t(o.acceptedAt), doneAt: t(o.doneAt), pickedAt: t(o.pickedAt),
    orderNo: `${mmdd(placedAt)}-${String(o.number).padStart(4, '0')}`,
    refunds: (o.refunds ?? []).map(r => ({ ...r, at: atOrder(r.at) })),
  };
}

export const ORDERS: Order[] = [
  // Figma 3.1.1 목록 8줄(최근 7일) — 12월 1일(오늘) · 11월 30일 · 11월 29일
  order({ id: 'od-0032', number: 32, storeId: 's-bs', memberId: 'mb-1025', items: [{ menu: '아이스티', qty: 1, options: 'ICE', price: 3000 }], amount: 3000, status: 'making', placedAt: '2026-12-01T13:10', acceptedAt: '2026-12-01T13:11', payment: card('현대카드 ****8810') }),
  order({ id: 'od-0031', number: 31, storeId: 's-bs', memberId: 'mb-1025', items: [{ menu: '아메리카노', qty: 2, options: 'ICE · 오리지널 원두', price: 5000 }, { menu: '마들렌', qty: 1, options: '', price: 3400 }], amount: 8400, status: 'picked', placedAt: '2026-12-01T13:05', acceptedAt: '2026-12-01T13:06', doneAt: '2026-12-01T13:12', pickedAt: '2026-12-01T13:15', payment: card('현대카드 ****8810') }),
  order({ id: 'od-0025', number: 25, storeId: 's-bs', memberId: 'mb-1024', items: [{ menu: '카페라떼', qty: 2, options: 'HOT · 오리지널 원두', price: 7000 }], amount: 7000, status: 'picked', placedAt: '2026-11-30T12:48', acceptedAt: '2026-11-30T12:49', doneAt: '2026-11-30T12:55', pickedAt: '2026-11-30T13:02', payment: card('신한카드 ****1234') }),
  order({ id: 'od-0024', number: 24, storeId: 's-nm', memberId: 'mb-1030', items: [{ menu: '아메리카노', qty: 1, options: 'ICE · 오리지널 원두', price: 2500 }, { menu: '쿠키', qty: 1, options: '', price: 2500 }], amount: 5000, status: 'unclaimed', placedAt: '2026-11-30T12:40', acceptedAt: '2026-11-30T12:41', doneAt: '2026-11-30T12:47', payment: card('국민카드 ****2207') }),
  order({ id: 'od-0023', number: 23, storeId: 's-bs', memberId: 'mb-1030', items: [{ menu: '돌체라떼', qty: 1, options: 'ICE', price: 4500 }], amount: 4500, status: 'customer-cancel', placedAt: '2026-11-30T12:31', payment: card('삼성카드 ****3319') }),
  order({ id: 'od-0021', number: 21, storeId: 's-nm', memberId: 'mb-1025', items: [{ menu: '카페라떼', qty: 1, options: 'HOT', price: 3500 }], amount: 3500, status: 'rejected', placedAt: '2026-11-30T11:58', payment: card('신한카드 ****7745') }),
  order({ id: 'od-0019', number: 19, storeId: 's-bs', memberId: 'mb-1025', items: [{ menu: '바닐라라떼', qty: 1, options: 'ICE', price: 4000 }], amount: 4000, status: 'auto-cancel', placedAt: '2026-11-29T15:12', payment: card('우리카드 ****0921') }),
  order({ id: 'od-0018', number: 18, storeId: 's-hh', memberId: 'mb-1102', items: [{ menu: '아이스티', qty: 1, options: 'ICE', price: 3000 }], amount: 3000, status: 'refunded', placedAt: '2026-11-29T14:55', acceptedAt: '2026-11-29T14:56', doneAt: '2026-11-29T15:01', pickedAt: '2026-11-29T15:04', payment: card('하나카드 ****6602'),
    refunds: [{ id: 'rf-0018-1', amount: 3000, at: '2026-11-29T16:10', reason: '음료가 잘못 나왔어요', memo: '', source: 'admin-web', by: '가을' }] }),
  // 회원 주문 이력(Figma 4.1.2 느긋한 라떼 · 12월 1일 화면) — 최근 7일 밖이라 주문 조회 기본 목록엔 안 보여요
  order({ id: 'od-0041', number: 41, storeId: 's-hs', memberId: 'mb-1024', items: [{ menu: '아메리카노', qty: 1, options: 'ICE', price: 2500 }], amount: 2500, status: 'picked', placedAt: '2026-11-21T09:12', acceptedAt: '2026-11-21T09:13', doneAt: '2026-11-21T09:17', pickedAt: '2026-11-21T09:20', payment: card('신한카드 ****1234') }),
  order({ id: 'od-0037', number: 37, storeId: 's-bs', memberId: 'mb-1024', items: [{ menu: '바닐라라떼', qty: 1, options: 'ICE', price: 4000 }], amount: 4000, status: 'unclaimed', placedAt: '2026-11-18T15:30', acceptedAt: '2026-11-18T15:31', doneAt: '2026-11-18T15:37', payment: card('신한카드 ****1234') }),
  // 다른 회원 이력 — 영구 정지(11월 20일) · 탈퇴(11월 25일) 전에 한 주문
  order({ id: 'od-0015', number: 15, storeId: 's-bs', memberId: 'mb-1105', items: [{ menu: '바닐라라떼', qty: 1, options: 'HOT', price: 4000 }], amount: 4000, status: 'unclaimed', placedAt: '2026-11-14T12:20', acceptedAt: '2026-11-14T12:21', doneAt: '2026-11-14T12:27', payment: card('비씨카드 ****4410') }),
  order({ id: 'od-0022', number: 22, storeId: 's-nm', memberId: 'mb-1108', items: [{ menu: '아메리카노', qty: 1, options: 'ICE', price: 2300 }], amount: 2300, status: 'picked', placedAt: '2026-11-12T10:40', acceptedAt: '2026-11-12T10:41', doneAt: '2026-11-12T10:45', pickedAt: '2026-11-12T10:49', payment: card('롯데카드 ****3087') }),
  order({ id: 'od-0009', number: 9, storeId: 's-bs', memberId: 'mb-1108', items: [{ menu: '카페라떼', qty: 1, options: 'ICE', price: 3500 }], amount: 3500, status: 'picked', placedAt: '2026-11-09T09:05', acceptedAt: '2026-11-09T09:06', doneAt: '2026-11-09T09:11', pickedAt: '2026-11-09T09:14', payment: card('롯데카드 ****3087') }),
  // 10월 주문 — 정산이 확정(11월 5일)된 달. 관리자 웹에서는 환불 못 해요(3.1.5)
  order({ id: 'od-0012', number: 12, storeId: 's-bs', memberId: 'mb-1025', items: [{ menu: '아메리카노', qty: 1, options: 'ICE · 오리지널 원두', price: 2500 }], amount: 2500, status: 'picked', placedAt: '2026-10-30T13:20', acceptedAt: '2026-10-30T13:21', doneAt: '2026-10-30T13:26', pickedAt: '2026-10-30T13:31', payment: card('국민카드 ****5521') }),
  // 10월 확정 뒤 사장님 앱에서 부분 환불(11월 6일) → 10월 정산서는 그대로, 11월 초안에 '10월 조정'으로 빠져요
  order({ id: 'od-0027', number: 27, storeId: 's-nm', memberId: 'mb-1025', items: [{ menu: '아메리카노', qty: 2, options: 'ICE', price: 4600 }], amount: 4600, status: 'picked', placedAt: '2026-10-29T16:40', acceptedAt: '2026-10-29T16:41', doneAt: '2026-10-29T16:46', pickedAt: '2026-10-29T16:50', payment: card('국민카드 ****5521'),
    refunds: [{ id: 'rf-0027-1', amount: 2300, at: '2026-11-06T10:30', reason: '한 잔이 덜 나왔어요', memo: '한 잔 값을 돌려드렸어요', source: 'owner-app', by: '박서준 사장님' }] }),
];

/** 페이지 번호 끝(54) — Figma 표 아래 '1 2 3 … 54'. 실제 서버는 전체 건수에서 계산 */
export const ORDER_PAGES = 54;

export const CATEGORIES: Category[] = [
  { id: 'cat-coffee', storeId: 's-bs', name: '커피' },
  { id: 'cat-noncoffee', storeId: 's-bs', name: '논커피' },
  { id: 'cat-tea', storeId: 's-bs', name: '티' },
  { id: 'cat-dessert', storeId: 's-bs', name: '디저트' },
];

export const OPTION_GROUPS: OptionGroup[] = [
  { id: 'og-size', storeId: 's-bs', name: '사이즈', required: true, multiple: false, choices: [
    { id: 'oc-basic', name: '기본', price: 0, isDefault: true },
    { id: 'oc-up', name: '사이즈업', price: 900, isDefault: false },
    { id: 'oc-double', name: '두 배', price: 1800, isDefault: false },
  ] },
  { id: 'og-shot', storeId: 's-bs', name: '샷 추가', required: false, multiple: true, max: 2, choices: [
    { id: 'oc-1shot', name: '1샷', price: 900, isDefault: false },
    { id: 'oc-2shot', name: '2샷', price: 1200, isDefault: false },
  ] },
  { id: 'og-syrup', storeId: 's-bs', name: '시럽', required: false, multiple: false, max: 1, choices: [
    { id: 'oc-vanilla', name: '바닐라 시럽', price: 1600, isDefault: false },
  ] },
];

const m = (id: string, name: string, description: string, price: number, opts: string[], extra: Partial<Menu> = {}): Menu => ({
  id, storeId: 's-bs', categoryId: 'cat-coffee', name, description, price, optionGroupIds: opts, status: 'selling', visible: true, ...extra,
});

export const MENUS: Menu[] = [
  m('m-americano', '아메리카노', '깔끔하고 산뜻한 기본 커피예요', 2500, ['og-size', 'og-shot', 'og-syrup']),
  m('m-latte', '카페라떼', '고소한 우유에 에스프레소를 더했어요', 3500, ['og-size', 'og-shot', 'og-syrup']),
  m('m-vanilla', '바닐라라떼', '바닐라 시럽으로 달콤해요', 4000, ['og-size', 'og-shot'], { status: 'soldout' }),
  m('m-dolce', '돌체라떼', '연유로 부드럽게 달콤해요', 4500, ['og-size', 'og-shot']),
  m('m-coldbrew', '콜드브루', '천천히 우려 깔끔해요', 4000, ['og-size']),
  m('m-cappuccino', '카푸치노', '우유 거품을 듬뿍 올렸어요', 3500, ['og-size', 'og-shot'], { visible: false }),
  m('m-einspanner', '아인슈페너', '크림을 올린 진한 커피예요', 4500, ['og-shot']),
  m('m-espresso', '에스프레소', '진하게 한 잔', 2000, ['og-shot']),
  // 논커피 5 · 티 4 · 디저트 3 (칩 숫자와 같게)
  m('m-choco', '초코라떼', '진한 초콜릿 우유예요', 4000, ['og-size'], { categoryId: 'cat-noncoffee' }),
  m('m-greentea-latte', '녹차라떼', '쌉싸름한 녹차에 우유를 더했어요', 4000, ['og-size'], { categoryId: 'cat-noncoffee' }),
  m('m-strawberry', '딸기라떼', '딸기 청이 들어가요', 4500, ['og-size'], { categoryId: 'cat-noncoffee' }),
  m('m-sweetpotato', '고구마라떼', '달콤한 고구마 우유예요', 4500, ['og-size'], { categoryId: 'cat-noncoffee' }),
  m('m-milk', '우유', '차갑거나 따뜻하게', 2500, ['og-size'], { categoryId: 'cat-noncoffee' }),
  m('m-icetea', '아이스티', '복숭아 아이스티예요', 3000, ['og-size'], { categoryId: 'cat-tea' }),
  m('m-chamomile', '캐모마일', '은은한 꽃 향 차예요', 3000, [], { categoryId: 'cat-tea' }),
  m('m-earlgrey', '얼그레이', '베르가못 향 홍차예요', 3000, [], { categoryId: 'cat-tea' }),
  m('m-yuja', '유자차', '새콤달콤한 유자차예요', 3500, [], { categoryId: 'cat-tea' }),
  m('m-madeleine', '마들렌', '버터 향 가득한 구움과자예요', 3400, [], { categoryId: 'cat-dessert' }),
  m('m-cookie', '쿠키', '초코칩이 콕콕 박혔어요', 2500, [], { categoryId: 'cat-dessert' }),
  m('m-cheesecake', '치즈케이크', '꾸덕한 뉴욕 치즈케이크예요', 5500, [], { categoryId: 'cat-dessert' }),
];

// ── 2.3 매장 ──
/** 서버가 만든 임시 비밀번호(시안 값, 2.3.5). 없는 매장은 화면에서 새로 만들어요 */
export const TEMP_PASSWORDS: Record<string, string> = { 's-nm': 'K7m2 Qx9p' };
/** 캠퍼스 기본 주소 — 매장 주소 = 이 주소 + 위치(2.3.7 미리보기 '산성대로 553 중앙도서관 1층') */
export const CAMPUS_ADDRESS: Record<string, string> = { 'c-sn': '경기도 성남시 수정구 산성대로 553', 'c-uj': '경기도 의정부시 서부로 545' };
/** 매장 등록 PG — 하나(포트원 V2 · KG이니시스, D-13) */
export const PG_NAME = 'KG이니시스';

// ── 5. 메뉴: 다른 매장 카테고리·메뉴(매장 바꾸기 칩으로 봐요) ──
// Figma 시안엔 범석관 카페만 있어서 가짜 값이에요. 학생회관 카페는 첫 로그인 전이라 아직 메뉴가 없어요.
// 5.1.4 v3: 빈 카테고리 예시 '시즌 한정 0'(이름 바꾸기·삭제 확인용)
CATEGORIES.push({ id: 'cat-season', storeId: 's-bs', name: '시즌 한정' });
CATEGORIES.push(
  { id: 'cat-nm-coffee', storeId: 's-nm', name: '커피' },
  { id: 'cat-nm-noncoffee', storeId: 's-nm', name: '논커피' },
  { id: 'cat-nm-dessert', storeId: 's-nm', name: '디저트' },
  { id: 'cat-hs-coffee', storeId: 's-hs', name: '커피' },
  { id: 'cat-hs-drink', storeId: 's-hs', name: '음료' },
);
OPTION_GROUPS.push(
  { id: 'og-nm-size', storeId: 's-nm', name: '사이즈', required: true, multiple: false, choices: [
    { id: 'oc-nm-basic', name: '기본', price: 0, isDefault: true },
    { id: 'oc-nm-up', name: '사이즈업', price: 800, isDefault: false },
  ] },
  { id: 'og-nm-shot', storeId: 's-nm', name: '샷 추가', required: false, multiple: true, max: 1, choices: [
    { id: 'oc-nm-1shot', name: '1샷', price: 500, isDefault: false },
  ] },
  { id: 'og-hs-size', storeId: 's-hs', name: '사이즈', required: true, multiple: false, choices: [
    { id: 'oc-hs-basic', name: '기본', price: 0, isDefault: true },
    { id: 'oc-hs-up', name: '사이즈업', price: 700, isDefault: false },
  ] },
);
MENUS.push(
  m('m-nm-americano', '아메리카노', '고소한 원두로 내렸어요', 2300, ['og-nm-size', 'og-nm-shot'], { storeId: 's-nm', categoryId: 'cat-nm-coffee' }),
  m('m-nm-latte', '카페라떼', '우유를 듬뿍 넣었어요', 3300, ['og-nm-size', 'og-nm-shot'], { storeId: 's-nm', categoryId: 'cat-nm-coffee' }),
  m('m-nm-coldbrew', '콜드브루', '천천히 우려 깔끔해요', 3800, ['og-nm-size'], { storeId: 's-nm', categoryId: 'cat-nm-coffee', status: 'soldout' }),
  m('m-nm-icetea', '아이스티', '복숭아 아이스티예요', 2800, ['og-nm-size'], { storeId: 's-nm', categoryId: 'cat-nm-noncoffee' }),
  m('m-nm-choco', '초코라떼', '진한 초콜릿 우유예요', 3800, ['og-nm-size'], { storeId: 's-nm', categoryId: 'cat-nm-noncoffee' }),
  m('m-nm-cookie', '쿠키', '초코칩이 콕콕 박혔어요', 2500, [], { storeId: 's-nm', categoryId: 'cat-nm-dessert' }),
  m('m-nm-scone', '스콘', '버터 향이 진해요', 3000, [], { storeId: 's-nm', categoryId: 'cat-nm-dessert', visible: false }),
  m('m-hs-americano', '아메리카노', '든든한 한 잔', 2000, ['og-hs-size'], { storeId: 's-hs', categoryId: 'cat-hs-coffee' }),
  m('m-hs-latte', '카페라떼', '부드러운 우유 커피예요', 3000, ['og-hs-size'], { storeId: 's-hs', categoryId: 'cat-hs-coffee' }),
  m('m-hs-icetea', '아이스티', '달콤한 복숭아 맛이에요', 2500, [], { storeId: 's-hs', categoryId: 'cat-hs-drink' }),
  m('m-hs-lemonade', '레몬에이드', '상큼한 탄산 음료예요', 3000, [], { storeId: 's-hs', categoryId: 'cat-hs-drink' }),
);
