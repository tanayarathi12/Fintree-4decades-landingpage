'use client';
import { useEffect, useRef, useState } from 'react';
import { href, WEEKS, YEARS } from '@/lib/content';
import { fits } from '@/lib/fits';
import { glideTo, isStill, setBeat, useProgress } from '@/lib/scroll';
import { firstYear, store } from '@/lib/store';
import { layOn } from '@/lib/lay';
import { fieldX, LEAN, rowZ, yearAt } from '@/lib/world/shape';
import { Arrow } from './Arrow';
import { Fit, fitted } from './Fit';
import css from './Years.module.css';

const at = { x: 0, y: 0, ahead: true };

export function Years() {
  const root = useRef<HTMLElement>(null), year = useRef<HTMLSpanElement>(null), nth = useRef<HTMLSpanElement>(null);
  const bands = useRef<(HTMLLIElement | null)[]>([]), weeks = useRef<(HTMLLIElement | null)[]>([]), shown = useRef(-1);
  const [start, setStart] = useState(2027);
  useEffect(() => setStart(firstYear()), []);

  useProgress(root, (p, f, lead) => {
    if (isStill()) return;
    const el = root.current!, gone = String(el.getBoundingClientRect().bottom < f.vh * (f.tall ? 0.4 : 0.98));
    if (el.dataset.gone !== gone) el.dataset.gone = gone;
    setBeat(el, lead < 0.85 ? '' : p < 0.415 ? 'run' : p < 0.47 ? 'all' : p < 0.665 ? 'all4' : 'three');
    const n = Math.round(yearAt(p));
    if (n !== shown.current) {
      shown.current = n;
      year.current!.textContent = String(start + n);
      nth.current!.textContent = String(n + 1);
    }
    if (p > 0.38 && p < 0.7) bands.current.forEach((li, i) => {
      if (!li) return;
      store.world?.project(fieldX(4, i * 10 + 4.5), 0.4, rowZ(i * 10 + 4.5), at);
      li.style.transform = `translate(${Math.max(20, at.x).toFixed(1)}px, ${at.y.toFixed(1)}px) translateY(-50%)`;
    });
    /* 1, 2, 3: printed on the lit weeks, riding on them as they float */
    if (p > 0.64 && store.world) for (const [i, li] of weeks.current.entries()) if (li) { const [x, y, z] = store.world.face(i); layOn(li, store.world, [x - 0.13 * LEAN, y, z + 0.13], [1, 0, 0], [LEAN, 0, -1], 0.92, 'translateX(-50%)'); }
  });

  return (
    <section ref={root} data-ground style={{ '--ground': '#0e0e0e' } as React.CSSProperties} className={css.scene} data-tone="dark" aria-labelledby="years-title">
      <i className={css.stop} data-stop="field" data-bg="#0e0e0e" data-own="" />
      <div className={css.stage}>
        <div className={css.top}>
          <div>
            {/* forty years loses its zero and becomes four decades: the name, explained in a second */}
            <h2 id="years-title" className={`fit hold ${css.title}`} data-b="run all all4" style={{ '--s': fits.years.size, '--to': fits.years.lines[2][1], '--zero': fits.years.zero, '--years': fits.years.years, '--decades': fits.years.decades } as React.CSSProperties}>
              <span className="sr">A career lasts 40 years. That is four decades.</span>
              <span aria-hidden="true" style={fitted(fits.years.lines[0])}>A career lasts </span>
              <span aria-hidden="true" className={css.turn} style={fitted(fits.years.lines[1])}>4<i className={css.zero}><b>0</b></i><i className={css.years}> years.</i><i className={css.decades}> Decades.</i></span>
            </h2>
            <p className={`rise hold ${css.note}`} data-b="all all4" style={{ '--d': '0.55s' } as React.CSSProperties}>That’s our name. It’s also {WEEKS.toLocaleString('en-IN')} weeks<span className={css.slabs}>, and every slab here is one of them</span>.</p>
          </div>
          <p className={`rise hold ${css.count}`} data-b="run" aria-hidden="true">
            <span ref={year} className={css.year}>{start}</span>
            <span className={css.nth}>Year <span ref={nth}>1</span> of {YEARS}</span>
          </p>
        </div>
        <ol className={`${css.bands} rise hold`} data-b="all4" aria-label="Your four decades">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} ref={(n) => { bands.current[i] = n; }}><span>{start + i * 10} to {start + i * 10 + 9}</span></li>
          ))}
        </ol>
        <ol className={css.weeks} aria-hidden="true">{[1, 2, 3].map((n, i) => <li key={n} ref={(el) => { weeks.current[i] = el; }}>{n}</li>)}</ol>
        <div className={css.three}>
          <Fit as="p" beat="three" fit={fits.weeks} />
          <p className={`rise hold ${css.note}`} data-b="three">{'Weeks 1 and\u00a02 are for trying the careers. Week\u00a03 is for your Career Fit Report. All online, at your own pace, starting with finance.'}</p>
          {/* the reveal is on a box wider than the button: Safari would cut its slanted ends off */}
          <div className={`rise hold ${css.go}`} data-b="three"><a className="btn" href={href.signup} onFocus={() => { const el = root.current!; if (el.dataset.beat !== 'three' && !isStill()) glideTo(el.getBoundingClientRect().top + scrollY + 0.86 * (el.offsetHeight - innerHeight)); }}>Start exploring careers <Arrow /></a></div>
        </div>
      </div>
    </section>
  );
}
