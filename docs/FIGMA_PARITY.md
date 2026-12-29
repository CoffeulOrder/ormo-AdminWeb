# ORMO 관리자 웹 — Figma와 같게 만들기 (작업 규칙 · 도구)

목표: Figma 관리자 웹 화면과 **픽셀 단위로 같은** React 화면 + Figma 프로토타입 연결과 같은 동작.
기준 구현은 `src/screens/orders/` (3. 주문 12장, 2배 기준 차이 0.00~0.04%). 화면을 고치거나 새로 만들 때 이 패턴을 따라요.

## 1. 원본 데이터 (`figma-export/`, 읽기 전용)
- `manifest.json` — 화면 목록(key = Figma 노드 id `1052:65611` → `1052-65611`, 이름, 크기)
- `frames/<key>.json` — 화면 레이어 트리 전체. 노드 필드:
  `n` 이름 · `t` 종류 · `x,y,w,h`(부모 기준) · `ab`(화면 기준 상자) · `al`(오토레이아웃: m 방향, p [위,오,아,왼], g 간격, pa/ca 정렬) ·
  `sz` [가로,세로 크기 방식 FIXED/HUG/FILL] · `fills`/`strokes`(c 색, var 토큰 이름, rc 실제 색) · `sw` 선 두께(배열=위/오/아/왼) · `r` 모서리 ·
  `fx` 그림자 · `tx`(c 글, ts 글자 스타일, segs) · `mc`(부품: set 세트 이름, v 변형) · `cp`(부품 속성: Label 등) · `icon`(아이콘 이름·색) · `rx`(프로토타입 연결: destName 목적지 화면) · `hid` 숨김
- `png/<key>@1x.png`, `@2x.png` — 정답 그림
- `specs/*.json` — 화면 아래 명세 카드 글(이동·상태·문구·개발)
- `ds/*.json` — DS 부품 세트의 모든 변형 · `variables.json` · `styles.json`

## 2. 보는 도구 (`tools/`)
- `python3 tools/outline.py figma-export/frames/<key>.json [깊이]` — 레이어 트리 요약(크기·여백·색 토큰·글자 스타일·연결)
- `python3 tools/rows.py figma-export/frames/<key>.json` — 표/목록 줄 내용
- `python3 tools/texts.py figma-export/frames/<key>.json [레이어 이름]` — 한 영역의 글·부품 순서대로
- `python3 tools/dscompact.py "<DS 세트 이름>" "변형필터&..." [깊이]` — DS 부품 변형 값
- `node tools/visual.mjs <key...>` (1배) / `SCALE=2 node tools/visual.mjs <key...>` (2배, **최종 기준**) — 앱을 찍어 Figma PNG와 비교 → `tools/visual-out/<key>[@2x].png` = [Figma | 앱 | 다른 곳 빨강]
- `python3 tools/hot.py <key>` — 글자 테두리 차이를 빼고 진짜 어긋난 영역 좌표(1배 그림 기준)
- `python3 tools/crop.py <key> x y w h [배율]` — 세 칸을 같은 영역으로 잘라 `tools/visual-out/_crop.png` (Read로 보기)
- `python3 tools/textshift.py <key...>` — 글자 스타일별 세로 위치 차(2배 그림 필요)
- 시나리오: `tools/scenarios/<구역>.mjs` 에 `{ key, name, url, steps }` 추가 (orders.mjs 참고). steps는 Figma 프로토타입처럼 실제로 눌러서 그 화면까지 가요.
- 개발 서버: `npm run dev` → `http://localhost:5180` (검사 도구가 이 주소를 봐요. 다른 주소면 `BASE=http://… node tools/visual.mjs`).

## 3. 코드 규칙
- 색·간격·모서리·높이는 `src/styles/tokens.css` 변수만 (Figma 변수 이름 그대로: `Semantic/Text/Primary` → `--text-primary`, `Spacing/spacing-12` → `--spacing-12`). 날 값(hex, 임의 px) 금지. 꼭 필요한 레이아웃 폭(예: 표 열 폭, 검색칸 폭)만 Figma 숫자 그대로.
- 글자는 `t-<스타일>` 클래스 (`Body md/Semibold` → `t-body-md-semibold`) + 색 `c-primary` 등.
- **Figma에서 내용 폭(Hug) 글자**는 `hug` 클래스를 붙여요(Figma는 글자 폭을 정수로 올림 → `src/lib/hugText.ts`가 맞춰 줘요). 버튼·칩·배지·표 머리글·내비 글자는 이미 붙어 있어요. 제목 옆에 배지가 붙는 제목, 오른쪽 정렬 금액처럼 위치가 글자 폭에 달린 글자에 붙이세요.
- 16px·24px 글자 1px 보정, 표 칸 0.5px 보정은 이미 전역으로 들어가 있어요(`base.css`, `ds.css` 끝).
- DS 부품: `src/ds` (Button, IconButton, Badge, Chip, TextInput, Field, Textarea, Tabs, Callout, Switch, Checkbox, Radio, ListItem(trailing), Snackbar, Result, ScrollFog, BottomCTA, Step, DataTable/TH/TD, Pagination, SideNav, MobileTopBar, Icon). 새 부품(예: StoreCard, MenuCard, SegmentedControl)은 **새 파일**로 `src/ds/`에 만들고 값은 `ds/*.json`에서.
- 화면 틀: `src/layout` — `AdminLayout`(데스크톱 내비 240 / 태블릿 72 / 모바일 위 바 + ☰ 덮개), `DetailPanel`(오른쪽 440, 태블릿은 Dim+덮개, 넘치면 Scroll Fog), `Dialog`(가운데 창 560 / 모바일 화면−40), `ChipMenu`(칩 + DS Menu), `DSection`/`DRow`(상세 묶음·줄), `layout.css`(`.split .list-pane .toolbar .detail-pane .m-body .m-filters .m-list .m-row .m-fab .m-detail .m-cta .dialog__*`).
- 반응형: `useBreakpoint()` → 'desktop'(≥1280) · 'tablet'(768~1279) · 'mobile'(≤767). 화면 하나의 세 크기 모두 이 한 페이지 컴포넌트에서.
- 화면 이동 = 주소(Next.js App Router, `src/lib/router-compat.ts`로 react-router 시절 훅 모양 그대로 유지). 이동은 `useGo()`(View Transition으로 Figma Dissolve 200ms Ease out 재현), 창 열기/닫기 같은 상태 변경은 `withTransition(() => set…)`.
- 데이터: `src/data/fixtures.ts`(Figma에 적힌 값 그대로) · `store.ts`(`useDB()`, `sel`, `actions`) · `format.ts`(금액·시각·가리기·상태 라벨/톤). 화면에 보이는 글은 데이터에서 만들어요(하드코딩 최소). 필요한 데이터·action은 **추가만** 해요(기존 값 바꾸지 않기).
- 접근성: 아이콘 버튼 `label`, 표 줄 `rowLabel`, 창 `role=dialog`, 스위치 `role=switch` (부품이 이미 처리).
- 주석·문구는 한국어, 짧은 해요체.

## 4. 공유 코드를 고칠 때
- `src/ds`·`src/layout`·`src/styles`를 고치면 모든 화면에 퍼져요. 고친 뒤 `SCALE=2 node tools/visual.mjs`로 전체가 그대로인지 확인해요.
- Figma 화면끼리 값이 어긋나면 명세 카드 기준으로 만들고 `docs/FIGMA_FIXES.md`에 적어요.

## 5. 알려진 시안 불일치(일부)
- 2.2.1 데스크톱 정답 PNG에는 '이하늘' 줄이 6번 반복돼 있어요 → Figma에서 지웠고(4명) PNG는 나중에 다시 내보내요. 그 영역 차이는 무시.
- 2.3.2 제목 배지·2.3.1 모바일 배지 '준비 중' → 코드는 '잠시 중지'(Warning). 2.3.2 Store Card '준비중 · 14:30' → '잠시 쉬어요 · 14:30'. 그 글자 영역 차이는 무시.
- Figma 프로토타입의 DS 내부 연결(입력칸·버튼 안 숨은 연결, destName이 다른 앱 화면)은 무시.

## 6. 완료 기준
- 내 구역 모든 화면: `SCALE=2` 차이 ≤ 0.1% (위 알려진 불일치 영역만 예외 — 그 경우 이유를 적기)
- Figma 연결(`rx`)마다 같은 동작: 표 줄 → 상세, X → 목록, 탭 → 탭 화면, 버튼 → 창/다음 화면, 창 [닫기]/바깥/Esc → 닫힘, 내비 → 다른 구역
- 명세 카드의 동작(검색·필터 칩·스위치·저장 후 Snackbar 등)도 실제로 동작
- `npx tsc --noEmit -p .` 통과
