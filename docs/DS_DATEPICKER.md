# DS Date Picker (12/03)

코드: `src/ds/DatePicker.tsx` · `src/ds/date-picker.css` · 흐름: `tools/flows/c-dates-datepicker.mjs`

## 목적
날짜 하나나 기간을 고를 때 씁니다. 브라우저 기본 날짜 칸(`input[type=date]`)은 OS마다 모양과 언어가 달라서 쓰지 않습니다.
사용처는 매장 수수료 '적용 시작일'(Single), 회원 '제한 종료일'(Single), 주문 기간 '직접 입력'(Range)입니다.

## 구성
- **Date Field**: Text Input과 같은 크기입니다. L 56은 DS Field 안의 폼용, M 48은 라벨 없는 툴바·필터용이며, 틀(`.ds-input`)을 그대로 씁니다. 글은 `YYYY.MM.DD`이고, 끝에 calendar 아이콘 24가 있습니다. 이 아이콘이 달력 열기 버튼입니다.
  - Range는 `2026.11.10 ~ 2026.11.20`처럼 보이며, 입력 칸이 2개(`{id}-from` · `{id}-to`)입니다.
- **Calendar**: `createPortal`로 띄운 판입니다. DS Menu와 같은 층(z 60)을 쓰고, 칸 아래에 붙습니다(아래 자리가 모자라면 위로).
  - 머리: `2026년 12월` + ‹ › 버튼(Icon Only S · Neutral Weak)
  - 요일 줄과 날짜 칸 40×40(`--height-md`, 모바일도 같음)

## Props
| 이름 | 형 | 설명 |
| --- | --- | --- |
| `id` | string | 입력 칸 id. Range는 `{id}-from` · `{id}-to` |
| `label` | string | 읽어 주는 이름('적용 시작일'). 버튼·달력 이름에 붙습니다 |
| `mode` | `'range'` \| 없음 | 없으면 Single |
| `value` / `onChange` | `DateKey \| null` · Range는 `{ from, to }` | `DateKey` = `'2026-12-01'` |
| `size` | `'l'` \| `'m'` | 기본 `'l'` |
| `min` · `max` | DateKey | 범위 밖은 Disabled입니다. 그 달 밖으로는 넘어가지 않습니다 |
| `isDateDisabled` | (d) => boolean | 휴무일처럼 날짜별로 막을 때 씁니다 |
| `today` | DateKey | 기본값은 `clock.ts todayKey()`입니다. `?now=`로 고정한 시계를 따릅니다 |
| `disabled` · `invalid` | boolean | Text Input과 같은 Disabled · Error 모양 |
| `placeholder` | string | 기본 `YYYY.MM.DD` |

함께 내보내는 도구: `Calendar`(판만 따로 쓸 때), `addDaysKey` · `addMonthsKey` · `formatDateKey` · `spokenDate` · `parseDateText` · `isDateAllowed`

## 상태와 토큰
| 상태 | 모양 |
| --- | --- |
| Field 기본 · Hover · Focused · Error · Disabled | Text Input(`.ds-input--l` 56 · `--m` 48)과 같은 높이·여백·모양입니다. Hover는 Figma DS처럼 테두리가 Default와 같습니다 |
| 아이콘 | `--icon-tertiary`, 꺼짐은 `--icon-disabled` |
| 판 | `--background-floated` · `--border-thin` `--border-default` · `--radius-xl` · `--effect-shadow-medium-shadow` · 안쪽 `--spacing-16` · 줄 사이 `--spacing-12` |
| 날짜 Hover / Pressed | `--fill-neutral-weak` / `--fill-pressed` |
| Today | `--text-brand` + Semibold, `aria-current="date"` |
| Selected(Range 시작·끝) | `--fill-brand` + `--text-on-fill` |
| In range | 칸 전체에 `--fill-brand-weak` 띠를 깝니다. 시작과 끝 칸은 반쪽만 칠합니다 |
| Disabled | `--text-quaternary`, 누를 수 없음(`aria-disabled`) |
| Focus | `--border-thick` `--blue-500` 테두리입니다. Selected 칸에서는 안쪽에 흰 띠를 둡니다 |

새 토큰 제안:
- `--height-touch`(44px): 모바일 날짜 칸을 손가락 크기로 키울 때 씁니다. 지금은 Figma 명세대로 40이고, `.ds-cal--touch` 자리만 비워 두었습니다.
- `--text-disabled`: 지금은 Disabled 날짜에 `--text-quaternary`를 빌려 씁니다.
- `--border-strong`: Field Hover 테두리용입니다. 생기면 Text Input과 함께 Hover를 진하게 바꿉니다.

## 동작
- **칸을 누르면** 달력이 열리고 초점은 칸에 남습니다. 그대로 쳐도 됩니다.
  - 아이콘을 누르거나 칸에서 ↓를 누르면 달력이 열리고 초점이 날짜로 갑니다.
- **치기**: `2026.12.01` · `2026-12-01` · `2026/12/1` · `20261201`을 받습니다.
  - 읽히면 바로 값이 됩니다(`min`과 `max`는 화면이 오류로 알립니다).
  - 다 못 치고 떠나면 이전 값으로 돌아갑니다.
- **Single**은 고르면 닫힙니다. **Range**는 두 번 고르면 닫히고, 거꾸로 고르면 앞뒤를 바꿉니다.
  - 시작만 고른 동안에는 마우스와 초점 자리까지 띠를 미리 칠합니다.
- **닫기**: Esc, 바깥 누르기, 초점이 밖으로 나가기. Esc는 달력만 닫고 초점을 칸으로 돌려줍니다(바깥 창은 그대로).

## 접근성
- 판은 `role="dialog"`이고 이름은 '{label} 고르기'입니다. 표는 `role="grid"`이며 `aria-labelledby`로 '2026년 12월'을 가리킵니다. 달이 바뀌면 `aria-live`로 읽어 줍니다.
- 날짜 버튼 이름은 '2026년 12월 1일 화요일'입니다.
  - 오늘은 `aria-current="date"`, 고른 칸은 `aria-selected`, 못 고르는 날은 `aria-disabled`입니다.
  - 못 고르는 날에도 초점은 갑니다(건너뛰지 않음).
- 키보드:
  - ← → ↑ ↓: 하루 / 한 주
  - Home · End: 주의 처음 / 끝
  - PageUp · PageDown: 달, Shift를 함께 누르면 해
  - Enter · Space: 고르기
  - Esc: 닫기
  - Tab은 판 안에서만 돕니다. 초점이 있는 날짜만 `tabIndex=0`입니다.
- 칸: `aria-haspopup="dialog"` · `aria-expanded` · `aria-controls` · `aria-invalid`. 달력 버튼 이름은 '{label} 달력 열기/닫기'입니다.

## 쓰는 법
- 오류 글은 Field의 `description`에 `FieldError`로 넣습니다(예: '내일 이후 날짜를 골라 주세요').
- 오늘은 꼭 `clock.ts`에서 읽습니다. 화면에 날짜 상수를 두지 않습니다.
- 기간 칸의 `<label htmlFor>`는 `{id}-from`을 가리킵니다.

## 예외
- 값이 `min`보다 앞서면(직접 친 경우) 그 달을 보여 주되 그 날은 Disabled입니다. 화면은 `invalid`와 오류 글로 알립니다.
- 값이 없으면 오늘이 있는 달을 엽니다. 오늘이 범위 밖이면 고를 수 있는 첫 날의 달을 엽니다.
- 화면 끝에서는 판을 8px 안쪽으로 붙이고, 스크롤하거나 창 크기가 바뀌면 다시 맞춥니다.
