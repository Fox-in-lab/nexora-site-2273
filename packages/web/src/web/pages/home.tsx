import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, ArrowRight, Menu, X } from 'lucide-react';
import { ContactDialog } from '../components/contact-dialog';
import { Sculpture } from '../components/sculpture';
import { NoraPortrait } from '../components/nora-portrait';
import { NexoraMark } from '../components/nexora-mark';
import { BrandEntrance, shouldShowEntrance } from '../components/brand-entrance';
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
        <a href="/pt/" hrefLang="pt-PT" lang="pt-PT">Português</a>
        <button className="nav-contact" onClick={openContact}>{copy.nav.contact}<ArrowUpRight size={15} /></button>
      </nav>
      <button className="mobile-menu icon-button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
    </header>
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <Sculpture />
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

      <section className="nora-section container" id="nora">
        <NoraPortrait />
        <div className="nora-copy"><span className="eyebrow">02 / {copy.nora.label}</span><h2><em>{copy.nora.serif}</em><br />{copy.nora.title}</h2><p className="lead">{copy.nora.description}</p><p>{copy.nora.detail}</p><blockquote>{copy.nora.quote}</blockquote><button onClick={openContact} className="text-link">{copy.nora.cta}<ArrowUpRight size={18} /></button></div>
      </section>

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