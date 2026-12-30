export function Arrow({ className = 'go', size = 18 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 9h13.5M10 3.2 15.8 9 10 14.8" />
    </svg>
  );
}
