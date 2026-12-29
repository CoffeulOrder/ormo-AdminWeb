'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from '../../lib/router-compat';
import { AdminLayout } from '../../layout/AdminLayout';
import { PageHead } from '../../layout/PageHead';
import { DetailPanel } from '../../layout/DetailPanel';
import { BottomCTA, Button, DataTable, Icon, Pagination, Result, Snackbar, TextInput, type Column } from '../../ds';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { useDB } from '../../data/store';
import { canDeleteSchool, domainSummary, schoolActions, useSchools, type School } from '../../data/schools';
import { ymdDot } from '../../data/clock';
import { SchoolDetailBody, SchoolDetailHeader, memberCount } from './SchoolDetail';
import { DeleteSchoolDialog, SchoolFormDialog } from './SchoolDialogs';
import { eulReul } from './josa';
import './schools.css';

/**
 * 2.1 학교 관리 — /schools(목록) · /schools/new(2.1.3 등록 창) · /schools/:id(2.1.2 상세) · /schools/:id/edit(2.1.4 수정 창).
 * 삭제 창(2.1.6)은 상세 위 상태로 열어요. 데스크톱 = 목록 + 오른쪽 판 · 태블릿 = 덮는 판 · 모바일 = 새 화면.
 */
export function SchoolsPage() {
  const [first, second] = (useParams()['*'] ?? '').split('/');
  const [params, setParams] = useSearchParams();
  const db = useDB(); // 매장 수가 바뀌면 다시 그려요
  const schools = useSchools();
  const bp = useBreakpoint();
  const go = useGo();

  const creating = first === 'new';
  const school = !creating && first ? schools.find(s => s.id === first) ?? null : null;
  const editing = !!school && second === 'edit';
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [deleting, setDeleting] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);

  useEffect(() => { if (!snack) return; const id = setTimeout(() => setSnack(null), 4000); return () => clearTimeout(id); }, [snack]);
  useEffect(() => {
    if ((params.get('q') ?? '') === query) return;
    const next = new URLSearchParams(params);
    if (query) next.set('q', query); else next.delete('q');
    setParams(next, { replace: true });
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!school) setDeleting(false); }, [school]);

  const qs = params.toString() ? `?${params.toString()}` : '';
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schools.filter(s => !q || s.name.toLowerCase().includes(q) || s.domains.some(d => d.includes(q)));
  }, [schools, query]);
  const storesOf = (s: School) => db.stores.filter(st => st.campusId === s.id).length;

  const openSchool = (s: School) => go(`/schools/${s.id}${qs}`);
  const closeSchool = () => go(`/schools${qs}`);
  const openCreate = () => go(`/schools/new${qs}`);
  const closeDialog = () => go(school ? `/schools/${school.id}${qs}` : `/schools${qs}`);

  const onCreate = (name: string, domains: string[]) => {
    const id = schoolActions.register(name, domains);
    setQuery('');
    setSnack(`${name}${eulReul(name)} 등록했어요`);
    // 데스크톱·태블릿은 2.1.5(새 학교 상세), 모바일은 Figma 연결대로 목록(2.1.3 모바일 [등록하기] → 2.1.1 모바일)
    go(bp === 'mobile' ? '/schools' : `/schools/${id}`, { replace: true });
  };
  const onSave = (name: string, domains: string[]) => {
    if (!school) return;
    schoolActions.update(school.id, name, domains);
    setSnack('학교 정보를 저장했어요');
    go(`/schools/${school.id}${qs}`, { replace: true });
  };
  const onDelete = () => {
    if (!school) return;
    const name = school.name;
    schoolActions.remove(school.id);
    setDeleting(false);
    setSnack(`${name}${eulReul(name)} 삭제했어요`);
    go(`/schools${qs}`, { replace: true });
  };

  const otherNames = schools.filter(s => s.id !== school?.id).map(s => s.name);
  const dialogs = (
    <>
      {creating && <SchoolFormDialog names={otherNames} onClose={closeDialog} onSubmit={onCreate} />}
      {editing && school && <SchoolFormDialog school={school} names={otherNames} onClose={closeDialog} onSubmit={onSave} />}
      {deleting && school && <DeleteSchoolDialog school={school} onClose={() => withTransition(() => setDeleting(false))} onConfirm={onDelete} />}
    </>
  );
  const search = (
    <TextInput value={query} onChange={setQuery} prefixIcon="search" placeholder="학교 이름으로 찾기" clearable aria-label="학교 찾기" wrapClassName="toolbar__search" />
  );
  const empty = (
    <div className="sc-empty">
      {query.trim()
        ? <Result icon="search" title="학교를 찾지 못했어요" description="학교 이름이나 도메인을 다시 확인해 보세요." />
        : <Result icon="school" title="아직 등록한 학교가 없어요" description="학교를 등록하면 그 학교 메일로 회원가입할 수 있어요." />}
    </div>
  );
  const deleteButton = (size: 'l' | 'xl') => school && (
    <Button variant="critical-weak" size={size} fullWidth disabled={!canDeleteSchool(school)} onClick={() => withTransition(() => { setSnack(null); setDeleting(true); })}>학교 삭제하기</Button>
  );
  const onEdit = () => school && go(`/schools/${school.id}/edit${qs}`);

  // ───────── 모바일 ─────────
  if (bp === 'mobile') {
    if (school) {
      return (
        <AdminLayout active="schools" mobileTitle="학교" onBack={closeSchool}>
          <div className="sc-m-detail">
            <div className="sc-m-detail__titles"><SchoolDetailHeader school={school} mobile /></div>
            <div className="sc-m-detail__content"><SchoolDetailBody school={school} onEdit={onEdit} /></div>
          </div>
          <BottomCTA className="m-cta">{deleteButton('xl')}</BottomCTA>
          {dialogs}
          {snack && <div className="snackbar-slot sc-snack--m-detail"><Snackbar message={snack} /></div>}
        </AdminLayout>
      );
    }
    return (
      <AdminLayout active="schools">
        <div className="m-body sc-m-body">
          {search}
          {rows.length === 0 ? empty : (
            <div className="m-list" role="list" aria-label="학교 목록">
              {rows.map(s => (
                <button key={s.id} role="listitem" className="m-row" onClick={() => openSchool(s)}>
                  <span className="m-row__text">
                    <span className="m-row__title t-body-md-semibold ellipsis">{s.name}</span>
                    <span className="m-row__sub t-body-sm-regular ellipsis">매장 {storesOf(s)}곳 · 회원 {memberCount(s.members)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="ds-btn ds-btn--xl ds-btn--brand-solid m-fab" aria-label="학교 등록" onClick={openCreate}>
          <Icon name="plus" size={24} />
        </button>
        {dialogs}
        {snack && <div className="snackbar-slot sc-snack--m"><Snackbar message={snack} /></div>}
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿 ─────────
  const tablet = bp === 'tablet';
  const narrow = !!school && !tablet;
  const columns: Column<School>[] = narrow
    ? [COL.school, { ...COL.stores(storesOf), width: 90 }, { ...COL.members, width: 120 }]
    : tablet
      ? [COL.school, { ...COL.stores(storesOf), width: 100 }, { ...COL.members, width: 120 }, { ...COL.date, width: 130 }]
      : [COL.school, COL.stores(storesOf), COL.members, COL.date];

  return (
    <AdminLayout active="schools">
      <div className="split">
        <section className="list-pane" aria-label="학교 목록">
          <PageHead title="학교" right={<>{search}<Button variant="brand-solid" size="l" onClick={openCreate}>학교 등록</Button></>} />
          {rows.length === 0 ? (
            <>
              <DataTable className="list-pane__table" columns={columns} rows={[]} rowKey={s => s.id} />
              {empty}
            </>
          ) : (
            <>
              <DataTable
                className="list-pane__table"
                columns={columns}
                rows={rows}
                rowKey={s => s.id}
                selectedKey={school?.id ?? null}
                onRowClick={openSchool}
                rowLabel={s => s.name}
              />
              <div className="list-pane__spacer" />
              <Pagination page={1} total={1} onChange={() => {}} />
            </>
          )}
        </section>
        {school && (
          <DetailPanel
            overlay={tablet}
            onClose={closeSchool}
            label={school.name}
            header={<SchoolDetailHeader school={school} />}
            footer={deleteButton('l')}
          >
            <SchoolDetailBody school={school} onEdit={onEdit} />
          </DetailPanel>
        )}
      </div>
      {dialogs}
      {snack && <div className="snackbar-slot sc-snack"><Snackbar message={snack} /></div>}
    </AdminLayout>
  );
}

const COL = {
  school: { key: 'school', header: '학교', cell: (s: School) => ({ type: 'two', text: s.name, sub: domainSummary(s) }) },
  stores: (count: (s: School) => number): Column<School> => ({ key: 'stores', header: '매장', width: 120, cell: s => ({ type: 'text', text: `${count(s)}곳` }) }),
  members: { key: 'members', header: '회원', width: 140, cell: (s: School) => ({ type: 'text', text: memberCount(s.members) }) },
  date: { key: 'date', header: '등록일', width: 140, cell: (s: School) => ({ type: 'text', text: ymdDot(s.registeredAt) }) },
} satisfies Record<string, Column<School> | ((c: (s: School) => number) => Column<School>)>;
