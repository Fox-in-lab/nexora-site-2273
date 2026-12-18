import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

/** Original Nora loop and display effects reused from levelup-family.online. */
export function NoraPortrait() {
  const shell = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [manualPause, setManualPause] = useState(false);
  const [inView, setInView] = useState(false);
  const [visiblePage, setVisiblePage] = useState(!document.hidden);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    const updateVisibility = () => setVisiblePage(!document.hidden);
    preference.addEventListener('change', updatePreference);
    document.addEventListener('visibilitychange', updateVisibility);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    if (shell.current) observer.observe(shell.current);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', updatePreference);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (inView && visiblePage && !manualPause && !reducedMotion && !failed) {
      element.play().catch(() => setPlaying(false));
    } else element.pause();
  }, [inView, visiblePage, manualPause, reducedMotion, failed]);

  return <div className="nora-visual nora-dynamic" ref={shell} data-playing={playing ? '' : undefined}>
    <div className="nora-media">
      {reducedMotion || failed ? <img className="nora-original-poster" src="/nora/nora-loop-poster.webp" alt="Nora, Nexora’s AI character, with silver features, cyan eyes and a digital wireframe" width="720" height="960" /> : <video
        ref={video} className="nora-original-video" muted loop playsInline preload="metadata" poster="/nora/nora-loop-poster.webp"
        aria-label="Animated Nora, Nexora’s AI character, with digital interference effects"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)}
      >
        <source src="/nora/nora-loop.webm" type="video/webm" />
        <source src="/nora/nora-loop.mp4" type="video/mp4" />
      </video>}
      <div className="nora-shimmer" aria-hidden="true" />
      <div className="nora-vignette" aria-hidden="true" />
      <div className="nora-scan" aria-hidden="true" />
    </div>
    {!reducedMotion && !failed && <button className="nora-playback" aria-label={playing ? 'Pause Nora animation' : 'Play Nora animation'} onClick={() => {
      if (playing) setManualPause(true);
      else { setManualPause(false); video.current?.play().catch(() => setPlaying(false)); }
    }}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>}
    <div className="portrait-caption"><span className="signal-dot" /><span>NORA / A NEXORA INTELLIGENCE</span><span>01</span></div>
  </div>;
}