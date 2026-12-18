import { useRef, useState } from 'react';
import { NexoraMark } from '../components/nexora-mark';
import { usePrivateMetadata } from '../components/admin-shell';
import { signatureHtml, signatureText } from '../lib/email-signature';
import { SignatureArtwork } from '../components/signature-artwork';

export default function EmailSignature() {
  usePrivateMetadata('Nexora — Assinatura institucional');
  const [status, setStatus] = useState('');
  const preview = useRef<HTMLDivElement>(null);
  async function copy(rich: boolean) {
    try {
      if (rich && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([signatureHtml], { type: 'text/html' }), 'text/plain': new Blob([signatureText], { type: 'text/plain' }) })]);
      } else if (!rich) {
        await navigator.clipboard.writeText(signatureText);
      } else { throw new Error('Select manually'); }
      setStatus(rich ? 'Assinatura copiada. Cola no editor de assinaturas com a formatação original.' : 'Texto copiado. Cola nas definições de assinatura da aplicação móvel.');
    } catch {
      if (rich && preview.current) {
        const range = document.createRange(); range.selectNodeContents(preview.current);
        const selection = window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
        setStatus('Cópia automática indisponível. A assinatura está selecionada: copia com Ctrl+C ou a opção Copiar do telemóvel.');
      } else { setStatus('Copia manualmente o texto apresentado abaixo.'); }
    }
  }
  return <div className="signature-workspace">
    <header><a href="/" aria-label="Nexora home"><NexoraMark /></a><span>IDENTIDADE / EMAIL</span></header>
    <main>
      <span className="eyebrow">ASSINATURA INSTITUCIONAL</span>
      <h1>O mesmo desenho.<br /><em>Em cada mensagem.</em></h1>
      <p>A linguagem visual do site: slogan editorial, preto profundo e fitas metálicas.</p>
      <div className="signature-artwork-source" aria-hidden="true"><SignatureArtwork /></div>
      <div className="signature-preview" aria-label="Pré-visualização da assinatura"><div ref={preview} dangerouslySetInnerHTML={{ __html: signatureHtml }} /></div>
      <div className="signature-actions"><button onClick={() => void copy(true)}>Copiar assinatura formatada</button><button onClick={() => void copy(false)}>Copiar texto para telemóvel</button><a href="/signature/nexora-assinatura.png" download>Descarregar PNG</a></div>
      <output className="signature-status" style={{ display: 'block' }}>{status}</output>
      <div className="signature-help">
<section><h2>Outlook no computador ou web</h2><p>Abre Definições → Contas → Assinaturas. No Outlook clássico: Ficheiro → Opções → Correio → Assinaturas. Cria «Nexora», cola a assinatura formatada e mantém a formatação de origem. Define-a para novas mensagens e respostas, se quiseres.</p><p>O desenho e o slogan são uma imagem para preservar as fontes e as fitas do site; os contactos e a despedida são texto. Se as imagens estiverem bloqueadas, os contactos continuam disponíveis.</p></section>
        <section><h2>Samsung Galaxy</h2><p>Samsung Email: menu → roda dentada → conta → Assinatura. Experimenta colar a versão formatada; o suporte varia com a versão. Se perder o desenho, usa o texto abaixo ou insere o PNG, se o editor permitir.</p><p>Outlook para Android: perfil → Definições → Assinatura. Usa o texto simples se a aplicação não conservar imagens ou formatação. A assinatura móvel pode ter de ser configurada separadamente da do computador.</p></section>
        <section><h2>Versão de texto</h2><pre>{signatureText}</pre></section>
        <section><h2>Antes de usar</h2><p>Envia um email de teste para ti e confirma no computador e no Galaxy. Modos escuros e bloqueio de imagens podem alterar a apresentação. Não foi instalada nem testada dentro das tuas aplicações.</p></section>
      </div>
    </main>
  </div>;
}