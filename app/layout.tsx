import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://4decades.careers'),
  title: '4Decades: find the career that fits you',
  description: 'Find the career that fits you. Not the one you fall into. A career lasts 40 years. Try the work for 3 weeks first. Starting with finance.',
  openGraph: {
    title: '4Decades By FinTree: find the career that fits you',
    description: 'A career lasts 40 years. Try the work for 3 weeks first. Starting with finance.',
    url: 'https://4decades.careers/', siteName: '4Decades', type: 'website',
    images: [{ url: '/share.png', width: 1200, height: 630, alt: 'Find the career that fits you. Not the one you fall into.' }],
  },
  twitter: { card: 'summary_large_image', images: ['/share.png'] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f9fff6' };

/* before first paint: motion on by default, off if the visitor's system says so or the window is too short for it,
   and off if the page's scripts never arrive, so no words are ever left hidden */
const boot = `(function(){var d=document.documentElement;d.classList.add('js');var low=matchMedia('(max-height: 559px) and (min-aspect-ratio: 9/10), (max-height: 479px), (max-height: 29em)').matches;if(low)d.classList.add('low');if(low||matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('still');setTimeout(function(){if(!d.classList.contains('alive')&&document.querySelector('[data-stop]')){d.classList.remove('js');d.classList.add('still','world-off')}},7000)})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
