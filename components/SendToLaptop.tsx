'use client';
import { useEffect, useState } from 'react';

/** The programme needs a laptop and most people get here on a phone, so make that hop easy. */
export function SendToLaptop({ className }: { className?: string }) {
  const [phone, setPhone] = useState(false);
  const [done, setDone] = useState('');
  useEffect(() => setPhone(matchMedia('(pointer: coarse)').matches), []);
  if (!phone) return null;
  const send = async () => {
    const url = 'https://4decades.careers/';
    try {
      if (navigator.share) { await navigator.share({ title: '4Decades', text: 'Open this on your laptop', url }); return; }
    } catch (e) {
      /* they closed the share sheet themselves */
      if ((e as DOMException).name === 'AbortError') return;
    }
    /* browsers inside other apps often allow neither, and then the address itself has to do */
    try { await navigator.clipboard.writeText(url); setDone('Link copied'); } catch { setDone('Open 4decades.careers on your laptop'); }
  };
  return <button type="button" className={`link ${className ?? ''}`} onClick={send}>{done || 'Send this page to my laptop'}</button>;
}
