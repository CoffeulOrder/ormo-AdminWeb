export type ID = string;

export interface Campus {
  id: ID;
  school: string; // 을지대학교
  schoolShort: string; // 을지대
  name: string; // 성남캠퍼스
  short: string; // 성남
}

export type StoreStatus = 'open' | 'paused' | 'closed' | 'ended'; // ended = 관리자가 영업 종료(2.3.14, 명세 영업종료)
export type AccountState = 'normal' | 'locked' | 'first-login';

export interface BusinessHour {
  day: string; // 월 … 일 · 공휴일
  open: boolean;
  from: string; // 08:30
  to: string; // 18:00
}

export interface Store {
  id: ID;
  name: string;
  campusId: ID;
  ownerId: ID;
  location: string; // 범석관 1층
  address: string;
  pickupGuide: string;
  status: StoreStatus;
  visible: boolean;
  account: AccountState;
  accountId: string; // 지점 계정 아이디
  /** 마지막 로그인 ISO — 로그인 전이면 null(화면 '오늘 12:31' = clock rel()) */
  lastLoginAt: string | null;
  /** 비밀번호를 바꾼 시각 ISO — 첫 로그인 전이면 null(화면 '11월 3일' = clock md()) */
  passwordChangedAt: string | null;
  failedLogins: number;
  /** 잠긴 시각 ISO */
  lockedAt?: string;
  todayOrders: number;
  hours: BusinessHour[];
}

export type PgState = 'linked' | 'error' | 'none';

export interface Owner {
  id: ID;
  name: string;
  storeId: ID;
  phone: string;
  bizNo: string;
  ecommerceNo: string | null;
  address: string;
  // 수수료율은 매장별이에요(12/01 결정) — src/data/stores.ts storeFee(storeId). 사장님에는 두지 않아요
  pg: PgState;
  pgMid: string;
  /** PG 연동을 마지막으로 확인한 시각 ISO — 연동 전이면 null */
  pgCheckedAt: string | null;
  /** 등록 시각 ISO(화면 '2026.11.02' = clock ymdDot()) */
  registeredAt: string;
  // ── 2.2 사장님 v3(12/01 보완) — 없으면 기본값(src/data/owners.ts) ──
  /** 거래 상태: 정상 · 거래 정지(명세 상태값) — 없으면 정상 */
  status?: OwnerStatus;
  /** 거래 정지 기록(2.2.10 Callout: 일시 · 사유 · 처리자) — at은 ISO */
  suspension?: { at: string; reason: string; by: string };
  /** 사업자 상호(판매자 정보) — 없으면 매장 이름 */
  bizName?: string;
  /** 시크릿 키를 등록한 시각 ISO — 없으면 등록 시각(화면 '등록됨 · 11월 2일' · 1분 안이면 '방금') */
  pgSecretAt?: string;
}

export type OwnerStatus = 'active' | 'suspended';

export type OrderStatus = 'making' | 'picked' | 'unclaimed' | 'customer-cancel' | 'rejected' | 'auto-cancel' | 'refunded';

export interface OrderItem {
  menu: string;
  qty: number;
  options: string;
  price: number;
}

/** 환불이 들어온 곳 — 관리자 웹(3.1.3) · 사장님 앱(사장님 웹 2.1.2) · PG 취소(포트원 웹훅) */
export type RefundSource = 'admin-web' | 'owner-app' | 'pg-cancel';

/** 환불 한 번(12/03: 한 주문에 여러 번 · 일부 금액도 돼요). 남은 금액·합계는 src/data/orders.ts에서 계산해요 */
export interface Refund {
  id: ID;
  amount: number;
  at: string; // ISO
  reason: string;
  /** 고객에게 보낸 메시지(없으면 '') */
  memo: string;
  source: RefundSource;
  /** 처리한 사람 — 처리 당시 이름을 남긴 감사 기록이에요(화면엔 안 보여요, 서버에선 계정 id + 당시 이름) */
  by?: string;
}

export interface Order {
  id: ID;
  number: number; // 25번(그날 순번)
  /** 주문번호 '1201-0032' — 주문 날짜(mmdd) + 순번에서 만들어요(src/data/orders.ts orderNoOf) */
  orderNo: string;
  storeId: ID;
  /** 주문한 회원(src/data/members.ts) — 이름·이메일은 회원 원본에서 읽어요 */
  memberId: ID;
  items: OrderItem[];
  /** 결제 금액(환불 전) */
  amount: number;
  /** 다 환불되면 'refunded', 일부만이면 원래 상태 그대로(부분 환불은 refunds로 알아요) */
  status: OrderStatus;
  placedAt: string; // ISO
  acceptedAt?: string;
  doneAt?: string;
  pickedAt?: string;
  payment: { card: string; pg: string };
  /** 환불 기록(오래된 순). 정산 확정 여부는 정산 데이터에서 계산해요(src/data/settlement.ts orderSettled) */
  refunds: Refund[];
}

export interface Category {
  id: ID;
  storeId: ID;
  name: string;
}

export type MenuStatus = 'selling' | 'soldout';

export interface Menu {
  id: ID;
  storeId: ID;
  categoryId: ID;
  name: string;
  description: string;
  price: number;
  optionGroupIds: ID[];
  status: MenuStatus;
  visible: boolean;
  badge?: string; // 고객 앱 Menu Card 배지(예: 인기)
}

export interface OptionChoice {
  id: ID;
  name: string;
  price: number;
  isDefault: boolean;
}

export interface OptionGroup {
  id: ID;
  storeId: ID;
  name: string; // 사이즈
  required: boolean;
  multiple: boolean;
  max?: number;
  choices: OptionChoice[];
}
