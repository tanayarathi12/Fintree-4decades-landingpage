import type { CSSProperties, ElementType } from 'react';
import type { FitSet, Line } from '@/lib/fits';

/** what one line of a fitted headline needs to know; the css in globals.css does the rest */
export const fitted = ([, stretch, inset]: Line) => ({ '--w': stretch, '--l': inset }) as CSSProperties;

/**
 * A headline whose lines all fill the same measure, ink to ink. The numbers were solved once for
 * Archivo 800 (see lib/fits.ts), so this is pure css at any screen size.
 */
export function Fit({ as: Tag = 'h2', fit, className = '', beat, id, hidden }: {
  as?: ElementType; fit: FitSet; className?: string; beat?: string; id?: string; /** a second setting of words already said */ hidden?: boolean;
}) {
  return (
    <Tag id={id} className={`fit ${beat !== undefined ? 'hold ' : ''}${className}`} data-b={beat} aria-hidden={hidden || undefined} style={{ '--s': fit.size } as CSSProperties}>
      {fit.lines.map((line, i) => <span key={i} style={fitted(line)}>{line[0]}{i < fit.lines.length - 1 ? ' ' : ''}</span>)}
    </Tag>
  );
}

/* the empty space capitals carry on their left, in ems (scripts/bearings.json, at the stretch these headlines are set in) */
const SIDE: Record<string, number> = { B: 0.081, D: 0.081, E: 0.081, H: 0.081, I: 0.081, K: 0.081, L: 0.081, M: 0.081, N: 0.081, P: 0.081, R: 0.081, S: 0.047, T: 0.024, U: 0.075, Y: 0.014 };
/** for a headline set as ordinary text: starts its first letter exactly on the margin */
export const flushed = (text: string) => ({ textIndent: `${-(SIDE[text[0]] ?? 0)}em` }) as CSSProperties;
