'use client';
import { useEffect, useRef, useState } from 'react';
import { steps } from '@/lib/content';
import { fits } from '@/lib/fits';
import { glideTo, isStill, isTall, setBeat, settle, useProgress } from '@/lib/scroll';
import { layOn } from '@/lib/lay';
import { LEAN, STAIR, STEPS_INTRO } from '@/lib/world/shape';
import { store } from '@/lib/store';
import { Arrow } from './Arrow';
import { Fit, flushed } from './Fit';
import { Compass, Echo, Report, Scene, Short } from './steps/previews';
import { Certificate } from './steps/Certificate';
import { SampleReport } from './steps/SampleReport';
import css from './Steps.module.css';

/** the first stretch belongs to the title, the rest to the five steps */
const INTRO = STEPS_INTRO;
const at = (k: number) => INTRO + ((k + 0.42) * (1 - INTRO)) / steps.length;

/** print a label on the front of step `s`, along its lean */
function lay(el: HTMLElement, s: number) {
  const y = (s + 0.42) * STAIR.high;
  if (store.world) layOn(el, store.world, [-STAIR.wide / 2 + 1.5 + y * LEAN, y, -s * STAIR.deep + 0.3], [1, 0, 0], [LEAN, 1, 0], 2.3);
}

export function Steps() {
  const root = useRef<HTMLElement>(null), deck = useRef<HTMLOListElement>(null), tabs = useRef<(HTMLButtonElement | null)[]>([]), names = useRef<(HTMLLIElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const rest = useRef(0);

  useProgress(root, (p, f, lead) => {
    if (isStill()) return;
    if (f.tall) return;
    const k = Math.min(steps.length - 1, Math.max(0, Math.floor(((p - INTRO) / (1 - INTRO)) * steps.length)));
    setBeat(root.current!, lead < 0.6 ? '' : p < INTRO ? 'intro' : `s${k}`);
    mark(p >= INTRO * 0.6 ? k : -1);
    /* all five names at first; on the way up, the ones still ahead that the sample doesn't cover */
    const titled = p < INTRO * 0.8, from = lead < 0.95 ? 9 : titled ? 0 : k + 1;
    const card = titled ? null : deck.current!.children[k].querySelector('[data-sample]')!.getBoundingClientRect();
    if (lead > 0.4) names.current.forEach((el, i) => {
      if (!el) return;
      if (i >= from) lay(el, i);
      let on = i >= from ? (titled ? 'all' : 'ahead') : '';
      if (on && card) { const r = el.getBoundingClientRect(); if (r.top < 4 || (r.right > card.left - 6 && r.bottom > card.top - 6)) on = ''; }
      if (el.dataset.on !== on) el.dataset.on = on;
    });
  });

  const mark = (k: number) => tabs.current.forEach((t, i) => {
    if (!t) return;
    if ((t.getAttribute('aria-current') === 'step') !== (i === k)) { if (i === k) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); }
    t.dataset.done = String(i < k);
  });
  /* on a phone the steps are a deck to swipe */
  const swiped = () => {
    const d = deck.current!, first = d.firstElementChild as HTMLElement;
    if (d.scrollWidth <= d.clientWidth + 4) { d.style.height = ''; return; }
    const k = Math.round(d.scrollLeft / (first.offsetWidth + 12));
    mark(k);
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => {
      const li = d.children[k] as HTMLElement | undefined;
      /* the deck is as tall as the card in front, and the 12px are its own padding. For the first card the css has already seen to it */
      if (li) d.style.height = `${li.offsetHeight + 12}px`;
    }, 110);
  };
  useEffect(() => {
    /* a phone turned on its side gets the plain list back, at its own height */
    const turn = () => { if (isTall()) { mark(0); swiped(); } else { clearTimeout(rest.current); deck.current!.style.height = ''; } };
    turn();
    addEventListener('resize', turn);
    /* a card grows when its sample is used, and the deck with it */
    const ro = new ResizeObserver(() => { if (isTall()) swiped(); });
    deck.current!.querySelectorAll('[data-step]').forEach((li) => ro.observe(li));
    return () => { removeEventListener('resize', turn); ro.disconnect(); clearTimeout(rest.current); };
  }, []);

  const go = (k: number, focus = true) => {
    const el = root.current!;
    const li = el.querySelectorAll<HTMLElement>('[data-step]')[k];
    if (focus) settle(li.querySelector('h3'));
    if (isTall()) {
      deck.current!.scrollTo({ left: li.offsetLeft - (deck.current!.clientWidth - li.offsetWidth) / 2, behavior: isStill() ? 'auto' : 'smooth' });
      /* “Next” is at the foot of a card, so start the new one from its top, just under the header */
      const top = deck.current!.getBoundingClientRect().top - tabs.current[0]!.parentElement!.offsetHeight;
      if (focus && top < 0) glideTo(top + scrollY - 80);
      return;
    }
    if (isStill()) { glideTo(li, -84); return; }
    const top = el.getBoundingClientRect().top + scrollY;
    glideTo(top + at(k) * (el.offsetHeight - innerHeight));
  };
  const previews = [
    <Compass key="c" />, <Short key="v" />, <Scene key="s" />, <Echo key="e" />,
    <div key="r" className={css.pair}><Certificate className={css.cert} /><Report onOpen={() => setOpen(true)} /></div>,
  ];

  return (
    <section ref={root} id="how-it-works" className={css.scene} data-tone="light" data-cover="tall" data-ground style={{ '--ground': '#faf5ec' } as React.CSSProperties} aria-labelledby="steps-title">
      <i className={css.stop} data-stop="stairs" data-bg="#faf5ec" data-only="wide" />
      <div className={css.stage}>
        <div className={css.intro}>
          <Fit id="steps-title" className={css.title} beat="intro" fit={fits.steps} />
          <p className={`rise hold ${css.lead}`} data-b="intro">Three weeks, online, on a laptop or desktop. <span className={css.wideOnly}>Try a piece of each step as you go.</span><span className={css.tallOnly}>Swipe to try a piece of each step.</span></p>
        </div>
        {/* the five names, printed on the fronts of the five steps; the list below says them properly */}
        <ol className={css.names} aria-hidden="true">
          {steps.map((s, i) => <li key={s.id} ref={(n) => { names.current[i] = n; }}><b>{i + 1}</b>{s.name}</li>)}
        </ol>
        <nav className={`rise hold ${css.tabs}`} data-b="s0 s1 s2 s3 s4" aria-label="The five steps"
          onFocus={() => { if (!isStill() && !isTall() && !/^s/.test(root.current!.dataset.beat ?? '')) go(0, false); }}>
          {steps.map((s, i) => (
            <button key={s.id} type="button" ref={(n) => { tabs.current[i] = n; }} onClick={() => go(i)} aria-label={`Step ${i + 1}: ${s.name}`}><span>{i + 1}</span></button>
          ))}
        </nav>
        <ol ref={deck} className={css.list} onScroll={swiped} data-lenis-prevent-horizontal>
          {steps.map((s, i) => (
            <li key={s.id} data-step className={css.step} onFocus={(e) => { const beat = root.current!.dataset.beat; if (e.target.matches('h3')) return; if (isTall() || (beat && beat !== `s${i}`)) go(i, false); }}>
              <div className={css.copy}>
                <p className={`rise hold ${css.name}`} data-b={`s${i}`}>Step {i + 1}. {s.name}</p>
                <h3 className={`rise hold ${css.line}`} data-b={`s${i}`} style={{ '--d': '0.05s', ...flushed(s.line) } as React.CSSProperties}>{s.line}</h3>
                <p className={`rise hold ${css.text}`} data-b={`s${i}`} style={{ '--d': '0.1s' } as React.CSSProperties}>{s.text}</p>
                <ul className={`rise hold ${css.points}`} data-b={`s${i}`} style={{ '--d': '0.15s' } as React.CSSProperties}>
                  {s.points.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
              <div className={`hold ${css.stand}`} data-b={`s${i}`} data-sample>{previews[i]}</div>
              {i < steps.length - 1 && <button type="button" className={css.next} onClick={() => go(i + 1)}>Next: {steps[i + 1].name} <Arrow size={16} /></button>}
            </li>
          ))}
        </ol>
      </div>
      <SampleReport open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
