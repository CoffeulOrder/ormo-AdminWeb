# 12/03 DS 추가·정리

## 1. Page Header(패턴) — `src/ds/PageHeader.tsx`
- Figma: Design System › ❖ ADMIN WEB › Page Header(335:1538), Type = Default | With filters | Month.
- props: `title` · `description`(선택, 기본 없음) · `lead`(Month Nav 등 제목 자리) · `actions`(검색 315 · 버튼) · `filters`(아래 줄).
- 여백: 위 spacing-20 · 제목 줄 ↔ 필터 spacing-16 · 머리 ↔ 본문 spacing-24(목록 판 gap, 정책만 8).
- 규칙: 설명은 꼭 필요할 때만 한 줄(Body md/Regular · text-secondary). 모바일은 Top Bar. 화면마다 h1 하나.
- 기존 `src/layout/PageHead.tsx`는 이름만 이어 주는 얇은 포장이에요(`right` → `actions`).

## 2. Date Picker(컴포넌트) — `src/ds/DatePicker.tsx`, 명세 `docs/DS_DATEPICKER.md`
- Figma: Design System › Date Picker(335:15) — Date Field(Size M 48 | L 56 × State 6) · Calendar(Single | Range) · Day Cell(State 8).
- 쓰는 곳: 매장 수수료 적용 시작일(단일, 내일부터) · 회원 제한 종료일(단일, 내일부터) · 주문 기간 직접 입력(기간, 오늘까지).

## 3. 버튼 두 개가 나란할 때(짝 버튼) — `src/ds/ds.css` `.ds-btn-pair`, Bottom CTA
- 보조(앞) = 글자 폭(크기별 좌우 여백) + 최소 폭 `--button-min-width`(96), 주(뒤) = 남은 폭.
- 화면마다 두던 고정 폭 96 · 120 · 142 · 200을 모두 없앴어요(모바일 창 [닫기], 회원 [탈퇴 처리], 메뉴 [삭제]·옵션 그룹 [그룹 삭제], Bottom CTA 주 버튼).
- 데스크톱 창의 같은 폭 두 버튼(1:1)은 DS Dialog 패턴이라 그대로예요.

## 4. 토큰
| 토큰 | 값 | 역할 |
|---|---|---|
| `--layout-sub-pane-width` (Figma `Layout/sub-pane-width`) | 280 | 목록 옆 보조 목록 판(5.1 카테고리) |
| `--button-min-width` (Figma `Component/button-min-width`) | 96 | 짝 버튼 중 보조 버튼 최소 폭 |

### 제안만 하고 만들지 않은 토큰(결정 필요)
- `Semantic/Border/Strong` — 입력 칸 Hover 테두리(지금 Hover = Default).
- `Semantic/Text/Disabled` — 지금 Text/Quaternary를 빌려 써요.
- 터치 높이 44 — 모바일 날짜 칸을 손가락 크기로 키울 때.
- `layout/result-width` 375 — 빈 화면 Result 폭이 8곳에 같은 값으로 반복돼요.
- 검색칸 폭 315 — 지금 CSS 한 곳(`.toolbar__search`)에서만 써요.
