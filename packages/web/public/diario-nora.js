/* Carrossel com as publicações da última semana da Nora no Instagram (pedido do Pedro, 02/01/2027).
   Lê o diário que o Feedable atualiza de hora a hora. Monta-se em cada [data-diario-nora="pt|en"].
   Sem publicações ou sem resposta, a secção não aparece. */
(function () {
  var FONTE = 'https://agenda-redes.geral-72b.workers.dev/diario/nexora', SEMANA = 7 * 864e5, MINIMO = 8;
  var T = {
    pt: { lingua: 'pt-PT', olho: 'Agora / No Instagram da Nora', a: 'A semana', b: 'da Nora.', lado: 'O que publicou nos últimos dias. É uma IA, e di-lo sempre.', antes: 'Publicações anteriores', depois: 'Publicações seguintes', seguir: 'Seguir a Nora', video: 'Vídeo', regiao: 'Publicações recentes da Nora' },
    en: { lingua: 'en-GB', olho: 'NOW / NORA ON INSTAGRAM', a: 'Nora’s', b: 'week.', lado: 'What she has posted lately, in Portuguese. She is an AI, and always says so.', antes: 'Previous posts', depois: 'Next posts', seguir: 'Follow Nora', video: 'Video', regiao: 'Recent posts by Nora' }
  };
  var CSS = '.dn{padding:0 0 clamp(80px,11vw,140px)}.dn-in{width:min(1300px,100%);margin:0 auto;padding:0 clamp(20px,5vw,72px)}.dn-cab{display:grid;grid-template-columns:1fr auto;gap:18px 30px;align-items:end;margin-bottom:34px}' +
    '.dn-olho{grid-column:1/-1;margin:0;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#53dce9}.dn h2{margin:0;font-weight:400;font-size:clamp(32px,3.2vw,44px);line-height:1.08;letter-spacing:-.03em;color:#f3f2ee}.dn h2 em{font-family:Cormorant,"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:400;font-size:1.15em}' +
    '.dn-lado{grid-column:1;margin:0;font-size:13px;line-height:1.7;color:#b5b9bd;max-width:460px}.dn-setas{grid-column:2;grid-row:2/4;display:flex;gap:10px}.dn-setas button{width:46px;height:46px;border-radius:50%;border:1px solid #3a3c40;background:none;color:#f3f2ee;display:grid;place-items:center;cursor:pointer;transition:background .2s,color .2s,opacity .2s}.dn-setas button:hover:not(:disabled){background:#f3f2ee;color:#060709}.dn-setas button:disabled{opacity:.3;cursor:default}' +
    '.dn-fila{display:flex;gap:18px;margin:0;padding:4px max(clamp(20px,5vw,72px),calc((100% - 1300px)/2 + 72px)) 14px;list-style:none;overflow-x:auto;scroll-snap-type:x proximity;scroll-padding-inline:max(clamp(20px,5vw,72px),calc((100% - 1300px)/2 + 72px));scrollbar-width:none}.dn-fila::-webkit-scrollbar{display:none}' +
    '.dn-fila li{flex:0 0 clamp(228px,21vw,272px);scroll-snap-align:start;margin:0}.dn-c{display:block;color:inherit;text-decoration:none}.dn-i{position:relative;aspect-ratio:4/5;overflow:hidden;border:1px solid #25272a;background:#0b0e10;transition:border-color .3s}.dn-i img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .8s}.dn-c:hover .dn-i{border-color:#53dce980}.dn-c:hover img{transform:scale(1.03)}' +
    '.dn-v{position:absolute;right:12px;top:12px;width:30px;height:30px;border-radius:50%;background:#060709b0;border:1px solid #ffffff50;display:grid;place-items:center;color:#fff}.dn-c time{display:block;margin:15px 0 5px;font-size:11px;color:#8f969b}.dn-c p{margin:0;font-size:14px;line-height:1.5;color:#e4e4e1;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.dn-seg{display:inline-block;margin-top:24px;padding-bottom:9px;font-size:13px;color:#f3f2ee;border-bottom:1px solid #4a4c50;text-decoration:none}.dn-seg:hover{color:#53dce9;border-color:#53dce9}.dn :focus-visible{outline:2px solid #53dce9;outline-offset:3px}' +
    '@media(max-width:760px){.dn-setas{display:none}.dn-fila li{flex-basis:min(68vw,272px)}}@media(prefers-reduced-motion:reduce){.dn *{transition:none!important}}';
  function el(n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t) e.textContent = t; return e; }
  function frase(s) { // a primeira frase com corpo, sem hashtags
    var t = String(s || '').replace(/(^|\s)#[^\s#\d][^\s#]*/g, ' ').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean)[0] || '';
    return t.length > 130 ? t.slice(0, 127).replace(/\s+\S*$/, '') + '…' : t;
  }
  function montar(sitio, itens) {
    var t = T[sitio.getAttribute('data-diario-nora')] || T.pt, s = el('section', 'dn'), d = el('div', 'dn-in'), cab = el('div', 'dn-cab'), h = el('h2'), setas = el('div', 'dn-setas'), fila = el('ul', 'dn-fila');
    s.setAttribute('aria-label', t.regiao); h.append(t.a + ' ', el('em', '', t.b));
    var bot = [['antes', -1, 'M11 3 5 9l6 6'], ['depois', 1, 'M7 3l6 6-6 6']].map(function (b) {
      var x = el('button'); x.type = 'button'; x.setAttribute('aria-label', t[b[0]]); x.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="' + b[2] + '"/></svg>';
      x.onclick = function () { fila.scrollBy({ left: b[1] * Math.max(280, innerWidth * .6), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; setas.append(x); return x;
    });
    cab.append(el('p', 'dn-olho', t.olho), h, el('p', 'dn-lado', t.lado), setas); d.append(cab); fila.tabIndex = 0;
    itens.forEach(function (i) {
      var li = el('li'), a = el('a', 'dn-c'), q = el('div', 'dn-i'), m = el('img'), dt = new Date(i.data), tm = el('time', '', dt.toLocaleDateString(t.lingua, { day: 'numeric', month: 'long' }));
      a.href = i.ligacao; a.target = '_blank'; a.rel = 'noopener'; m.src = i.imagem; m.alt = ''; m.loading = 'lazy'; m.decoding = 'async'; m.onerror = function () { li.remove(); };
      tm.dateTime = dt.toISOString(); q.append(m);
      if (i.video) { var v = el('span', 'dn-v'); v.innerHTML = '<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1l8 5-8 5z"/></svg>'; q.append(v); tm.textContent += ' · ' + t.video; }
      var p = el('p', '', frase(i.texto)); if (t === T.en) p.lang = 'pt-PT'; a.append(q, tm, p); li.append(a); fila.append(li);
    });
    var fim = el('div', 'dn-in'), seg = el('a', 'dn-seg', t.seguir + ' · @n.ora_ai'); seg.href = 'https://www.instagram.com/n.ora_ai/'; seg.target = '_blank'; seg.rel = 'noopener'; fim.append(seg);
    s.append(d, fila, fim); sitio.replaceChildren(s);
    function estado() { bot[0].disabled = fila.scrollLeft < 8; bot[1].disabled = fila.scrollLeft + fila.clientWidth > fila.scrollWidth - 8; }
    fila.addEventListener('scroll', estado, { passive: true }); addEventListener('resize', estado); estado();
  }
  function comecar() {
    var sitios = [].slice.call(document.querySelectorAll('[data-diario-nora]:empty')); if (!sitios.length) return;
    fetch(window.NX_DIARIO || FONTE).then(function (r) { return r.ok ? r.json() : { itens: [] }; }).then(function (d) {
      var bons = (d.itens || []).filter(function (i) { return /^https:\/\/www\.instagram\.com\//.test(i.ligacao) && /^https?:\/\//.test(i.imagem) && !isNaN(new Date(i.data)); }).sort(function (a, b) { return new Date(b.data) - new Date(a.data); });
      var semana = bons.filter(function (i) { return Date.now() - new Date(i.data) < SEMANA; }), itens = semana.length >= MINIMO ? semana : bons.slice(0, MINIMO);
      if (itens.length) sitios.forEach(function (x) { montar(x, itens); });
    }).catch(function () {});
  }
  if (!document.getElementById('dn-css')) { var c = el('style'); c.id = 'dn-css'; c.textContent = CSS; document.head.append(c); }
  window.NexoraDiario = comecar; comecar();
})();
