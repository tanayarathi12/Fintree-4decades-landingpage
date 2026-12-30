'use client';
import { useEffect, useRef } from 'react';
import { href } from '@/lib/content';
import { fits } from '@/lib/fits';
import { clamp, isStill, useProgress } from '@/lib/scroll';
import { store } from '@/lib/store';
import { boardSize, H, LEAN, PRICES, W, WEEKS } from '@/lib/world/shape';
import { Arrow } from './Arrow';
import { Fit } from './Fit';
import { Reveal } from './Reveal';
import css from './Demo.module.css';

const SIZE = boardSize(), COL = W * 1.02, ROW = H * 1.02;
/** by here the last column has turned over too */
const END = WEEKS + 2;
/** where on the board a week's price is, as shares of its box */
const spot = (c: number) => { const y = (PRICES[c] + 1) * ROW; return [((c + 0.5) * COL + y * LEAN) / SIZE.w, 1 - y / SIZE.h]; };

/**
 * An invitation to the free demo, with a year on a board to play with: 52 weeks across and 40 slabs high,
 * which is all 2,080 of them. It plays once, then follows the pointer. Afterwards it lies down and becomes the 40 years.
 */
export function Demo() {
  const root = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null), tag = useRef<HTMLParagraphElement>(null);
  const week = useRef(0), held = useRef<number | null>(null), shown = useRef(''), down = useRef<{ x: number; y: number } | null>(null), after = useRef(0);
  useEffect(() => () => clearTimeout(after.current), []);

  useProgress(root, (_p, f, lead) => {
    const w = store.world;
    if (!w || isStill()) return;
    if (lead < 0.3) { week.current = 0; held.current = null; }
    else if (held.current !== null) week.current = held.current;
    else if (lead > 0.82) week.current = Math.min(END, week.current + f.dt * 19);
    w.setWeek(week.current);
    const n = clamp(Math.round(w.week), 1, WEEKS) - 1, key = `${n} ${f.vw} ${f.vh}`;
    if (key !== shown.current) {
      shown.current = key;
      const [x, y] = spot(n), t = tag.current!, b = box.current!;
      t.firstElementChild!.textContent = `Week ${n + 1}`;
      t.lastElementChild!.textContent = `₹${PRICES[n] * 10 + ((n * 7) % 10)}`;
      t.style.translate = `${Math.min(x * b.offsetWidth, b.offsetWidth - t.offsetWidth - 14).toFixed(1)}px ${(y * b.offsetHeight).toFixed(1)}px`;
    }
    /* there is only a board to label while it stands still */
    const up = String(lead > 0.97 && root.current!.getBoundingClientRect().bottom > f.vh * 0.98);
    if (root.current!.dataset.up !== up) root.current!.dataset.up = up;
  });

  /* along the board's own lean: which week is under the pointer? */
  const point = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect(), s = r.width / SIZE.w;
    held.current = clamp(((e.clientX - r.left) / s - ((r.bottom - e.clientY) / s) * LEAN) / COL + 0.9, 1.4, END);
  };
  const leave = () => { clearTimeout(after.current); held.current = null; down.current = null; };
  /* a finger may only want to scroll past. Follow it once it moves sideways; a tap shows its week for a moment */
  const press = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') { point(e); return; }
    leave();
    down.current = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'pen') e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => { if (e.pointerType === 'mouse' || held.current !== null || (down.current && Math.abs(e.clientX - down.current.x) > 6)) point(e); };
  const lift = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') return; if (held.current === null && down.current) { point(e); after.current = window.setTimeout(leave, 1100); } else leave(); };

  return (
    <section ref={root} className={css.demo} data-tone="light" data-ground style={{ '--ground': '#ffda00' } as React.CSSProperties} aria-labelledby="demo-title">
      <i className={css.stop} data-stop="board" data-bg="#ffda00" data-own="" />
      <Reveal className={css.stage} amount={0.35} data-stage="">
        <div className={css.copy}>
          <Fit id="demo-title" className="hold" fit={fits.demo} />
          <p className={css.lead}>Free, and it works on your phone. No account, just your name and contact details.</p>
          <a className={`btn ink ${css.cta}`} href={href.demo}>Play the free demo <Arrow /></a>
        </div>
        <figure className={css.year}>
          <div ref={box} className={css.board} data-board="" style={{ '--ratio': SIZE.w / SIZE.h } as React.CSSProperties} onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={leave} onPointerLeave={(e) => { if (e.pointerType === 'mouse') leave(); }}>
            {/* the same year in plain css, for when there is no 3D to draw it */}
            <div className={css.flat} aria-hidden="true">{PRICES.map((n, i) => <i key={i} style={{ '--h': `${((n + 1) / 40) * 100}%` } as React.CSSProperties} />)}</div>
            <p ref={tag} className={css.tag} aria-hidden="true"><b /><span /></p>
          </div>
          <figcaption>52 weeks of a made-up share price.<span className={css.play}> Slide along it.</span></figcaption>
        </figure>
      </Reveal>
    </section>
  );
}
