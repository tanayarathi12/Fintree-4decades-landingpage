import { MARK_PATHS } from '@/lib/mark';

/** The 4Decades mark and lockup, from the brand's own paths. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 394 252" aria-hidden="true">
      <path d={MARK_PATHS[0]} fill="currentColor" />
      <path d={MARK_PATHS[1]} fill="#ffda00" />
      <path d={MARK_PATHS[2]} fill="#9cb6ae" />
      <path d={MARK_PATHS[3]} fill="#00cce8" />
    </svg>
  );
}
export function Lockup({ className }: { className?: string }) {
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <Mark />
      <span style={{ display: 'grid', gap: 3, fontFamily: "'Rethink Sans', Archivo, sans-serif", lineHeight: 1 }}>
        <span style={{ fontWeight: 800, fontSize: '1.4em', letterSpacing: '-0.05em' }}>4Decades</span>
        <span style={{ fontWeight: 600, fontSize: '0.8em', letterSpacing: '-0.01em', opacity: 0.75 }}>By FinTree</span>
      </span>
    </span>
  );
}
