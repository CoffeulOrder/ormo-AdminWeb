'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { AdminLayout } from '../../layout/AdminLayout';
import { PageHead } from '../../layout/PageHead';
import { ChipMenu } from '../../layout/ChipMenu';
import { DetailPanel } from '../../layout/DetailPanel';
import { SecondPinDialog } from '../../layout/SecondPinDialog';
import { Badge, BottomCTA, DataTable, Pagination, Result, Snackbar, TextInput, type Column } from '../../ds';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { CAMPUSES } from '../../data/fixtures';
import { useDB } from '../../data/store';
import { ordersOfMember } from '../../data/orders';
import { kst, todayKey } from '../../data/clock';
import { MEMBER_STATUS, dotDate, maskMemberEmail, maskName, memberActions, memberStatus, useMembers, type Member, type MemberStatus, type Restriction } from '../../data/members';
import { MemberActions, MemberDetailBody, MemberDetailHeader, campusOf, type RevealField } from './MemberDetail';
import { RestrictDialog, UnrestrictDialog, WithdrawDialog } from './MemberDialogs';
import './members.css';

/** 한 쪽 50명(다른 관리자 목록과 같은 번호형) */
const PAGE_SIZE = 50;

type Sort = 'joined' | 'orders' | 'cancels' | 'unclaimed';
const SORT_OPTIONS: Array<{ value: Sort; label: string }> = [
  { value: 'joined', label: '가입일순' },
  { value: 'orders', label: '주문 많은 순' },
  { value: 'cancels', label: '취소 많은 순' },
  { value: 'unclaimed', label: '미수령 많은 순' },
];
const SORTERS: Record<Sort, (a: Member, b: Member) => number> = {
  joined: (a, b) => a.joinedAt.localeCompare(b.joinedAt),
  orders: (a, b) => b.orders - a.orders,
  cancels: (a, b) => b.cancels - a.cancels,
  unclaimed: (a, b) => b.unclaimed - a.unclaimed,
};
const STATUS_OPTIONS = (Object.keys(MEMBER_STATUS) as MemberStatus[]).map(k => ({ value: k, label: MEMBER_STATUS[k].label }));
const CAMPUS_OPTIONS = CAMPUSES.map(c => ({ value: c.id, label: `${c.schoolShort} ${c.short}` }));

type DialogKind = 'restrict' | 'unrestrict' | 'withdraw' | 'pin';

/** 4.1 회원 관리 — 주소: /members?campus&status&sort&q · /members/:memberId(상세) */
export function MembersPage() {
  const memberId = useParams()['*'] || null;
  const [params, setParams] = useSearchParams();
  const members = useMembers();
  const { orders: allOrders } = useDB();
  const bp = useBreakpoint();
  const go = useGo();

  // 필터 — 주소에 남겨서 새로고침·공유해도 같은 목록이 보여요
  const campus = params.get('campus');
  const status = params.get('status') as MemberStatus | null;
  const sort = (SORT_OPTIONS.some(o => o.value === params.get('sort')) ? params.get('sort') : 'joined') as Sort;
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [pinFor, setPinFor] = useState<RevealField | null>(null);
  const [revealed, setRevealed] = useState<RevealField | null>(null);
  const [snack, setSnack] = useState<string | null>(null);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    withTransition(() => setParams(next, { replace: true }));
  };
  useEffect(() => { const id = setTimeout(() => { if ((params.get('q') ?? '') !== query) update({ q: query || null }); }, 0); return () => clearTimeout(id); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);
  // 원문은 상세를 떠나면(다른 회원 · 목록) 자동으로 가려요(명세 4.1.8)
  useEffect(() => { setRevealed(null); setDialog(null); }, [memberId]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members
      .filter(m => !campus || m.campusId === campus)
      .filter(m => !status || memberStatus(m) === status)
      .filter(m => !q || !!m.email?.toLowerCase().startsWith(q))
      .sort(SORTERS[sort]);
  }, [members, campus, status, sort, query]);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const member = memberId ? members.find(m => m.id === memberId) ?? null : null;
  // 주문 이력 = 공용 주문 원본에서 이 회원 것만(최근 순)
  const memberOrders = useMemo(() => (member ? ordersOfMember(allOrders, member.id) : []), [allOrders, member]);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const openMember = (m: Member) => go(`/members/${m.id}${qs}`);
  const closeMember = () => go(`/members${qs}`);
  const openDialog = (d: DialogKind) => withTransition(() => setDialog(d));
  const closeDialog = () => withTransition(() => { setDialog(null); setPinFor(null); });

  const onRestrict = (kind: Restriction['kind'], reason: string, until?: string) => {
    if (!member) return;
    withTransition(() => { memberActions.restrict(member.id, kind, reason, until); setDialog(null); setSnack('이용을 제한했어요'); });
  };
  const onUnrestrict = () => {
    if (!member) return;
    withTransition(() => { memberActions.unrestrict(member.id); setDialog(null); setSnack('이용 제한을 풀었어요'); });
  };
  const onWithdraw = (reason: string) => {
    if (!member) return;
    withTransition(() => { memberActions.withdraw(member.id, reason); setDialog(null); setRevealed(null); setSnack('탈퇴 처리했어요'); });
  };
  const askPin = (f: RevealField) => withTransition(() => { setPinFor(f); setDialog('pin'); });
  // PII_REVEAL — 서버가 붙으면 원문 조회 API가 감사 로그를 남겨요
  const onPinOk = () => withTransition(() => { setRevealed(pinFor); setPinFor(null); setDialog(null); });

  const mobile = bp === 'mobile';
  const dialogs = member && (
    <>
      {dialog === 'restrict' && <RestrictDialog member={member} mobile={mobile} onClose={closeDialog} onConfirm={onRestrict} />}
      {dialog === 'unrestrict' && <UnrestrictDialog member={member} mobile={mobile} onClose={closeDialog} onConfirm={onUnrestrict} />}
      {dialog === 'withdraw' && <WithdrawDialog member={member} mobile={mobile} onClose={closeDialog} onConfirm={onWithdraw} />}
      <SecondPinDialog open={dialog === 'pin'} onSuccess={onPinOk} onClose={closeDialog} />
    </>
  );
  const body = member && (
    <MemberDetailBody
      member={member}
      orders={memberOrders}
      revealed={revealed}
      onReveal={askPin}
      onHide={() => withTransition(() => setRevealed(null))}
      onOpenOrder={id => go(`/orders/${id}`)}
      // 주문 조회를 이 회원으로 거르고, 기간은 첫 주문 날부터 오늘까지(이력 3건이 모두 보이게)
      onAllOrders={() => {
        const first = memberOrders[memberOrders.length - 1];
        const from = first ? kst(first.placedAt).ymd : null;
        const to = todayKey();
        go(`/orders?member=${member.id}${from ? `&from=${from}&to=${to > from ? to : from}` : ''}`);
      }}
    />
  );
  const actions = (size: 'l' | 'xl') => member && (
    <MemberActions member={member} size={size} onRestrict={() => openDialog('restrict')} onUnrestrict={() => openDialog('unrestrict')} onWithdraw={() => openDialog('withdraw')} />
  );

  const chips = (
    <>
      <ChipMenu label={campus ? CAMPUS_OPTIONS.find(o => o.value === campus)!.label : '학교'} selected={!!campus} options={CAMPUS_OPTIONS} value={campus} onSelect={v => { setPage(1); update({ campus: v === campus ? null : v }); }} />
      <ChipMenu label={status ? MEMBER_STATUS[status].label : '상태'} selected={!!status} options={STATUS_OPTIONS} value={status} onSelect={v => { setPage(1); update({ status: v === status ? null : v }); }} />
      {/* 정렬 칩은 데스크톱만(태블릿·모바일 시안엔 없어요) */}
      {bp === 'desktop' && (
        <ChipMenu label={SORT_OPTIONS.find(o => o.value === sort)!.label} selected options={SORT_OPTIONS} value={sort} onSelect={v => update({ sort: v === 'joined' ? null : v })} />
      )}
    </>
  );
  const search = (
    <TextInput
      value={query}
      onChange={v => { setQuery(v); setPage(1); }}
      prefixIcon="search"
      // 태블릿 시안만 문구가 짧아요('학교 이메일로 찾기')
      placeholder={bp === 'tablet' ? '학교 이메일로 찾기' : '학교 이메일 앞부분으로 찾기'}
      clearable
      aria-label="회원 찾기"
      wrapClassName="toolbar__search"
    />
  );
  const empty = (
    <div className="members__empty">
      <Result icon="search" title="회원을 찾지 못했어요" description={<>학교 이메일 앞부분이 맞는지<br />다시 확인해 주세요.</>} />
    </div>
  );

  // ───────── 모바일 ─────────
  if (mobile) {
    if (member) {
      const cta = actions('xl');
      return (
        <AdminLayout active="members" mobileTitle="회원" onBack={closeMember}>
          <div className="members-m-detail">
            <div className="detail-pane__titles members-m-detail__titles"><MemberDetailHeader member={member} mobile /></div>
            <div className="members-m-detail__content">{body}</div>
          </div>
          {member.status !== 'withdrawn' && <BottomCTA className="m-cta members-m-cta">{cta}</BottomCTA>}
          {dialogs}
          {snack && <div className={`snackbar-slot members__snack--m${member.status !== 'withdrawn' ? ' members__snack--m-cta' : ''}`}><Snackbar message={snack} /></div>}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="members">
        <div className="m-body members-m-body">
          {search}
          <div className="m-filters">{chips}</div>
          {rows.length === 0 ? empty : (
            <div className="m-list" role="list" aria-label="회원">
              {rows.map(m => {
                const s = MEMBER_STATUS[memberStatus(m)];
                return (
                  <button key={m.id} type="button" role="listitem" className="m-row" onClick={() => openMember(m)}>
                    <span className="m-row__text">
                      <span className="m-row__title t-body-md-semibold ellipsis">{m.nickname}</span>
                      <span className="m-row__sub t-body-sm-regular ellipsis">{m.email ? maskMemberEmail(m.email) : '-'} · 주문 {m.orders}건 · 미수령 {m.unclaimed}건</span>
                    </span>
                    <span className="m-row__right"><Badge tone={s.tone} size="m">{s.label}</Badge></span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {snack && <div className="snackbar-slot members__snack--m"><Snackbar message={snack} /></div>}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const columns: Column<Member>[] = tablet
    ? [COL.member, COL.campus(130), COL.orders(80), COL.unclaimed, COL.status]
    : member
      ? [COL.member, COL.orders(70), COL.unclaimed, COL.status]
      : [COL.member, COL.name, COL.campus(140), COL.orders(80), COL.cancels, COL.unclaimed, COL.status, COL.joined];

  return (
    <AdminLayout active="members">
      <div className="split members">
        <section className="list-pane" aria-label="회원 목록">
          <PageHead title="회원" right={search} filters={chips} />
          <DataTable
            className="list-pane__table"
            columns={columns}
            rows={pageRows}
            rowKey={m => m.id}
            selectedKey={member?.id ?? null}
            onRowClick={openMember}
            rowLabel={m => `${m.nickname} 회원`}
          />
          {rows.length === 0 && empty}
          <div className="list-pane__spacer" />
          {rows.length > 0 && <Pagination page={page} total={totalPages} onChange={setPage} />}
        </section>
        {member && (
          <DetailPanel
            overlay={tablet}
            onClose={closeMember}
            label={`${member.nickname} 회원`}
            header={<MemberDetailHeader member={member} />}
            footer={member.status !== 'withdrawn' ? <div className="members-actions">{actions('l')}</div> : undefined}
          >
            {body}
          </DetailPanel>
        )}
      </div>
      {dialogs}
      {snack && <div className={`snackbar-slot ${tablet ? 'members__snack--t' : 'members__snack'}`}><Snackbar message={snack} /></div>}
    </AdminLayout>
  );
}

const COL = {
  member: { key: 'member', header: '회원', cell: (m: Member) => ({ type: 'two', text: m.nickname, sub: m.email ? maskMemberEmail(m.email) : '-' }) } as Column<Member>,
  name: { key: 'name', header: '이름', width: 100, cell: (m: Member) => ({ type: 'text', text: m.name ? maskName(m.name) : '-' }) } as Column<Member>,
  campus: (width: number): Column<Member> => ({ key: 'campus', header: '학교', width, cell: m => ({ type: 'text', text: campusOf(m).name }) }),
  orders: (width: number): Column<Member> => ({ key: 'orders', header: '주문', width, cell: m => ({ type: 'text', text: m.orders }) }),
  cancels: { key: 'cancels', header: '취소', width: 80, cell: (m: Member) => ({ type: 'text', text: m.cancels }) } as Column<Member>,
  unclaimed: { key: 'unclaimed', header: '미수령', width: 80, cell: (m: Member) => ({ type: 'text', text: m.unclaimed }) } as Column<Member>,
  status: { key: 'status', header: '상태', width: 110, cell: (m: Member) => { const s = MEMBER_STATUS[memberStatus(m)]; return { type: 'badge', label: s.label, tone: s.tone }; } } as Column<Member>,
  joined: { key: 'joined', header: '가입일', width: 120, cell: (m: Member) => ({ type: 'text', text: dotDate(m.joinedAt) }) } as Column<Member>,
};
