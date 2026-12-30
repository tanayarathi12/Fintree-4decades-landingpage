'use client';
import { useRef } from 'react';
import { betterWays, oldWays } from '@/lib/content';
import { fits } from '@/lib/fits';
import { clamp, isStill, setBeat, span, useProgress } from '@/lib/scroll';
import { LEAN, shelfSize, swapAt, WAVE, waveAt } from '@/lib/world/shape';
import { Fit } from './Fit';
import css from './Advice.module.css';

/* narrowest and widest each old line can be set, in ems (Archivo 800, width 62 to 125) */
const ROOM: [number, number][] = [[5.3161, 10.1051], [6.3243, 11.8485], [6.1865, 11.9487], [5.9832, 11.3666]];
const FULL = 112;

/**
 * Four pieces of advice stand on four shelves made of the hero's slabs. One by one the shelves stand up,
 * in a wave from the right, squeeze the old words out and carry a better way in.
 */
export function Advice() {
  const root = useRef<HTMLElement>(null), rows = useRef<(HTMLLIElement | null)[]>([]);
  const size = useRef({ vw: 0, vh: 0, w: 1, h: 1, fs: 1, pad: 0 });

  useProgress(root, (p, f, lead) => {
    if (isStill()) { rows.current.forEach((li) => { if (li?.dataset.t) { delete li.dataset.t; li.querySelectorAll('[style]').forEach((n) => n.removeAttribute('style')); } }); return; }
    setBeat(root.current!, lead < 0.4 ? '' : p < 0.5 ? 'old' : 'new');
    const s = size.current;
    if (s.vw !== f.vw || s.vh !== f.vh) {
      const li = rows.current[0]!, [old, now] = li.children as unknown as [HTMLElement, HTMLElement];
      Object.assign(s, { vw: f.vw, vh: f.vh, w: li.offsetWidth, h: li.offsetHeight, fs: parseFloat(getComputedStyle(old).fontSize), pad: parseFloat(getComputedStyle(now).paddingLeft) });
    }
    /* the shelf's own length, without its lean */
    const lean = s.h * LEAN, long = s.w - lean;
    /* words wait until there is a shelf to stand on, and leave before it breaks up again */
    const there = String(lead > 0.93), gone = String(root.current!.getBoundingClientRect().bottom < f.vh * 0.998);
    if (root.current!.dataset.there !== there) root.current!.dataset.there = there;
    if (root.current!.dataset.gone !== gone) root.current!.dataset.gone = gone;
    rows.current.forEach((li, k) => {
      if (!li) return;
      const t = swapAt(p, k), key = `${t.toFixed(4)} ${s.w} ${s.h}`;
      if (li.dataset.t === key) return;
      li.dataset.t = key;
      const [old, now] = li.children as unknown as [HTMLElement, HTMLElement], word = now.firstElementChild as HTMLElement;
      /* the old line gives up its width first, then its place */
      const front = waveAt(t) * long, room = Math.max(0, (front - s.fs * 0.3) / s.fs), [lo, hi] = ROOM[k];
      old.style.fontStretch = `${clamp(62 + ((room - lo) / (hi - lo)) * 63, 62, FULL).toFixed(1)}%`;
      old.style.transform = room < lo ? `scaleX(${(room / lo).toFixed(4)})` : 'none';
      old.style.setProperty('--o', String(span(room / lo, 0.45, 0.85)));
      /* the new one is printed on whatever has finished standing up */
      const x = front + WAVE * 0.86 * long;
      now.style.clipPath = t >= 1 ? 'none' : `polygon(${x + lean}px -2px, ${s.w + 2}px -2px, ${s.w + 2}px 102%, ${x}px 102%)`;
      word.style.transform = `translateX(${Math.max(0, x + lean * 1.3 - s.pad + s.fs * 0.2).toFixed(1)}px)`;
      (now.lastElementChild as HTMLElement).style.opacity = String(span(t, 0.8, 0.96));
    });
  });

  return (
    <section ref={root} className={css.scene} data-tone="light" data-ground style={{ '--ground': '#f9fff6', '--wide': shelfSize(false).w / shelfSize(false).h, '--tall': shelfSize(true).w / shelfSize(true).h } as React.CSSProperties} aria-labelledby="advice-title">
      <i className={css.stop} data-stop="shelves" data-bg="#f9fff6" />
      <div className={css.stage} data-stage>
        <div className={css.head}>
          <Fit id="advice-title" className={css.wide} beat="old" fit={fits.advice} />
          <Fit as="p" className={css.narrow} hidden beat="old" fit={fits.adviceTall} />
          <p className={`${css.better} rise hold`} data-b="new">There’s a better way to choose.</p>
        </div>
        <ol className={css.rows} aria-label="How most people choose a career, and a better way">
          {oldWays.map((o, k) => (
            <li key={o} ref={(n) => { rows.current[k] = n; }} data-shelf="">
              <span className={css.old}>{o}</span>
              <span className={css.now}><strong>{betterWays[k].title}</strong><em>{betterWays[k].text}</em></span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
