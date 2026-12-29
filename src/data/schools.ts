// 2.1 학교 — 학교(캠퍼스)마다 인증 이메일 도메인 · 회원 수 · 등록일을 가져요.
// 매장 수는 공용 DB(매장)에서 세요. 학교를 등록·삭제·이름 수정하면 공용 DB의 campuses도 같이 맞춰요
// (매장 등록 1/6 학교 고르기 · 주문 학교 칩이 새 학교를 보게).
// 학교 이름은 공용 DB 캠퍼스(fixtures CAMPUSES)에서 만들어요 — 같은 이름을 여기 따로 적지 않아요.
import { createStore } from './createStore';
import { actions as dbActions, getDB } from './store';
import { at, nowIso } from './clock';
import type { Campus } from './types';

export interface School {
  /** 공용 DB 캠퍼스 id와 같아요(c-sn) */
  id: string;
  /** 을지대학교 성남캠퍼스 */
  name: string;
  /** 회원가입 때 인증할 이메일 도메인(@ 뒤) */
  domains: string[];
  /** 가입한 회원 수 */
  members: number;
  /** 등록 시각 ISO(화면 '2026.10.20' = clock ymdDot()) */
  registeredAt: string;
}

/** 학교마다 더 가진 값(이름 · 학교 구분은 공용 DB 캠퍼스) */
const EXTRA: Record<string, Omit<School, 'id' | 'name'>> = {
  'c-sn': { domains: ['g.eulji.ac.kr', 'eulji.ac.kr'], members: 1842, registeredAt: at('2026-10-20T10:00') },
  'c-uj': { domains: ['g.eulji.ac.kr'], members: 612, registeredAt: at('2026-10-20T10:00') },
};
/** 공용 캠퍼스 → 학교 이름 '을지대학교 성남캠퍼스' */
const campusName = (c: Campus) => `${c.school} ${c.name}`.trim();
const SCHOOLS: School[] = getDB().campuses.map(c => ({ id: c.id, name: campusName(c), ...(EXTRA[c.id] ?? { domains: [], members: 0, registeredAt: nowIso() }) }));

export const schoolStore = createStore({ schools: SCHOOLS });
export const useSchools = () => schoolStore.use().schools;

/** 입점 매장 수 — 공용 DB 매장에서 세요 */
export const storeCount = (schoolId: string) => getDB().stores.filter(s => s.campusId === schoolId).length;
/** 매장·회원이 없을 때만 지울 수 있어요(명세 확인 필요: SCHOOL_DELETE 제안) */
export const canDeleteSchool = (s: School) => s.members === 0 && storeCount(s.id) === 0;

/** 도메인 형식: 점 포함, @·공백 없음(명세 2.1.3 개발) */
export const isDomain = (d: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(d);
/** 목록 보조 글: 'g.eulji.ac.kr 외 1개' */
export const domainSummary = (s: School) => (s.domains.length > 1 ? `${s.domains[0]} 외 ${s.domains.length - 1}개` : s.domains[0] ?? '');

/** '을지대학교 대전캠퍼스' → 공용 DB 캠퍼스 모양(학교 · 줄임 · 캠퍼스 · 줄임) */
function toCampus(id: string, name: string): Campus {
  const at = name.lastIndexOf(' ');
  const school = at > 0 ? name.slice(0, at) : name;
  const campus = at > 0 ? name.slice(at + 1) : '';
  const schoolShort = school.replace(/대학교$/, '대');
  return { id, school, schoolShort, name: campus, short: campus.replace(/캠퍼스$/, '') || schoolShort };
}

let seq = 0;
export const schoolActions = {
  /** 2.1.3 [등록하기] — 새 학교 id를 돌려줘요 */
  register(name: string, domains: string[]): string {
    const id = `c-new-${Date.now().toString(36)}${seq++}`;
    schoolStore.set({ schools: [...schoolStore.get().schools, { id, name, domains, members: 0, registeredAt: nowIso() }] });
    dbActions.addCampus(toCampus(id, name));
    return id;
  },
  /** 2.1.4 [저장하기] */
  update(id: string, name: string, domains: string[]) {
    const before = schoolStore.get().schools.find(s => s.id === id);
    schoolStore.set({ schools: schoolStore.get().schools.map(s => (s.id === id ? { ...s, name, domains } : s)) });
    if (before && before.name !== name) dbActions.updateCampus(toCampus(id, name));
  },
  /** 2.1.6 [삭제하기] — 매장·회원 0일 때만 */
  remove(id: string) {
    schoolStore.set({ schools: schoolStore.get().schools.filter(s => s.id !== id) });
    dbActions.removeCampus(id);
  },
};
