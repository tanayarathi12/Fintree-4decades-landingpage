'use client';
import { useEffect, useRef, useState } from 'react';
import { isTall, settle } from '@/lib/scroll';
import css from './SampleReport.module.css';

/** what each page says, for anyone who can't see the picture of it */
const PAGES = [
  'Mind Compass Test, taken before the simulations. The strongest interests are Investigative, Artistic and Social work. Equity Research pulls strongly, Venture Capital steadily, Investment Banking and Private Wealth faintly.',
  'Mind Echo Test, taken after the simulations. Private Wealth now pulls strongly and the other three steadily. Two tough parts of each career are rated from “would really dislike it” to “would not mind at all”.',
  'The two tests side by side. Private Wealth grew from faint to strong after trying it, and Equity Research eased from strong to steady. Next step: talk to someone working in Private Wealth and compare their day with your own experience of the simulation.',
  'Equity Research simulation. The result is in line with the group. Showed up best at updating when facts change. Most room to grow: sticking with tedious work.',
  'Equity Research habits, why each one matters and small ways to practise, such as writing a one-page brief from an annual report.',
  'Investment Banking simulation. The result is in line with the group. Showed up best at staying sharp when tired. Most room to grow: working out what a client really wants.',
  'Investment Banking habits, why each one matters and small ways to practise, such as proofreading a long document late in the day.',
  'Private Wealth simulation. The result is in line with the group. Showed up best at handling family differences. Most room to grow: keeping confidences.',
  'Private Wealth habits, why each one matters and small ways to practise, such as explaining one new finance idea a week to a friend.',
  'Venture Capital simulation. The result is in line with the group. Showed up best at thinking about the whole portfolio. A habit to keep building: owning a miss.',
  'Venture Capital habits, why each one matters and small ways to practise, such as keeping a log of your decisions.',
  'Putting it together. All four careers look like good places to start, with a map of interest against simulation results and three things to do in the next 90 days.',
];

export function SampleReport({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), pages = useRef<HTMLDivElement>(null);
  const [big, setBig] = useState(false);
  /* on a phone a whole page is too small to read. Enlarge it round the point that was tapped */
  const zoom = (x: number, y: number) => {
    const box = pages.current!, img = [...box.children].find((n) => n.getBoundingClientRect().bottom > y) ?? box.children[0], r = img.getBoundingClientRect();
    const u = (x - r.left) / r.width, v = (y - r.top) / r.height;
    box.dataset.big = String(!big);
    setBig(!big);
    const q = img.getBoundingClientRect();
    box.scrollBy(q.left + u * q.width - x, q.top + v * q.height - y);
  };
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { setBig(false); d.showModal(); settle(d); pages.current?.scrollTo(0, 0); }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={css.dialog} aria-labelledby="sample-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} data-lenis-prevent>
      <div className={css.sheet}>
        <header>
          <h2 id="sample-title">Career Fit Report, a sample</h2>
          <button type="button" className={`btn small line ${css.zoom}`} aria-pressed={big} onClick={() => { const r = pages.current!.getBoundingClientRect(); zoom(r.left + 14, r.top + r.height * 0.3); }}>{big ? 'Zoom out' : 'Zoom in'}</button>
          <button type="button" className="btn small" onClick={onClose}>Close</button>
        </header>
        <div ref={pages} className={css.pages} data-big={big} tabIndex={0} role="region" aria-label="Sample report pages" onClick={(e) => { if (isTall() && (e.target as Element).tagName === 'IMG') zoom(e.clientX, e.clientY); }}>
          {open && PAGES.map((says, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={says} src={`/img/report/page-${String(i + 1).padStart(2, '0')}.webp`} alt={`Page ${i + 1} of ${PAGES.length}. ${says}`} width={1400} height={1982} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
          ))}
        </div>
      </div>
    </dialog>
  );
}
