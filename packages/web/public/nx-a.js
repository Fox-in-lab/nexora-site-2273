/* Nexora: contagem de visitas própria, sem cookies e sem guardar nada no aparelho do visitante. Carrega também nx-sinais.js, que pede consentimento. */
(function(){
  if (navigator.webdriver || /bot|crawl|spider|preview|lighthouse/i.test(navigator.userAgent)) return;
  var adm = /^\/(backoffice|admin|configurar-conta)/;
  try { if (adm.test(location.pathname)) { localStorage.setItem('nx_adm','1'); return; } if (localStorage.getItem('nx_adm')) return; } catch(e){}
  // Píxel da Meta: só se carrega depois de a pessoa aceitar (ver nx-sinais.js e /pt/cookies/).
  (function(){ var s = document.createElement('script'); s.src = '/nx-sinais.js?v=1';
    var d = s.dataset; d.pixel = '1965113278236079'; d.hosts = 'www.nexora-labs.tech,nexora-labs.tech'; d.site = 'nexora'; d.politica = '/pt/cookies/'; d.cor = '#53dce9';
    document.head.appendChild(s); })();
  var last = '', t0 = Date.now();
  function send(kind, extra){
    var q = new URLSearchParams(location.search), d = {
      k: kind, p: location.pathname, t: document.title.slice(0,120),
      r: kind==='v' ? (last ? location.origin + last : document.referrer) : '',
      us: q.get('utm_source')||'', um: q.get('utm_medium')||'', uc: q.get('utm_campaign')||'',
      w: innerWidth, l: (document.documentElement.lang||'').slice(0,5)
    };
    for (var x in extra) d[x] = extra[x];
    var b = JSON.stringify(d);
    if (navigator.sendBeacon) navigator.sendBeacon('/api/t', new Blob([b], {type:'text/plain'}));
    else fetch('/api/t', {method:'POST', body:b, keepalive:true});
  }
  function view(){
    if (adm.test(location.pathname)) return;
    if (location.pathname === last) return;
    if (last) send('s', {p2:last, s:Math.round((Date.now()-t0)/1000)});
    send('v'); last = location.pathname; t0 = Date.now();
  }
  var ps = history.pushState;
  history.pushState = function(){ ps.apply(this, arguments); setTimeout(view, 50); };
  addEventListener('popstate', function(){ setTimeout(view, 50); });
  addEventListener('pagehide', function(){ if (last) send('s', {p2:last, s:Math.round((Date.now()-t0)/1000)}); });
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a'); if (!a) return;
    var h = a.getAttribute('href')||'';
    if (/wa\.me|whatsapp|^mailto:|^tel:/i.test(h)) send('c', {x: /mailto/.test(h)?'email':/tel:/.test(h)?'telefone':'whatsapp'});
  }, true);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', view); else view();
})();
