'use client';
import { useEffect, useRef, type CSSProperties } from 'react';
import { careers, type CareerId } from '@/lib/content';
import { flat } from '@/lib/prints';
import { isStill } from '@/lib/scroll';
import css from './Fan.module.css';

type Value = CareerId | 'unsure' | null;

/**
 * Where the four slabs of the mark stand: the foot of each one's right edge (as a share of the width), its height
 * and its lean. The fifth place is for the card that was pulled out: in front, upright.
 */
const PLACES = [[197 / 413, 1, 17], [239 / 413, 0.853, 22], [283 / 413, 0.738, 26], [328 / 413, 0.615, 29], [190 / 413, 1, 0]] as const;
const FRONT = 4;
const at = (n: number, up = 0) => `translateX(calc(${(PLACES[n][0] * 100).toFixed(3)}cqw - 100%)) translateY(${up}%) scale(${PLACES[n][1]}) skewX(${-PLACES[n][2]}deg)`;
/** the chosen card goes to the front and the others close up behind it, in the order of the mark */
const placeOf = (i: number, chosen: number) => (chosen < 0 ? i : i === chosen ? FRONT : i + (i < chosen ? 1 : 0));
const depth = (n: number) => (n === FRONT ? 9 : 5 - n);

/** The four careers as cards, standing in the shape of the 4Decades mark. Pick one and it comes out. */
export function Fan({ value, onPick }: { value: Value; onPick: (v: CareerId) => void }) {
  const root = useRef<HTMLDivElement>(null), cards = useRef<(HTMLDivElement | null)[]>([]), prints = useRef<(HTMLCanvasElement | null)[]>([]);
  const chosen = careers.findIndex((c) => c.id === value), was = useRef(-1), flying = useRef<{ card: number; run: Animation } | null>(null);

  /* printed only when it is about to be seen, and once the brand face is here */
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      void Promise.allSettled(['800 80px Archivo', '600 60px Archivo'].map((f) => document.fonts.load(f))).then(() => careers.forEach((c, i) => flat(c.id, (print) => {
        const to = prints.current[i];
        to?.getContext('2d')!.drawImage(print, 0, 0, to.width, to.height);
      })));
    }, { rootMargin: '250% 0px' });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  /* the chosen one is lifted clear of the others before it comes round to the front */
  useEffect(() => {
    const before = was.current;
    was.current = chosen;
    /* somebody changed their mind while a card was still on its way: it goes back from wherever it is */
    const f = flying.current;
    if (f && f.card !== chosen && f.run.playState === 'running') {
      const el = cards.current[f.card]!, now = getComputedStyle(el).transform;
      f.run.cancel();
      el.animate([{ transform: now }, { transform: at(placeOf(f.card, chosen)) }], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    const el = cards.current[chosen];
    if (chosen < 0 || chosen === before || !el || isStill()) return;
    const from = placeOf(chosen, before);
    const run = el.animate([
      { transform: at(from), zIndex: depth(from), easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
      { offset: 0.42, transform: at(from, -PLACES[from][1] * 62), zIndex: depth(from), easing: 'steps(1, start)' },
      { offset: 0.421, transform: at(from, -PLACES[from][1] * 62), zIndex: 9, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
      { transform: at(FRONT), zIndex: 9 },
    ], { duration: 1050 });
    flying.current = { card: chosen, run };
  }, [chosen]);

  return (
    <div ref={root} className={css.fan} aria-hidden="true">
      {careers.map((c, i) => {
        const n = placeOf(i, chosen);
        return (
          <div key={c.id} ref={(el) => { cards.current[i] = el; }} className={css.card} data-front={n === FRONT || n === 0} onClick={() => onPick(c.id)}
            style={{ '--c': c.colour, '--at': at(n), '--up': n === FRONT ? '-2%' : '-13%', '--first': at(0), '--i': i, '--k': PLACES[n][1], zIndex: depth(n) } as CSSProperties}>
            {/* only this part lifts under the pointer; the place it is pointed at stays put */}
            <div className={css.body}>
              <canvas ref={(el) => { prints.current[i] = el; }} width={576} height={808} />
              <span className={css.plain}><b>{c.name}</b></span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
