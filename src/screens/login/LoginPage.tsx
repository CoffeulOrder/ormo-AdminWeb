'use client';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button, Field, Icon, TextInput } from '../../ds';
import { FieldError } from '../../ds/FieldError';
import { useGo } from '../../lib/transition';
import { useCountdown } from '../../lib/useCountdown';
import { checkAdmin, loginGuard } from './mockAuth';
import { signIn } from '../../auth/session';
import { NAV_PERMISSION, navKeyOf, permissionsOf } from '../../auth/permissions';
import { adminActions } from '../../data/admins';
import './login.css';

const logo = '/logo/ormo-color.svg';

type LoginError = null | 'mismatch' | 'locked' | 'inactive';

const ERROR_TEXT: Record<Exclude<LoginError, null>, string> = {
  mismatch: '아이디나 비밀번호를 다시 확인해 주세요', // 어느 쪽이 틀렸는지는 알려주지 않아요
  locked: '비밀번호를 5번 잘못 입력했어요', // 12/03 Figma 문구
  inactive: '비활성화된 계정이에요. 최고 관리자에게 문의해 주세요', // 시안 없음 — 아이디 · 비밀번호가 맞을 때만
};

/** 0.1 로그인 — 사장님 웹 0.1.1과 같은 틀(로고 · Field · Bottom CTA). 데스크톱·태블릿은 폭 480 가운데, 모바일은 화면 − 40 */
export function LoginPage() {
  const go = useGo();
  /** 로그인 전에 열려던 주소(가드가 ?from=으로 넘겨줘요) */
  const from = useSearchParams().get('from') ?? undefined;
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<number | null>(() => loginGuard.lockedUntil);
  const [error, setError] = useState<LoginError>(() => (loginGuard.lockedUntil ? 'locked' : null));
  const idRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const locked = lockedUntil != null;

  // 잠금이 끝나면 다시 입력할 수 있어요(비밀번호만 비워요)
  const left = useCountdown(lockedUntil, () => {
    loginGuard.unlock();
    setLockedUntil(null);
    setError(null);
    setPw('');
    pwRef.current?.focus();
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (locked) return;
    if (!id.trim()) { idRef.current?.focus(); return; }
    if (!pw) { pwRef.current?.focus(); return; }
    const r = checkAdmin(id, pw);
    if (r.result === 'ok') {
      const session = { id: r.admin.id, role: r.admin.role };
      signIn(session);
      adminActions.touchLogin(r.admin.id);
      // 첫 화면 = 1.1.1 대시보드(12/03 Figma 연결 · 명세 1.1.1). 로그인 전에 열려던 주소가 있고 권한이 있으면 그리로
      const key = from ? navKeyOf(from) : null;
      go(from && key && permissionsOf(session).includes(NAV_PERMISSION[key]) ? from : '/dashboard', { replace: true });
      return;
    }
    setError(r.result);
    if (r.result === 'locked') setLockedUntil(loginGuard.lockedUntil);
  };
  // 틀린 뒤 다시 고치기 시작하면 빨간 테두리를 지워요
  const edit = (set: (v: string) => void) => (v: string) => { set(v); if (error === 'mismatch' || error === 'inactive') setError(null); };

  const [wrapRef, boxRef, top] = usePixelCenter();
  // 비활성 계정은 입력이 틀린 게 아니라서 칸을 빨갛게 하지 않아요(안내 글만)
  const invalid = error === 'mismatch' || error === 'locked';

  return (
    <main className="login" ref={wrapRef}>
      <form className="login__box" ref={boxRef} style={{ marginTop: top }} onSubmit={submit} noValidate aria-label="관리자 로그인">
        <div className="login__head">
          <img className="login__logo" src={logo} alt="ORMO" />
          <h1 className="login__title t-display-sm-semibold">관리자 계정으로 로그인해 주세요</h1>
        </div>
        <div className="login__fields">
          <Field label="아이디" htmlFor="login-id" invalid={invalid}>
            <TextInput
              ref={idRef}
              id="login-id"
              name="username"
              size="l"
              value={id}
              onChange={edit(setId)}
              invalid={invalid}
              readOnly={locked}
              autoComplete="username"
              autoCapitalize="off"
              spellCheck={false}
            />
          </Field>
          <Field
            label="비밀번호"
            htmlFor="login-pw"
            invalid={invalid}
            description={error ? <FieldError>{ERROR_TEXT[error]}</FieldError> : undefined}
          >
            <TextInput
              ref={pwRef}
              id="login-pw"
              name="password"
              size="l"
              type={showPw ? 'text' : 'password'}
              value={pw}
              onChange={edit(setPw)}
              invalid={invalid}
              readOnly={locked}
              autoComplete="current-password"
              suffix={
                <button
                  type="button"
                  className="login__eye"
                  aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}
                  aria-pressed={showPw}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => setShowPw(s => !s)}
                >
                  <Icon name={showPw ? 'eye-off' : 'eye'} size={24} />
                </button>
              }
            />
          </Field>
        </div>
        <div className="login__cta">
          <Button type="submit" variant="brand-solid" size="xl" fullWidth disabled={locked}>
            {locked ? `${left}초 후 다시 시도해 주세요` : '로그인'}
          </Button>
          <p className="login__help t-body-md-regular">계정을 잊었다면 운영 책임자에게 문의해 주세요</p>
        </div>
      </form>
    </main>
  );
}

/** 화면 가운데에 두되 위 여백을 정수 px로 반올림해요(Figma 프레임의 y가 정수라 글자·테두리 자리가 같아져요) */
function usePixelCenter() {
  const wrap = useRef<HTMLElement>(null);
  const box = useRef<HTMLFormElement>(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const w = wrap.current, b = box.current;
    if (!w || !b) return;
    const measure = () => setTop(Math.max(0, Math.round((w.clientHeight - b.getBoundingClientRect().height) / 2)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(w); ro.observe(b);
    return () => ro.disconnect();
  }, []);
  return [wrap, box, top] as const;
}
