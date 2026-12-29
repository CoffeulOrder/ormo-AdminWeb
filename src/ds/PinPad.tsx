import { Button } from './Button';
import './pin-pad.css';

export type PinPadState = 'default' | 'error' | 'locked';

export interface PinPadProps {
  /** 지금까지 넣은 숫자 수 */
  filled: number;
  /** 점 개수(Figma 4개) */
  length?: number;
  /** Default · Error(점 비움) · Locked(숫자·지우기 꺼짐, 닫기만 켜짐) */
  state?: PinPadState;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']];

/** DS PIN Pad — 사장님 앱 PIN 창과 같은 키패드(1~9 · 닫기 · 0 · 지우기). 값: figma-export/ds/PIN_Pad__863_40044.json */
export function PinPad({ filled, length = 4, state = 'default', onDigit, onDelete, onClose }: PinPadProps) {
  const locked = state === 'locked';
  const on = state === 'default' ? filled : 0;
  const key = (d: string) => (
    <Button key={d} variant="ghost" size="xl" disabled={locked} onClick={() => onDigit(d)}>{d}</Button>
  );
  return (
    <div className="ds-pin-pad">
      <div className="ds-pin-pad__dots" role="img" aria-label={`${length}자리 중 ${on}자리 입력`}>
        {Array.from({ length }, (_, i) => (
          <span key={i} className={`ds-pin-pad__dot${i < on ? ' ds-pin-pad__dot--on' : ''}`} />
        ))}
      </div>
      <div className="ds-pin-pad__keys">
        {ROWS.flat().map(key)}
        <Button variant="ghost" size="xl" onClick={onClose}>닫기</Button>
        {key('0')}
        <Button variant="ghost" size="xl" disabled={locked} onClick={onDelete} aria-label="한 자리 지우기">지우기</Button>
      </div>
    </div>
  );
}
