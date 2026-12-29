import { Suspense } from 'react';
import { LoginPage } from '../../screens/login/LoginPage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  );
}
