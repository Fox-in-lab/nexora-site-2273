import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { NexoraMark } from './nexora-mark';

const sessionKey = 'nexora-brand-entrance-seen';

export function shouldShowEntrance() {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return sessionStorage.getItem(sessionKey) !== 'yes'; } catch { return true; }
}

export function BrandEntrance({ onComplete }: { onComplete: () => void }) {
  const skip = useRef<HTMLButtonElement>(null);
  const complete = useRef(onComplete);
  complete.current = onComplete;
  useEffect(() => {
    try { sessionStorage.setItem(sessionKey, 'yes'); } catch { /* Animation still works without storage. */ }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    skip.current?.focus({ preventScroll: true });
    const finish = () => complete.current();
    const timer = window.setTimeout(finish, 2500);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionChanged = () => { if (media.matches) finish(); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') finish(); };
    media.addEventListener('change', motionChanged);
    window.addEventListener('keydown', escape);
    return () => {
      window.clearTimeout(timer);
      media.removeEventListener('change', motionChanged);
      window.removeEventListener('keydown', escape);
      document.body.style.overflow = overflow;
    };
  }, []);
  return <section className="brand-entrance" aria-label="Nexora introduction">
    <div className="entrance-grid" aria-hidden="true" />
    <div className="entrance-center">
      <NexoraMark className="entrance-mark" />
      <p className="entrance-caption">INDEPENDENT THINKING. CONNECTED TECHNOLOGY.</p>
    </div>
    <span className="entrance-index" aria-hidden="true">N / NEXT IS NOW</span>
    <button className="entrance-skip" ref={skip} onClick={onComplete}>Skip intro <ArrowRight size={16} /></button>
  </section>;
}