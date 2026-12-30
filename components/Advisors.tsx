'use client';
import { useEffect, useRef, useState } from 'react';
import { advisorById, careerById } from '@/lib/content';
import { fits } from '@/lib/fits';
import { glideTo, isTall } from '@/lib/scroll';
import { useAnswers } from '@/lib/store';
import { Fit } from './Fit';
import { Reveal } from './Reveal';
import css from './Advisors.module.css';

/**
 * In the order of the careers. The photos are framed very differently, so each one says where its eyes are
 * (from the top), how far it is from eyes to chin, where the face is (from the left) and its own size.
 * Every head then comes out the same size with its eyes on the same line.
 */
const LINE = [
  { id: 'shantanu-sudame', eyes: 0.19, chin: 0.16, face: 0.38, w: 737, h: 1100 },
  { id: 'siddharth-jain', eyes: 0.158, chin: 0.147, face: 0.502, w: 759, h: 1100 },
  { id: 'aditi-dave-furtado', eyes: 0.285, chin: 0.2, face: 0.425, w: 874, h: 917 },
  { id: 'jigar-k-shah', eyes: 0.355, chin: 0.29, face: 0.325, w: 564, h: 618 },
];

export function Advisors() {
  const [on, setOn] = useState(0), { guess } = useAnswers();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]), words = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  /* open on the career the visitor picked, if they did */
  useEffect(() => {
    if (touched.current || !guess || guess === 'unsure') return;
    setOn(Math.max(0, LINE.findIndex((l) => advisorById(l.id).career === guess)));
  }, [guess]);

  const pick = (i: number, focus = false) => {
    touched.current = true;
    setOn(i);
    if (focus) tabs.current[i]?.focus();
    /* on a phone the words are below the cards: bring them up, and leave the cards in sight */
    const r = words.current!.getBoundingClientRect();
    if (isTall() && r.top > innerHeight * 0.62) glideTo(scrollY + r.top - innerHeight * 0.5);
  };
  const keys = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    pick((on + d + LINE.length) % LINE.length, true);
  };

  return (
    <section id="advisors" className={css.advisors} data-tone="light" data-cover aria-labelledby="advisors-title">
      <Reveal className={`five ${css.grid}`} amount={0.25}>
        <Fit id="advisors-title" className={`hold ${css.title}`} fit={fits.advisors} />
        <p className={css.lead}>The simulations come from the desk, not a textbook. Each career is shaped by a practitioner from that field.</p>
        <div className={css.line} role="tablist" aria-label="Advisors" onKeyDown={keys}>
          {LINE.map((l, i) => {
            const a = advisorById(l.id), tall = 1 / l.chin;
            return (
              <button key={l.id} ref={(n) => { tabs.current[i] = n; }} type="button" role="tab" id={`tab-${l.id}`} aria-controls={`panel-${l.id}`} aria-selected={on === i} tabIndex={on === i ? 0 : -1} onClick={() => pick(i)}
                style={{ '--c': careerById(a.career).colour, '--h': tall, '--eyes': l.eyes * tall, '--face': (l.face * l.w * tall) / l.h, '--i': i } as React.CSSProperties}>
                <span className={css.print}>
                  <span className={css.face}>
                    <span className={css.words}><b>{careerById(a.career).fit[0]} </b><b>{careerById(a.career).fit[1]}</b><span>{a.name}</span></span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/img/advisors/${a.id}.webp`} alt="" width={l.w} height={l.h} loading="lazy" decoding="async" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div ref={words} className={css.panels}>
          {LINE.map((l, i) => {
            const a = advisorById(l.id);
            return (
              <div key={l.id} role="tabpanel" id={`panel-${l.id}`} aria-labelledby={`tab-${l.id}`} hidden={on !== i} tabIndex={0} className={css.panel}>
                <p className={css.field}>{a.field}</p>
                <h3>{a.name}</h3>
                <p className={css.short}>{a.short}</p>
                <details><summary>Read more</summary><p>{a.long}</p></details>
                <a className="link" href={a.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn<span className="sr"> profile of {a.name}, opens in a new tab</span></a>
              </div>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
