import { NexoraMark } from './nexora-mark';
import { Sculpture } from './sculpture';

export function SignatureArtwork() {
  return <div className="signature-artwork">
    <Sculpture />
    <NexoraMark className="signature-artwork-logo" />
    <div className="signature-artwork-label"><span />INDEPENDENT THINKING. CONNECTED TECHNOLOGY.</div>
    <div className="signature-artwork-title"><em>building what</em><span>comes next.</span></div>
    <div className="signature-artwork-foot"><span>Platforms. Apps. SaaS.</span><span>INTERNATIONAL BY DESIGN</span></div>
  </div>;
}