import { Badge, Button, Callout } from '../../ds';
import { DSection, DRow } from '../../layout/DetailParts';
import { ADMIN_STATUS, OPS_MAX, ROLE_LABEL, addedLabel, lastLoginLabel, passwordLabel, pinLockedLabel, type Admin } from '../../data/admins';

export type AdminAction = 'edit' | 'reset' | 'unlock' | 'deactivate' | 'reactivate';

export function AdminDetailHeader({ admin, mobile }: { admin: Admin; mobile?: boolean }) {
  return (
    <>
      <div className="detail-pane__title-row">
        <h2 className={`${mobile ? 't-body-xl-semibold' : 't-display-xs-bold'} c-primary hug`}>{admin.name}</h2>
        {admin.status === 'inactive' && <Badge tone="neutral">비활성</Badge>}
      </div>
      <p className="t-body-md-regular c-secondary">{ROLE_LABEL[admin.role]} · {addedLabel(admin)} 추가</p>
    </>
  );
}

/**
 * 4.2.2 상세 — 계정 정보 · 보안. 본인 계정은 수정·초기화 버튼이 없어요(명세 4.2.1).
 * 2차 비밀번호가 잠겼으면 [잠금 풀기](0.2.2 '최고 관리자에게 잠금 해제 요청'의 짝) + 잠긴 시각.
 */
export function AdminDetailBody({ admin, me, noSeat, onAction }: {
  admin: Admin;
  me: boolean;
  /** 비활성 운영 담당인데 사용 중 운영 담당이 꽉 참 → [다시 사용하기] 꺼짐 + 이유(시안 없음 · 4.2.12와 같은 Callout) */
  noSeat?: boolean;
  onAction: (a: AdminAction) => void;
}) {
  const st = ADMIN_STATUS[admin.status];
  return (
    <div className="ad-detail">
      {noSeat && <Callout tone="warning">{reactivateBlockedText}</Callout>}
      <DSection title="계정 정보" action={me ? undefined : <Button variant="outline" size="s" onClick={() => onAction('edit')}>수정하기</Button>}>
        <DRow label="이름" value={admin.name} />
        <DRow label="아이디" value={admin.id} />
        <DRow label="역할" value={ROLE_LABEL[admin.role]} />
        <DRow label="상태" value={<Badge tone={st.tone} size="m">{st.label}</Badge>} />
        <DRow label="최근 로그인" value={lastLoginLabel(admin)} />
      </DSection>
      <DSection title="보안">
        <DRow label="비밀번호" value={passwordLabel(admin)} action={me ? undefined : <Button variant="ghost" size="s" onClick={() => onAction('reset')}>초기화</Button>} />
        <DRow
          label="2차 비밀번호"
          value={admin.pinLocked ? <Badge tone="critical" size="m">잠김</Badge> : <Badge tone="neutral" size="m">정상</Badge>}
          action={admin.pinLocked ? <Button variant="ghost" size="s" onClick={() => onAction('unlock')}>잠금 풀기</Button> : undefined}
        />
        {admin.pinLocked
          ? <DRow label="잠긴 시각" value={[pinLockedLabel(admin), `${admin.pinFails}번 잘못 입력`].filter(Boolean).join(' · ')} />
          : <DRow label="잘못 입력한 횟수" value={`${admin.pinFails}번`} />}
      </DSection>
    </div>
  );
}

/** 다시 사용하기를 막을 때 이유(사용 중 운영 담당이 꽉 참) */
export const reactivateBlockedText = `사용 중인 운영 담당이 ${OPS_MAX}명이에요. 다시 사용하려면 쓰지 않는 계정을 먼저 비활성화해 주세요.`;

/** 아래 버튼: 사용 중 = [계정 비활성화](Critical Weak) · 비활성 = [다시 사용하기](Brand Weak, 자리가 없으면 Disabled). 본인은 없음 */
export function AdminDetailFooter({ admin, me, noSeat, size, onAction }: { admin: Admin; me: boolean; noSeat?: boolean; size: 'l' | 'xl'; onAction: (a: AdminAction) => void }) {
  if (me) return null;
  return admin.status === 'active'
    ? <Button variant="critical-weak" size={size} fullWidth onClick={() => onAction('deactivate')}>계정 비활성화</Button>
    : <Button variant="brand-weak" size={size} fullWidth disabled={noSeat} onClick={() => onAction('reactivate')}>다시 사용하기</Button>;
}
