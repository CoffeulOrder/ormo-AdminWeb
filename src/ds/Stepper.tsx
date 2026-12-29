import { cx } from '../lib/cx';
import { Icon } from './Icon';

export type StepState = 'done' | 'current' | 'upcoming';

/** Stepper / Step (관리자 웹 로컬 부품) */
export function Step({ state, number, label }: { state: StepState; number: number; label: string }) {
  return (
    <span className={cx('ds-step', `ds-step--${state}`)} aria-current={state === 'current' ? 'step' : undefined}>
      <span className="ds-step__dot">
        {state === 'done' ? <Icon name="check" size={16} /> : <span className="t-body-sm-semibold">{number}</span>}
      </span>
      <span className="ds-step__label t-body-md-semibold hug">{label}</span>
    </span>
  );
}
