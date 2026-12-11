# ORMO 관리자 웹 — 개발 전달 (2026-12-03)

> Figma `UIUX Design` › `Design [관리자 웹]` › 섹션 **관리자 웹 · 보완 · 12/01**(`1683:42611`)과 화면·연결이 같은 프론트엔드예요.
> 화면은 다 만들어져 있고, **서버만 붙이면 돼요.** 지금은 가짜 데이터로 돌아가요.
> 이번 차수(12/03 2차)에서 바뀐 정책·화면·컴포넌트 요약: [`docs/CHANGES_1203b.md`](CHANGES_1203b.md)

## 1. 지금 상태

| 항목 | 상태 |
|---|---|
| 화면 | 메뉴 10개(대시보드 · 주문 조회 · 정산 · 매장 · 사장님 · 메뉴 관리 · 학교 · 회원 · 관리자 · 정책) + 로그인, 데스크톱 · 태블릿 · 모바일 |
| Figma와 같은지 | 2배(레티나) 픽셀 비교 155장 — 122장 차이 0.1% 이하, 평균 0.11%. 남은 차이는 옛 시안 · Figma끼리 어긋난 곳(`docs/FIGMA_FIXES.md`) |
| 동작 | 유저 흐름 146개 자동 검사 통과(`node tools/flows.mjs`) |
| 서버 | 없음 — `src/data/`의 가짜 데이터 |
| 로그인 · 권한 | 가짜 로그인 + 역할 2개(최고 관리자 · 운영 담당) — `docs/AUTH.md` |

## 2. 실행

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # dist/ (정적 파일. SPA라 모든 주소를 index.html로 돌려 주세요)
```

- 기술: Vite 5 · React 18 · TypeScript · react-router 6 · 글꼴 Pretendard(npm). 다른 라이브러리 없음.
- 브라우저: 최신 Chrome · Safari · Edge.

### 시험 계정(가짜 — 비밀번호 모두 `ormo-demo`, 2차 비밀번호 `1234`)
| 아이디 | 역할 | 확인할 수 있는 것 |
|---|---|---|
| `gaeul.admin` | 최고 관리자 | 메뉴 10개 전부 |
| `minjae.ops` · `jiwoo.ops` | 운영 담당 | 정산 · 관리자 메뉴 없음, 주소로 들어가도 '권한 없음' |
| `yujin.ops` | 운영 담당(비활성) | 로그인 막힘 안내 |

### 날짜(테스트 날짜 고정)
- 앱의 '지금'은 `src/data/clock.ts` 하나예요. 기본은 실제 한국 시간이에요.
- 주소에 `?now=2026-12-01T14:20`을 붙이면 그 탭은 그 시각으로 고정돼요(Figma 시안 기준 시각). `?now=real`이면 풀려요.
- 배포본을 고정하려면 빌드 환경 변수 `VITE_ORMO_NOW=2026-12-01T14:20`.
- 가짜 데이터는 `DATA_BASE`(12월 1일 14:20) 기준으로 적고 `at()`으로 오늘에 맞춰 옮겨요. **서버가 붙으면 서버 시각을 그대로 쓰고 `at()`은 빼 주세요.**

## 3. 화면 ↔ 주소

주소가 곧 화면 상태예요. 필터 · 검색어 · 기간도 주소(`?q=`, `?status=`, `?from=&to=` …)에 남아요.

| 주소 | 화면 |
|---|---|
| `/login` | 0.1 로그인(실패 · 5번 실패 잠금 · 비활성 계정) |
| `/dashboard` | 1.1 대시보드(KPI · 30일 그래프 · 확인이 필요해요) |
| `/orders` · `/orders/:orderId` | 3.1 주문 조회 · 상세 · 환불(전체/일부) · 환불할 수 없음 |
| `/settlement` | 3.2 정산표 · 달력 · 정산서 · 확정 · CSV · PDF (2차 비밀번호) |
| `/stores` · `/stores/:id/:tab` · `/stores/new` | 2.3 매장 목록 · 상세(기본 정보 · 영업시간 · 수수료 · 지점 계정) · 등록 6단계 |
| `/owners` · `/owners/:id` | 2.2 사장님 목록 · 상세 · 원문 보기 · 거래 정지 · PG |
| `/menus` · `/menus/:id/:tab` | 5.1 메뉴 관리(카테고리 판 · 메뉴 표) · 메뉴 상세 · 옵션 그룹 |
| `/schools` | 7 학교 |
| `/members` · `/members/:id` | 4.1 회원 목록 · 상세 · 이용 제한 · 탈퇴 · 원문 보기 |
| `/admins` · `/admins/:id` | 4.2 관리자(최고 관리자 전용) |
| `/policy` | 6.1 운영 정책 |

화면별로 '어떤 순서로 눌러서 그 상태가 되는지'는 `tools/scenarios/*.mjs`(Figma 프레임 id별), 동작 흐름은 `tools/flows/*.mjs`에 있어요.

## 4. 폴더

```
src/
  styles/tokens.css   Figma DS 변수 → CSS 변수(자동 생성: node tools/gen-tokens.mjs, 직접 고치지 않기)
  styles/base.css     글꼴 · 기본값 · 렌더링 보정(§8)
  ds/                 DS 부품 — Button · Chip · Badge · TextInput · Field · Tabs · Callout · Switch · Table · Pagination ·
                      SegmentedControl · Snackbar · Result · BottomCTA · SideNav · MobileTopBar · Stats · PinPad ·
                      PageHeader(패턴) · DatePicker(Date Field · Calendar) …
  layout/             AdminLayout(내비 240/72 · 모바일 위 바 + ☰) · DetailPanel(440) · Dialog · ChipMenu · SecondPinDialog
  auth/               역할 → 권한 표 · 세션 · 라우트 가드 · 권한 없음 화면
  pages/              구역마다 페이지 하나가 세 크기를 다 처리
  data/               types.ts(모델) · fixtures.ts(가짜 데이터) · store.ts(읽기/쓰기) · clock.ts(지금) ·
                      orders.ts(환불 계산) · settlement.ts(정산 계산) · stores.ts(수수료 이력) · format.ts
  lib/                useBreakpoint(1280 / 768) · transition · hugText
```

규칙: 색 · 간격 · 모서리는 `tokens.css` 변수만, 글자는 `t-<스타일>` 클래스(`Body md/Semibold` → `t-body-md-semibold`)만 써요. 화면 문구는 Figma 문구 그대로예요(해요체).
DS 추가 · 정리 내용: `docs/DS_UPDATES_1203.md`, Date Picker 명세: `docs/DS_DATEPICKER.md`.

## 5. 서버 붙일 곳

화면은 `useDB()`로 읽고 `actions.*`로만 바꿔요(`src/data/store.ts`). **이 파일만 API로 바꾸면** 화면 코드는 그대로 써요.
화면이 쓰는 데이터 모양은 `src/data/types.ts`. 같은 데이터는 한 원본만 읽어요(회원 주문 이력 = 주문, 정산 = 주문 · 매장 · 사장님, 대시보드 주의 항목 = 매장 상태 · 사장님 PG).

| 구역 | 문서 / 제안 API |
|---|---|
| 로그인 · 권한 | `docs/AUTH.md` §5 — 로그인 응답에 역할 · 권한 목록, 정산 · 관리자 API는 서버에서 403 |
| 환불 · 정산 | `docs/SETTLEMENT_POLICY.md` §7 — `POST /orders/:id/refunds`, 정산 줄 `kind`(정산/조정) · `fromMonth`, 매장 · 달 단위 확정, PG 취소 웹훅 |
| 주문 목록 | `GET /orders?from&to&campus&store&status&member&q&page` |
| 원문 보기 | `POST /auth/second-password` → 원문 60초 조회(감사 로그) |
| 매장 · 사장님 · 메뉴 · 학교 · 회원 · 관리자 · 정책 | `store.ts`의 `actions.*` 이름 그대로 저장 API |

**가짜라서 바꿔야 하는 것**
- `src/pages/login/mockAuth.ts` — 로그인 · 5번 실패 잠금 · 비활성 계정.
- `src/layout/SecondPinDialog.tsx` — 2차 비밀번호(`1234`) · 틀린 횟수 · 잠김(지금은 탭 하나에 하나 → 서버가 계정별로).
- `src/data/clock.ts`의 `at()` · `DATA_BASE` — 가짜 데이터 날짜 옮기기.
- `src/data/dashboard.ts`의 30일 그래프 값 · 취소율 · 미정산 항목.

**아직 없는 것**: 로딩 · 네트워크 오류 화면(DS Button Loading · Result Error는 있음), 실시간 갱신.

## 6. 개발팀이 정해야 할 것

1. 서버 권한 검증과 운영 담당 5명 제한(사용 중 계정만, 다시 사용할 때도)을 서버에서도 검사
2. 확정 뒤 환불 조정을 넣을 달, 부분 환불 때 수수료 · PG 수수료 부담, 반올림 단위
3. 확정 달 주문을 관리자 웹에서 환불해도 되는지(지금 막음)
4. 사장님 앱 환불 API · PG 취소 웹훅을 같은 `refunds`에 쌓는 방식과 중복 방지 키
5. 조정이 정산액보다 클 때(마이너스 정산), 전액 환불 주문을 정산 주문 수에서 뺄지
6. 환불 · 확정 감사 기록 위치, 서버 시각 KST 통일
7. 운영 담당이 관리자 메뉴를 읽기만 할 수 있는지(지금 숨김), 대시보드 '수수료 수익' 노출 여부

자세한 근거: `docs/SETTLEMENT_POLICY.md` §6, `docs/AUTH.md`.

## 7. 레이아웃 규칙(창 크기)

- 데스크톱 1280 이상(내비 240) · 태블릿 768~1279(내비 72, 상세는 덮는 패널) · 모바일 767 이하(위 바 56 + ☰).
- 화면 틀은 창 높이(100vh)에 고정이고, 넘치는 내용은 **칸 안에서** 스크롤해요: 사이드 내비 메뉴 칸(계정 줄은 아래 고정) · 목록 판 · 상세 패널 · 대시보드 본문 · 창(Dialog). 노트북처럼 낮은 창(약 1288×694)에서도 잘리지 않게 확인했어요.

## 8. Figma와 같게 유지하기

```bash
SCALE=2 node tools/visual.mjs     # Figma PNG와 픽셀 비교 → tools/visual-out/<프레임>@2x.png = [Figma | 앱 | 다른 곳]
node tools/flows.mjs              # 유저 흐름 146개
npx tsc --noEmit -p .             # 타입 검사
```
- 비교 기준 그림 `figma-export/`(약 70MB)는 전달 압축에서 뺐어요. 픽셀 비교가 필요하면 디자이너에게 따로 받거나 Figma 내보내기 플러그인(`tools/figma-export-plugin`)으로 다시 받으세요. 흐름 검사 · 타입 검사는 없어도 돌아가요.
- 토큰: Figma 변수가 바뀌면 → 내보내기 → `node tools/gen-tokens.mjs`.
- 렌더링 보정 — 지우지 마세요: `.hug` 글자 폭 정수 올림(`lib/hugText.ts`), 16 · 24px 글자 1px 내림(`base.css`), 표 칸 글자 0.5px 올림(`ds.css`).

## 9. 문서

| 문서 | 내용 |
|---|---|
| `docs/HANDOFF.md` | 이 문서 |
| `docs/CHANGES_1203b.md` | 12/03 2차 변경 요약(정책 · 화면 · 컴포넌트 · 토큰 · 확인 사항) |
| `docs/AUTH.md` | 역할 · 권한 · 시험 계정 · 서버 연동 |
| `docs/SETTLEMENT_POLICY.md` | 환불 · 정산 · 조정 계산과 정할 것 · API 제안 |
| `docs/DS_UPDATES_1203.md` · `docs/DS_DATEPICKER.md` | Page Header · Date Picker · 짝 버튼 규칙 · 토큰 |
| `docs/FIGMA_FIXES.md` · `docs/FIGMA_PARITY.md` | Figma끼리 어긋난 곳 · 비교 규칙 |
| Figma 각 화면 아래 **Spec 카드** | 이동 · 상태 · 문구 · 개발 — 동작의 원본 |
