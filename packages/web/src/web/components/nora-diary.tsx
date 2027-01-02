import { useEffect } from 'react';

// Carousel with Nora's posts from the last week; the markup and data come from /diario-nora.js, shared with /pt/.
export function NoraDiary() {
  useEffect(() => {
    const w = window as unknown as { NexoraDiario?: () => void };
    if (w.NexoraDiario) { w.NexoraDiario(); return; }
    const s = document.createElement('script');
    s.src = '/diario-nora.js?v=1';
    s.defer = true;
    document.head.append(s);
  }, []);
  return <div data-diario-nora="en" />;
}
