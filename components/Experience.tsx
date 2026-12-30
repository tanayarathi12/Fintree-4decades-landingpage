'use client';
import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import type { Stop, World } from '@/lib/world/engine';
import type { FormationId } from '@/lib/world/formations';
import { isStill, isTall, runFrame, setScroller } from '@/lib/scroll';
import { keepPlace, notePlace } from '@/lib/place';
import { getAnswers, store } from '@/lib/store';
import css from './Experience.module.css';

/* the same test as in the script in app/layout.tsx */
const LOW = '(max-height: 559px) and (min-aspect-ratio: 9/10), (max-height: 479px), (max-height: 29em)';

/** Runs the page: smooth scroll, the slab world behind everything, and the one frame loop. */
export function Experience() {
  const canvas = useRef<HTMLCanvasElement>(null), track = useRef<HTMLDivElement>(null), small = useRef<HTMLElement>(null);

  const [shape, setShape] = useState(0), tries = useRef(0);

  /* pinned scenes need some height. A phone on its side or a zoomed-in window reads the same page laid out plainly */
  useEffect(() => {
    const low = matchMedia(LOW), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => {
      const root = document.documentElement, still = calm.matches || low.matches;
      root.classList.toggle('low', low.matches);
      if (root.classList.contains('still') !== still) { root.classList.toggle('still', still); keepPlace(); setShape((n) => n + 1); }
    };
    /* the script in <head> ran once, perhaps on another page of the app, in another window size, or long before
       this code arrived. Start from what is true now */
    const root = document.documentElement, still = calm.matches || low.matches, turns = !root.classList.contains('js') || root.classList.contains('still') !== still;
    if (turns) notePlace();
    root.classList.add('js');
    root.classList.remove('world-off');
    root.classList.toggle('low', low.matches);
    root.classList.toggle('still', still);
    if (turns) keepPlace();
    low.addEventListener('change', change); calm.addEventListener('change', change);
    return () => { low.removeEventListener('change', change); calm.removeEventListener('change', change); };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('alive');
    const still = isStill();
    const el = canvas.current!;
    let world: World | null = null, dead = false, raf = 0, warm = 0, late = 0, again = 0, last = 0, vw = root.clientWidth, vh = innerHeight, tallNow = isTall();
    let covers: [number, number][] = [], painted = '', laid = '', ch = innerHeight, zero = 0, ratio = devicePixelRatio, noted = 0, sized = `${innerWidth} ${innerHeight}`;
    const gaps: number[] = [];

    const lenis = still ? null : new Lenis({ lerp: 0.115, wheelMultiplier: 1, anchors: false });
    if (lenis) setScroller((t, offset = 0) => lenis.scrollTo(t, { offset, duration: 1.5, easing: (x) => 1 - (1 - x) ** 4 }));

    /* sections say where each formation belongs with data-stop markers */
    const measure = () => {
      if (!small.current || !track.current) return [];
      vw = root.clientWidth; vh = innerHeight; tallNow = isTall();
      /* pinned stages are 100svh tall: on a phone that is shorter than the screen once the address bar has gone */
      const y0 = scrollY, sh = small.current.offsetHeight || vh;
      /* where `top: 0` is for the canvas: not the top of the page, if an app puts this page in a positioned box */
      const t = track.current, was = t.style.top;
      t.style.top = '0px'; zero = t.getBoundingClientRect().top + y0; t.style.top = was;
      const marks = [...document.querySelectorAll<HTMLElement>('[data-stop]')].filter((m) => !(tallNow && m.dataset.only === 'wide') && (!still || m.dataset.still === 'show'));
      const stops: Stop[] = marks.map((m) => {
        const r = m.getBoundingClientRect(), top = r.top + y0;
        const hold = m.dataset.span !== undefined ? r.height : m.dataset.hold ? parseFloat(m.dataset.hold) * vh : Math.max(0, r.height - sh);
        /* a scene that is only a picture on the page never sticks, however long it goes on */
        return { id: m.dataset.stop as FormationId, start: top, end: top + hold, rest: m.dataset.hold ? top : top + hold, bg: m.dataset.bg ?? '#0e0e0e', enter: (m.dataset.enter as Stop['enter']) ?? 'fly', own: m.dataset.own !== undefined };
      }).sort((a, b) => a.start - b.start);
      /* opaque sections, with neighbours that touch joined into one */
      covers = [...document.querySelectorAll<HTMLElement>('[data-cover]')].filter((m) => m.dataset.cover !== 'tall' || tallNow)
        .map((m) => { const r = m.getBoundingClientRect(); return [r.top + y0, r.bottom + y0] as [number, number]; }).sort((a, b) => a[0] - b[0])
        .reduce<[number, number][]>((all, [a, b]) => { const last = all[all.length - 1]; if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else all.push([a, b]); return all; }, []);
      /* if one of them ever fills the screen between two scenes, the change is a cut made behind it; otherwise it is a flight, in full view */
      stops.forEach((s, i) => {
        if (!i || s.enter === 'wipe') return;
        const from = stops[i - 1].start, hid = covers.map(([a, b]) => [Math.max(a, from), Math.min(b - vh, s.start)]).filter(([a, b]) => a <= b).pop();
        if (hid) { s.enter = 'cut'; s.at = (hid[0] + hid[1]) / 2; stops[i - 1].end = Math.min(stops[i - 1].end, hid[0]); }
      });
      if (world) {
        world.setStops(stops);
        /* the canvas is as tall as the screen ever gets, so a phone's address bar sliding away doesn't resize it */
        ch = el.clientHeight || vh;
        world.resize(vw, ch, dpr(), tallNow);
        /* the heap comes up to the last thing in the hero that has to stay readable */
        const shape = tallNow ? 'tall' : 'wide';
        const lines = [...document.querySelectorAll<HTMLElement>(`[data-crest~="${shape}"]`)].map((n) => n.getBoundingClientRect().bottom + y0 + parseFloat(n.dataset.crestGap ?? '0'));
        if (lines.length) world.setCrest(Math.max(...lines) / ch);
        /* the price is laid out by the page; the slabs and cards go exactly where it says */
        const plan = document.querySelector<HTMLElement>('[data-figure]'), from = stops.find((s) => s.id === 'price');
        if (plan && from) {
          const box = (n: Element) => { const r = n.getBoundingClientRect(); return [r.left, r.top + y0 - from.start, r.width, r.height] as [number, number, number, number]; };
          world.setFigure({ number: box(plan.querySelector('[data-number]')!), cards: [...plan.querySelectorAll('[data-place]')].map(box), screen: [vw, ch] });
        }
        /* so are the shelves and the board. Their boxes are measured on their stage, where it will be once it is pinned */
        const on = (n: Element) => { const r = n.getBoundingClientRect(), stage = n.closest('[data-stage]')!.getBoundingClientRect(); return [r.left, r.top - stage.top, r.width, r.height] as [number, number, number, number]; };
        const shelf = [...document.querySelectorAll('[data-shelf]')].slice(0, 2).map(on), board = document.querySelector('[data-board]');
        if (shelf.length === 2) world.setShelf({ box: shelf[0], pitch: shelf[1][1] - shelf[0][1], screen: [vw, ch] });
        if (board) world.setBoard({ box: on(board), screen: [vw, ch] });
        /* and the lecture hall: from the back row to the front one */
        const hall = document.querySelector<HTMLElement>('[data-hall]')?.getBoundingClientRect(), door = stops.find((s) => s.id === 'crowd');
        if (hall && door) world.setHall([(hall.top + y0 - door.start) / ch, (hall.bottom + y0 - door.start) / ch]);
        /* and every other scene fits its subject into the room its copy leaves */
        const clear: Parameters<World['setClear']>[0] = {};
        document.querySelectorAll<HTMLElement>('[data-clear]').forEach((n) => {
          const r = n.getBoundingClientRect(), stage = n.closest('[data-stage]')?.getBoundingClientRect();
          const floor = n.closest('[data-panel]')?.querySelector('[data-floor]')?.getBoundingClientRect();
          clear[n.dataset.clear as FormationId] = [r.right / vw, (r.bottom - (stage?.top ?? 0)) / ch, floor ? (floor.top - (stage?.top ?? 0)) / ch : undefined];
        });
        world.setClear(clear);
      }
      return stops;
    };
    const dpr = () => Math.min(devicePixelRatio || 1, vw < 820 ? 1.5 : 1.75);

    /* is any of the slab world showing? */
    const showing = (y: number) => {
      return !covers.some(([a, b]) => a <= y + 1 && b >= y + vh - 1);
    };

    const loadHeap = async () => {
      const r = await fetch('/world/heap.bin'), data = await r.arrayBuffer();
      if (!r.ok || data.byteLength !== 33280) throw new Error('heap.bin is missing or damaged');
      return new Int16Array(data);
    };

    const start = async () => {
      /* high contrast repaints the page but not a canvas, so it gets the flat version too */
      if (root.classList.contains('low') || matchMedia('(forced-colors: active)').matches) { root.classList.add('world-off'); return; }
      /* a slow connection sees the flat cards meanwhile, and a stalled one keeps them */
      late = window.setTimeout(() => root.classList.add('world-off'), 3500);
      try {
        const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
        /* and not when it would have to be drawn by the processor */
        if (!probe) throw new Error('no webgl2');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        const [{ World }, heap] = await Promise.all([import('@/lib/world/engine'), loadHeap()]);
        /* a few clean frames first, to learn how fast this screen goes on its own */
        while (gaps.length < 8 && !dead) await new Promise(requestAnimationFrame);
        if (dead) return;
        const weak = vw < 820 || (navigator.hardwareConcurrency ?? 8) <= 4;
        const made = new World(el, { heap, reduced: still, high: !weak, intro: scrollY < vh * 0.4 });
        /* the graphics chip builds its programs on the side, so the page stays responsive meanwhile */
        await made.compile();
        if (dead) { made.dispose(); return; }
        clearTimeout(late);
        /* the canvas has to be there to be measured */
        root.classList.remove('world-off');
        world = made;
        measure();
        store.world = world;
        world.frame(scrollY, 1 / 60);
        /* the colour behind the page first, or sections that have just let go of theirs would flash */
        painted = world.css;
        root.style.setProperty('--world', painted);
        root.classList.add('world-on');
        warm = window.setTimeout(() => world?.warm(), 3200);
      } catch (e) {
        clearTimeout(late);
        root.classList.add('world-off');
        if (process.env.NODE_ENV !== 'production') console.warn('4Decades: showing the page without the slab world.', e);
      }
    };

    /** put the 3D away for good and let the flat page carry on */
    const retire = () => {
      root.classList.remove('world-on');
      root.classList.add('world-off');
      world?.dispose();
      world = null;
      store.world = null;
    };
    /* a phone may take the 3D away from a page left in the background. If it gives it back, so do we */
    const lost = (e: Event) => { e.preventDefault(); retire(); }, back = () => setShape((n) => n + 1);
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', back);

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      /* the page is on its way out */
      if (!track.current) return;
      const first = !last, dt = first ? 1 / 60 : Math.min(0.1, (t - last) / 1000);
      last = t;
      lenis?.raf(t);
      const y = lenis ? lenis.animatedScroll : scrollY;
      /* moved to a sharper screen */
      if (devicePixelRatio !== ratio) { ratio = devicePixelRatio; measure(); }
      if (t - noted > 200 && sized === `${innerWidth} ${innerHeight}`) { noted = t; notePlace(); }
      /* frames with no 3D in them show how fast this screen can go at all */
      const on = showing(y);
      if (!first && (!world || !on)) { gaps.push(dt); if (gaps.length > 40) gaps.shift(); }
      /* slabs first, then the copy that rides on them, so labels never trail by a frame */
      if (world) {
        if (gaps.length > 5) world.setBeat([...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.2)]);
        if (!on) world.covered();
        else {
          world.setCalls(getAnswers().calls);
          world.frame(y, dt);
          /* the canvas sticks to its scene's stretch of the page, so the browser moves the two together */
          const [from, to] = world.ride, want = `${from.toFixed(1)} ${(to - from + ch).toFixed(1)}`;
          if (want !== laid) { laid = want; track.current!.style.top = `${from - zero}px`; track.current!.style.height = `${to - from + ch}px`; }
          if (world.tired) {
            retire();
            /* it may only have been a busy moment, such as a screen share starting. Once the page has run
               freely for a while, try again, but not for ever */
            if (tries.current++ < 2) again = window.setTimeout(() => { if (gaps.length > 20 && [...gaps].sort((a, b) => a - b)[gaps.length >> 1] < 1 / 45) setShape((n) => n + 1); }, 20000);
          }
          else if (world.css !== painted) { painted = world.css; root.style.setProperty('--world', painted); }
        }
        const want = on ? 'visible' : 'hidden';
        if (el.style.visibility !== want) el.style.visibility = want;
      }
      runFrame({ y, vw, vh, tall: tallNow, dt, now: t / 1000 });
    };

    const ro = new ResizeObserver(() => { measure(); });
    ro.observe(document.body);
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') world?.point(e.clientX, e.clientY, true); };
    const touch = (e: TouchEvent) => { const p = e.touches[0]; if (p) world?.point(p.clientX, p.clientY); };
    const leave = () => world?.unpoint();
    const resized = () => { if (sized !== `${innerWidth} ${innerHeight}`) lenis?.reset(); keepPlace(); sized = `${innerWidth} ${innerHeight}`; noted = performance.now(); measure(); };
    addEventListener('resize', resized);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('touchmove', touch, { passive: true });
    document.addEventListener('pointerleave', leave);

    /* links within the page glide, and take keyboard focus with them */
    const follow = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const to = document.getElementById(a.hash.slice(1));
      if (!to) return;
      e.preventDefault();
      history.pushState(null, '', a.hash);
      if (lenis) lenis.scrollTo(to, { duration: 1.4, easing: (x) => 1 - (1 - x) ** 4 }); else to.scrollIntoView();
      to.setAttribute('tabindex', '-1');
      to.focus({ preventScroll: true });
    };
    document.addEventListener('click', follow);
    /* any key that moves the page, and Back, take over from a glide */
    const release = () => lenis?.reset();
    const tab = (e: KeyboardEvent) => { if (/^(Tab|Home|End|Page|Arrow| )/.test(e.key)) release(); };
    addEventListener('keydown', tab);
    addEventListener('popstate', release);

    measure();
    raf = requestAnimationFrame(tick);
    /* let the words paint first */
    const later = typeof window.requestIdleCallback === 'function';
    const idle = later ? window.requestIdleCallback(() => void start(), { timeout: 500 }) : window.setTimeout(() => void start(), 120);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      if (later) window.cancelIdleCallback(idle); else clearTimeout(idle);
      ro.disconnect();
      removeEventListener('resize', resized);
      removeEventListener('pointermove', move);
      removeEventListener('touchmove', touch);
      document.removeEventListener('pointerleave', leave);
      document.removeEventListener('click', follow);
      removeEventListener('keydown', tab);
      removeEventListener('popstate', release);
      clearTimeout(warm); clearTimeout(late); clearTimeout(again);
      root.classList.remove('alive', 'world-on', 'world-off');
      root.style.removeProperty('--world');
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', back);
      lenis?.destroy();
      setScroller(null);
      world?.dispose();
      store.world = null;
    };
  }, [shape]);

  return <div ref={track} className={css.track} aria-hidden="true"><canvas ref={canvas} className={css.canvas} /><i ref={small} className={css.small} /></div>;
}
