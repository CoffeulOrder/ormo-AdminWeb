'use client';
import { useEffect } from 'react';
import { startHugText } from '../lib/hugText';

/** main.tsx가 하던 일 — 앱이 브라우저에 떠야만 시작해요(서버에는 document가 없어요) */
export function HugTextBootstrap() {
  useEffect(() => { startHugText(); }, []);
  return null;
}
