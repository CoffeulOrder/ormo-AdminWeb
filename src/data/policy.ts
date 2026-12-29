// 6.1 운영 정책 — 서비스 공통 설정값(가짜 저장소). 서버가 붙으면 GET/PUT /policy 로 바꾸면 돼요.
// 감사 로그 코드(POLICY_UPDATE)·2차 비밀번호 여부는 명세 '확인 필요'예요.
import { createStore } from './createStore';

export interface Policy {
  /** 주문 자동 취소(분) — 매장이 이 시간 안에 수락하지 않으면 취소·환불 */
  autoCancelMin: string;
  /** 미수령 처리(분) — 픽업 대기에서 이 시간이 지나면 미수령 */
  unclaimedMin: string;
  /** 결제 대기 시간(분) — D-29 서비스 공통 설정값 */
  paymentWaitMin: string;
  /** 환불 가능 기간(일) — 조리 완료 시점부터 */
  refundDays: string;
  /** 고객 문의 카카오톡 채널 주소 — 비우면 고객 앱 [문의하기] 숨김 */
  kakaoUrl: string;
  /** 상담 시간 */
  csHours: string;
}
export type PolicyKey = keyof Policy;

/** 칸 정의 — 라벨 · 단위 · 설명은 Figma 6.1.1 글 그대로 */
export interface PolicyField {
  key: PolicyKey;
  label: string;
  description: string;
  required?: boolean;
  /** 숫자 칸의 단위(칸 오른쪽 글) */
  unit?: string;
  placeholder?: string;
}
export interface PolicySection { id: 'order' | 'payment' | 'refund' | 'cs'; title: string; fields: PolicyField[]; note?: string }

export const POLICY_SECTIONS: PolicySection[] = [
  {
    id: 'order', title: '주문', fields: [
      { key: 'autoCancelMin', label: '주문 자동 취소', unit: '분', required: true, description: '매장이 이 시간 안에 수락하지 않으면 주문을 취소하고 환불해요' },
      { key: 'unclaimedMin', label: '미수령 처리', unit: '분', required: true, description: '픽업 대기 상태에서 이 시간이 지나면 미수령으로 바뀌어요' },
    ],
  },
  {
    id: 'payment', title: '결제', fields: [
      { key: 'paymentWaitMin', label: '결제 대기 시간', unit: '분', required: true, description: '이 시간 안에 결제하지 않으면 주문이 만료돼요' },
    ],
  },
  {
    id: 'refund', title: '환불', fields: [
      { key: 'refundDays', label: '환불 가능 기간', unit: '일', required: true, description: '매장에서 조리 완료를 누른 때부터 세요' },
    ],
  },
  {
    id: 'cs', title: '고객 문의', note: '카카오톡 채널로 문의를 받고, 채널 관리자센터에서 답변해요.', fields: [
      { key: 'kakaoUrl', label: '카카오톡 채널 주소', placeholder: 'https://pf.kakao.com/_채널아이디', description: '비워 두면 고객 앱에 [문의하기] 버튼이 보이지 않아요' },
      { key: 'csHours', label: '상담 시간', placeholder: '예: 평일 10:00 ~ 18:00', description: '고객 앱 문의 화면에 함께 보여요' },
    ],
  },
];

export const POLICY_FIELDS: PolicyField[] = POLICY_SECTIONS.flatMap(s => s.fields);

/** 지금 저장된 값(시안 6.1.1은 미수령 30 → 20분으로 바꾼 상태) */
const INITIAL: Policy = { autoCancelMin: '5', unclaimedMin: '30', paymentWaitMin: '10', refundDays: '7', kakaoUrl: '', csHours: '' };

export const policyStore = createStore({ saved: INITIAL });

export const policyActions = {
  save(next: Policy) { policyStore.set({ saved: next }); },
};

/** 칸 검사 — 틀린 곳이 있으면 그 칸 아래 문구(시안 없음: 코드에서 정한 문구) */
export function policyError(f: PolicyField, value: string): string | null {
  const v = value.trim();
  if (f.unit) {
    if (!v) return f.unit === '일' ? '기간을 입력해 주세요' : '시간을 입력해 주세요';
    if (Number(v) < 1) return `1${f.unit} 이상으로 입력해 주세요`;
    return null;
  }
  if (f.key === 'kakaoUrl' && v && !/^https:\/\/pf\.kakao\.com\/_[A-Za-z0-9]+\/?$/.test(v)) return 'https://pf.kakao.com/_ 로 시작하는 채널 주소를 입력해 주세요';
  return null;
}

/** 바뀐 값 한 줄: '30분 → 20분' · 빈 값은 '없음' */
export function policyChange(f: PolicyField, before: string, after: string) {
  const show = (v: string) => (v.trim() ? `${v.trim()}${f.unit ?? ''}` : '없음');
  return `${show(before)} → ${show(after)}`;
}
