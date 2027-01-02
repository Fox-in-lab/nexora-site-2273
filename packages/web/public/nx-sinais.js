/* Sinais para a Meta (píxel), só depois de a pessoa aceitar. Sem consentimento não se carrega nem se guarda nada da Meta.
   Configuração no próprio <script>: data-pixel, data-hosts, data-site (fox | nexora), data-politica, data-cor.
   Nunca envia nomes, emails nem telefones, nem corre em páginas de conta, reserva, pagamento ou backoffice. */
(function () {
  var tag = document.currentScript, c = (tag && tag.dataset) || {};
  if (!c.pixel || window.nxSinais) return;
  if ((c.hosts || '').split(',').indexOf(location.hostname) < 0) return;
  var site = c.site, KEY = 'consentimento-anuncios', MESES = 6;
  var PRIVADAS = site === 'nexora'
    ? /^\/(?!$|pt(\/|$))|^\/pt\/(proposta|homeward\/app|steward\/app|askora\/painel|brandward\/painel|sayward|reunioes|.*obrigado)(\/|$)/
    : /^\/(admin|conta|recuperar|reserva|reservar|alexa|assistente|api)(\/|$)|^(\/fox-village)?\/hospedes(\/|$)/;
  var en = function () { return /^en/i.test(document.documentElement.lang || '') || (site === 'nexora' && !/^\/pt(\/|$)/.test(location.pathname)); };
  // Endereços com referências ou chaves nunca saem daqui.
  var limpa = function () { return !PRIVADAS.test(location.pathname) && !/[?&](t|ref|token|email|code|chave|key)=/i.test(location.search); };
  var ler = function () { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.em < MESES * 2629800000 ? v.sim : null; } catch (e) { return null; } };
  var guardar = function (sim) { try { localStorage.setItem(KEY, JSON.stringify({ sim: sim, em: Date.now() })); } catch (e) {} };
  var estado = ler(), pronto = false, fila = [], ultima = '', vistos = {};

  function carregar() {
    if (pronto) return; pronto = true;
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    window._fbq = window._fbq || n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    n.disablePushState = true; // as mudanças de página são tratadas aqui, com o filtro acima
    var s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    window.fbq('set', 'autoConfig', false, c.pixel); // não recolhe cliques nem formulários por conta própria
    window.fbq('init', c.pixel);
  }
  function enviar(nome, dados, umaVez) {
    if (!limpa()) return;
    if (umaVez) { if (vistos[umaVez]) return; vistos[umaVez] = 1; }
    if (estado === true) { carregar(); window.fbq('track', nome, dados || {}); }
    else if (estado === null && fila.length < 20) fila.push([nome, dados]); // fica só na memória até haver resposta
  }
  window.nxSinais = enviar;

  function pagina() {
    var p = location.pathname; if (p === ultima) return; ultima = p; rodape();
    if (!limpa()) { fechar(); return; }
    enviar('PageView');
    var m = site === 'nexora'
      ? p.match(/^\/pt\/(precos|askora|findable|dealward|brandward|escritorio|visita-virtual|feedable|homeward|steward|solucoes|alojamento-local|kit-alojamento-local)\/?$/)
      : p.match(/^(?:\/fox-village)?\/(casas\/[^/]+|encontre-a-sua-casa|casa-[^/]+)\/?$/) || p.match(/^\/(black-fox-villas\/[^/]+|rooftop-exclusive|sunrise-balcony|alagoa-townhouse|vouchers)\/?$/);
    if (m) enviar('ViewContent', { content_name: m[1], content_category: site });
    if (estado === null) aviso();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/wa\.me|whatsapp\.com/i.test(h)) {
      var pedido = /pedir estadia|request stay/i.test((a.getAttribute('aria-label') || '') + a.textContent);
      enviar('Contact', { content_name: pedido ? 'whatsapp-pedido-de-estadia' : 'whatsapp', content_category: site });
      if (pedido) enviar('InitiateCheckout', { content_name: 'pedido-de-estadia', content_category: site });
    } else if (/^mailto:|^tel:/i.test(h)) enviar('Contact', { content_name: /^tel/i.test(h) ? 'telefone' : 'email', content_category: site });
  }, true);

  // Nexora: pedidos e compras, vistos pela resposta do próprio site. Não se lê o que a pessoa escreveu.
  if (site === 'nexora' && window.fetch) {
    var f0 = window.fetch;
    window.fetch = function (u) {
      var r = f0.apply(this, arguments), url = String((u && u.url) || u);
      var k = /\/api\/(subscricoes|compras)\/pedido(\?|$)/.exec(url);
      if (k && !/ensaio=1/.test(url)) r.then(function (x) { return x.clone().json(); }).then(function (j) {
        if (j.aprovar) enviar('InitiateCheckout', { content_name: k[1], content_category: site });
        else if (!j.erro) enviar('Lead', { content_name: k[1], content_category: site });
      }).catch(function () {});
      return r;
    };
  }

  function decidir(sim) {
    estado = sim; guardar(sim); fechar();
    if (sim) { var q = fila; fila = []; if (limpa()) q.forEach(function (x) { carregar(); window.fbq('track', x[0], x[1] || {}); }); }
    else {
      fila = [];
      var hosts = ['', location.hostname, '.' + location.hostname, '.' + location.hostname.split('.').slice(-2).join('.')];
      ['_fbp', '_fbc'].forEach(function (n) { hosts.forEach(function (d) { document.cookie = n + '=;path=/;max-age=0' + (d ? ';domain=' + d : ''); }); });
      if (pronto) location.reload();
    }
  }
  var caixa = null;
  function fechar() { if (caixa) { caixa.remove(); caixa = null; } }
  function aviso() {
    if (caixa || !document.body) return;
    var t = en()
      ? ['May we use Meta cookies?', 'They tell us which ads work and help us show them to people who are looking for this. Nothing is sent unless you accept.', 'Decline', 'Accept', 'Learn more']
      : ['Podemos usar cookies da Meta?', 'Servem para saber que anúncios resultam e para os mostrar a quem procura isto. Sem o seu sim, nada é enviado.', 'Recusar', 'Aceitar', 'Saber mais'];
    caixa = document.createElement('div');
    var r = caixa.attachShadow({ mode: 'open' }), cor = c.cor || '#c9a227';
    r.innerHTML = '<style>section{position:fixed;z-index:2147483000;left:12px;right:12px;bottom:12px;max-width:460px;box-sizing:border-box;background:#111214;color:#f3f2ee;border:1px solid #3a3c40;border-radius:10px;padding:14px 16px;font:400 14px/1.45 Manrope,Poppins,system-ui,sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.5)}'
      + 'h2{font-size:15px;font-weight:600;margin:0 0 4px}p{margin:0 0 12px;color:#cfd0d3}a{color:#f3f2ee}div{display:flex;gap:8px}button{flex:1;min-height:44px;font:inherit;font-weight:600;color:#f3f2ee;background:#1d1f22;border:1px solid #6a6d73;border-radius:8px;cursor:pointer}button:hover{border-color:' + cor + '}button:focus-visible,a:focus-visible{outline:2px solid ' + cor + ';outline-offset:2px}</style>'
      + '<section role="region" aria-labelledby="t"><h2 id="t"></h2><p></p><div><button></button><button></button></div></section>';
    r.querySelector('h2').textContent = t[0];
    var p = r.querySelector('p'); p.textContent = t[1] + ' ';
    var l = document.createElement('a'); l.href = c.politica; l.textContent = t[4]; p.appendChild(l);
    var b = r.querySelectorAll('button'); b[0].textContent = t[2]; b[1].textContent = t[3];
    b[0].onclick = function () { decidir(false); }; b[1].onclick = function () { decidir(true); };
    document.body.appendChild(caixa);
  }
  // Mudar de ideias: ligação no rodapé de todas as páginas e botões na página de cookies.
  window.nxConsentimento = { abrir: aviso, decidir: decidir, estado: function () { return estado; } };
  function rodape() {
    var n = 0, i = setInterval(function () {
      var f = document.querySelector('footer');
      if (f && !f.querySelector('[data-cookies]')) {
        var b = document.createElement('button'); b.type = 'button'; b.dataset.cookies = ''; b.textContent = 'Cookies';
        b.style.cssText = 'display:block;margin:0 auto;padding:12px 20px;background:none;border:0;color:inherit;font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer;opacity:.8';
        b.onclick = aviso; f.appendChild(b);
      }
      if (++n > 8 || (f && f.querySelector('[data-cookies]') && n > 3)) clearInterval(i);
    }, 500);
  }
  ['pushState', 'replaceState'].forEach(function (k) { var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); setTimeout(pagina, 60); return r; }; });
  addEventListener('popstate', function () { setTimeout(pagina, 60); });
  pagina();
})();
