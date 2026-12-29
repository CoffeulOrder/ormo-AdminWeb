import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Callout, ListItem } from '../../ds';
import { DSection, DRow } from '../../layout/DetailParts';
import { useDB } from '../../data/store';
import { PG_STATE, maskBizNo, maskPhone } from '../../data/format';
import { OWNER_STATUS, PG_LABEL, bizNameOf, checkedLine, dayTime, ecomLine, ownerActions, secretLine, statusOf, storeLine, storesOf } from '../../data/owners';
import { ymdDot } from '../../data/clock';
import { useStoreFees } from '../../data/stores';
import type { Owner } from '../../data/types';
import { useGo } from '../../lib/transition';

/** 원문 보기로 잠깐 보이는 칸 */
export type RevealField = 'bizNo' | 'phone';

/** 제목 옆 '거래 정지' 배지(정상이면 없음) */
function StatusBadge({ owner }: { owner: Owner }) {
  if (statusOf(owner) !== 'suspended') return null;
  const s = OWNER_STATUS.suspended;
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** 상세 판 위: 이름(+ 거래 정지) · '범석관 카페 대표 · 2026.11.02 등록' */
export function OwnerDetailHeader({ owner }: { owner: Owner }) {
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className="t-display-xs-bold c-primary hug">{owner.name}</h2>
        <StatusBadge owner={owner} />
      </div>
      <p className="t-body-md-regular c-secondary">{bizNameOf(owner)} 대표 · {ymdDot(owner.registeredAt)} 등록</p>
    </>
  );
}

/** 모바일 상세 위: 이름(Body xl) + '범석관 카페 대표' — 카드 없이 아래 구분선 */
export function MobileOwnerHeader({ owner }: { owner: Owner }) {
  return (
    <div className="owners-m__titles">
      <div className="detail-pane__title-row">
        <h2 className="t-body-xl-semibold c-primary hug">{owner.name}</h2>
        <StatusBadge owner={owner} />
      </div>
      <p className="t-body-md-regular c-secondary">{bizNameOf(owner)} 대표</p>
    </div>
  );
}

export interface OwnerDetailBodyProps {
  owner: Owner;
  /** 원문이 보이는 칸과 남은 초(없으면 가려요) */
  revealLeft: Partial<Record<RevealField, number>>;
  onReveal: (field: RevealField) => void;
  onEdit: () => void;
  onChangePg: () => void;
}

/** 상세 내용: (거래 정지 Callout) · 사업자 정보 · PG 연동 · 매장 — 수수료 묶음은 매장 상세로 옮겼어요(12/01) */
export function OwnerDetailBody({ owner, revealLeft, onReveal, onEdit, onChangePg }: OwnerDetailBodyProps) {
  const go = useGo();
  const db = useDB();
  const stores = storesOf(owner, db.stores);
  const pg = PG_STATE[owner.pg];
  const checking = usePgRecheck(owner.id);
  useStoreFees(); // 매장 상세에서 수수료가 바뀌면 매장 줄도 다시 그려요

  // 가린 값 + [원문 보기] ↔ 원문 + 'N초 뒤 다시 가려져요'(60초)
  const secret = (field: RevealField, label: string, raw: string, masked: string) => {
    const left = revealLeft[field];
    return left ? (
      <DRow label={label} value={raw} action={<span className="owners__reveal t-body-sm-regular hug" aria-live="polite">{left}초 뒤 다시 가려져요</span>} />
    ) : (
      <DRow label={label} value={masked} action={<Button variant="ghost" size="s" aria-label={`${label} 원문 보기`} onClick={() => onReveal(field)}>원문 보기</Button>} />
    );
  };

  return (
    <>
      {owner.suspension && statusOf(owner) === 'suspended' && (
        <section className="d-section" aria-label="거래 정지">
          <Callout tone="critical" title={`${dayTime(owner.suspension.at)} 거래를 정지했어요`}>
            사유: {owner.suspension.reason} · 담당자: {owner.suspension.by}
          </Callout>
        </section>
      )}
      <DSection title="사업자 정보" action={<Button variant="outline" size="s" onClick={onEdit}>수정하기</Button>}>
        <Callout>상호 · 대표자 · 사업자등록번호 · 주소는 고객 앱 매장 정보(1.2.1)에 판매자 정보로 보여요.</Callout>
        <DRow label="상호" value={bizNameOf(owner)} />
        <DRow label="대표자" value={owner.name} />
        {secret('bizNo', '사업자등록번호', owner.bizNo, maskBizNo(owner.bizNo))}
        {secret('phone', '연락처', owner.phone, maskPhone(owner.phone))}
        <DRow label="통신판매업" value={ecomLine(owner)} />
        <DRow label="주소" value={owner.address} />
      </DSection>
      <DSection title="PG 연동" action={<Button variant="outline" size="s" onClick={onChangePg}>바꾸기</Button>}>
        {owner.pg === 'error' && (
          <Callout tone="critical">시크릿 키를 확인하지 못했어요. 결제를 받을 수 없으니 연동 정보를 다시 확인해 주세요.</Callout>
        )}
        <div className="d-row">
          <span className="d-row__label t-body-md-regular">상태</span>
          <Badge tone={pg.tone} size="m">{pg.label}</Badge>
        </div>
        <DRow label="PG" value={PG_LABEL} />
        <DRow label="상점 아이디" value={owner.pgMid} />
        <DRow label="시크릿 키" value={secretLine(owner)} />
        <DRow
          label="마지막 확인"
          value={checkedLine(owner.pgCheckedAt)}
          action={owner.pg === 'none' ? undefined : <Button variant="ghost" size="s" loading={checking.busy} disabled={checking.busy} onClick={checking.run}>다시 확인</Button>}
        />
      </DSection>
      {stores.length > 0 && (
        <DSection title="매장">
          {stores.map(s => (
            <ListItem key={s.id} title={s.name} description={storeLine(s)} onClick={() => go(`/stores/${s.id}`)} />
          ))}
        </DSection>
      )}
    </>
  );
}

/** 아래 버튼: 정상 → [거래 정지하기](Critical Weak) · 거래 정지 → [거래 다시 시작하기](Brand Weak) */
export function OwnerTradeButton({ owner, size, onSuspend, onResume }: { owner: Owner; size: 'l' | 'xl'; onSuspend: () => void; onResume: () => void }) {
  return statusOf(owner) === 'suspended'
    ? <Button variant="brand-weak" size={size} fullWidth onClick={onResume}>거래 다시 시작하기</Button>
    : <Button variant="critical-weak" size={size} fullWidth onClick={onSuspend}>거래 정지하기</Button>;
}

/** [다시 확인] = 포트원에 연동 상태를 다시 물어요(가짜: 잠깐 기다렸다가 마지막 확인을 지금으로 → '방금') */
function usePgRecheck(ownerId: string) {
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = () => {
    setBusy(true);
    ownerActions.recheckPg(ownerId).then(() => { if (alive.current) setBusy(false); });
  };
  return { busy, run };
}
