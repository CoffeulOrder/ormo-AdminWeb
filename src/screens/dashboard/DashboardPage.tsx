'use client';
import { useMemo, useState } from 'react';
import { useSearchParams } from '../../lib/router-compat';
import { AdminLayout } from '../../layout/AdminLayout';
import { PageHead } from '../../layout/PageHead';
import { ChipMenu } from '../../layout/ChipMenu';
import { Badge, ListItem, SegmentedControl, Stats } from '../../ds';
import { useBreakpoint } from '../../lib/useBreakpoint';
import { useGo, withTransition } from '../../lib/transition';
import { sel, useDB } from '../../data/store';
import { won } from '../../data/format';
import { DASH_DAYS, dashAlerts, dashDayLabel, dashboardStore, feeToday, minutesSince, sumSeries, type DashAlert } from '../../data/dashboard';
import { useStoreArea } from '../../data/stores';
import { useCan } from '../../auth/permissions';
import { BarChart } from './BarChart';
import './dashboard.css';

type PayMode = 'payment' | 'orders';
type JoinMode = 'daily' | 'total';
const count = (n: number, unit: string) => `${n.toLocaleString('ko-KR')}${unit}`;
const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ''}` : `${min}분`);

/** 1.1.1 대시보드 — 로그인하면 처음 보는 화면. 숫자는 학교 칩으로 거른 범위 기준(명세 '개발') */
export function DashboardPage() {
  const bp = useBreakpoint();
  const go = useGo();
  const db = useDB();
  const { series, alerts: fixedAlerts } = dashboardStore.use();
  useStoreArea(); // 매장 수수료·상태 기록이 바뀌면 다시 그려요
  const alerts = dashAlerts(db.stores, db.owners, fixedAlerts);
  const [params, setParams] = useSearchParams();
  const campus = params.get('campus');
  const [payMode, setPayMode] = useState<PayMode>('payment');
  const [joinMode, setJoinMode] = useState<JoinMode>('daily');
  const canSettle = useCan('settlement.view'); // 운영 담당은 '정산' 줄을 안 봐요(정산 메뉴가 없어요)

  const sum = useMemo(() => sumSeries(series, campus), [series, campus]);
  const last = DASH_DAYS - 1;
  const openStores = db.stores.filter(s => s.status === 'open' && (!campus || s.campusId === campus)).length;
  const kpis = [
    { key: 'orders', label: '주문 수', value: count(sum.orders[last], '건') },
    { key: 'payment', label: '결제액', value: won(sum.payment[last]) },
    { key: 'fee', label: '수수료 수익', value: won(feeToday(series, db.stores, campus)) },
    { key: 'stores', label: '영업 중인 매장', value: count(openStores, '곳') },
    { key: 'members', label: '새 회원', value: count(sum.signups[last], '명') },
  ];

  // 주의 목록: 지금도 해당하는 것만(매장이 다시 열렸거나 PG가 고쳐지면 빠져요), 고른 학교 기준
  const items = alerts.map(a => toItem(a, campus, canSettle)).filter((x): x is AlertItem => x !== null);

  // 그래프 값
  const payValues = payMode === 'payment' ? sum.payment : sum.orders;
  const paySummary = payMode === 'payment' ? won(sum.payment[last]) : count(sum.orders[last], '건');
  const joinValues = joinMode === 'daily' ? sum.signups : running(sum.signups);
  const joinSummary = count(joinValues[last], '명');
  const mobile = bp === 'mobile';
  const payHeight = bp === 'desktop' ? 140 : 120; // 명세: 데스크톱 140 · 태블릿/모바일 120 · 가입 64

  const campusOptions = db.campuses.map(c => ({ value: c.id, label: `${c.schoolShort} ${c.short}` }));
  const setCampus = (v: string) => {
    const next = new URLSearchParams(params);
    if (v === campus) next.delete('campus'); else next.set('campus', v);
    withTransition(() => setParams(next, { replace: true }));
  };

  const payChart = (
    <ChartCard
      title={payMode === 'payment' ? '결제액' : '주문 수'}
      mode={payMode}
      modes={[{ value: 'payment', label: '결제액' }, { value: 'orders', label: '주문 수' }]}
      modeLabel="결제액 그래프 기준"
      onMode={m => withTransition(() => setPayMode(m))}
      summary={paySummary}
      values={payValues}
      height={payHeight}
      flat={mobile}
      unitLabel={payMode === 'payment' ? won : (n: number) => count(n, '건')}
    />
  );
  const joinChart = (
    <ChartCard
      title="회원 가입"
      mode={joinMode}
      modes={[{ value: 'daily', label: '일별' }, { value: 'total', label: '누적' }]}
      modeLabel="회원 가입 그래프 기준"
      onMode={m => withTransition(() => setJoinMode(m))}
      summary={joinSummary}
      values={joinValues}
      height={64}
      flat={mobile}
      unitLabel={(n: number) => count(n, '명')}
    />
  );
  const alertList = (
    <section className={mobile ? 'dash-m__alerts' : 'dash-card dash-alerts'} aria-label="확인이 필요해요">
      <div className="dash-alerts__head">
        <h2 className="t-body-lg-bold c-primary hug">확인이 필요해요</h2>
        {items.length > 0 && <Badge tone="critical" size="m">{String(items.length)}</Badge>}
      </div>
      {items.length === 0 ? (
        <p className="dash-alerts__empty t-body-md-regular c-tertiary">지금은 확인할 일이 없어요</p>
      ) : (
        <div role="list" className="dash-alerts__list">
          {items.map(it => (
            <div role="listitem" key={it.id}>
              <ListItem className="dash-alerts__item" title={it.title} description={it.description} chevron onClick={() => go(it.to)} />
            </div>
          ))}
        </div>
      )}
    </section>
  );

  // ───────── 모바일: KPI 2열 → 주의 목록 → 그래프(명세) ─────────
  if (mobile) {
    return (
      <AdminLayout active="dashboard">
        <div className="dash-m">
          <div className="dash-m__kpi">
            <Stats className="dash-m__stats" valueClass="t-display-xs-bold" items={kpis.slice(0, 2)} />
            <Stats className="dash-m__stats dash-m__stats--line" valueClass="t-display-xs-bold" items={kpis.slice(2, 4)} />
            <Stats className="dash-m__stats dash-m__stats--line" valueClass="t-display-xs-bold" items={kpis.slice(4)} />
          </div>
          {alertList}
          {payChart}
          {joinChart}
        </div>
      </AdminLayout>
    );
  }

  // ───────── 데스크톱 · 태블릿: KPI 한 줄 → 그래프 | 주의 목록 ─────────
  return (
    <AdminLayout active="dashboard">
      <div className="dash">
        <PageHead
          className="dash__head"
          title="대시보드"
          right={<ChipMenu label={campus ? campusOptions.find(o => o.value === campus)?.label ?? '학교' : '학교'} selected={!!campus} options={campusOptions} value={campus} onSelect={setCampus} />}
        />
        <div className="dash-card dash-kpi">
          <Stats className="dash-kpi__stats" valueClass="t-display-xs-bold" items={kpis} />
        </div>
        <div className="dash__body">
          <div className="dash__charts">
            {payChart}
            {joinChart}
          </div>
          {alertList}
        </div>
      </div>
    </AdminLayout>
  );
}

interface AlertItem { id: string; title: string; description: string; to: string }

/** 주의 항목 → 줄 글 + 누르면 갈 곳(명세: 영업 중단 → 매장 상세 · 취소율 → 주문 조회(취소) · 미정산 → 정산 · PG 오류 → 사장님 상세) */
function toItem(a: DashAlert, campus: string | null, canSettle: boolean): AlertItem | null {
  const inCampus = (storeId: string) => !campus || sel.store(storeId)?.campusId === campus;
  switch (a.kind) {
    case 'paused': {
      const s = sel.store(a.storeId);
      if (!s || s.status !== 'paused' || !inCampus(s.id)) return null;
      return { id: a.id, title: s.name, description: `잠시 중지한 지 ${duration(minutesSince(a.since))} 지났어요`, to: `/stores/${s.id}` };
    }
    case 'cancel-rate': {
      const s = sel.store(a.storeId);
      if (!s || !inCampus(s.id)) return null;
      return { id: a.id, title: s.name, description: `최근 7일 취소율이 ${a.rate}%로 늘었어요 (평소 ${a.usual}%)`, to: `/orders?store=${s.id}&status=customer-cancel` };
    }
    case 'unsettled': {
      if (!canSettle) return null;
      const ids = a.storeIds.filter(inCampus);
      if (!ids.length) return null;
      const month = Number(a.month.split('-')[1]);
      return { id: a.id, title: `${month}월 정산 ${ids.length}건`, description: '정산 전이에요. 세금계산서를 아직 발행하지 않았어요', to: `/settlement?month=${a.month}` };
    }
    case 'pg-error': {
      const o = sel.owner(a.ownerId);
      if (!o || o.pg !== 'error' || !inCampus(o.storeId)) return null;
      return { id: a.id, title: `${o.name} 사장님`, description: 'PG 연동 오류로 시크릿 키를 확인하지 못했어요', to: `/owners/${o.id}` };
    }
  }
}

/** 누적 = 첫날부터 더한 값 */
function running(values: number[]) {
  let s = 0;
  return values.map(v => (s += v));
}

/** 그래프 카드(DS에 차트 부품이 없어 카드 틀 + 토큰으로 그려요 — 명세 '확인 필요') */
function ChartCard<T extends string>({ title, mode, modes, modeLabel, onMode, summary, values, height, flat, unitLabel }: {
  title: string;
  mode: T;
  modes: Array<{ value: T; label: string }>;
  modeLabel: string;
  onMode: (m: T) => void;
  summary: string;
  values: number[];
  height: number;
  /** 모바일: 흰 카드 대신 위 구분선 */
  flat?: boolean;
  unitLabel: (n: number) => string;
}) {
  return (
    <section className={flat ? 'dash-chart dash-chart--flat' : 'dash-card dash-chart'} aria-label={title}>
      <div className="dash-chart__head">
        <h2 className="t-body-lg-bold c-primary hug">{title}</h2>
        <div className="dash-chart__spacer" />
        <SegmentedControl size="s" className="dash-chart__seg" label={modeLabel} items={modes} value={mode} onChange={onMode} />
      </div>
      <p className="dash-chart__sum t-display-xs-bold c-primary">{summary}</p>
      <BarChart values={values} height={height} label={`최근 30일 ${title}, 오늘 ${summary}`} dayLabel={dashDayLabel} valueLabel={unitLabel} />
      <div className="dash-chart__axis t-body-sm-regular c-tertiary">
        <span className="hug">{dashDayLabel(0)}</span>
        <span className="hug">{dashDayLabel(values.length - 1)}</span>
      </div>
    </section>
  );
}
