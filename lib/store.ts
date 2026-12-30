'use client';
import { useSyncExternalStore } from 'react';
import type { World } from './world/engine';
import type { CareerId } from './content';

/** What the visitor has told the page so far. It stays in the page; nothing is sent anywhere. */
export interface Answers {
  /** the career they would pick, asked before the four careers and again at the end */
  guess: CareerId | 'unsure' | null;
  final: CareerId | 'unsure' | null;
  /** their call on each career: 1 is the first answer, -1 the second */
  calls: Record<CareerId, number>;
  instinct: string | null;
  opening: string | null;
}
let answers: Answers = { guess: null, final: null, calls: { research: 0, banking: 0, venture: 0, wealth: 0 }, instinct: null, opening: null };
const listeners = new Set<() => void>();

export const store: { world: World | null } = { world: null };
export const getAnswers = () => answers;
export function setAnswer<K extends keyof Answers>(key: K, value: Answers[K]) {
  if (answers[key] === value) return;
  answers = { ...answers, [key]: value };
  listeners.forEach((l) => l());
}
export const setCall = (id: CareerId, v: number) => setAnswer('calls', { ...answers.calls, [id]: v });
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const useAnswers = () => useSyncExternalStore(subscribe, getAnswers, getAnswers);

/** the first January somebody reading this today is likely to be at work */
export const firstYear = () => new Date().getFullYear() + 1;
