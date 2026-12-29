'use client';
// react-router-dom과 거의 같은 모양의 훅들 — Next.js App Router(next/navigation) 위에 얇게 올렸어요.
// 화면 코드(src/screens/**)는 react-router 시절 그대로 두고, import만 여기로 바꿔요.
//
// · useParams(): 이름 있는 구간(/stores/[storeId]/[tab])은 그대로, 전체 구간([[...slug]])은
//   react-router의 '/*' 와 같은 뜻으로 params['*']에 'a/b' 형태로 모아 줘요.
// · useSearchParams(): react-router처럼 [URLSearchParams, setParams] 튜플이에요. setParams는
//   router.push/replace로 주소를 바꿔요(react-router의 { replace } 옵션도 그대로 받아요).
import { useCallback, useMemo } from 'react';
import {
  usePathname,
  useRouter,
  useParams as useNextParams,
  useSearchParams as useNextSearchParams,
} from 'next/navigation';

export function useParams(): Record<string, string | undefined> {
  const raw = useNextParams<Record<string, string | string[] | undefined>>();
  return useMemo(() => {
    const out: Record<string, string | undefined> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (key === 'slug') {
        out['*'] = Array.isArray(value) ? value.join('/') : (value ?? '');
      } else {
        out[key] = Array.isArray(value) ? value[0] : value;
      }
    }
    return out;
  }, [raw]);
}

export interface SetSearchParamsOptions {
  replace?: boolean;
}
export type SetSearchParams =
  | URLSearchParams
  | ((prev: URLSearchParams) => URLSearchParams);

export function useSearchParams(): [URLSearchParams, (next: SetSearchParams, opts?: SetSearchParamsOptions) => void] {
  const current = useNextSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const set = useCallback(
    (next: SetSearchParams, opts?: SetSearchParamsOptions) => {
      const base = new URLSearchParams(current.toString());
      const resolved = typeof next === 'function' ? next(base) : next;
      const qs = resolved.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (opts?.replace) router.replace(url);
      else router.push(url);
    },
    [current, pathname, router],
  );

  return [useMemo(() => new URLSearchParams(current.toString()), [current]), set];
}

export function useLocation() {
  const pathname = usePathname();
  const search = useNextSearchParams().toString();
  return { pathname, search: search ? `?${search}` : '', hash: '', state: null as unknown, key: 'default' };
}
