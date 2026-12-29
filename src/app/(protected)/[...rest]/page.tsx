import { redirect } from 'next/navigation';

/** App.tsx의 path="*" → /dashboard 와 같아요(로그인 뒤 모르는 주소는 대시보드로) */
export default function Page() {
  redirect('/dashboard');
}
