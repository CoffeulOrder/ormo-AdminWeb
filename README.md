# ORMO 관리자 웹

Figma `UIUX Design` › `Design [관리자 웹]` (섹션 '관리자 웹 · 보완 · 12/01')과 **같은 화면·같은 연결**로 만든 프론트엔드예요. 12/03 2차 변경은 [`docs/CHANGES_1203b.md`](docs/CHANGES_1203b.md).

**개발 전달 문서: [`docs/HANDOFF.md`](docs/HANDOFF.md)** — 화면↔주소, 서버 붙일 곳, 가짜로 둔 부분, 정해야 할 것.

## 실행

```bash
npm install
npm run dev        # http://localhost:5180
npm run build && npm run start   # 운영 빌드 실행(Next.js 서버)
```

베타 전이라 서버 대신 `src/data/fixtures.ts`의 가짜 데이터(시안에 적힌 값 그대로)를 써요. 서버가 붙으면 `src/data/store.ts`의 `actions`와 `useDB()`만 API로 바꾸면 돼요.

## 구조

| 폴더 | 내용 |
|---|---|
| `src/styles/tokens.css` | Figma DS 변수 → CSS 변수 (자동 생성: `node tools/gen-tokens.mjs`) |
| `src/ds/` | DS 부품(Action Button · Chip · Badge · Text Input · Field · Tabs · Callout · Switch · Table · Snackbar …) |
| `src/layout/` | 화면 틀(내비 240/72 · 모바일 위 바 + 덮개 내비), 상세 패널 440, 가운데 창, 칩 메뉴 |
| `src/screens/` | 로그인 · 대시보드 · 주문 · 정산 · 매장 · 사장님 · 메뉴 · 학교 · 회원 · 관리자 · 정책 |
| `src/app/` | Next.js App Router 라우트(각 주소 → `src/screens/`의 화면을 렌더) |
| `src/auth/` | 역할 · 권한 · 라우트 가드(`docs/AUTH.md`) |
| `figma-export/` | Figma에서 내보낸 화면 트리·PNG·DS 부품·변수 (비교 기준) |
| `tools/` | 내보내기 받는 서버, 토큰 생성, 화면 비교(`visual.mjs`), 연결 검사(`flows.mjs`) |

## 반응형

데스크톱 1280 이상(내비 240) · 태블릿 768~1279(내비 72, 상세는 오른쪽 덮개 패널) · 모바일 767 이하(위 바 56 + ☰ 덮개 내비, 상세는 새 화면) — Figma '반응형 규칙' 명세와 같아요.

## Figma와 같은지 확인

```bash
SCALE=2 node tools/visual.mjs          # 화면마다 Figma PNG와 픽셀 비교(차이 %) → tools/visual-out/
node tools/flows.mjs                   # 프로토타입 연결(누르면 어디로) 흐름 검사
```

Figma가 바뀌면: Figma 데스크톱에 `tools/figma-export-plugin`을 개발 플러그인으로 가져와 실행(받는 서버 `python3 tools/recv_server.py`가 켜져 있어야 해요) → `node tools/gen-tokens.mjs` → 위 검사.

### 브라우저와 Figma 렌더링 차이 보정
- Figma는 내용에 맞춘 글자 상자 폭을 정수로 올려요 → `.hug` 글자는 `src/lib/hugText.ts`가 같은 폭으로 맞춰요.
- 16px·24px 글자는 브라우저가 글꼴 높이를 반올림해 1px 위에 그려요 → `base.css`에서 글자만 1px 내려요.
- 표 칸 글자는 Figma에서 0.5px 자리 → `ds.css`에서 0.5px 올려요.
