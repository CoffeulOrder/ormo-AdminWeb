import { Fragment, type ReactNode } from 'react';
import { Badge, Button, Callout, ListItem, Stats } from '../../ds';
import { DRow, DSection } from '../../layout/DetailParts';
import { CAMPUSES } from '../../data/fixtures';
import { dateTime, maskPhone } from '../../data/format';
import { MEMBER_STATUS, dotDate, maskMemberEmail, maskName, memberStatus, shortDate, type Member } from '../../data/members';
import { historyTitle, statusText } from '../../data/orders';
import { sel } from '../../data/store';
import type { Order } from '../../data/types';

/** 원문을 연 칸 — [가리기]는 연 칸에만 붙어요(원문 보기 ↔ 가리기 짝) */
export type RevealField = 'email' | 'phone';

export const campusOf = (m: Member) => CAMPUSES.find(c => c.id === m.campusId)!;
export const schoolLabel = (m: Member) => { const c = campusOf(m); return `${c.school} ${c.name}`; };
export const isRestricted = (m: Member) => { const s = memberStatus(m); return s === 'suspended' || s === 'banned'; };

/** 이메일이 좁은 칸에서 줄 바뀔 때 '@'·'.' 뒤에서 끊겨요(Figma 모바일 4.1.2처럼) */
export function Breakable({ text }: { text: string }) {
  const parts = text.split(/(?<=[@.])/);
  return <>{parts.map((p, i) => <Fragment key={i}>{p}{i < parts.length - 1 && <wbr />}</Fragment>)}</>;
}

/** 제목(닉네임 + 상태 배지) / '을지대학교 성남캠퍼스 · 2026.10.24 가입' */
export function MemberDetailHeader({ member, mobile }: { member: Member; mobile?: boolean }) {
  const s = memberStatus(member);
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className={`${mobile ? 't-body-xl-semibold' : 't-display-xs-bold'} c-primary hug`}>{member.nickname}</h2>
        {s !== 'normal' && <Badge tone={MEMBER_STATUS[s].tone}>{MEMBER_STATUS[s].label}</Badge>}
      </div>
      <p className="t-body-md-regular c-secondary">{schoolLabel(member)} · {dotDate(member.joinedAt)} 가입</p>
    </>
  );
}

/** 맨 위 안내 — 제한 중이면 Warning(기간 · 사유 · 처리자), 탈퇴면 Neutral */
function StatusCallout({ member }: { member: Member }) {
  const r = member.restriction;
  if (isRestricted(member) && r) {
    const title = r.kind === 'temporary' && r.until ? `${shortDate(r.until)}까지 이용이 제한됐어요` : '이용이 영구 정지됐어요';
    return <Callout tone="warning" title={title}>사유: {r.reason} · 담당자: {r.by} · {dateTime(r.at)}</Callout>;
  }
  const w = member.withdrawal;
  if (member.status === 'withdrawn' && w) {
    return <Callout title="탈퇴 처리한 회원이에요">사유: {w.reason} · 담당자: {w.by} · {dateTime(w.at)}</Callout>;
  }
  return null;
}

export function MemberDetailBody({ member, orders, revealed, onReveal, onHide, onOpenOrder, onAllOrders }: {
  member: Member;
  /** 이 회원의 주문(최근 순) — 공용 주문 원본(db.orders)에서 memberId로 골라요 */
  orders: Order[];
  /** 2차 비밀번호를 맞게 넣어 원문을 연 칸(없으면 가려 보여요) */
  revealed: RevealField | null;
  onReveal: (f: RevealField) => void;
  onHide: () => void;
  onOpenOrder: (orderId: string) => void;
  onAllOrders: () => void;
}) {
  const open = revealed !== null;
  const pii = (field: RevealField, raw: string | null, masked: (v: string) => string): { value: ReactNode; action?: ReactNode } => {
    if (!raw) return { value: '-' };
    if (!open) return { value: <Breakable text={masked(raw)} />, action: <Button variant="ghost" size="s" onClick={() => onReveal(field)}>원문 보기</Button> };
    return { value: <Breakable text={raw} />, action: revealed === field ? <Button variant="ghost" size="s" onClick={onHide}>가리기</Button> : undefined };
  };
  const email = pii('email', member.email, maskMemberEmail);
  const phone = pii('phone', member.phone, maskPhone);
  return (
    <>
      <StatusCallout member={member} />
      <Stats items={[
        { key: 'orders', label: '주문', value: `${member.orders}건` },
        { key: 'cancels', label: '취소', value: `${member.cancels}건` },
        { key: 'unclaimed', label: '미수령', value: `${member.unclaimed}건` },
      ]} />
      <DSection title="회원 정보">
        <DRow label="닉네임" value={member.nickname} />
        <DRow label="이름" value={member.name ? (open ? member.name : maskName(member.name)) : '-'} />
        <DRow label="학교 이메일" value={email.value} action={email.action} />
        <DRow label="연락처" value={phone.value} action={phone.action} />
        <DRow label="학교" value={schoolLabel(member)} />
      </DSection>
      {/* 최근 3건 + [주문 조회에서 모두 보기](/orders?member=…) — 둘 다 같은 주문 원본이에요 */}
      <DSection title="주문 이력">
        {orders.length === 0
          ? <p className="members-history__empty t-body-md-regular c-tertiary">아직 주문이 없어요</p>
          : orders.slice(0, 3).map(o => (
            <ListItem key={o.id} className="members-history__item" title={historyTitle(o)} description={`${sel.store(o.storeId)?.name ?? '-'} · ${dateTime(o.placedAt)} · ${statusText(o)}`} onClick={() => onOpenOrder(o.id)} />
          ))}
        {/* 탈퇴 회원도 주문 기록은 남아서(5년 보관) 회원 id로 걸러 볼 수 있어요 */}
        {orders.length > 0 && <Button variant="neutral-weak" size="l" fullWidth onClick={onAllOrders}>주문 조회에서 모두 보기</Button>}
      </DSection>
    </>
  );
}

/** 아래 버튼 — 정상: [탈퇴 처리 | 이용 제한하기] · 제한 중: [제한 풀기] · 탈퇴: 없음 */
export function MemberActions({ member, size, onRestrict, onUnrestrict, onWithdraw }: {
  member: Member;
  size: 'l' | 'xl';
  onRestrict: () => void;
  onUnrestrict: () => void;
  onWithdraw: () => void;
}) {
  if (member.status === 'withdrawn') return null;
  if (isRestricted(member)) return <Button variant="brand-weak" size={size} fullWidth onClick={onUnrestrict}>제한 풀기</Button>;
  return (
    <>
      <Button variant="neutral-weak" size={size} className="members-actions__weak" onClick={onWithdraw}>탈퇴 처리</Button>
      <Button variant="critical-weak" size={size} className="members-actions__main" onClick={onRestrict}>이용 제한하기</Button>
    </>
  );
}
