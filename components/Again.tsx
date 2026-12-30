'use client';
import { useRef } from 'react';
import { careerById, href, type CareerId } from '@/lib/content';
import { fits } from '@/lib/fits';
import { glideTo, isTall } from '@/lib/scroll';
import { setAnswer, useAnswers } from '@/lib/store';
import { Arrow } from './Arrow';
import { Fan } from './Fan';
import { Fit } from './Fit';
import { Pick } from './Pick';
import { Reveal } from './Reveal';
import css from './Again.module.css';

const nameOf = (v: CareerId | 'unsure') => (v === 'unsure' ? 'not sure' : careerById(v).name);

/** The page asks once before the four careers and once after, the way the programme itself does. */
export function Again() {
  const { guess, final } = useAnswers();
  const moved = guess && final && guess !== final, hand = useRef<HTMLElement>(null);
  const pick = (v: CareerId | 'unsure') => {
    setAnswer('final', v);
    /* on a phone the cards are below the question, so bring them up to watch the pick come out, once the answer's own lines are in */
    if (isTall()) requestAnimationFrame(() => {
      const r = hand.current?.getBoundingClientRect(), t = document.getElementById('again-title')?.getBoundingClientRect();
      if (!r || !t || r.bottom <= innerHeight) return;
      /* on a short screen it doesn't all fit. Then the headline leaves altogether instead of being cut in half */
      const by = r.bottom - innerHeight + 14;
      glideTo(scrollY + (t.top - by < 4 ? Math.max(by, t.bottom + 8) : by));
    });
  };
  const caption = final === 'unsure' ? 'All four are still open.' : guess && final ? <>You came in with {nameOf(guess)}. You’re leaving with <strong>{nameOf(final)}</strong>.</> : final ? <>Your pick: <strong>{nameOf(final)}</strong></> : guess && guess !== 'unsure' ? <>You came in with <strong>{nameOf(guess)}</strong>.</> : 'Four careers. Pull one out.';
  return (
    <section className={css.again} data-tone="light" data-cover aria-labelledby="again-title">
      <Reveal className={css.in} amount={0.3}>
        <div>
          <Fit id="again-title" className={`hold ${css.title}`} fit={fits.again} />
          <Pick label="Now that you’ve had a small taste of each:" value={final} onPick={pick} />
          <p className={css.line}>
            {final === 'unsure' ? 'Good. That’s what the 3\u00a0weeks are for.' : moved && guess === 'unsure' ? 'You came in unsure. Now you have something to test.' : moved ? 'You just changed your mind. Better now than three years in.' : final && guess ? 'Same answer twice. Now test it for 3\u00a0weeks.' : final ? 'A good place to start. Now test it for 3\u00a0weeks.' : 'Pick one. Then imagine having 3\u00a0weeks to find out.'}
            {' '}<a className="link" href={href.signup}>Start exploring careers<Arrow className={css.arrow} size={16} /></a>
          </p>
        </div>
        <figure ref={hand} className={css.hand}>
          <Fan value={final} onPick={pick} />
          <figcaption aria-live="polite">{caption}</figcaption>
        </figure>
      </Reveal>
    </section>
  );
}
