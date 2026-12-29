'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { AdminLayout } from '../../layout/AdminLayout';
import { PageHead } from '../../layout/PageHead';
import { DetailPanel } from '../../layout/DetailPanel';
import { unlockSecondPin, useSecondPinFails, useSecondPinLocked } from '../../layout/SecondPinDialog';
import { Badge, BottomCTA, Button, Callout, DataTable, Icon, Pagination, Result, Snackbar, TextInput, type Column } from '../../ds';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { ADMIN_STATUS, ROLE_LABEL, addedLabel, adminActions, hasOpsSeat, lastLoginLabel, opsCount, useAdmins, type Admin } from '../../data/admins';
import { useSession } from '../../auth/session';
import { AdminDetailBody, AdminDetailFooter, AdminDetailHeader, type AdminAction } from './AdminDetail';
import { opsFullText, opsScopeText } from './adminCopy';
import { AddAdminDialog, ConfirmDialog, EditAdminDialog, TempPasswordDialog } from './AdminDialogs';
import './admins.css';

type Temp = { title: string; desc: string; loginId: string; value: string };
type Confirm = 'reset' | 'unlock' | 'deactivate';

/**
 * 4.2 관리자 · 권한 — /admins(목록) · /admins/new(4.2.3 추가 창) · /admins/:id(4.2.2 상세) · /admins/:id/edit(4.2.5 수정 창).
 * 초기화·잠금 풀기·비활성화 확인 창과 임시 비밀번호 창은 상태로 열어요.
 * 최고 관리자 전용 메뉴(명세 4.2.1) — 권한 'admins.manage'가 없으면 사이드에서 빠지고 주소도 막혀요(src/auth).
 * 운영 담당 최대 5명은 사용 중 계정만 세요(12/03) — 추가 · [다시 사용하기] 둘 다 자리가 있어야 해요.
 */
export function AdminsPage() {
  const [first, second] = (useParams()['*'] ?? '').split('/');
  const [params, setParams] = useSearchParams();
  const stored = useAdmins();
  const myPinLocked = useSecondPinLocked();
  const myPinFails = useSecondPinFails();
  const bp = useBreakpoint();
  const go = useGo();
  const myId = useSession()?.id ?? null;

  // 로그인한 나의 2차 비밀번호 잠김은 공통 창(0.2.1 · 0.2.2)의 상태를 그대로 보여 줘요
  const admins = useMemo(
    () => stored.map(a => (a.id === myId && myPinLocked ? { ...a, pinLocked: true, pinLockedAt: undefined, pinFails: myPinFails } : a)),
    [stored, myId, myPinLocked, myPinFails],
  );
  const ops = opsCount(admins);
  const full = !hasOpsSeat(admins);
  const adding = first === 'new' && !full;
  const admin = first && first !== 'new' ? admins.find(a => a.id === first) ?? null : null;
  const editing = !!admin && second === 'edit' && admin.id !== myId;
  const me = admin?.id === myId;
  // 비활성 운영 담당을 다시 쓰려는데 자리가 없으면 [다시 사용하기] 꺼짐 + 이유
  const noSeat = !!admin && admin.role === 'ops' && admin.status === 'inactive' && full;
  const COL = columnsFor(myId);

  const [query, setQuery] = useState(params.get('q') ?? '');
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [temp, setTemp] = useState<Temp | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);
  useEffect(() => {
    if ((params.get('q') ?? '') === query) return;
    const next = new URLSearchParams(params);
    if (query) next.set('q', query); else next.delete('q');
    setParams(next, { replace: true });
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setConfirm(null); }, [admin?.id]);

  const qs = params.toString() ? `?${params.toString()}` : '';
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return admins.filter(a => !q || a.name.toLowerCase().includes(q) || a.id.includes(q));
  }, [admins, query]);

  const openAdmin = (a: Admin) => go(`/admins/${a.id}${qs}`);
  const closeAdmin = () => go(`/admins${qs}`);
  const openAdd = () => { if (!full) go(`/admins/new${qs}`); };
  const closeDialog = () => go(admin ? `/admins/${admin.id}${qs}` : `/admins${qs}`);
  const closeConfirm = () => withTransition(() => setConfirm(null));

  const onAction = (a: AdminAction) => {
    if (!admin) return;
    if (a === 'edit') { go(`/admins/${admin.id}/edit${qs}`); return; }
    if (a === 'reactivate') {
      if (!adminActions.setStatus(admin.id, 'active')) return; // 자리가 없으면 버튼이 꺼져 있어요(이중 확인)
      setSnack('계정을 다시 사용할 수 있어요');
      return;
    }
    withTransition(() => setConfirm(a));
  };
  const onAdd = (name: string, id: string) => {
    const value = adminActions.add(name, id);
    if (!value) return;
    setQuery('');
    go('/admins', { replace: true });
    setSnack(null); // 앞 스낵바는 창이 열리면 치워요
    setTemp({ title: `${name} 님 계정을 만들었어요`, desc: '임시 비밀번호를 전해 주세요. 이 창을 닫으면 다시 볼 수 없어요.', loginId: id, value });
  };
  const onSave = (name: string) => {
    if (!admin) return;
    adminActions.rename(admin.id, name);
    setSnack('계정 정보를 저장했어요');
    go(`/admins/${admin.id}${qs}`, { replace: true });
  };
  const onConfirm = () => {
    if (!admin || !confirm) return;
    withTransition(() => {
      if (confirm === 'reset') {
        const value = adminActions.resetPassword(admin.id);
        setSnack(null);
        setTemp({ title: '임시 비밀번호를 만들었어요', desc: `임시 비밀번호를 ${admin.name} 님께 전해 주세요. 창을 닫으면 다시 볼 수 없어요.`, loginId: admin.id, value });
      } else if (confirm === 'unlock') {
        adminActions.unlockPin(admin.id);
        if (admin.id === myId) unlockSecondPin(); // 내 계정이면 공통 2차 비밀번호 잠금(0.2.2)도 풀어요
        setSnack('2차 비밀번호 잠금을 풀었어요');
      } else {
        adminActions.setStatus(admin.id, 'inactive');
        setSnack('계정을 비활성화했어요');
      }
      setConfirm(null);
    });
  };

  const dialogs = (
    <>
      {adding && <AddAdminDialog ops={ops} ids={admins.map(a => a.id)} mobile={bp === 'mobile'} onClose={closeDialog} onAdd={onAdd} />}
      {editing && admin && <EditAdminDialog admin={admin} onClose={closeDialog} onSave={onSave} />}
      {admin && confirm === 'reset' && (
        <ConfirmDialog title={`${admin.name} 님의 비밀번호를 초기화할까요?`} desc="초기화하면 지금 비밀번호는 바로 못 써요. 임시 비밀번호는 한 번만 보여요." action="초기화하기" onClose={closeConfirm} onConfirm={onConfirm} />
      )}
      {admin && confirm === 'unlock' && (
        <ConfirmDialog title={`${admin.name} 님의 2차 비밀번호 잠금을 풀까요?`} desc="잘못 입력한 횟수가 0으로 바뀌어요. 바로 다시 입력할 수 있어요." action="잠금 풀기" onClose={closeConfirm} onConfirm={onConfirm} />
      )}
      {admin && confirm === 'deactivate' && (
        <ConfirmDialog title={`${admin.name} 님의 계정을 비활성화할까요?`} desc="바로 로그아웃돼요. 다시 사용하기 전까지는 로그인할 수 없어요." action="비활성화하기" critical onClose={closeConfirm} onConfirm={onConfirm} />
      )}
      {temp && (
        <TempPasswordDialog {...temp} onCopy={() => setSnack('복사했어요')} onClose={() => withTransition(() => setTemp(null))} />
      )}
    </>
  );
  const search = (
    <TextInput value={query} onChange={setQuery} prefixIcon="search" placeholder="이름·아이디로 찾기" clearable aria-label="관리자 찾기" wrapClassName="toolbar__search" />
  );
  const fullCallout = <Callout tone="warning">{opsFullText}</Callout>;
  const empty = (
    <div className="ad-empty">
      <Result icon="search" title="관리자를 찾지 못했어요" description="이름·아이디를 다시 확인해 보세요." />
    </div>
  );
  const snackbar = (cls: string) => snack && <div className={`snackbar-slot ${cls}`}><Snackbar message={snack} /></div>;

  // ───────── 모바일 ─────────
  if (bp === 'mobile') {
    if (admin) {
      const footer = <AdminDetailFooter admin={admin} me={me} noSeat={noSeat} size="xl" onAction={onAction} />;
      return (
        <AdminLayout active="admins" mobileTitle="관리자" onBack={closeAdmin}>
          <div className={`ad-m-detail${me ? ' ad-m-detail--no-cta' : ''}`}>
            <div className="ad-m-detail__titles"><AdminDetailHeader admin={admin} mobile /></div>
            <div className="ad-m-detail__content"><AdminDetailBody admin={admin} me={me} noSeat={noSeat} onAction={onAction} /></div>
          </div>
          {!me && <BottomCTA className="m-cta">{footer}</BottomCTA>}
          {dialogs}
          {snackbar(me ? 'ad-snack--m' : 'ad-snack--m-detail')}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="admins">
        <div className="m-body ad-m-body">
          {full && fullCallout}
          {rows.length === 0 ? empty : (
            <div className="m-list" role="list" aria-label="관리자 목록">
              {rows.map(a => (
                <button key={a.id} role="listitem" className="m-row" onClick={() => openAdmin(a)}>
                  <span className="m-row__text">
                    <span className="m-row__title t-body-md-semibold ellipsis">{a.name}{a.id === myId ? ' (나)' : ''}</span>
                    <span className="m-row__sub t-body-sm-regular ellipsis">{a.id} · {ROLE_LABEL[a.role]}</span>
                  </span>
                  <span className="m-row__right"><Badge tone={ADMIN_STATUS[a.status].tone} size="m">{ADMIN_STATUS[a.status].label}</Badge></span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="ds-btn ds-btn--xl ds-btn--brand-solid m-fab" aria-label="관리자 추가" disabled={full} onClick={openAdd}>
          <Icon name="user-plus" size={24} />
        </button>
        {dialogs}
        {snackbar('ad-snack--m')}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const narrow = !!admin && !tablet;
  const columns: Column<Admin>[] = narrow
    ? [COL.name, { ...COL.role, width: 120 }, COL.status]
    : tablet
      ? [COL.name, { ...COL.id, width: 160 }, { ...COL.role, width: 130 }, COL.status]
      : [COL.name, COL.id, COL.role, COL.status, COL.login, COL.added];

  return (
    <AdminLayout active="admins">
      <div className="split">
        <section className="list-pane" aria-label="관리자 목록">
          <PageHead
            title="관리자"
            right={<>{search}<Button variant="brand-solid" size="l" prefixIcon="user-plus" disabled={full} onClick={openAdd}>관리자 추가</Button></>}
          />
          {full ? fullCallout : !narrow && <Callout>{opsScopeText()}</Callout>}
          {rows.length === 0 ? (
            <>
              <DataTable className="list-pane__table" columns={columns} rows={[]} rowKey={a => a.id} />
              {empty}
            </>
          ) : (
            <>
              <DataTable
                className="list-pane__table"
                columns={columns}
                rows={rows}
                rowKey={a => a.id}
                selectedKey={admin?.id ?? null}
                onRowClick={openAdmin}
                rowLabel={a => a.name}
              />
              <div className="list-pane__spacer" />
              <Pagination page={1} total={1} onChange={() => {}} />
            </>
          )}
        </section>
        {admin && (
          <DetailPanel
            overlay={tablet}
            onClose={closeAdmin}
            label={admin.name}
            header={<AdminDetailHeader admin={admin} />}
            footer={me ? undefined : <AdminDetailFooter admin={admin} me={me} noSeat={noSeat} size="l" onAction={onAction} />}
          >
            <AdminDetailBody admin={admin} me={me} noSeat={noSeat} onAction={onAction} />
          </DetailPanel>
        )}
      </div>
      {dialogs}
      {snackbar('ad-snack')}
    </AdminLayout>
  );
}

const columnsFor = (myId: string | null) => ({
  // 본인 줄 = 이름 옆 '나' 배지(Brand Weak M)
  name: {
    key: 'name', header: '이름',
    cell: (a: Admin) => a.id === myId
      ? { type: 'node', node: <span className="ad-name"><span className="t-body-md-medium c-primary hug">{a.name}</span><Badge tone="brand" size="m">나</Badge></span> }
      : { type: 'text', text: a.name },
  },
  id: { key: 'id', header: '아이디', width: 180, cell: (a: Admin) => ({ type: 'text', text: a.id }) },
  role: { key: 'role', header: '역할', width: 140, cell: (a: Admin) => ({ type: 'text', text: ROLE_LABEL[a.role] }) },
  status: { key: 'status', header: '상태', width: 110, cell: (a: Admin) => ({ type: 'badge', label: ADMIN_STATUS[a.status].label, tone: ADMIN_STATUS[a.status].tone }) },
  login: { key: 'login', header: '최근 로그인', width: 160, cell: (a: Admin) => ({ type: 'text', text: lastLoginLabel(a) }) },
  added: { key: 'added', header: '추가일', width: 130, cell: (a: Admin) => ({ type: 'text', text: addedLabel(a) }) },
}) satisfies Record<string, Column<Admin>>;
