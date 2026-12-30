/**
 * Remembers which section is being read and how far through it the reader is. Pinned scenes are as long as
 * the screen is tall, so when the window is resized, turned or calmed, the whole page changes length:
 * without this the reader would be left in some other section.
 */
let was: { el: Element; top: number; h: number; mid: number; far: number } | null = null;

export function notePlace() {
  const mid = innerHeight / 2, el = [...document.querySelectorAll('main > section, footer')].find((n) => { const r = n.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (!el) return;
  const r = el.getBoundingClientRect();
  /* in a long scene what counts is how far it has run; in a short one, what is in the middle of the screen */
  was = { el, top: r.top + scrollY, h: r.height, mid: (mid - r.top) / r.height, far: r.height > innerHeight * 1.6 ? -r.top / (r.height - innerHeight) : -1 };
}

export function keepPlace() {
  if (!was?.el.isConnected) return;
  const r = was.el.getBoundingClientRect(), top = r.top + scrollY;
  /* a phone's address bar changes the window but not the page */
  if (Math.abs(r.height - was.h) < 2 && Math.abs(top - was.top) < 2) return;
  scrollTo(0, top + (was.far >= 0 && r.height > innerHeight ? was.far * (r.height - innerHeight) : was.mid * r.height - innerHeight / 2));
}
