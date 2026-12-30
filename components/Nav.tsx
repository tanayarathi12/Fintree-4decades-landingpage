'use client';
import { useEffect, useRef, useState } from 'react';
import { href } from '@/lib/content';
import { onFrame, settle } from '@/lib/scroll';
import { Lockup } from './Mark';
import css from './Nav.module.css';

const here = [['How it works', '#how-it-works'], ['Careers', '#careers'], ['Price', '#price']] as const;
const away = [['About us', href.about], ['Contact us', href.contact], ['Partner with us', href.partners]] as const;

export function Nav() {
  const bar = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  /* read the tone of whatever is under the bar; step aside while scrolling down */
  useEffect(() => {
    let last = scrollY, away = 0, tone = '', hidden = false, solid = false;
    let zones: { top: number; bottom: number; tone: string; colour: string }[] = [], colour = '';
    const theme = document.querySelector<HTMLMetaElement>('meta[name=theme-color]'), root = document.documentElement;
    const measure = () => {
      zones = [...document.querySelectorAll<HTMLElement>('[data-tone]')].map((n) => {
        const r = n.getBoundingClientRect();
        const c = getComputedStyle(n).backgroundColor;
        return { top: r.top + scrollY, bottom: r.bottom + scrollY, tone: n.dataset.tone!, colour: c !== 'rgba(0, 0, 0, 0)' ? c : root.classList.contains('world-on') && !n.querySelector('[data-own]') ? '' : n.style.getPropertyValue('--ground') };
      });
    };
    measure();
    /* when the page above changes height the browser corrects the scroll, which is not somebody scrolling up */
    let calm = 0;
    const ro = new ResizeObserver(() => { measure(); calm = performance.now() + 500; });
    ro.observe(document.body);
    /* the sections' colours are only known once it is clear whether the 3D draws them */
    let lit = root.classList.contains('world-on');
    const mo = new MutationObserver(() => { if (lit !== root.classList.contains('world-on')) { lit = !lit; measure(); } }), was = theme?.content;
    mo.observe(root, { attributeFilter: ['class'] });
    const stop = onFrame(({ y, vh }) => {
      const el = bar.current;
      if (!el) return;
      /* scenes whose colour changes as they arrive switch the bar early */
      const probe = y + 40;
      const z = zones.find((n) => probe >= n.top - (n.tone === 'dark' ? vh * 0.35 : vh * 0.3) && probe < n.bottom - vh * 0.33) ?? zones.find((n) => probe >= n.top && probe < n.bottom);
      const t = z?.tone ?? 'light';
      if (t !== tone) { tone = t; el.dataset.on = t; }
      /* a phone's own bar takes the colour of whatever is at the top of the screen */
      const under = zones.find((n) => y >= n.top && y < n.bottom)?.colour || root.style.getPropertyValue('--world') || '#f9fff6';
      if (theme && under !== colour) { colour = under; theme.content = under; }
      /* nor is a jump of more than a screen: a reload finding its place, or a link */
      if ((y < last && performance.now() < calm) || Math.abs(y - last) > vh) last = y;
      away = Math.max(-60, Math.min(60, away + y - last));
      last = y;
      const hide = y > 70 && (away > 24 || (hidden && away > -30));
      if (y > 24 !== solid) { solid = y > 24; el.dataset.solid = String(solid); }
      if (hide !== hidden) { hidden = hide; el.dataset.hidden = String(hide); }
    });
    return () => { ro.disconnect(); mo.disconnect(); stop(); if (theme && was) theme.content = was; };
  }, []);

  useEffect(() => {
    const d = menu.current;
    if (!d) return;
    /* the menu takes the focus itself, so Safari doesn't ring its first button */
    if (open && !d.open) { d.showModal(); settle(d); }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <a className={css.skip} href="#main">Skip to content</a>
      <header ref={bar} className={css.bar} data-on="light">
        <a className={css.home} href={href.home} aria-label="4Decades By FinTree, home"><Lockup /></a>
        <nav aria-label="Main" className={css.links}>
          {here.map(([t, h]) => <a key={h} href={h}>{t}</a>)}
          {away.map(([t, h]) => <a key={h} href={h}>{t}</a>)}
          <a href={href.login}>Log in</a>
        </nav>
        <a className={`btn small ${css.join}`} href={href.signup}>Sign up</a>
        <button type="button" className={css.menu} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <span className="sr">Menu</span><i /><i />
        </button>
      </header>
      <dialog ref={menu} className={css.sheet} aria-label="Menu" onClose={() => setOpen(false)} data-lenis-prevent>
        <div className={css.sheetTop}>
          <Lockup />
          <button type="button" className={css.close} onClick={() => setOpen(false)}><span className="sr">Close menu</span><i /><i /></button>
        </div>
        <nav aria-label="Menu">
          {/* closed first, or the section it leads to could not take the focus */}
          {here.map(([t, h]) => <a key={h} href={h} onClick={() => { menu.current?.close(); setOpen(false); }}>{t}</a>)}
          <a href={href.demo}>Play the free demo</a>
        </nav>
        <nav aria-label="More" className={css.lesser}>
          {away.map(([t, h]) => <a key={h} href={h}>{t}</a>)}
          <a href={href.login}>Log in</a>
        </nav>
        <a className="btn" href={href.signup}>Sign up</a>
      </dialog>
    </>
  );
}
