'use client';
import { useEffect, useRef, useState } from 'react';
import { careers, href } from '@/lib/content';
import { fits } from '@/lib/fits';
import { isStill, onFrame } from '@/lib/scroll';
import { store } from '@/lib/store';
import { Arrow } from './Arrow';
import { fitted } from './Fit';
import { Mark } from './Mark';
import css from './Hero.module.css';

const drop = [{ r: -3, y: 0, x: 0 }, { r: 5, y: 0.03, x: 0 }, { r: 10, y: 0.08, x: -0.01 }, { r: 19, y: 0.15, x: -0.015 }];
const px = (n: number) => `${n.toFixed(1)}px`;

export function Hero() {
  const links = useRef<(HTMLAnchorElement | null)[]>([]), tables = useRef<(HTMLSpanElement | null)[]>([]);
  const [up, setUp] = useState(-1);
  const pointer = useRef('mouse'), actions = useRef<HTMLDivElement>(null);

  const turn = (i: number) => { setUp(i); store.world?.touch(i, actions.current!.getBoundingClientRect().bottom + scrollY + 8); };

  /* each link lies exactly over its card, and grows to cover it while it is in the air */
  useEffect(() => onFrame((f) => {
    const w = store.world;
    if (!w || f.y > f.vh) return;
    links.current.forEach((a, i) => {
      const s = tables.current[i];
      if (!a || !s) return;
      const rest = w.cardBox(i, false), now = w.cardBox(i, true);
      /* once the pile gets up to go, the cards do too */
      const there = rest && w.current.m < 0.1;
      a.style.visibility = there ? 'visible' : 'hidden';
      if (!there || !now) return;
      /* the pile stays on the screen while the hero scrolls away, on its way to becoming the shelves */
      a.style.transform = `translate(${px(rest[0])}, ${px(rest[1] + (isStill() ? 0 : f.y))})`;
      a.style.width = px(rest[2]); a.style.height = px(rest[3]);
      s.style.transform = `translate(${px(now[0] - rest[0])}, ${px(now[1] - rest[1])})`;
      s.style.width = px(now[2]); s.style.height = px(now[3]);
    });
  }), []);

  /* a tap anywhere else puts the card back down */
  useEffect(() => {
    if (up < 0) return;
    const away = (e: PointerEvent) => { if (!(e.target as Element).closest('[data-card]')) turn(-1); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [up]);

  const visit = (e: React.MouseEvent, i: number) => {
    /* there is no hover on a phone: the first tap turns the card, the second follows it */
    if (pointer.current !== 'mouse' && up !== i) { e.preventDefault(); turn(i); return; }
    const go = document.querySelectorAll<HTMLButtonElement>('#careers [data-jump]')[i];
    if (!go || isStill()) return;
    e.preventDefault();
    /* so that Back returns here */
    history.pushState(null, '', '#careers');
    go.click();
  };

  const fall = (
    <span className={css.fall}>
      {'fall'.split('').map((c, i) => (
        <i key={i} style={{ '--r': `${drop[i].r}deg`, '--y': `${drop[i].y}em`, '--x': `${drop[i].x}em`, '--i': i } as React.CSSProperties}>{c}</i>
      ))}
    </span>
  );
  return (
    <section className={css.hero} data-up={up >= 0} data-tone="light" data-ground style={{ '--ground': '#f9fff6' } as React.CSSProperties}>
      <i className={css.stop} data-stop="heap" data-still="show" data-bg="#f9fff6" data-hold="0.1" />
      <div className={css.top}>
        <h1 className={css.words} data-crest="wide" data-crest-gap="14">
          <span className="sr">Find the career that fits you. Not the one you fall into.</span>
          <span className={`fit ${css.wide}`} aria-hidden="true" style={{ '--s': fits.heroWide.size } as React.CSSProperties}>
            <span style={fitted(fits.heroWide.lines[0])}>Find the career that <b className={css.fits}>fits</b> you.</span>
            <span style={fitted(fits.heroWide.lines[1])}>Not the one you {fall} into.</span>
          </span>
          <span className={`fit ${css.narrow}`} aria-hidden="true" style={{ '--s': fits.heroTall.size } as React.CSSProperties}>
            <span style={fitted(fits.heroTall.lines[0])}>Find the career</span>
            <span style={fitted(fits.heroTall.lines[1])}>that <b className={css.fits}>fits</b> you.</span>
            <span style={fitted(fits.heroTall.lines[2])}>Not the one</span>
            <span style={fitted(fits.heroTall.lines[3])}>you {fall} into.</span>
          </span>
        </h1>
        <div className={css.side} data-crest="wide tall" data-crest-gap="14">
          <p>Try the work of four finance careers before you choose one.</p>
          <div ref={actions} className={css.actions}>
            <a className="btn ink" href={href.signup}>Start exploring careers <Arrow /></a>
            <a className="link" href="#how-it-works">See how it works</a>
          </div>
          <p className={css.facts}>3 weeks, online. ₹6,999 for all four careers.</p>
        </div>
      </div>
      <nav className={css.cards} aria-label="Four finance careers to try">
        {careers.map((c, i) => (
          <a key={c.id} ref={(n) => { links.current[i] = n; }} href="#careers" data-card data-up={up === i} style={{ '--c': c.colour } as React.CSSProperties}
            onClick={(e) => visit(e, i)} onPointerDown={(e) => { pointer.current = e.pointerType; }}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') { pointer.current = 'mouse'; turn(i); } }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') turn(-1); }}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { pointer.current = 'mouse'; turn(i); } }} onBlur={() => { if (up === i) turn(-1); }}>
            <span className="sr">{c.name}. {c.what} Try it.</span>
            <span ref={(n) => { tables.current[i] = n; }} className={css.reach} aria-hidden="true" />
            {/* the same card in plain css, for when there is no 3D to draw it */}
            <span className={css.flat} aria-hidden="true">
              <span className={css.back}><Mark /><strong>{c.fit[0]}<br />{c.fit[1]}</strong></span>
              <span className={css.face}><strong>{c.name}</strong><em>{c.what}</em><b>Try it</b></span>
            </span>
          </a>
        ))}
      </nav>
    </section>
  );
}
