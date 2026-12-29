import { Button } from '../../ds';
import { Dialog } from '../../layout/Dialog';

/** 2.3.5 임시 비밀번호 — 한 번만 보여줘요. [복사] → Snackbar '복사했어요' · [확인했어요] → 닫기(2.3.4) */
export function TempPasswordDialog({ accountId, value, onCopy, onClose }: {
  accountId: string; value: string; onCopy: () => void; onClose: () => void;
}) {
  const copy = () => { navigator.clipboard?.writeText(value.replace(/\s/g, '')).catch(() => {}); onCopy(); };
  return (
    <Dialog label="임시 비밀번호를 만들었어요" onClose={onClose}>
      <div className="dialog__text">
        <h2 className="dialog__title t-display-xs-bold">임시 비밀번호를 만들었어요</h2>
        <p className="dialog__desc t-body-lg-regular">임시 비밀번호를 사장님께 전해 주세요. 창을 닫으면 다시 볼 수 없어요.</p>
      </div>
      <div className="st-temp">
        <div className="st-temp__text">
          <p className="t-body-sm-regular c-tertiary">{accountId}</p>
          <p className="st-temp__value t-display-xs-bold">{value}</p>
        </div>
        <Button variant="outline" size="s" onClick={copy}>복사</Button>
      </div>
      <div className="dialog__buttons">
        <Button variant="brand-solid" size="xl" onClick={onClose}>확인했어요</Button>
      </div>
    </Dialog>
  );
}

const ALNUM = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const pick = (set: string) => set[Math.floor(Math.random() * set.length)];
/** 새 임시 비밀번호(헷갈리는 0·O·1·l 빼고 4자 + 4자). 서버가 붙으면 서버 값으로 */
export function makeTempPassword() {
  const four = () => Array.from({ length: 4 }, () => pick(ALNUM)).join('');
  return `${four()} ${four()}`;
}
