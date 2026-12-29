import type { CSSProperties } from 'react';
import { cx } from '../lib/cx';
// Figma에서 내보낸 아이콘(면 아이콘, Material Rounded)을 currentColor로 칠해요.
// 아이콘 svg 본문은 빌드 전에 미리 구워 둬요(Next.js는 Vite의 import.meta.glob을 지원하지 않아요).
// 아이콘을 추가·수정하면: node tools/gen-icons.mjs
import { ICONS } from './icons.generated';

export type IconName =
  | 'alert-circle' | 'check' | 'check-circle' | 'chevron-down' | 'chevron-left' | 'chevron-right' | 'close' | 'coffee'
  | 'document' | 'drag-handle' | 'eye' | 'eye-off' | 'image' | 'info' | 'key' | 'lock' | 'logout' | 'menu' | 'message' | 'minus'
  | 'plus' | 'receipt' | 'refresh' | 'search' | 'star' | 'store' | 'trash' | 'unlock' | 'user-circle' | 'user' | 'users'
  | 'grid' | 'school' | 'user-square' | 'shield-user' | 'settings'
  // 12/03: 새 화면 아이콘은 figma-export/icons 에서 src/assets/icons 로 복사해 이름 그대로 써요
  | (string & {});

export interface IconProps {
  name: IconName;
  size?: number;
  /** CSS 색(보통 토큰 변수). 비우면 부모 글자색(currentColor) */
  color?: string;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

export function Icon({ name, size = 24, color, className, style, title }: IconProps) {
  const def = ICONS[name];
  if (!def) return null;
  return (
    <svg
      className={cx('ds-icon', className)}
      width={size}
      height={size}
      viewBox={def.viewBox}
      fill="none"
      style={{ color, ...style }}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      dangerouslySetInnerHTML={{ __html: (title ? `<title>${title}</title>` : '') + def.body }}
    />
  );
}
