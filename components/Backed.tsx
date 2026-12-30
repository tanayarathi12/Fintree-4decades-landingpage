'use client';
import { useRef } from 'react';
import { reviews } from '@/lib/content';
import { fits } from '@/lib/fits';
import { useProgress } from '@/lib/scroll';
import { store } from '@/lib/store';
import { Fit } from './Fit';
import { Reveal } from './Reveal';
import css from './Backed.module.css';

/**
 * Who is behind it, and what learners said. The slabs take their seats round the founder:
 * 80,000 learners over 2,080 slabs is about 40 each.
 */
export function Backed() {
  const hall = useRef<HTMLDivElement>(null), seats = useRef<HTMLElement>(null);
  /* the room fills once nearly all of it can be seen, and empties when it is out of sight below */
  useProgress(hall, (_p, { vh }) => {
    const r = seats.current!.getBoundingClientRect();
    if (r.top + r.height * 0.8 < vh) store.world?.cue('crowd', true); else if (r.top > vh) store.world?.cue('crowd', false);
  });
  return (
    <section className={css.backed} data-tone="dark" aria-labelledby="backed-title">
      <div ref={hall} className={css.hall} data-ground style={{ '--ground': '#1e2f2b' } as React.CSSProperties}>
        <h2 id="backed-title" className="sr">Who is behind 4Decades</h2>
        <Reveal className={css.grid} amount={0.3}>
          <div className={css.claim}>
            <Fit as="p" className={`hold ${css.count}`} fit={fits.count} />
            <p className={css.lead}>learners taught since 2011 by FinTree Education, the Pune finance academy behind 4Decades.</p>
            <p className={css.note}>Every slab here is about 40 of them.</p>
          </div>
          <i className={css.stop} data-stop="crowd" data-bg="#1e2f2b" data-enter="cut" data-hold="0.6" />
          <i ref={seats} className={css.seats} data-hall="" />
          <div className={css.fig}>
            <span className={css.slab} aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/founder.webp" alt="Utkarsh Jain" width={900} height={992} loading="lazy" decoding="async" />
          </div>
          <div className={css.founder} data-cover="tall">
            <h3>Utkarsh Jain, founder of 4Decades</h3>
            <p>A portfolio consultant to UHNIs and guest faculty at leading business schools. Known for his clarity and grounded approach, he makes complex finance practical, relevant, and easy to grasp.</p>
            <ul aria-label="Credentials"><li>Chartered Accountant</li><li>CFA Charterholder</li><li>FRM Charterholder</li><li>CFP Charterholder</li><li>LLB</li></ul>
          </div>
        </Reveal>
      </div>
      <div className={css.say} data-cover>
        <Reveal amount={0.25}>
          <h2 className={css.sayTitle}>What 4Decades learners say.</h2>
          <div className={css.quotes} tabIndex={0} role="region" aria-label="Reviews">
            {reviews.map((r, i) => (
              <figure key={r.name} style={{ '--i': i, '--d': `${0.08 * (i + 1)}s` } as React.CSSProperties}>
                <blockquote><p>“{r.quote}”</p></blockquote>
                <figcaption>{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
