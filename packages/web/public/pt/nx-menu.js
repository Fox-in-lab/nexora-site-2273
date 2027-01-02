/* Nexora — menu único de todas as páginas em português.
   Computador: Início · Produtos ▾ · Nesta página ▾ · Preços · botão da página.
   Telemóvel: gaveta com scroll, com «Nesta página», os produtos por grupo e as páginas gerais. */
(function(){
var G=[
 ['Atender',[['Site e assistente','/pt/solucoes/','disponível'],['Askora · WhatsApp','/pt/askora/','em ensaio'],['Escritório no telemóvel','/pt/escritorio/','piloto']]],
 ['Aparecer',[['Findable · assistentes de IA','/pt/findable/','piloto'],['Brandward · marketing','/pt/brandward/','em ensaio'],['Feedable · redes sociais','/pt/feedable/','uso interno'],['Visita virtual 3D','/pt/visita-virtual/','em ensaio']]],
 ['Organizar',[['Dealward · propostas','/pt/dealward/','em ensaio'],['Steward · contas do negócio','/pt/steward/','em ensaio'],['Homeward · contas de casa','/pt/homeward/','em ensaio']]],
 ['Alojamento local',[['Gestão de alojamento local','/pt/alojamento-local/',''],['Kit do Anfitrião','/pt/kit-alojamento-local/','24 €'],['Guia: registo e seguro','/pt/guias/registo-alojamento-local/',''],['Guia: o que automatizar','/pt/guias/gestao-alojamento-local/','']]],
 ['Aplicações',[['LEVEL UP Sports','https://levelup-sportsfamily.online/','base grátis'],['LEVEL UP Family','https://levelup-family.online/','14 dias grátis']]]
];
var GERAIS=[['Início','/pt/'],['Soluções','/pt/solucoes/'],['Preços','/pt/precos/'],['Contacto','/pt/#contacto']];
var h=document.getElementById('hdr');if(!h||h.dataset.nxm)return;h.dataset.nxm=1;
var nav=h.querySelector('nav.main'),drawer=h.querySelector('.drawer'),burger=h.querySelector('.burger');
var aqui=location.pathname.replace(/index\.html$/,'');
var casa=aqui==='/pt/'||aqui==='/pt';
var css=document.createElement('style');
css.textContent=
'#hdr .nxm-b{background:none;border:0;color:inherit;font:inherit;cursor:pointer;opacity:.85;display:inline-flex;align-items:center;gap:7px;padding:0}#hdr .nxm-b:hover,#hdr .nxm-b[aria-expanded=true]{opacity:1}'+
'#hdr .nxm-b svg{transition:transform .2s}#hdr .nxm-b[aria-expanded=true] svg{transform:rotate(180deg)}'+
'#hdr .nxm-p{position:absolute;left:0;right:0;top:100%;display:none;background:rgba(6,7,9,.97);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--ln,#25272A);border-bottom:1px solid var(--ln,#25272A);z-index:61}'+
'#hdr .nxm-p.open{display:block}#hdr .nxm-in{max-width:1300px;margin:0 auto;padding:34px var(--pad,48px) 30px;display:grid;grid-template-columns:repeat(5,1fr);gap:28px;font-family:Poppins,system-ui,sans-serif}'+
'#hdr .nxm-g h3{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#53DCE9;font-weight:400;margin:0 0 14px}'+
'#hdr .nxm-g a{display:block;color:var(--tx,#F3F2EE);text-decoration:none;font-size:14px;line-height:1.35;padding:8px 0;opacity:.88}#hdr .nxm-g a:hover{opacity:1;color:#53DCE9}'+
'#hdr .nxm-g a small{display:block;font-size:11px;color:#A2A4AA;letter-spacing:.04em;margin-top:2px}#hdr .nxm-g a[aria-current]{color:#53DCE9;opacity:1}'+
'#hdr .nxm-pg{max-width:1300px;margin:0 auto;padding:0 var(--pad,48px) 26px;display:flex;gap:26px;flex-wrap:wrap;font-family:Poppins,system-ui,sans-serif}#hdr .nxm-pg a{color:var(--tx,#F3F2EE);font-size:13px;text-decoration:none;opacity:.8}#hdr .nxm-pg a:hover{opacity:1}'+
'#hdr .nxm-dd{position:relative}#hdr .nxm-dl{position:absolute;top:calc(100% + 18px);left:-18px;min-width:230px;display:none;flex-direction:column;background:rgba(6,7,9,.97);border:1px solid var(--ln,#25272A);border-radius:14px;padding:10px 18px;z-index:62}'+
'#hdr .nxm-dl.open{display:flex}#hdr .nxm-dl a{padding:9px 0;font-size:13px;opacity:.85!important;white-space:nowrap}#hdr .nxm-dl a:hover{opacity:1!important}'+
'#hdr .drawer{background:#060709!important;max-height:calc(100vh - 76px);max-height:calc(100dvh - 76px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'+
'#hdr .drawer .nxm-t{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#53DCE9;margin:18px 0 4px;font-family:Poppins,system-ui,sans-serif}'+
'#hdr .drawer a small{float:right;font-size:11px;color:#A2A4AA;margin-top:3px}#hdr .drawer a[aria-current]{color:#53DCE9}'+
'@media(max-width:1100px){#hdr .nxm-in{grid-template-columns:repeat(3,1fr)}}';
document.head.appendChild(css);
var seta='<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5"/></svg>';
function lk(n,u,b,tag){var ext=/^https?:/.test(u);var cur=!ext&&u.replace(/#.*/,'')===aqui?' aria-current="page"':'';
 return '<a href="'+u+'"'+cur+(ext?' rel="noopener"':'')+'>'+n+(b?'<small>'+b+'</small>':'')+'</a>'}
// painel dos produtos
var p=document.createElement('div');p.className='nxm-p';p.id='nxm-p';
p.innerHTML='<div class="nxm-in">'+G.map(function(g){return '<div class="nxm-g"><h3>'+g[0]+'</h3>'+g[1].map(function(i){return lk(i[0],i[1],i[2])}).join('')+'</div>'}).join('')+'</div>'+
 '<div class="nxm-pg">'+GERAIS.map(function(i){return lk(i[0],i[1])}).join('')+'</div>';
h.appendChild(p);
if(nav){
 var as=[].slice.call(nav.querySelectorAll(':scope > a'));
 var pill=as.filter(function(a){return a.classList.contains('hpill')||a.classList.contains('pill')})[0];
 var ancoras=as.filter(function(a){return a!==pill&&a.getAttribute('href').charAt(0)==='#'});
 var outros=as.filter(function(a){return a!==pill&&ancoras.indexOf(a)<0});
 var bP=document.createElement('button');bP.type='button';bP.className='nxm-b';bP.setAttribute('aria-expanded','false');bP.setAttribute('aria-controls','nxm-p');bP.innerHTML='Produtos '+seta;
 var frag=document.createDocumentFragment();
 if(!casa){var ini=document.createElement('a');ini.href='/pt/';ini.textContent='Início';frag.appendChild(ini)}
 frag.appendChild(bP);
 if(casa){ancoras.forEach(function(a){frag.appendChild(a)})}
 else if(ancoras.length){
  var dd=document.createElement('div');dd.className='nxm-dd';
  var bA=document.createElement('button');bA.type='button';bA.className='nxm-b';bA.setAttribute('aria-expanded','false');bA.innerHTML='Nesta página '+seta;
  var dl=document.createElement('div');dl.className='nxm-dl';ancoras.forEach(function(a){dl.appendChild(a)});
  dd.appendChild(bA);dd.appendChild(dl);frag.appendChild(dd);
  bA.addEventListener('click',function(e){e.stopPropagation();fecharP();var o=dl.classList.toggle('open');bA.setAttribute('aria-expanded',o)});
  dl.addEventListener('click',function(){dl.classList.remove('open');bA.setAttribute('aria-expanded','false')});
 }
 outros.forEach(function(a){if(a.getAttribute('href')!=='/pt/'&&a.textContent.trim()!=='Início')frag.appendChild(a);else a.remove()});
 if(aqui!=='/pt/precos/'&&!outros.some(function(a){return /\/pt\/precos\//.test(a.getAttribute('href'))})){var pr=document.createElement('a');pr.href='/pt/precos/';pr.textContent='Preços';frag.appendChild(pr)}
 if(pill)frag.appendChild(pill);
 nav.innerHTML='';nav.appendChild(frag);
 function fecharP(){p.classList.remove('open');bP.setAttribute('aria-expanded','false')}
 bP.addEventListener('click',function(e){e.stopPropagation();var o=p.classList.toggle('open');bP.setAttribute('aria-expanded',o);[].forEach.call(nav.querySelectorAll('.nxm-dl.open'),function(x){x.classList.remove('open')})});
 p.addEventListener('click',function(e){e.stopPropagation()});
 document.addEventListener('click',function(){fecharP();[].forEach.call(nav.querySelectorAll('.nxm-dl.open'),function(x){x.classList.remove('open');x.previousSibling.setAttribute('aria-expanded','false')})});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')fecharP()});
}
// gaveta do telemóvel
if(drawer){
 var da=[].slice.call(drawer.querySelectorAll('a'));
 var dAnc=da.filter(function(a){return a.getAttribute('href').charAt(0)==='#'});
 var html='';
 if(dAnc.length)html+='<p class="nxm-t">'+(casa?'Nesta página':'Nesta página')+'</p>'+dAnc.map(function(a){return a.outerHTML}).join('');
 G.forEach(function(g){html+='<p class="nxm-t">'+g[0]+'</p>'+g[1].map(function(i){return lk(i[0],i[1],i[2])}).join('')});
 html+='<p class="nxm-t">Nexora</p>'+GERAIS.map(function(i){return lk(i[0],i[1])}).join('');
 drawer.innerHTML=html;
 drawer.addEventListener('click',function(e){if(e.target.closest('a')){drawer.classList.remove('open');if(burger){burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label','Abrir menu')}}});
}
})();
