'use client';
import { useRef } from 'react';
import { careerById, careers, type Career } from '@/lib/content';
import { fits } from '@/lib/fits';
import { glideTo, isStill, isTall, setBeat, settle, useProgress } from '@/lib/scroll';
import { setAnswer, setCall, useAnswers } from '@/lib/store';
import { wipeEdge, wipeTail } from '@/lib/world/shape';
import { fitted } from './Fit';
import { Pick } from './Pick';
import css from './Careers.module.css';

/* in screens of scroll: when each career holds the stage. Phones run the same scene a little faster. */
const HOLD = [[0, 1.25], [1.65, 2.37], [2.77, 3.49], [3.89, 4.61]];
const LONG = 4.61;
const INTRO = 0.66;
/** phones run it at this share of the length; the same number is --k in the css */
const unitOf = (el: HTMLElement) => { const k = isTall() ? 0.82 : 1; return (k * el.offsetHeight) / (k * LONG + 1); };

function Call({ career, beat, first }: { career: Career; beat: string; first?: boolean }) {
  const { calls, guess } = useAnswers();
  /* the first career opens straight after the visitor's pick, whatever it was, so it says it has heard */
  const heard = !first || !guess ? '' : guess === 'unsure' ? 'Not sure is a fine place to start. Try all four.' : guess === career.id ? 'Your pick is up first. See if it still is after all four.' : `You picked ${careerById(guess).name}. Try all four and see if it holds.`;
  const v = calls[career.id], { ask, options } = career.call;
  return (
    <div className={`rise hold ${css.call}`} data-b={beat} data-floor style={{ '--d': '0.16s' } as React.CSSProperties}>
      <p id={`ask-${career.id}`} className={css.ask}>{ask}</p>
      <div className={css.options} role="group" aria-labelledby={`ask-${career.id}`}>
        {options.map((o, i) => {
          const mine = i === 0 ? 1 : -1;
          return <button key={o.label} type="button" aria-pressed={v === mine} onClick={() => setCall(career.id, mine)}>{o.label}</button>;
        })}
      </div>
      <p className={css.reply} aria-live="polite">{v !== 0 ? <span key={v}>{options[v === 1 ? 0 : 1].reply}</span> : heard && <span key="heard" className={css.heard}>{heard}</span>}</p>
    </div>
  );
}

export function Careers() {
  const root = useRef<HTMLElement>(null), panels = useRef<(HTMLElement | null)[]>([]), jumps = useRef<(HTMLButtonElement | null)[]>([]);
  const { guess } = useAnswers();

  useProgress(root, (p, f, lead) => {
    if (isStill()) { panels.current.forEach((x) => x?.style.removeProperty('clip-path')); return; }
    const el = root.current!, at = (p * (el.offsetHeight - f.vh)) / unitOf(el), aspect = f.vw / f.vh, tall = f.tall;
    let k = 0;
    while (k < 3 && at >= HOLD[k + 1][0]) k++;
    const m = k < 3 && at > HOLD[k][1] ? (at - HOLD[k][1]) / (HOLD[k + 1][0] - HOLD[k][1]) : 0;
    const top = wipeEdge(m, 1, aspect) * 100, bottom = wipeEdge(m, 0, aspect) * 100, tail = wipeTail(aspect) * 100;
    const live = m > (tall ? 0.85 : 0.5) ? k + 1 : k;
    panels.current.forEach((el, i) => {
      if (!el) return;
      const show = i === k || (i === k + 1 && m > 0);
      /* clipped away, not hidden, so the other three are still there for a keyboard or a screen reader */
      el.style.clipPath = !show ? 'inset(0 0 100% 100%)' : m === 0 ? 'none'
        : i === k ? `polygon(-10% 0, ${top - tail}% 0, ${bottom - tail}% 100%, -10% 100%)`
          : `polygon(${top}% 0, 110% 0, 110% 100%, ${bottom}% 100%)`;
    });
    /* on a phone the slabs fly right through the middle of the words, so the next name and question come first */
    setBeat(root.current!, lead < (tall ? 0.3 : 0.7) ? '' : at < INTRO ? 'intro' : tall && m > 0.6 && m <= 0.85 ? `n${k + 1}` : `c${live}`);
    jumps.current.forEach((b, i) => { if (b) { if (at >= INTRO && i === live) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } });
  });

  const go = (i: number, focus = true) => {
    const el = root.current!;
    if (focus) settle(panels.current[i]?.querySelector('h3'));
    if (isStill()) { panels.current[i]?.scrollIntoView(); return; }
    const top = el.getBoundingClientRect().top + scrollY, at = i === 0 ? INTRO + 0.26 : HOLD[i][0] + 0.38;
    glideTo(top + at * unitOf(el));
  };

  return (
    <section ref={root} id="careers" className={css.scene} style={{ '--long': LONG, '--ground': '#faf5ec' } as React.CSSProperties} data-tone="light" data-ground aria-labelledby="careers-title">
      {careers.map((c, i) => (
        <i key={c.id} className={css.stop} data-stop={c.id} data-span="" data-bg={c.colour} data-enter={i ? 'wipe' : 'fly'} style={{ '--at': HOLD[i][0], '--for': HOLD[i][1] - HOLD[i][0] } as React.CSSProperties} />
      ))}
      <div className={css.stage} data-stage>
        <div className={css.intro} data-clear="title">
          <h2 id="careers-title" className={`rise hold ${css.title}`} data-b="intro">A career is more than a title. Do the work and see.</h2>
          <p className={`rise hold ${css.lead}`} data-b="intro" style={{ '--d': '0.06s' } as React.CSSProperties}>Four finance careers, one made-up tea company. Make one small decision in each.</p>
          <div className={`rise hold ${css.guess}`} data-b="intro" onFocus={() => { const el = root.current!; if (el.dataset.beat !== 'intro' && !isStill()) glideTo(el.getBoundingClientRect().top + scrollY + 0.2 * unitOf(el)); }} style={{ '--d': '0.12s' } as React.CSSProperties}>
            <Pick label="First, which one would you pick today?" value={guess} onPick={(v) => { setAnswer('guess', v); go(0); }} />
          </div>
        </div>

        {careers.map((c, i) => {
          const fit = fits[c.id], b = `c${i}`;
          return (
            <article key={c.id} ref={(n) => { panels.current[i] = n; }} onFocus={(e) => { if (root.current!.dataset.beat !== b && !isStill() && e.target.matches(':not(h3)')) go(i, false); }} className={css.panel} data-panel style={{ '--c': c.colour } as React.CSSProperties} aria-labelledby={`career-${c.id}`}>
              <div className={css.copy}>
                <div data-clear={c.id}>
                  <h3 id={`career-${c.id}`} className={`fit hold ${css.name}`} data-b={`${b} n${i}`} style={{ '--s': fit.size } as React.CSSProperties}>
                    <span style={fitted(fit.lines[0])}>{c.fit[0]} </span>
                    <span style={fitted(fit.lines[1])}>{c.fit[1]}</span>
                  </h3>
                  <p className={`rise hold ${css.what}`} data-b={b}>{c.what}</p>
                  <p className={`rise hold ${css.good}`} data-b={b} style={{ '--d': '0.05s' } as React.CSSProperties}><strong>Good fit if</strong> {c.goodFit}</p>
                  <ol className={`rise hold ${css.path}`} data-b={b} style={{ '--d': '0.1s' } as React.CSSProperties} aria-label="Where it can lead">
                    <li className={css.lead2} aria-hidden="true">Path</li>
                    {c.path.map((x, n) => <li key={n} style={{ '--n': n } as React.CSSProperties}>{typeof x === 'string' ? x : <><span className={css.full}>{x[0]}</span><span className={css.brief} aria-hidden="true">{x[1]}</span></>}</li>)}
                  </ol>
                </div>
                <Call career={c} beat={`${b} n${i}`} first={i === 0} />
              </div>
            </article>
          );
        })}

        <nav className={css.jump} aria-label="Careers">
          {careers.map((c, i) => (
            <button key={c.id} type="button" data-jump ref={(n) => { jumps.current[i] = n; }} onClick={() => go(i)}><span>{c.name}</span></button>
          ))}
        </nav>
      </div>
    </section>
  );
}
