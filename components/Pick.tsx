'use client';
import { useId } from 'react';
import { careers, type CareerId } from '@/lib/content';
import css from './Pick.module.css';

/** "Which one would you pick?" Asked twice: before the four careers and after them. */
export function Pick({ label, value, onPick }: { label: string; value: CareerId | 'unsure' | null; onPick: (v: CareerId | 'unsure') => void }) {
  const id = useId();
  return (
    <div className={css.pick}>
      <p id={id}>{label}</p>
      <div role="group" aria-labelledby={id}>
        {careers.map((c) => (
          <button key={c.id} type="button" aria-pressed={value === c.id} style={{ '--c': c.colour } as React.CSSProperties} onClick={() => onPick(c.id)}>{c.name}</button>
        ))}
        <button type="button" aria-pressed={value === 'unsure'} className={css.unsure} onClick={() => onPick('unsure')}>Not sure</button>
      </div>
    </div>
  );
}
