import { useEffect, useState, useSyncExternalStore } from 'react';
import { PinPad } from '../ds';
import { Dialog } from './Dialog';
import './second-pin.css';

/*
 * 0.2 2차 비밀번호 공통 창 — 정산 진입(3.2.1) · 개인정보 원문 보기(2.2.3 v3 · 4.1.7) · 수수료율 변경(2.3.9) 앞에서 같은 창을 써요.
 * 사장님 앱 PIN 창과 같은 구성: 제목 + 빨간 안내 한 줄 + DS PIN Pad. 4자리를 넣으면 바로 확인해요([확인] 버튼 없음).
 * 데모 규칙(가짜): 비밀번호 '1234'. 틀리면 0.2.1 '비밀번호가 맞지 않아요 (n/5)', 5번 틀리면 0.2.2 사용 제한 —
 * 시간이 지나도 풀리지 않고 최고 관리자가 4.2.7에서 풀어요(unlockSecondPin). 서버가 붙으면 checkSecondPinCode만 API로 바꿔요.
 */

const DEMO_SECOND_PIN = '1234';
export const SECOND_PIN_LENGTH = 4;
export const SECOND_PIN_MAX_FAILS = 5;

/** 틀린 횟수·잠금은 창을 닫았다 열어도, 다른 화면에서 열어도 이어져요(새로고침하면 처음부터) */
let fails = 0;
let locked = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach(fn => fn());
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };

/** 맞으면 'ok', 틀리면 'wrong', 이번에 5번째로 틀리면 'locked' */
export function checkSecondPinCode(pin: string): 'ok' | 'wrong' | 'locked' {
  if (locked) return 'locked';
  if (pin === DEMO_SECOND_PIN) { fails = 0; emit(); return 'ok'; }
  fails += 1;
  if (fails >= SECOND_PIN_MAX_FAILS) locked = true;
  emit();
  return locked ? 'locked' : 'wrong';
}

/** 4.2.7 [잠금 풀기]에서 불러요 — 틀린 횟수도 0으로 */
export function unlockSecondPin() { fails = 0; locked = false; emit(); }

/** 잠겼는지(관리자 상세의 '잠김' 표시 등) */
export function useSecondPinLocked() { return useSyncExternalStore(subscribe, () => locked, () => false); }
/** 지금까지 틀린 횟수(0~5) */
export function useSecondPinFails() { return useSyncExternalStore(subscribe, () => fails, () => 0); }

export interface SecondPinDialogProps {
  open: boolean;
  /** 제목(기본 '2차 비밀번호를 입력해 주세요') */
  title?: string;
  /** 맞게 넣었을 때 — 다음 화면으로 보내는 건 부르는 쪽이 해요 */
  onSuccess: () => void;
  /** [닫기] 키 · 바깥 · Esc — 어디로 돌아갈지는 부르는 쪽이 정해요(정산은 대시보드, 사장님은 2.2.2) */
  onClose: () => void;
}

export function SecondPinDialog({ open, ...rest }: SecondPinDialogProps) {
  if (!open) return null;
  return <SecondPinBody {...rest} />;
}

function SecondPinBody({ title = '2차 비밀번호를 입력해 주세요', onSuccess, onClose }: Omit<SecondPinDialogProps, 'open'>) {
  const [pin, setPin] = useState('');
  /** 이 창에서 마지막으로 틀린 횟수 — 있으면 빨간 안내를 보여 줘요 */
  const [wrongCount, setWrongCount] = useState<number | null>(null);
  const isLocked = useSecondPinLocked();

  const press = (d: string) => {
    if (isLocked) return;
    const next = (pin + d).slice(0, SECOND_PIN_LENGTH);
    if (next.length < SECOND_PIN_LENGTH) { setPin(next); return; }
    const result = checkSecondPinCode(next);
    setPin('');
    if (result === 'ok') { onSuccess(); return; }
    setWrongCount(fails);
  };
  const erase = () => { if (!isLocked) setPin(p => p.slice(0, -1)); };

  // 키보드로도 넣어요: 숫자 · Backspace(Esc는 Dialog가 닫아요)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); erase(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const message = isLocked
    ? '5번 잘못 입력해 사용이 제한됐어요\n최고 관리자에게 잠금 해제를 요청해 주세요'
    : wrongCount != null ? `비밀번호가 맞지 않아요 (${wrongCount}/${SECOND_PIN_MAX_FAILS})` : null;
  const state = isLocked ? 'locked' : wrongCount != null && pin.length === 0 ? 'error' : 'default';

  return (
    <Dialog label="2차 비밀번호" onClose={onClose} className="second-pin">
      <div className="second-pin__text">
        <h2 className="second-pin__title t-display-xs-bold">{title}</h2>
        {message && <p className="second-pin__message t-body-md-medium" role="alert">{message}</p>}
      </div>
      <PinPad filled={pin.length} length={SECOND_PIN_LENGTH} state={state} onDigit={press} onDelete={erase} onClose={onClose} />
    </Dialog>
  );
}
