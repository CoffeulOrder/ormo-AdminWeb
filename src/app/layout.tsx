import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../styles/tokens.css';
import '../styles/base.css';
import '../ds/ds.css';
import { HugTextBootstrap } from './HugTextBootstrap';

export const metadata: Metadata = {
  title: 'ORMO 관리자',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <HugTextBootstrap />
      </body>
    </html>
  );
}
