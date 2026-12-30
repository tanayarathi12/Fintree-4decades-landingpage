'use client';
import { useState } from 'react';
import { careers, type CareerId } from '@/lib/content';
import { setAnswer, useAnswers } from '@/lib/store';
import { Arrow } from '../Arrow';
import css from './previews.module.css';

function Head({ children }: { children: string }) {
  return <p className={css.head}><strong>{children}</strong><span>Sample</span></p>;
}
function Options({ label, list, value, onPick }: { label: string; list: string[]; value: string | null; onPick: (v: string) => void }) {
  return (
    <div className={css.options} role="group" aria-label={label}>
      {list.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)}>{o}</button>
      ))}
    </div>
  );
}

/* 1 */
export function Compass() {
  const { instinct } = useAnswers();
  return (
    <div className={css.card}>
      <Head>Mind Compass Test</Head>
      <p className={css.meta}>Question 12 of 48 <span className={css.track}><i style={{ width: instinct ? '27%' : '25%' }} /></span></p>
      <p className={css.ask}>When something is unfamiliar, your first instinct is to…</p>
      <Options label="Sample Mind Compass question" list={['Look for the pattern', 'Talk it through', 'Try something out']} value={instinct} onPick={(v) => setAnswer('instinct', v)} />
      <p className={css.say} aria-live="polite">{instinct ? 'Noted. No right or wrong answers here, only yours.' : 'Different minds. Different ways in. Pick yours.'}</p>
    </div>
  );
}

/* 2: a career short, told the way short videos are */
const SHORT = ['What does an analyst actually do?', 'Studies a company.', 'Forms a view on the stock.', 'And defends it.'];
export function Short() {
  const [n, setN] = useState(0);
  return (
    <div className={css.short} data-n={n}>
      <button type="button" className={css.tap} onClick={() => setN((n + 1) % SHORT.length)} aria-label={`${SHORT[n]} Tap for the next part, ${((n + 1) % SHORT.length) + 1} of ${SHORT.length}`} />
      <span className={css.bars} aria-hidden="true">{SHORT.map((_, i) => <i key={i} data-on={i <= n} />)}</span>
      <p className={css.shortHead}><strong>Career Insights Videos</strong><span>Illustration</span></p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/analyst.webp" alt="" width={539} height={1170} loading="lazy" decoding="async" />
      <svg viewBox="0 0 300 200" className={css.chart} aria-hidden="true" preserveAspectRatio="none"><path d="M0 170 40 150 74 160 118 104 152 122 198 66 232 84 300 14" fill="none" stroke="currentColor" strokeWidth="7" strokeLinejoin="round" pathLength={1} /></svg>
      <p className={css.caption} aria-live="polite" key={n}>{SHORT[n]}</p>
      <p className={css.hint} aria-hidden="true">Tap for the next part <Arrow className="" size={14} /></p>
    </div>
  );
}

/* 3: the desk changes with the visitor's call */
const OPENING: Record<string, string> = {
  'Open the numbers': 'Sales are up. Profit is down. There’s your first question.',
  'Understand the client': 'Nine minutes left. What does this client need to hear first?',
};
export function Scene() {
  const { opening } = useAnswers();
  return (
    <div className={`${css.card} ${css.scene}`}>
      <Head>A day at Marlowe Partners</Head>
      <div className={css.desk} key={opening ?? 'clock'}>
        {opening === 'Open the numbers' ? (
          <table>
            <thead><tr><th scope="col">₹ crore</th><th scope="col">Last year</th><th scope="col">This year</th></tr></thead>
            <tbody>
              <tr><th scope="row">Sales</th><td>100</td><td>120</td></tr>
              <tr><th scope="row">Costs</th><td>70</td><td>95</td></tr>
              <tr data-mark="true"><th scope="row">Profit</th><td>30</td><td>25</td></tr>
            </tbody>
          </table>
        ) : opening ? (
          <dl><div><dt>Client</dt><dd>Family business, second generation</dd></div><div><dt>Wants</dt><dd>A straight answer</dd></div><div><dt>Worried about</dt><dd>Cash</dd></div></dl>
        ) : (
          <p className={css.clock}><b>10:00</b> until the client call</p>
        )}
      </div>
      <div className={css.talk}>
        <p className={css.who}><i aria-hidden="true">R</i><strong>Rohan</strong> your VP</p>
        <p className={css.ask}>The client call starts in ten minutes. Where do you begin?</p>
        <Options label="Sample career decision" list={Object.keys(OPENING)} value={opening} onPick={(v) => setAnswer('opening', v)} />
        <p className={css.say} aria-live="polite">{opening ? OPENING[opening] : 'Be the analyst. Make the call.'}</p>
      </div>
    </div>
  );
}

/* 4 and 5 show the same made-up student as the sample report (its pages 2 and 3) */
const PULL = ['', 'Faint', 'Steady', 'Strong'];
const STUDENT: Record<CareerId, { before: number; after: number; bar: number }> = {
  research: { before: 3, after: 2, bar: 52 }, banking: { before: 1, after: 2, bar: 60 }, wealth: { before: 1, after: 3, bar: 74 }, venture: { before: 2, after: 2, bar: 55 },
};
const Pull = ({ n, colour }: { n: number; colour: string }) => (
  <span className={css.pull} style={{ '--c': colour } as React.CSSProperties}><span className="sr">{PULL[n]}</span>{[1, 2, 3].map((k) => <i key={k} data-on={k <= n} style={{ '--k': k } as React.CSSProperties} />)}</span>
);
export function Echo() {
  return (
    <div className={css.card}>
      <Head>Mind Echo Test</Head>
      <p className={css.ask}>Came in for Equity Research. Now leans towards Private Wealth.</p>
      <table className={css.echo}>
        <thead><tr><th scope="col"><span className="sr">Career</span></th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
        <tbody>
          {careers.map((c) => (
            <tr key={c.id} data-mark={c.id === 'wealth'}><th scope="row">{c.name}</th><td><Pull n={STUDENT[c.id].before} colour="var(--ink)" /></td><td><Pull n={STUDENT[c.id].after} colour={c.colour} /></td></tr>
          ))}
        </tbody>
      </table>
      <p className={css.say}>How strongly each career pulls, before and after the four simulations.</p>
    </div>
  );
}

export function Report({ onOpen }: { onOpen: () => void }) {
  const { instinct, opening } = useAnswers();
  const own = [instinct, opening].filter(Boolean).map((x) => `“${x}”`).join(' and ');
  return (
    <div className={`${css.card} ${css.report}`}>
      <Head>Career Fit Report</Head>
      <p className={css.title}>After trying the work, you lean most clearly towards Private Wealth.</p>
      <ul className={css.fits}>
        {careers.map((c) => { const { after, bar } = STUDENT[c.id]; return <li key={c.id}><span>{c.name}</span><i style={{ '--c': c.colour, '--to': `${bar}%` } as React.CSSProperties} /><em>{PULL[after]}</em></li>; })}
      </ul>
      <p className={css.say}><strong>Next step:</strong> talk to someone working in Private Wealth and compare their day with what you did in the simulation.</p>
      {own && <p className={css.own}>Your report would start with {own}.</p>}
      <button type="button" className={`btn small ink ${css.open}`} aria-haspopup="dialog" onClick={onOpen}>View the sample report <Arrow size={16} /></button>
    </div>
  );
}
