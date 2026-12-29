import { Button, Callout, ListItem } from '../../ds';
import { DSection, DRow } from '../../layout/DetailParts';
import { useDB, sel } from '../../data/store';
import { STORE_STATUS } from '../../data/format';
import type { School } from '../../data/schools';
import { ymdDot } from '../../data/clock';
import { useGo } from '../../lib/transition';

export const memberCount = (n: number) => `${n.toLocaleString('ko-KR')}명`;

export function SchoolDetailHeader({ school, mobile }: { school: School; mobile?: boolean }) {
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className={`${mobile ? 't-body-xl-semibold' : 't-display-xs-bold'} c-primary hug`}>{school.name}</h2>
      </div>
      <p className="t-body-md-regular c-secondary">{ymdDot(school.registeredAt)} 등록</p>
    </>
  );
}

/** 2.1.2 상세 본문 — 학교 정보 · 입점 매장(없으면 [이 학교에 매장 등록하기]) */
export function SchoolDetailBody({ school, onEdit }: { school: School; onEdit: () => void }) {
  const db = useDB();
  const go = useGo();
  const stores = db.stores.filter(s => s.campusId === school.id);
  return (
    <div className="sc-detail">
      <DSection title="학교 정보" action={<Button variant="outline" size="s" onClick={onEdit}>수정하기</Button>}>
        <DRow label="학교 이름" value={school.name} />
        <DRow label="이메일 도메인" value={<span className="sc-lines">{school.domains.join('\n')}</span>} />
        <DRow label="회원" value={memberCount(school.members)} />
        <Callout className="sc-wrap">회원가입 때 이 도메인 메일로만 학교를 인증할 수 있어요.</Callout>
      </DSection>
      <DSection title="입점 매장">
        {stores.length ? stores.map(s => (
          <ListItem
            key={s.id}
            title={s.name}
            description={`${STORE_STATUS[s.status].label} · 사장님 ${sel.owner(s.ownerId)?.name ?? '-'}`}
            onClick={() => go(`/stores/${s.id}`)}
          />
        )) : (
          // 2.1.5 → 2.3.15 매장 등록 1/6(학교 미리 선택)
          <Button variant="neutral-weak" size="l" fullWidth onClick={() => go(`/stores/new?campus=${school.id}`)}>이 학교에 매장 등록하기</Button>
        )}
      </DSection>
    </div>
  );
}
