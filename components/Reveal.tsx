'use client';
import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';

/** Plays the held type inside it once, the first time it is properly on screen. */
export function Reveal({ as: Tag = 'div', children, className, amount = 0.3, id, style, ...rest }: {
  as?: ElementType; children: ReactNode; className?: string; amount?: number; id?: string; style?: CSSProperties; [k: `data-${string}`]: string | undefined; 'aria-labelledby'?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const play = () => { el.classList.add('seen'); el.querySelectorAll('.hold').forEach((n) => n.classList.add('on')); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting || e.boundingClientRect.top < 0) { play(); io.disconnect(); }
    }, { threshold: [0, amount], rootMargin: `0px 0px -${Math.round(amount * 60)}% 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [amount]);
  return <Tag ref={ref} id={id} className={className} style={style} {...rest}>{children}</Tag>;
}
