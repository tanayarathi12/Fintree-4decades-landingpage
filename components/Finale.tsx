'use client';
import { useEffect, useRef } from 'react';
import { careerById, href } from '@/lib/content';
import { fits } from '@/lib/fits';
import { isStill, setBeat, useProgress } from '@/lib/scroll';
import { useAnswers } from '@/lib/store';
import { Arrow } from './Arrow';
import { Fit } from './Fit';
import { MARK_PATHS } from '@/lib/mark';
import css from './Finale.module.css';

/** Every week fits back into the mark, then the light comes up behind it. */
export function Finale() {
  const root = useRef<HTMLElement>(null);
  const { final } = useAnswers();
  /* one more line of words: have the mark placed again */
  useEffect(() => { if (final) dispatchEvent(new Event('resize')); }, [final]);
  useProgress(root, (_p, _f, lead) => { if (!isStill()) setBeat(root.current!, lead > 0.35 ? 'end' : ''); });
  return (
    <section ref={root} className={css.end} data-tone="light" data-ground style={{ '--ground': '#f9fff6' } as React.CSSProperties} aria-labelledby="end-title">
      <i className={css.stop} data-stop="mark" data-still="show" data-bg="#f9fff6" data-enter="cut" />
      <div className={css.stage} data-stage data-panel>
        {/* only when there is no 3D to draw it */}
        <svg className={css.flat} viewBox="0 0 394 252" aria-hidden="true">
          {MARK_PATHS.map((d, i) => <path key={i} d={d} fill={['#0e0e0e', '#ffda00', '#9cb6ae', '#00cce8'][i]} />)}
        </svg>
        <div className={css.copy} data-clear="mark">
          <Fit id="end-title" beat="end" fit={fits.finale} />
          <p className={css.lead}>Spend 3 weeks trying the work, so you don’t spend 3 years wondering if you picked right.</p>
          {final && final !== 'unsure' && <p className={css.you}>You’re leaning towards {careerById(final).name}. Go and find out if it fits.</p>}
          <p className={css.terms}>₹6,999 for all four careers. Start anytime.</p>
          <div className={css.act}>
            <a className="btn" href={href.reserve}>Start my 3 weeks <Arrow /></a>
            <a className="link" href={href.demo}>Play the free demo</a>
          </div>
        </div>
      </div>
    </section>
  );
}
