'use client';
import { useEffect, useRef, type RefObject } from 'react';

/**
 * One clock for the page. Smooth scroll, copy and slabs all move in the same frame,
 * so nothing ever trails anything else.
 */
export interface Frame { y: number; /** the width the page is laid out in: a visible scrollbar takes its share first */ vw: number; vh: number; /** the phone layout */ tall: boolean; dt: number; now: number }
type Job = (f: Frame) => void;

const jobs = new Set<Job>();
export function onFrame(job: Job) { jobs.add(job); return () => { jobs.delete(job); }; }
export function runFrame(f: Frame) { for (const j of jobs) j(f); }

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** portrait, or simply narrow: the same test as the phone rules in the css, which count a scrollbar as part of the width */
export const isTall = () => innerWidth / innerHeight < 0.9 || innerWidth <= 700;

/** put keyboard and screen reader focus on a heading without moving the page */
export function settle(el: HTMLElement | null | undefined) {
  if (!el) return;
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/** true when the visitor asked for less motion, or for the calm version of the page */
export const isStill = () => typeof document !== 'undefined' && document.documentElement.classList.contains('still');

/**
 * Progress of a tall section: 0 when its top meets the top of the screen,
 * 1 when its bottom meets the bottom. `lead` runs 0 to 1 while it is still arriving.
 * Called only while the section is near.
 */
export function useProgress<T extends HTMLElement>(ref: RefObject<T | null>, job: (p: number, f: Frame, lead: number) => void) {
  const latest = useRef(job);
  latest.current = job;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let top = 0, height = 0, wasNear = true;
    const measure = () => { const r = el.getBoundingClientRect(); top = r.top + window.scrollY; height = r.height; };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const stop = onFrame((f) => {
      if (!ref.current) return;
      const near = f.y + f.vh * 1.1 > top && f.y < top + height + f.vh * 0.1;
      if (!near && !wasNear) return;
      wasNear = near;
      latest.current(clamp((f.y - top) / Math.max(1, height - f.vh)), f, clamp((f.y + f.vh - top) / f.vh));
    });
    return () => { ro.disconnect(); stop(); };
  }, [ref]);
}

/** scroll to an element or position, through the smooth scroller when there is one */
let scroller: ((target: number | HTMLElement, offset?: number) => void) | null = null;
export function setScroller(fn: typeof scroller) { scroller = fn; }
export function glideTo(target: number | HTMLElement, offset = 0) {
  if (scroller) { scroller(target, offset); return; }
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: y + offset });
}

/**
 * A scene is a few beats of copy over one long scroll. Scrolling picks the beat; the words
 * then animate on their own time, so nobody is ever left looking at half a sentence.
 */
export function setBeat(root: HTMLElement, beat: string) {
  if (root.dataset.beat === beat) return;
  root.dataset.beat = beat;
  root.querySelectorAll<HTMLElement>('[data-b]').forEach((el) => el.classList.toggle('on', el.dataset.b!.split(' ').includes(beat)));
}
