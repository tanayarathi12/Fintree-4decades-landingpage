'use client';
import { useEffect, useRef, useState } from 'react';
import { href } from '@/lib/content';
import { onFrame } from '@/lib/scroll';
import css from './ActionBar.module.css';

/** On phones: one next step always within reach. The free demo until the price, then the price. */
export function ActionBar() {
  const [mode, setMode] = useState<'off' | 'demo' | 'pay'>('off');
  const now = useRef(mode);
  useEffect(() => {
    let from = 1e9, price = 1e9, priceEnd = 1e9, end = 1e9, demo: [number, number] = [1e9, 1e9], again: [number, number] = [1e9, 1e9], calls: [number, number] = [1e9, 1e9];
    const measure = () => {
      const at = (s: string) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [r.top + scrollY, r.bottom + scrollY] : [1e9, 1e9]; };
      from = at('#how-it-works')[0]; calls = at('#careers') as [number, number]; [price, priceEnd] = at('#price'); end = at('[data-stop="mark"]')[0]; demo = at('[aria-labelledby="demo-title"]') as [number, number]; again = at('[aria-labelledby="again-title"]') as [number, number];
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const stop = onFrame(({ y, vh }) => {
      const near = (a: number, b: number) => y + vh > a && y < b;
      const m = y < from - vh * 0.3 || y > end - vh * 0.5 || (y > calls[0] - vh * 0.6 && y < calls[1] - vh * 0.4) || near(demo[0] + vh * 0.3, demo[1] - vh * 0.4) || near(again[0] + vh * 0.3, again[1] - vh * 0.3) || near(price + vh * 0.4, priceEnd - vh * 0.3) ? 'off' : y < price ? 'demo' : 'pay';
      if (m !== now.current) { now.current = m; setMode(m); }
    });
    return () => { ro.disconnect(); stop(); };
  }, []);
  return (
    <div className={css.bar} data-mode={mode} inert={mode === 'off'}>
      {mode === 'pay'
        ? <><p><strong>₹6,999</strong> Start anytime</p><a href={href.reserve}>Start my 3 weeks</a></>
        : <><p><strong>Free demo</strong> No account needed</p><a href={href.demo}>Play it now</a></>}
    </div>
  );
}
