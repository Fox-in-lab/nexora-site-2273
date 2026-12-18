import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { contactEmail } from '../lib/content';

export function ContactDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [prepared, setPrepared] = useState(false);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    const clickOutside = (event: MouseEvent) => { if (event.target === element) onClose(); };
    element?.addEventListener('click', clickOutside);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { element?.removeEventListener('click', clickOutside); element?.close(); document.body.style.overflow = before; previous?.focus(); };
  }, [onClose]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    const email = String(data.get('email')).trim();
    const message = String(data.get('message')).trim();
    if (!name || !message) return;
    const subject = encodeURIComponent(`Nexora enquiry — ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
    setPrepared(true);
  }
  return <dialog ref={dialog} className="contact-dialog" aria-labelledby="contact-heading" onCancel={onClose}>
    <div className="dialog-content">
      <button className="dialog-close icon-button" onClick={onClose} aria-label="Close contact form"><X size={22} /></button>
      <span className="eyebrow">A NEW POSSIBILITY</span>
      <h2 id="contact-heading"><em>Let’s make</em><br />something happen.</h2>
      <p className="dialog-intro">Tell us what you have in mind.</p>
      <form onSubmit={submit}>
        <div className="form-row"><label>Your name<input aria-label="Your name" name="name" autoComplete="name" required maxLength={100} placeholder="Name" pattern=".*\S.*" /></label><label>Your email<input aria-label="Your email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com" /></label></div>
        <label>What are you thinking?<textarea aria-label="What are you thinking?" name="message" required maxLength={1500} rows={4} placeholder="An idea, a project, a question…" /></label>
        <p className="form-note">This opens your email app with a message to <a href={`mailto:${contactEmail}`}>{contactEmail}</a>. You’ll review and send it there. This form does not store your details.</p>
        <button className="pill-button" type="submit">Open email app <ArrowUpRight size={17} /></button>
        {prepared && <output className="email-status">Your email draft is ready to open. Nothing has been sent by this website. If no email app opened, write directly to <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.</output>}
      </form>
    </div>
  </dialog>;
}