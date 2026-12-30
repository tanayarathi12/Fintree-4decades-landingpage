'use client';
import { useRef } from 'react';
import { careers, href, included } from '@/lib/content';
import { fits } from '@/lib/fits';
import { useProgress } from '@/lib/scroll';
import { store } from '@/lib/store';
import { FIGURE } from '@/lib/world/figure';
import { Arrow } from './Arrow';
import { fitted } from './Fit';
import { Reveal } from './Reveal';
import { SendToLaptop } from './SendToLaptop';
import css from './Price.module.css';

const vars = (f: (typeof FIGURE)['wide'], t = '') => {
  const x = (n: number) => `${((n - f.left) / f.width) * 100}%`, y = (n: number) => `${(1 - n / f.height) * 100}%`, m = f.comma;
  return {
    [`--ratio${t}`]: f.width / f.height, [`--size${t}`]: 100000 / f.width, [`--stretch${t}`]: `${f.stretch}%`, [`--left${t}`]: -f.left / 1000,
    /* the comma is one leaning bar, here as in the 3D */
    [`--cx${t}`]: x(m.left + (m.top - m.low) * 0.172), [`--cy${t}`]: y(m.top), [`--cw${t}`]: `${(m.thick / f.width) * 100}%`, [`--ch${t}`]: `${((m.top - m.low) / f.height) * 100}%`,
  };
};
const figure = { ...vars(FIGURE.wide), ...vars(FIGURE.narrow, '-t') } as React.CSSProperties;

/**
 * The pile from the first screen makes itself into the price, and the four cards that lay face
 * down turn over. Everything here, 3D included, stands on one five-column grid: a column for
 * each card and one for the next step.
 */
export function Price() {
  const root = useRef<HTMLElement>(null), number = useRef<HTMLParagraphElement>(null);
  /* the slabs and the copy take the same cue */
  const now = (on: boolean) => { store.world?.cue('price', on); if (root.current!.dataset.on !== String(on)) root.current!.dataset.on = String(on); };
  /* it waits until the whole number has room to be read, and resets once it is out of sight below */
  useProgress(root, (_p, { vh }) => {
    const r = number.current!.getBoundingClientRect();
    if (r.bottom < vh * 0.98) now(true); else if (r.top > vh) now(false);
  });
  return (
    <section ref={root} id="price" className={css.price} data-tone="light" aria-labelledby="price-title">
      <div className={css.scene} data-ground style={{ '--ground': '#f9fff6' } as React.CSSProperties}>
        <i className={css.stop} data-stop="price" data-bg="#f9fff6" data-enter="cut" data-hold="1.1" data-own="" />
        <Reveal className={`five ${css.grid}`} data-figure="">
          <h2 id="price-title" className={css.title}>
            <span className="sr">Try 4 careers for less than one wrong choice costs you.</span>
            <span className={`fit hold ${css.wide}`} aria-hidden="true" style={{ '--s': fits.price.size } as React.CSSProperties}><span style={fitted(fits.price.lines[0])}>Try 4 careers for less than one wrong choice costs you.</span></span>
            <span className={`fit hold ${css.narrow}`} aria-hidden="true" style={{ '--s': fits.priceTall.size } as React.CSSProperties}>
              {fits.priceTall.lines.map((l) => <span key={l[0]} style={fitted(l)}>{l[0]}</span>)}
            </span>
          </h2>
          {/* the real number and cards: read aloud always, seen whenever the 3D isn't there to draw them */}
          <p ref={number} className={css.number} data-number="" style={figure}><span>₹6<i>,</i>999</span></p>
          <ul className={css.hand}>
            {careers.map((c) => (
              <li key={c.id} data-place="" style={{ '--c': c.colour } as React.CSSProperties}><strong>{c.name}</strong><span>{c.what}</span><b>Included</b></li>
            ))}
          </ul>
          <div className={css.act}>
            <div className={css.terms}>
              <h3>₹6,999 for all four careers.</h3>
              <ul><li>About ₹1,750 each</li><li>3 weeks<span> of access</span>, start anytime</li><li className={css.wideOnly}>Fully online, at your own pace</li></ul>
            </div>
            <div>
              <a className="btn" href={href.reserve}>Start my 3 weeks <Arrow /></a>
              <small>Discounts are available. <a className="link" href={href.contact}>Contact our team</a> or <a className="link" href={href.whatsapp} target="_blank" rel="noopener noreferrer">ask on WhatsApp<span className="sr">, opens in a new tab</span></a>.</small>
            </div>
          </div>
        </Reveal>
      </div>
      <div className={css.small} data-cover>
        <Reveal className={`five ${css.grid}`} amount={0.2}>
          <h3 className={css.get}>What you get</h3>
          <ul className={css.gets}>{included.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3 className={css.know}>Before you pay</h3>
          <ul className={css.knows}>
            <li>You’ll need a laptop or desktop with Google Chrome. <SendToLaptop /></li>
            <li>Your access opens when your payment is confirmed and lasts 21 days.</li>
            <li>It’s fully online, with no live sessions. You move at your own pace.</li>
            <li>It helps you decide which role to go after. It doesn’t place you in a job.</li>
            <li>Fees are non-refundable. <a className="link" href={href.refund}>Read the refund policy</a></li>
            <li>You don’t need a finance background. Everything starts from the basics.</li>
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
