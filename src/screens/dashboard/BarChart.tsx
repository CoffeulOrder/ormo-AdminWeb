/**
 * 막대 그래프(최근 30일 일별) — 막대 사이 간격은 양 끝 정렬(Figma Space between), 아래 맞춤.
 * 높이 = 값 ÷ 최댓값 × 그래프 높이(반올림), 값이 0이면 2px 자리만. 오늘(마지막) 막대만 Brand, 나머지 Brand Weak.
 * 막대 폭은 화면 크기별로 CSS에서(데스크톱 16 · 태블릿 10 · 모바일 6).
 */
export function BarChart({ values, height, label, dayLabel, valueLabel }: {
  values: number[];
  height: number;
  /** 읽어 주는 요약(예: '최근 30일 결제액, 오늘 812,500원') */
  label: string;
  dayLabel: (i: number) => string;
  valueLabel: (n: number) => string;
}) {
  const max = Math.max(0, ...values);
  const barHeight = (v: number) => (v <= 0 || max === 0 ? 2 : Math.max(2, Math.round((v / max) * height)));
  return (
    <div className="dash-bars" role="img" aria-label={label} style={{ height }}>
      {values.map((v, i) => (
        <span
          key={i}
          className={i === values.length - 1 ? 'dash-bar dash-bar--today' : 'dash-bar'}
          style={{ height: barHeight(v) }}
          title={`${dayLabel(i)} ${valueLabel(v)}`}
        />
      ))}
    </div>
  );
}
