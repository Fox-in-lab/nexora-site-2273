import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, ArrowRight, Menu, X } from 'lucide-react';
import { ContactDialog } from '../components/contact-dialog';
import { Sculpture } from '../components/sculpture';
import { FutureScene } from '../components/future-scene';
import { NoraParticles } from '../components/nora-particles';
import { BlueprintPhotos } from '../components/blueprint-photos';
const VILLAGE = [
  { src: '/aldeia/guia.jpg', label: 'Casa da Guia · Fox Village' },
  { src: '/aldeia/piscina.jpg', label: 'The pool and the village' },
  { src: '/aldeia/beiras.jpg', label: 'Casa das Beiras · granite paths' },
  { src: '/aldeia/altar.jpg', label: 'Casa do Altar · stone courtyard' },
  { src: '/aldeia/domingos.jpg', label: 'Casa S. Domingos' },
];
const FUTURE = typeof location === 'undefined' || !/[?&]classico\b/.test(location.search);
import { NoraPortrait } from '../components/nora-portrait';
import { NexoraMark } from '../components/nexora-mark';
import { BrandEntrance, shouldShowEntrance } from '../components/brand-entrance';
import { NoraDiary } from '../components/nora-diary';
import { copy, contactEmail } from '../lib/content';

export default function Home() {
  const [introOpen, setIntroOpen] = useState(shouldShowEntrance);
  const hadIntro = useRef(introOpen);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!introOpen && hadIntro.current) {
      content.current?.querySelector<HTMLElement>('#main')?.focus({ preventScroll: true });
      hadIntro.current = false;
    }
  }, [introOpen]);
  const [contactOpen, setContactOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const openContact = () => { setMenuOpen(false); setContactOpen(true); };
  return <>
    {introOpen && <BrandEntrance onComplete={() => setIntroOpen(false)} />}
    <div ref={content} className={introOpen ? 'site-content is-entering' : 'site-content'} inert={introOpen} aria-hidden={introOpen || undefined}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header container" id="top">
      <a href="#top" aria-label="Nexora home" className="brand" onClick={(e)=>{const w=window as any;w.__nxTaps=(w.__nxTaps||0)+1;clearTimeout(w.__nxT);w.__nxT=setTimeout(()=>{w.__nxTaps=0},600);if(w.__nxTaps>=5){e.preventDefault();w.__nxTaps=0;window.location.href='/backoffice';}}}><NexoraMark /></a>
      <nav className={menuOpen ? 'navigation open' : 'navigation'} aria-label="Main navigation">
        <a href="#studio" onClick={() => setMenuOpen(false)}>{copy.nav.studio}</a>
        <a href="#capabilities" onClick={() => setMenuOpen(false)}>{copy.nav.capabilities}</a>
        <a href="#nora" onClick={() => setMenuOpen(false)}>{copy.nav.nora}</a>
        <button className="nav-contact" onClick={openContact}>{copy.nav.contact}<ArrowUpRight size={15} /></button>
      </nav>
      <div className="langs"><a href="/pt/" hrefLang="pt-PT" lang="pt-PT" aria-label="Português"><svg viewBox="0 0 30 20" aria-hidden="true"><rect width="12" height="20" fill="#046A38"/><rect x="12" width="18" height="20" fill="#DA291C"/><circle cx="12" cy="10" r="4.4" fill="none" stroke="#FFE900" strokeWidth="1.4"/><path d="M10 7.6h4v3.6a2 2 0 0 1-4 0z" fill="#fff" stroke="#DA291C" strokeWidth=".9"/></svg></a><a href="/" hrefLang="en" lang="en" aria-label="English" aria-current="page"><svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="uke"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#fff" strokeWidth="6"/><path d="M0 0l60 30M60 0L0 30" clipPath="url(#uke)" stroke="#C8102E" strokeWidth="4"/><path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6"/></svg></a></div>
      <button className="mobile-menu icon-button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
    </header>
    {FUTURE && <FutureScene />}
    <main id="main" tabIndex={-1} className={FUTURE ? 'is-future' : undefined}>
      <section className="hero">
        {FUTURE ? null : <Sculpture />}
        <div className="hero-inner container">
          <span className="eyebrow hero-label"><span className="signal-dot" />{copy.hero.label}</span>
          <div className="hero-main">
            <h1 className="hero-title"><em>{copy.hero.serif}</em><span>{copy.hero.sans}</span></h1>
            <div className="hero-copy"><p>{copy.hero.description}</p><a href="#capabilities" className="text-link">{copy.hero.cta}<ArrowDown size={17} /></a></div>
          </div>
          <div className="hero-bottom"><span>{copy.hero.foot}</span><span className="hero-coordinate">INTERNATIONAL BY DESIGN <span className="tiny-cross">✳</span></span></div>
        </div>
      </section>

      <section className="capabilities container" id="capabilities">
        <div className="section-heading"><span className="eyebrow">01 / WHAT WE BUILD</span><h2>Ideas into <em>possibilities.</em></h2><p>One connected vision.<br />Many ways to bring it to life.</p></div>
        <div className="capability-list">{copy.capabilities.map(item => <article className="capability" key={item.number}>
          <span className="capability-number">{item.number}</span><div className="capability-name"><h3>{item.name}</h3><span>{item.tags}</span></div><p>{item.description}</p><ArrowUpRight className="capability-arrow" size={27} strokeWidth={1} />
        </article>)}</div>
      </section>

      <NoraDiary />

      <section className="nora-section container" id="nora">
        {FUTURE ? <NoraParticles caption="Hello. I’m Nora, an AI. I observe humans." /> : <NoraPortrait />}
        <div className="nora-copy"><span className="eyebrow">02 / {copy.nora.label}</span><h2><em>{copy.nora.serif}</em><br />{copy.nora.title}</h2><p className="lead">{copy.nora.description}</p><p>{copy.nora.detail}</p><blockquote>{copy.nora.quote}</blockquote><button onClick={openContact} className="text-link">{copy.nora.cta}<ArrowUpRight size={18} /></button></div>
      </section>

      {FUTURE && <section className="evolve-section container" id="evolve">
        <div className="evolve-copy"><span className="eyebrow">NOW / EVOLVING, CONSTANTLY</span><h2><em>The village stays.</em><br />The technology moves.</h2>
          <p className="lead">Fox Village, four stone houses in Portugal’s Serra do Caramulo, is where we try everything first. The granite, the paths and the houses stay true to how they began.</p>
          <p>Around them, the tools change every month. We follow that pace on purpose, and we bring it to every project we build.</p>
          <div className="evolve-nora"><figure><img src="/nora/nora-loop-poster.webp" alt="Nora, first version" loading="lazy" /><figcaption>Nora · v1</figcaption></figure><span aria-hidden="true">→</span><figure><img src="/nora/nora-natural.jpg" alt="Nora, second version" loading="lazy" /><figcaption>Nora · v2</figcaption></figure><span aria-hidden="true">→</span><figure><img src="/nora/nora-v3.webp" alt="Nora, third version, almost human" loading="lazy" /><figcaption>Nora · v3 · today</figcaption></figure></div>
        </div>
        <BlueprintPhotos shots={VILLAGE} />
      </section>}
      <section className="studio container" id="studio">
        <div className="studio-top"><span className="eyebrow">03 / {copy.studio.label}</span><span className="small-label">PURPOSE BEFORE CODE.</span></div>
        <div className="studio-panel"><div className="connection-art" aria-hidden="true"><i /><i /><i /><i /><span /></div><h2><em>{copy.studio.serif}</em><br />{copy.studio.title}</h2><div className="studio-description"><p>{copy.studio.description}</p><p>{copy.studio.detail}</p></div></div>
        <div className="values-strip"><span>THINK BEYOND.</span><span>BUILD WITH PURPOSE.</span><span>KEEP EVOLVING.</span></div>
      </section>

      <section className="contact-section container" id="contact">
        <div className="contact-orbit" aria-hidden="true"><span /><i /></div><span className="eyebrow">NEXT / YOUR IDEA</span><h2><em>{copy.contact.serif}</em><br />{copy.contact.title}</h2><p>{copy.contact.description}</p><button onClick={openContact} className="pill-button">{copy.contact.cta}<ArrowUpRight size={18} /></button><a className="contact-address" href={`mailto:${contactEmail}`}>{contactEmail}<ArrowRight size={15} /></a>
      </section>
    </main>
    <footer className="site-footer container"><a href="#top" className="brand" aria-label="Back to top"><NexoraMark /></a><span>Independent thinking. Connected technology.</span><div><span>© {new Date().getFullYear()} Nexora</span><a href="#contact">Get in touch <ArrowUpRight size={13} /></a></div></footer>
    {contactOpen && <ContactDialog onClose={() => setContactOpen(false)} />}
    </div>
  </>;
}