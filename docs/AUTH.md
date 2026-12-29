# 역할 · 권한 (12/03)

관리자 웹은 역할 2개로 나눠요. 화면은 역할을 직접 보지 않고 **권한**으로만 물어봐요.

| 역할 | 코드 | 할 수 있는 것 |
|---|---|---|
| 최고 관리자 | `owner` | 메뉴 10개 전부 |
| 운영 담당 | `ops` | 정산 · 관리자를 뺀 8개 |

## 1. 코드 위치 — `src/auth/`

| 파일 | 하는 일 |
|---|---|
| `permissions.ts` | 권한 목록(`PERMISSIONS`) · 역할 → 권한 표(`ROLE_PERMISSIONS`) · 메뉴(= 주소 첫 마디) → 권한(`NAV_PERMISSION`) · `can(perm)` · `useCan(perm)` |
| `session.ts` | 로그인 세션(`{ id, role, permissions? }`)을 `createStore`로 들고, 탭의 `sessionStorage['ormo-admin-session']`에 남겨요. `signIn` · `signOut` · `useSession` · `useCurrentAdmin` |
| `RequireAuth.tsx` | 라우트 가드(App.tsx에서 로그인 뒤 화면을 모두 감싸요) |
| `Forbidden.tsx` | 권한 없는 주소로 들어왔을 때 그 화면 대신 그리는 DS Result |

권한 목록 — 권한 하나 = 메뉴 하나(그 안 기능까지):

`dashboard.view` · `orders.view` · `settlement.view` · `stores.view` · `owners.view` · `menus.view` · `schools.view` · `members.view` · `admins.manage` · `policy.manage`

운영 담당에게 없는 것: `settlement.view`, `admins.manage`.

## 2. 어디에 적용되나

| 곳 | 동작 |
|---|---|
| 사이드 내비(데스크톱 · 태블릿 · 모바일 ☰) | 권한 없는 메뉴는 아예 안 보여요. 묶음 안 메뉴가 다 빠지면 묶음(구분선 · 이름)도 숨겨요. 아래 계정 줄 = 로그인한 사람 이름 · 역할 |
| 주소 직접 입력 | `/settlement…` · `/admins…`를 운영 담당이 열면 화면 대신 '정산은 최고 관리자만 볼 수 있어요' · '관리자 메뉴는 최고 관리자만 쓸 수 있어요' + [대시보드로 가기]. 정산 2차 비밀번호 창도 뜨지 않아요 |
| 로그인 전 | 모든 화면 → `/login`. 로그인하면 열려던 주소로(권한이 없으면 대시보드) |
| 계정이 비활성이 됨 | 세션을 지우고 `/login`(명세 4.2.8 '바로 로그아웃돼요') |
| 대시보드 '확인이 필요해요' | 정산 줄('10월 정산 2건')은 `settlement.view`가 있을 때만 |

근거(명세 카드): 3.2.1 '최고 관리자만: 운영 담당은 사이드에 [정산]이 없어요' · 4.2.1 개발 '최고 관리자 전용 메뉴 — 운영 담당에게는 사이드에서 숨김' · 0.2.2 '해제: 최고 관리자 4.2.2 [잠금 풀기]' · QA 인과관계 '정산 3.2.1~3.2.8 (운영 담당은 메뉴 숨김)'.
확인 필요(명세 4.2.1): 운영 담당이 관리자 메뉴를 '읽기만' 할 수 있는지 — 지금은 숨겨요.

## 3. 시험용 임시 계정(가짜)

서버가 없어서 `src/screens/login/mockAuth.ts`가 흉내 내요. 비밀번호는 모든 계정 공통 프로젝트 데모 값 `ormo-demo`예요(진짜 비밀번호가 아니에요).

| 아이디 | 이름 | 역할 | 상태 | 로그인 |
|---|---|---|---|---|
| `gaeul.admin` | 가을 | 최고 관리자 | 사용 중 | 돼요 |
| `minjae.ops` | 오민재 | 운영 담당 | 사용 중 | 돼요 |
| `jiwoo.ops` | 한지우 | 운영 담당 | 사용 중 | 돼요 |
| `yujin.ops` | 서유진 | 운영 담당 | 비활성 | 안 돼요 — '비활성화된 계정이에요. 최고 관리자에게 문의해 주세요' |

- 관리자 화면에서 새로 추가한 운영 담당도 같은 데모 비밀번호로 들어갈 수 있어요(새로고침하면 가짜 데이터가 처음으로 돌아가요).
- 2차 비밀번호(정산 · 원문 보기 · 수수료율)는 데모 `1234` — `src/layout/SecondPinDialog.tsx`. 틀린 횟수 · 잠김은 지금 탭 하나에 하나예요(계정별이 아니에요). 서버가 붙으면 계정별로 서버가 들고 있어요.
- 역할을 바꿔 보려면: 내비 아래 [로그아웃] → 다른 계정으로 로그인. 탭을 닫으면 세션이 사라져요.

## 4. 운영 담당 최대 5명

- **사용 중(active) 계정만** 세요. 비활성 계정은 빼요(12/03 결정).
- [관리자 추가]: 사용 중 5명이면 꺼짐 + Callout '사용 중인 운영 담당은 최대 5명이에요…'(4.2.12).
- [다시 사용하기]: 사용 중 5명이면 꺼짐 + 상세 위 Callout '사용 중인 운영 담당이 5명이에요. 다시 사용하려면 쓰지 않는 계정을 먼저 비활성화해 주세요.'(시안 없음).
- 같은 검사를 데이터 쪽(`adminActions.add` · `setStatus`)에서도 한 번 더 해요. 서버도 `ADMIN_CREATE` · `ADMIN_UPDATE(상태)`에서 꼭 다시 검사해 주세요.

## 5. 서버 붙일 때(개발팀)

1. **로그인**: `checkAdmin`(mockAuth.ts)을 `POST /auth/login` 호출로 바꿔요. 응답 = `{ admin: { id, name, role }, permissions: ["orders.view", …] }`.
   토큰은 httpOnly 쿠키로 받고 화면 코드엔 두지 않아요. 받은 값으로 `signIn({ id, role, permissions })`.
2. **권한 표 교체**: `session.permissions`가 있으면 `can()` · `useCan()` · 내비 · 가드가 그 목록을 써요(`permissionsOf`). 역할 표(`ROLE_PERMISSIONS`)는 서버 응답이 없을 때만 써요.
   새 권한을 더하면 `PERMISSIONS`에 이름을 더하고(서버와 같은 문자열), 메뉴면 `NAV_PERMISSION`에도 이어요.
3. **진짜 검증은 서버**: 화면에서 숨기고 막는 건 편의예요. 정산 · 관리자 API는 서버가 요청마다 권한을 보고 403을 돌려줘야 해요(주소를 몰래 불러도 데이터가 나가지 않게).
   403이 오면 `Forbidden`을, 401이 오면 `signOut()` 후 `/login`을 보여 주면 돼요.
4. **세션 만료 · 비활성화**: 서버가 401을 주면 로그인으로. 최고 관리자가 다른 사람을 비활성화하면 그 사람의 세션을 서버에서 끊어요(명세 4.2.8).

## 6. 시험 도구

- `tools/visual.mjs` · `tools/flows.mjs`는 시작 전에 세션을 넣어요(기본 = 최고 관리자 `gaeul.admin`).
  시나리오 · 흐름에 `session: null`이면 로그인 전, `session: '{"id":"minjae.ops","role":"ops"}'`면 운영 담당으로 시작해요.
- 권한 흐름: `node tools/flows.mjs 권한` (`tools/flows/a-roles.mjs`).
