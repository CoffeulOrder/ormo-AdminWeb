// 4.2 관리자 화면의 권한 · 인원 문구 — 권한 표(src/auth/permissions.ts)와 최대 인원에서 만들어요.
// 표가 바뀌면(서버 권한 목록 등) 문구도 같이 바뀌어요.
import { hiddenMenus } from '../../auth/permissions';
import { NAV_TITLES } from '../../layout/AdminLayout';
import { OPS_MAX } from '../../data/admins';

/** 받침이 있으면 '을', 없으면 '를' */
const obj = (word: string) => {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0 ? '을' : '를';
};
/** 운영 담당이 못 여는 메뉴 이름 — '정산·관리자' */
const opsHidden = () => hiddenMenus('ops').map(k => NAV_TITLES[k]).join('·');

/** 4.2.1 목록 위 안내 */
export const opsScopeText = () => `운영 담당은 ${opsHidden()} 메뉴를 볼 수 없어요. 그 밖의 기능은 최고 관리자와 같아요.`;
/** 4.2.3 추가 창 설명 — 인원은 사용 중 계정만 */
export const addDescText = (activeOps: number) => {
  const m = opsHidden();
  return `${m}${obj(m)} 뺀 모든 메뉴를 쓸 수 있어요. 사용 중 ${activeOps}명, 최대 ${OPS_MAX}명이에요.`;
};
/** 4.2.12 꽉 참(목록 위) */
export const opsFullText = `사용 중인 운영 담당은 최대 ${OPS_MAX}명이에요. 새로 추가하려면 쓰지 않는 계정을 비활성화해 주세요.`;
